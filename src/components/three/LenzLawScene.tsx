import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  createAfterDrawScheduler,
  createBarMagnetGroup,
  createLabBench,
  createLabSceneContext,
  createPoleLabelTexture,
} from '../../three/studioSetup';

export interface LenzTelemetry {
  facingPole: 'N' | 'S';
  motion: 'approaching' | 'retreating' | 'stopped';
  inducedNearPole: 'N' | 'S' | 'none';
  forceType: 'repulsion' | 'attraction' | 'none';
  clockRule: 'ccw' | 'cw' | 'none'; // As viewed from magnet side looking at near coil face
  mechanicalWorkRate: number;       // Watts
}

export type LenzCommand = 'approach' | 'retreat' | 'stop' | 'reset';

interface LenzLawSceneProps {
  facingPole: 'N' | 'S';
  commandSignal: { type: LenzCommand; seq: number } | null;
  resetCameraSeq: number;
  onTelemetry: (data: LenzTelemetry) => void;
}

const _vec3 = new THREE.Vector3();
const _plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.15);
const _raycaster = new THREE.Raycaster();
const _mouse = new THREE.Vector2();

export default function LenzLawScene({
  facingPole,
  commandSignal,
  resetCameraSeq,
  onTelemetry,
}: LenzLawSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const facingPoleRef = useRef(facingPole);
  facingPoleRef.current = facingPole;

  const telemetryCbRef = useRef(onTelemetry);
  telemetryCbRef.current = onTelemetry;

  const stateRef = useRef({
    mode: 'idle' as 'idle' | 'approach' | 'retreat',
    magnetX: -2.4,
    targetX: -2.4,
    velocity: 0,
    poleRotY: 0,
  });

  const resetCamFnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!commandSignal) return;
    const s = stateRef.current;
    if (commandSignal.type === 'approach') s.mode = 'approach';
    else if (commandSignal.type === 'retreat') s.mode = 'retreat';
    else if (commandSignal.type === 'stop') {
      s.mode = 'idle';
      s.velocity = 0;
    } else if (commandSignal.type === 'reset') {
      s.mode = 'idle';
      s.magnetX = -2.4;
      s.targetX = -2.4;
      s.velocity = 0;
    }
  }, [commandSignal]);

  useEffect(() => {
    if (resetCameraSeq > 0) resetCamFnRef.current?.();
  }, [resetCameraSeq]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ctx = createLabSceneContext(container, {
      cameraPos: [0.2, 3.9, 8.2],
      target: [0.2, 1.0, 0],
      fov: 42,
    });
    const { scene, camera, renderer, controls, isSoftwareGl } = ctx;

    resetCamFnRef.current = () => {
      camera.position.set(0.2, 3.9, 8.2);
      controls.target.set(0.2, 1.0, 0);
      controls.update();
    };

    scene.add(createLabBench(renderer, 12, 6.2));

    // Rail
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 0.14, 0.88),
      new THREE.MeshStandardMaterial({ color: 0x162233, roughness: 0.45, metalness: 0.75 })
    );
    rail.position.set(-1.3, 0.07, 0);
    scene.add(rail);

    // Solenoid at x = 1.65, y = 1.15, z = 0
    const coilGroup = new THREE.Group();
    coilGroup.position.set(1.65, 1.15, 0);

    class Helix extends THREE.Curve<THREE.Vector3> {
      constructor() {
        super();
      }
      getPoint(t: number, target = new THREE.Vector3()): THREE.Vector3 {
        const turns = 11;
        const angle = t * Math.PI * 2 * turns;
        return target.set((t - 0.5) * 2.5, Math.cos(angle) * 0.82, Math.sin(angle) * 0.82);
      }
    }
    const helixCurve = new Helix();
    const coilMat = new THREE.MeshStandardMaterial({
      color: 0xd97736,
      roughness: 0.22,
      metalness: 0.92,
      emissive: 0x000000,
    });
    const coilMesh = new THREE.Mesh(new THREE.TubeGeometry(helixCurve, 220, 0.056, 10, false), coilMat);
    coilMesh.castShadow = true;
    coilGroup.add(coilMesh);

    const coilStand = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.34, 1.9),
      new THREE.MeshStandardMaterial({ color: 0x111b28, roughness: 0.55, metalness: 0.35 })
    );
    coilStand.position.y = -0.98;
    coilGroup.add(coilStand);

    // Induced Pole Ring & Badge on near face (-1.32) of solenoid
    const poleRingMat = new THREE.MeshBasicMaterial({
      color: 0xc93434,
      transparent: true,
      opacity: 0,
    });
    const poleRing = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.055, 12, 40), poleRingMat);
    poleRing.rotation.y = Math.PI / 2;
    poleRing.position.x = -1.32;
    coilGroup.add(poleRing);

    const nBadgeTex = createPoleLabelTexture('N', '#c93434', renderer);
    const sBadgeTex = createPoleLabelTexture('S', '#2563eb', renderer);
    const badgeMat = new THREE.MeshBasicMaterial({
      map: nBadgeTex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const inducedPoleBadge = new THREE.Mesh(new THREE.CircleGeometry(0.36, 28), badgeMat);
    inducedPoleBadge.rotation.y = -Math.PI / 2;
    inducedPoleBadge.position.set(-1.38, 0, 0);
    coilGroup.add(inducedPoleBadge);

    // Induced magnetic field arrow along coil axis (amber/orange)
    const inducedFieldGroup = new THREE.Group();
    const indFieldMat = new THREE.MeshBasicMaterial({ color: 0xffaa52, transparent: true, opacity: 0.9 });
    const indShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 2.2, 10), indFieldMat);
    indShaft.rotation.z = Math.PI / 2;
    const indHead = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 12), indFieldMat);
    indHead.rotation.z = Math.PI / 2; // pointing -X by default
    indHead.position.x = -1.25;
    inducedFieldGroup.add(indShaft, indHead);
    inducedFieldGroup.visible = false;
    coilGroup.add(inducedFieldGroup);

    // Current flow beads around the helix
    const beadCount = 24;
    const beadGeo = new THREE.SphereGeometry(0.068, 10, 10);
    const beadMat = new THREE.MeshBasicMaterial({ color: 0xffaa52 });
    const currentBeads = new THREE.InstancedMesh(beadGeo, beadMat, beadCount);
    currentBeads.frustumCulled = false;
    coilGroup.add(currentBeads);

    scene.add(coilGroup);

    // Magnet Carriage + Rotatable Bar Magnet
    const magnetCarriage = new THREE.Group();
    magnetCarriage.position.set(stateRef.current.magnetX, 0, 0);

    const sliderBlock = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.58, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.6 })
    );
    sliderBlock.position.y = 0.52;
    magnetCarriage.add(sliderBlock);

    const barMagnet = createBarMagnetGroup(renderer, 2.3, 0.56, 0.54);
    barMagnet.position.y = 1.15;
    magnetCarriage.add(barMagnet);

    // Cyan external field lines attached to barMagnet (rotate with pole flip!)
    const fieldMat = new THREE.MeshBasicMaterial({ color: 0x50c8f0, transparent: true, opacity: 0.42 });
    [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].forEach((phi) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.15, Math.cos(phi) * 0.16, Math.sin(phi) * 0.16),
        new THREE.Vector3(2.25, Math.cos(phi) * 0.62, Math.sin(phi) * 0.62),
        new THREE.Vector3(0, Math.cos(phi) * 0.94, Math.sin(phi) * 0.94),
        new THREE.Vector3(-2.25, Math.cos(phi) * 0.62, Math.sin(phi) * 0.62),
        new THREE.Vector3(-1.15, Math.cos(phi) * 0.16, Math.sin(phi) * 0.16),
      ]);
      barMagnet.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.015, 6, false), fieldMat));
    });

    const dragHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.4, 1.3),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    dragHitbox.position.y = 1.0;
    magnetCarriage.add(dragHitbox);

    // Force indicator arrow on magnet (Repulsion pushes left -X, Attraction pulls right +X)
    const forceArrow = new THREE.Group();
    forceArrow.position.set(0, 1.82, 0);
    const forceMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const fShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 10), forceMat);
    fShaft.rotation.z = Math.PI / 2;
    const fHead = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.32, 12), forceMat);
    fHead.rotation.z = Math.PI / 2;
    fHead.position.x = -0.6;
    forceArrow.add(fShaft, fHead);
    forceArrow.visible = false;
    magnetCarriage.add(forceArrow);

    scene.add(magnetCarriage);

    // Drag interactions
    let isDragging = false;
    let dragOffsetX = 0;

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      updatePointer(e);
      _raycaster.setFromCamera(_mouse, camera);
      if (_raycaster.intersectObject(dragHitbox, false).length > 0) {
        isDragging = true;
        controls.enabled = false;
        stateRef.current.mode = 'idle';
        if (_raycaster.ray.intersectPlane(_plane, _vec3)) {
          dragOffsetX = stateRef.current.magnetX - _vec3.x;
        }
        renderer.domElement.style.cursor = 'grabbing';
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e);
      if (isDragging) {
        _raycaster.setFromCamera(_mouse, camera);
        if (_raycaster.ray.intersectPlane(_plane, _vec3)) {
          stateRef.current.targetX = THREE.MathUtils.clamp(_vec3.x + dragOffsetX, -4.2, -0.45);
        }
        return;
      }
      _raycaster.setFromCamera(_mouse, camera);
      const hits = _raycaster.intersectObject(dragHitbox, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'grab' : 'default';
    };

    const onPointerUp = () => {
      if (isDragging) {
        isDragging = false;
        controls.enabled = true;
        renderer.domElement.style.cursor = 'default';
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 300);
      const h = Math.max(container.clientHeight, 260);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const scheduler = createAfterDrawScheduler(renderer);
    const clock = new THREE.Clock();
    const _dummy = new THREE.Object3D();
    let beadPhase = 0;
    let hudTimer = 0;

    const tick = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      const s = stateRef.current;
      const pole = facingPoleRef.current;

      // Smoothly rotate bar magnet when pole flipped (0 = N faces +X toward coil, PI = S faces +X)
      const targetRotY = pole === 'N' ? 0 : Math.PI;
      s.poleRotY = THREE.MathUtils.damp(s.poleRotY, targetRotY, 10, dt);
      barMagnet.rotation.y = s.poleRotY;

      const prevX = s.magnetX;
      if (isDragging) {
        s.magnetX = THREE.MathUtils.damp(s.magnetX, s.targetX, 18, dt);
      } else if (s.mode === 'approach') {
        s.magnetX = Math.min(-0.48, s.magnetX + 1.55 * dt);
        if (s.magnetX >= -0.48) s.mode = 'idle';
      } else if (s.mode === 'retreat') {
        s.magnetX = Math.max(-4.1, s.magnetX - 1.55 * dt);
        if (s.magnetX <= -4.1) s.mode = 'idle';
      }

      const instVel = (s.magnetX - prevX) / Math.max(dt, 0.0001);
      s.velocity = THREE.MathUtils.damp(s.velocity, instVel, 14, dt);
      magnetCarriage.position.x = s.magnetX;

      const motion: LenzTelemetry['motion'] =
        s.velocity > 0.06 ? 'approaching' : s.velocity < -0.06 ? 'retreating' : 'stopped';

      // Lenz's law determination:
      // Approach -> opposes increase by forming SAME pole -> Repulsion
      // Retreat  -> opposes decrease by forming OPPOSITE pole -> Attraction
      let inducedNearPole: LenzTelemetry['inducedNearPole'] = 'none';
      let forceType: LenzTelemetry['forceType'] = 'none';
      let clockRule: LenzTelemetry['clockRule'] = 'none';

      if (motion === 'approaching') {
        inducedNearPole = pole;
        forceType = 'repulsion';
      } else if (motion === 'retreating') {
        inducedNearPole = pole === 'N' ? 'S' : 'N';
        forceType = 'attraction';
      }

      if (inducedNearPole === 'N') clockRule = 'ccw';
      else if (inducedNearPole === 'S') clockRule = 'cw';

      const isActive = motion !== 'stopped';
      if (isActive) {
        const isNorth = inducedNearPole === 'N';
        poleRingMat.color.setHex(isNorth ? 0xc93434 : 0x2563eb);
        poleRingMat.opacity = 0.85;
        badgeMat.map = isNorth ? nBadgeTex : sBadgeTex;
        badgeMat.opacity = 0.95;

        // Induced field points out of induced N pole:
        // If near face is N -> points -X (rotation.y = 0); if near face is S -> points +X (rotation.y = PI)
        inducedFieldGroup.visible = true;
        inducedFieldGroup.rotation.y = isNorth ? 0 : Math.PI;

        // Force arrow on magnet:
        // Repulsion pushes magnet left (-X, rotation.y = 0); Attraction pulls magnet right (+X, rotation.y = PI)
        forceArrow.visible = true;
        forceArrow.rotation.y = forceType === 'repulsion' ? 0 : Math.PI;
        forceMat.color.setHex(forceType === 'repulsion' ? 0xef4444 : 0x50c8f0);

        coilMat.emissive.setHex(0xffaa52);
        coilMat.emissiveIntensity = 0.25;

        // Animate current beads around helix in true direction
        // On helix curve: x runs -1.25 to +1.25; angle increases with t => y=cos(a), z=sin(a).
        // Viewed from -X looking toward +X (the near face): increasing t rotates clockwise or CCW?
        // From -X looking toward +X: +Y is up, +Z is right! (since +X x +Y = +Z -> from -X looking +X, +Z is to the LEFT!)
        // Wait: right-handed coords: looking along +X, +Y is up, +Z is to the RIGHT? Let's check:
        // Camera at (-1,0,0) looking at (0,0,0) with up=(0,1,0): forward=(+1,0,0), right = forward x up = (1,0,0)x(0,1,0) = (0,0,+1) = +Z!
        // So looking from -X toward +X: +Y is UP, +Z is RIGHT.
        // As angle increases: 0 -> (+Y), pi/2 -> (+Z = RIGHT), pi -> (-Y = DOWN), 3pi/2 -> (-Z = LEFT).
        // So INCREASING t moves UP -> RIGHT -> DOWN -> LEFT = CLOCKWISE!
        // Therefore: CW (South pole) = +dt; CCW (North pole) = -dt!
        const dir = clockRule === 'cw' ? 1 : -1;
        beadPhase += dir * Math.min(2.2, Math.abs(s.velocity) * 0.9) * dt;
        for (let i = 0; i < beadCount; i++) {
          let t = (i / beadCount + beadPhase) % 1;
          if (t < 0) t += 1;
          helixCurve.getPoint(t, _vec3);
          _dummy.position.copy(_vec3);
          _dummy.scale.setScalar(1);
          _dummy.updateMatrix();
          currentBeads.setMatrixAt(i, _dummy.matrix);
        }
        currentBeads.instanceMatrix.needsUpdate = true;
      } else {
        poleRingMat.opacity = 0;
        badgeMat.opacity = 0;
        inducedFieldGroup.visible = false;
        forceArrow.visible = false;
        coilMat.emissiveIntensity = 0;
        for (let i = 0; i < beadCount; i++) {
          _dummy.scale.setScalar(0.0001);
          _dummy.updateMatrix();
          currentBeads.setMatrixAt(i, _dummy.matrix);
        }
        currentBeads.instanceMatrix.needsUpdate = true;
      }

      hudTimer += dt;
      if (hudTimer >= 0.06) {
        hudTimer = 0;
        const proximity = Math.exp(-Math.pow((s.magnetX + 0.5) / 2.2, 2));
        const mechPower = isActive ? Math.abs(s.velocity) * 14 * (0.4 + proximity) : 0;
        telemetryCbRef.current({
          facingPole: pole,
          motion,
          inducedNearPole,
          forceType,
          clockRule,
          mechanicalWorkRate: mechPower,
        });
      }

      controls.update();
      renderer.render(scene, camera);
      scheduler.schedule(isSoftwareGl, tick);
    };

    tick();

    return () => {
      scheduler.cancel();
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      ctx.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="w-full h-full min-h-[380px] rounded-xl overflow-hidden bg-[#05070B]"
      aria-label="محاكاة ثلاثية الأبعاد لقاعدة لنز وحفظ الطاقة"
    />
  );
}
