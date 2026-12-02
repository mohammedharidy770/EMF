import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  createAfterDrawScheduler,
  createBarMagnetGroup,
  createGalvanometerDialTexture,
  createLabBench,
  createLabSceneContext,
} from '../../three/studioSetup';

export interface FaradayTelemetry {
  flux: number;       // Webers (scaled mWb for clear display)
  dPhiDt: number;     // Wb/s
  emf: number;        // Volts
  current: number;    // mA
  magnetX: number;    // position
  velocity: number;   // m/s
  motionState: 'approaching' | 'retreating' | 'stopped';
}

export type MagnetCommand = 'approach' | 'retreat' | 'stop' | 'reset';

interface FaradayExperimentSceneProps {
  turns: number;
  magnetStrength: number;
  speedMultiplier: number;
  slowMotion: boolean;
  commandSignal: { type: MagnetCommand; seq: number } | null;
  resetCameraSeq: number;
  onTelemetry: (data: FaradayTelemetry) => void;
}

const _vec3 = new THREE.Vector3();
const _plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.15);
const _raycaster = new THREE.Raycaster();
const _mouse = new THREE.Vector2();

function buildHelixGeometry(turnsCount: number, length = 2.6, radius = 0.78): THREE.TubeGeometry {
  const visualTurns = Math.max(5, Math.min(22, Math.round(turnsCount / 40)));
  class CustomHelix extends THREE.Curve<THREE.Vector3> {
    constructor() {
      super();
    }
    getPoint(t: number, target = new THREE.Vector3()): THREE.Vector3 {
      const angle = t * Math.PI * 2 * visualTurns;
      const x = (t - 0.5) * length;
      const y = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      return target.set(x, y, z);
    }
  }
  return new THREE.TubeGeometry(new CustomHelix(), visualTurns * 20, 0.052, 10, false);
}

// Physically consistent finite-solenoid axial flux profile Φ(x_m)
// Coil centered at x = 1.6, half-length = 1.3, radius = 0.78
function computeMagneticFlux(magnetX: number, magnetStrength: number): number {
  const coilCenterX = 1.6;
  const dx = magnetX - coilCenterX;
  const halfCoil = 1.15;
  const R = 0.88;
  const term1 = (dx + halfCoil) / Math.sqrt((dx + halfCoil) ** 2 + R ** 2);
  const term2 = (dx - halfCoil) / Math.sqrt((dx - halfCoil) ** 2 + R ** 2);
  // Scaled to realistic laboratory mWb range
  return magnetStrength * 0.012 * (term1 - term2);
}

export default function FaradayExperimentScene({
  turns,
  magnetStrength,
  speedMultiplier,
  slowMotion,
  commandSignal,
  resetCameraSeq,
  onTelemetry,
}: FaradayExperimentSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const paramsRef = useRef({ turns, magnetStrength, speedMultiplier, slowMotion });
  paramsRef.current = { turns, magnetStrength, speedMultiplier, slowMotion };

  const telemetryCbRef = useRef(onTelemetry);
  telemetryCbRef.current = onTelemetry;

  const commandRef = useRef<{
    mode: 'idle' | 'approach' | 'retreat';
    magnetX: number;
    targetX: number;
    velocity: number;
    needleAngle: number;
    needleVel: number;
    prevFlux: number;
  }>({
    mode: 'idle',
    magnetX: -2.4,
    targetX: -2.4,
    velocity: 0,
    needleAngle: 0,
    needleVel: 0,
    prevFlux: computeMagneticFlux(-2.4, magnetStrength),
  });

  const coilMeshRef = useRef<THREE.Mesh | null>(null);
  const resetCamFnRef = useRef<(() => void) | null>(null);

  // Handle imperative command buttons
  useEffect(() => {
    if (!commandSignal) return;
    const state = commandRef.current;
    if (commandSignal.type === 'approach') {
      state.mode = 'approach';
    } else if (commandSignal.type === 'retreat') {
      state.mode = 'retreat';
    } else if (commandSignal.type === 'stop') {
      state.mode = 'idle';
      state.velocity = 0;
    } else if (commandSignal.type === 'reset') {
      state.mode = 'idle';
      state.magnetX = -2.4;
      state.targetX = -2.4;
      state.velocity = 0;
      state.needleAngle = 0;
      state.needleVel = 0;
      state.prevFlux = computeMagneticFlux(-2.4, paramsRef.current.magnetStrength);
    }
  }, [commandSignal]);

  // Rebuild coil geometry when turns changes
  useEffect(() => {
    const mesh = coilMeshRef.current;
    if (!mesh) return;
    const oldGeo = mesh.geometry;
    mesh.geometry = buildHelixGeometry(turns);
    oldGeo.dispose();
  }, [turns]);

  // Reset camera angle
  useEffect(() => {
    if (resetCameraSeq > 0) {
      resetCamFnRef.current?.();
    }
  }, [resetCameraSeq]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ctx = createLabSceneContext(container, {
      cameraPos: [0.3, 4.1, 8.6],
      target: [0.4, 0.9, -0.3],
      fov: 42,
    });
    const { scene, camera, renderer, controls, isSoftwareGl } = ctx;

    resetCamFnRef.current = () => {
      camera.position.set(0.3, 4.1, 8.6);
      controls.target.set(0.4, 0.9, -0.3);
      controls.update();
    };

    // 1. Optical Bench
    const bench = createLabBench(renderer, 12.5, 6.8);
    scene.add(bench);

    // 2. Precision Rail Track for Magnet (x: -4.8 to +1.8)
    const railGroup = new THREE.Group();
    const railGeo = new THREE.BoxGeometry(8.2, 0.14, 0.9);
    const railMat = new THREE.MeshStandardMaterial({
      color: 0x162233,
      roughness: 0.45,
      metalness: 0.75,
    });
    const railBase = new THREE.Mesh(railGeo, railMat);
    railBase.position.set(-1.1, 0.07, 0);
    railBase.receiveShadow = true;
    railGroup.add(railBase);

    const rodGeo = new THREE.CylinderGeometry(0.035, 0.035, 8.0, 12);
    rodGeo.rotateZ(Math.PI / 2);
    const rodMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.2, metalness: 0.95 });
    const rod1 = new THREE.Mesh(rodGeo, rodMat);
    rod1.position.set(-1.1, 0.18, 0.28);
    const rod2 = rod1.clone();
    rod2.position.z = -0.28;
    railGroup.add(rod1, rod2);
    scene.add(railGroup);

    // 3. Solenoid Coil Assembly (centered at x = 1.6, y = 1.15, z = 0)
    const coilAssembly = new THREE.Group();
    coilAssembly.position.set(1.6, 0, 0);

    // Insulating base block
    const coilStandGeo = new THREE.BoxGeometry(3.0, 0.32, 2.0);
    const coilStandMat = new THREE.MeshStandardMaterial({
      color: 0x111b28,
      roughness: 0.6,
      metalness: 0.3,
    });
    const coilStand = new THREE.Mesh(coilStandGeo, coilStandMat);
    coilStand.position.y = 0.16;
    coilStand.castShadow = true;
    coilStand.receiveShadow = true;
    coilAssembly.add(coilStand);

    // Ceramic end flanges
    const flangeGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.12, 36);
    flangeGeo.rotateZ(Math.PI / 2);
    const flangeMat = new THREE.MeshStandardMaterial({
      color: 0x263549,
      roughness: 0.4,
      metalness: 0.5,
    });
    const flangeL = new THREE.Mesh(flangeGeo, flangeMat);
    flangeL.position.set(-1.35, 1.15, 0);
    flangeL.castShadow = true;
    const flangeR = flangeL.clone();
    flangeR.position.set(1.35, 1.15, 0);
    coilAssembly.add(flangeL, flangeR);

    // Helical copper coil
    const coilMat = new THREE.MeshStandardMaterial({
      color: 0xd97736,
      roughness: 0.22,
      metalness: 0.92,
      emissive: 0x000000,
    });
    const coilMesh = new THREE.Mesh(buildHelixGeometry(paramsRef.current.turns), coilMat);
    coilMesh.position.set(0, 1.15, 0);
    coilMesh.castShadow = true;
    coilMeshRef.current = coilMesh;
    coilAssembly.add(coilMesh);

    // Brass binding posts on stand
    const postGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.22, 16);
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.9 });
    const postA = new THREE.Mesh(postGeo, brassMat);
    postA.position.set(-1.1, 0.38, -0.78);
    const postB = postA.clone();
    postB.position.set(1.1, 0.38, -0.78);
    coilAssembly.add(postA, postB);

    // Internal flux glow cylinder inside solenoid
    const fluxCoreGeo = new THREE.CylinderGeometry(0.62, 0.62, 2.5, 24, 1, true);
    fluxCoreGeo.rotateZ(Math.PI / 2);
    const fluxCoreMat = new THREE.MeshBasicMaterial({
      color: 0x50c8f0,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const fluxCore = new THREE.Mesh(fluxCoreGeo, fluxCoreMat);
    fluxCore.position.set(0, 1.15, 0);
    coilAssembly.add(fluxCore);

    scene.add(coilAssembly);

    // 4. Movable Bar Magnet + Carriage
    const magnetCarriage = new THREE.Group();
    magnetCarriage.position.set(commandRef.current.magnetX, 0, 0);

    const sliderBlock = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.62, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.6 })
    );
    sliderBlock.position.y = 0.52;
    sliderBlock.castShadow = true;
    magnetCarriage.add(sliderBlock);

    const magnetMeshGroup = createBarMagnetGroup(renderer, 2.35, 0.58, 0.54);
    magnetMeshGroup.position.y = 1.15;
    magnetCarriage.add(magnetMeshGroup);

    // Invisible drag hitbox around magnet for smooth Raycasting
    const dragHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(2.7, 1.4, 1.3),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    dragHitbox.position.y = 1.0;
    magnetCarriage.add(dragHitbox);

    // Field lines around magnet
    const fieldLinesMat = new THREE.MeshBasicMaterial({
      color: 0x50c8f0,
      transparent: true,
      opacity: 0.42,
    });
    const fieldAngles = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
    fieldAngles.forEach((phi) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.18, 1.15 + Math.cos(phi) * 0.16, Math.sin(phi) * 0.16),
        new THREE.Vector3(2.35, 1.15 + Math.cos(phi) * 0.62, Math.sin(phi) * 0.62),
        new THREE.Vector3(0, 1.15 + Math.cos(phi) * 0.95, Math.sin(phi) * 0.95),
        new THREE.Vector3(-2.35, 1.15 + Math.cos(phi) * 0.62, Math.sin(phi) * 0.62),
        new THREE.Vector3(-1.18, 1.15 + Math.cos(phi) * 0.16, Math.sin(phi) * 0.16),
      ]);
      const lineGeo = new THREE.TubeGeometry(curve, 32, 0.015, 6, false);
      magnetCarriage.add(new THREE.Mesh(lineGeo, fieldLinesMat));
    });

    scene.add(magnetCarriage);

    // 5. 3D Center-Zero Galvanometer at (1.6, 0, -2.1)
    const galvGroup = new THREE.Group();
    galvGroup.position.set(1.6, 0, -2.15);

    const galvBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 1.95, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x162030, roughness: 0.42, metalness: 0.65 })
    );
    galvBody.position.y = 0.98;
    galvBody.castShadow = true;
    galvBody.receiveShadow = true;
    galvGroup.add(galvBody);

    // Dial face
    const dialTex = createGalvanometerDialTexture(renderer);
    const dialFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.76, 48),
      new THREE.MeshStandardMaterial({ map: dialTex, roughness: 0.4, metalness: 0.1 })
    );
    dialFace.position.set(0, 1.12, 0.46);
    galvGroup.add(dialFace);

    // Bezel ring
    const bezel = new THREE.Mesh(
      new THREE.TorusGeometry(0.78, 0.045, 12, 48),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.22, metalness: 0.92 })
    );
    bezel.position.set(0, 1.12, 0.47);
    galvGroup.add(bezel);

    // Pivoting Needle
    const needlePivot = new THREE.Group();
    needlePivot.position.set(0, 0.9, 0.485);
    const needleMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.64, 0.015),
      new THREE.MeshStandardMaterial({
        color: 0xffaa52,
        emissive: 0xffaa52,
        emissiveIntensity: 0.55,
        roughness: 0.3,
      })
    );
    needleMesh.position.y = 0.32;
    needlePivot.add(needleMesh);
    const pivotCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 0.04, 16),
      brassMat
    );
    pivotCap.rotation.x = Math.PI / 2;
    needlePivot.add(pivotCap);
    galvGroup.add(needlePivot);

    // Protective glass cover
    const glassCover = new THREE.Mesh(
      new THREE.CircleGeometry(0.76, 48),
      new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: isSoftwareGl ? 0.18 : 0.22,
        roughness: 0.05,
        metalness: 0.0,
        depthWrite: false,
      })
    );
    glassCover.position.set(0, 1.12, 0.51);
    glassCover.renderOrder = 5;
    galvGroup.add(glassCover);

    // Galvanometer terminal posts
    const galvPostL = new THREE.Mesh(postGeo, brassMat);
    galvPostL.position.set(-0.65, 0.25, 0.52);
    const galvPostR = galvPostL.clone();
    galvPostR.position.set(0.65, 0.25, 0.52);
    galvGroup.add(galvPostL, galvPostR);

    scene.add(galvGroup);

    // 6. Connecting Wires & Animated Current Pulse Beads
    const wireCurveL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.5, 0.42, -0.78),
      new THREE.Vector3(0.2, 0.15, -1.25),
      new THREE.Vector3(0.95, 0.25, -1.63),
    ]);
    const wireCurveR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.7, 0.42, -0.78),
      new THREE.Vector3(3.0, 0.15, -1.25),
      new THREE.Vector3(2.25, 0.25, -1.63),
    ]);
    const wireMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.2 });
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(wireCurveL, 28, 0.03, 8, false), wireMat));
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(wireCurveR, 28, 0.03, 8, false), wireMat));

    // Current carrier beads along both wires
    const beadCount = 16;
    const beadGeo = new THREE.SphereGeometry(0.052, 10, 10);
    const beadMat = new THREE.MeshBasicMaterial({ color: 0x50c8f0 });
    const beadsInstanced = new THREE.InstancedMesh(beadGeo, beadMat, beadCount);
    beadsInstanced.frustumCulled = false;
    scene.add(beadsInstanced);
    const _dummy = new THREE.Object3D();

    // Drag interaction for magnet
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
      const hits = _raycaster.intersectObject(dragHitbox, false);
      if (hits.length > 0) {
        isDragging = true;
        controls.enabled = false;
        commandRef.current.mode = 'idle';
        if (_raycaster.ray.intersectPlane(_plane, _vec3)) {
          dragOffsetX = commandRef.current.magnetX - _vec3.x;
        }
        renderer.domElement.style.cursor = 'grabbing';
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e);
      if (isDragging) {
        _raycaster.setFromCamera(_mouse, camera);
        if (_raycaster.ray.intersectPlane(_plane, _vec3)) {
          const clamped = THREE.MathUtils.clamp(_vec3.x + dragOffsetX, -4.4, 1.55);
          commandRef.current.targetX = clamped;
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
    let hudTimer = 0;
    let beadPhase = 0;

    const tick = () => {
      const rawDt = Math.min(clock.getDelta(), 0.05);
      const timeScale = paramsRef.current.slowMotion ? 0.2 : 1.0;
      const dt = rawDt * timeScale;
      const state = commandRef.current;
      const { turns: N, magnetStrength: Bmag, speedMultiplier: spd } = paramsRef.current;

      const prevX = state.magnetX;
      if (isDragging) {
        state.magnetX = THREE.MathUtils.damp(state.magnetX, state.targetX, 18, rawDt);
      } else if (state.mode === 'approach') {
        const moveStep = 1.65 * spd * dt;
        state.magnetX = Math.min(1.55, state.magnetX + moveStep);
        if (state.magnetX >= 1.55) {
          state.mode = 'idle';
        }
      } else if (state.mode === 'retreat') {
        const moveStep = 1.65 * spd * dt;
        state.magnetX = Math.max(-4.2, state.magnetX - moveStep);
        if (state.magnetX <= -4.2) {
          state.mode = 'idle';
        }
      }

      const effDt = Math.max(dt, 0.0001);
      const instantVelocity = (state.magnetX - prevX) / effDt;
      state.velocity = THREE.MathUtils.damp(state.velocity, instantVelocity, 16, rawDt);

      magnetCarriage.position.x = state.magnetX;

      // Physics model: Φ(x) and EMF = -N * dΦ/dt
      const flux = computeMagneticFlux(state.magnetX, Bmag);
      const dPhiDt = (flux - state.prevFlux) / effDt;
      state.prevFlux = flux;

      // Exact Faraday law EMF = -N * dΦ/dt
      const rawEmf = -N * dPhiDt;
      const emf = Math.abs(state.velocity) < 0.015 ? 0 : rawEmf;
      // Assume coil + galvanometer circuit resistance R = 25 Ohm => I in mA
      const currentMa = (emf / 25) * 1000;

      // Spring-damped galvanometer needle deflection (-1.05 rad to +1.05 rad)
      const targetAngle = THREE.MathUtils.clamp(-emf * 0.012, -1.02, 1.02);
      state.needleAngle = THREE.MathUtils.damp(state.needleAngle, targetAngle, 12, rawDt);
      needlePivot.rotation.z = state.needleAngle;

      // Visual flux glow inside solenoid proportional to |Φ|
      const normFlux = THREE.MathUtils.clamp(Math.abs(flux) / 0.018, 0, 1);
      fluxCoreMat.opacity = 0.05 + normFlux * 0.35;
      fieldLinesMat.opacity = 0.25 + (Bmag / 2) * 0.3;

      // Coil emissive glow proportional to |EMF|
      const emfStrength = THREE.MathUtils.clamp(Math.abs(emf) / 35, 0, 1);
      if (emfStrength > 0.02) {
        coilMat.emissive.setHex(emf > 0 ? 0x50c8f0 : 0xffaa52);
        coilMat.emissiveIntensity = emfStrength * 0.35;
      } else {
        coilMat.emissiveIntensity = 0;
      }

      // Animate current beads along wires when induced current flows
      const hasCurrent = Math.abs(emf) > 0.25;
      if (hasCurrent) {
        beadPhase += Math.sign(emf) * Math.min(2.5, Math.abs(emf) * 0.06) * dt;
      }
      for (let i = 0; i < beadCount; i++) {
        if (!hasCurrent) {
          _dummy.scale.setScalar(0.0001);
          _dummy.updateMatrix();
          beadsInstanced.setMatrixAt(i, _dummy.matrix);
        } else {
          const half = beadCount / 2;
          const isLeft = i < half;
          const idx = isLeft ? i : i - half;
          let t = (idx / half + beadPhase) % 1;
          if (t < 0) t += 1;
          const pt = isLeft ? wireCurveL.getPointAt(t, _vec3) : wireCurveR.getPointAt(1 - t, _vec3);
          _dummy.position.copy(pt);
          _dummy.scale.setScalar(0.75 + emfStrength * 0.65);
          _dummy.updateMatrix();
          beadsInstanced.setMatrixAt(i, _dummy.matrix);
        }
      }
      beadsInstanced.instanceMatrix.needsUpdate = true;
      beadMat.color.setHex(emf >= 0 ? 0x50c8f0 : 0xffaa52);

      hudTimer += rawDt;
      if (hudTimer >= 0.06) {
        hudTimer = 0;
        const motionState: FaradayTelemetry['motionState'] =
          state.velocity > 0.04 ? 'approaching' : state.velocity < -0.04 ? 'retreating' : 'stopped';
        telemetryCbRef.current({
          flux,
          dPhiDt: motionState === 'stopped' ? 0 : dPhiDt,
          emf,
          current: currentMa,
          magnetX: state.magnetX,
          velocity: state.velocity,
          motionState,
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
      aria-label="منصة تجربة فاراداي ثلاثية الأبعاد"
    />
  );
}
