import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  createAfterDrawScheduler,
  createLabBench,
  createLabSceneContext,
} from '../../three/studioSetup';

export type EddyMode = 'solid-plate' | 'core-comparison' | 'furnace';
export type CoreType = 'solid' | 'laminated';

interface EddyCurrentsSceneProps {
  mode: EddyMode;
  coreType: CoreType;
  fieldFrequency: number; // 1 to 10 (controls oscillation speed & eddy intensity)
  isRunning: boolean;
  resetCameraSeq: number;
  onTempUpdate: (tempC: number, powerLossW: number) => void;
}

const _vec3 = new THREE.Vector3();

export default function EddyCurrentsScene({
  mode,
  coreType,
  fieldFrequency,
  isRunning,
  resetCameraSeq,
  onTempUpdate,
}: EddyCurrentsSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ mode, coreType, fieldFrequency, isRunning });
  stateRef.current = { mode, coreType, fieldFrequency, isRunning };

  const tempCbRef = useRef(onTempUpdate);
  tempCbRef.current = onTempUpdate;

  const resetCamFnRef = useRef<(() => void) | null>(null);
  const tempValRef = useRef(25);

  useEffect(() => {
    tempValRef.current = 25;
  }, [mode, coreType]);

  useEffect(() => {
    if (resetCameraSeq > 0) resetCamFnRef.current?.();
  }, [resetCameraSeq]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ctx = createLabSceneContext(container, {
      cameraPos: [3.2, 3.8, 6.8],
      target: [0, 1.3, 0],
      fov: 42,
    });
    const { scene, camera, renderer, controls, isSoftwareGl } = ctx;

    resetCamFnRef.current = () => {
      camera.position.set(3.2, 3.8, 6.8);
      controls.target.set(0, 1.3, 0);
      controls.update();
    };

    scene.add(createLabBench(renderer, 10, 6));

    // ================= GROUP 1: SOLID PLATE IN MAGNETIC FIELD =================
    const plateGroup = new THREE.Group();
    scene.add(plateGroup);

    const poleMatN = new THREE.MeshStandardMaterial({ color: 0xc93434, roughness: 0.35, metalness: 0.45 });
    const poleMatS = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35, metalness: 0.45 });

    const topPole = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 1.4), poleMatN);
    topPole.position.set(0, 2.75, 0);
    const botPole = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 1.4), poleMatS);
    botPole.position.set(0, 0.35, 0);
    plateGroup.add(topPole, botPole);

    const yoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 2.95, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.75 })
    );
    yoke.position.set(-1.35, 1.55, 0);
    const yokeArmTop = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.4), yoke.material);
    yokeArmTop.position.set(-0.6, 2.8, 0);
    const yokeArmBot = yokeArmTop.clone();
    yokeArmBot.position.set(-0.6, 0.3, 0);
    plateGroup.add(yoke, yokeArmTop, yokeArmBot);

    const plateCarriage = new THREE.Group();
    plateCarriage.position.set(0, 1.55, 0);
    const solidPlateMat = new THREE.MeshStandardMaterial({
      color: 0xc0c8d2,
      roughness: 0.25,
      metalness: 0.88,
      emissive: 0xff4500,
      emissiveIntensity: 0,
    });
    const metalPlate = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.22, 1.8), solidPlateMat);
    metalPlate.castShadow = true;
    plateCarriage.add(metalPlate);

    // Swirling eddy loops on the plate
    const eddyLoopMat = new THREE.MeshBasicMaterial({ color: 0xffaa52, transparent: true, opacity: 0.85 });
    const plateLoops: THREE.Mesh[] = [];
    const loopOffsets: [number, number][] = [
      [-0.55, -0.35],
      [0.55, -0.35],
      [-0.55, 0.35],
      [0.55, 0.35],
    ];
    loopOffsets.forEach(([lx, lz]) => {
      const torus = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 8, 28), eddyLoopMat);
      torus.rotation.x = Math.PI / 2;
      torus.position.set(lx, 0.13, lz);
      plateCarriage.add(torus);
      plateLoops.push(torus);
    });

    // Animated beads on plate eddy loops
    const plateBeadCount = 16;
    const plateBeadGeo = new THREE.SphereGeometry(0.045, 8, 8);
    const plateBeadMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
    const plateBeads = new THREE.InstancedMesh(plateBeadGeo, plateBeadMat, plateBeadCount);
    plateBeads.frustumCulled = false;
    plateCarriage.add(plateBeads);

    plateGroup.add(plateCarriage);

    // ================= GROUP 2: CORE COMPARISON (SOLID VS LAMINATED) =================
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    // Outer primary AC copper coil wrapped around core
    class PrimaryHelix extends THREE.Curve<THREE.Vector3> {
      constructor() {
        super();
      }
      getPoint(t: number, target = new THREE.Vector3()): THREE.Vector3 {
        const turns = 8;
        const angle = t * Math.PI * 2 * turns;
        return target.set((t - 0.5) * 2.6, 1.45 + Math.cos(angle) * 1.08, Math.sin(angle) * 1.08);
      }
    }
    const primaryCoil = new THREE.Mesh(
      new THREE.TubeGeometry(new PrimaryHelix(), 180, 0.05, 10, false),
      new THREE.MeshStandardMaterial({ color: 0xd97736, roughness: 0.25, metalness: 0.9 })
    );
    coreGroup.add(primaryCoil);

    // Solid iron core sub-group
    const solidCoreSub = new THREE.Group();
    const solidCoreMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.35,
      metalness: 0.82,
      emissive: 0xff3b00,
      emissiveIntensity: 0,
    });
    const solidCoreBlock = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.25, 1.25), solidCoreMat);
    solidCoreBlock.position.set(0, 1.45, 0);
    solidCoreSub.add(solidCoreBlock);

    // Large low-resistance eddy rings visible on front/cross-section
    const solidEddyMat = new THREE.MeshBasicMaterial({ color: 0xffaa52, transparent: true, opacity: 0.9 });
    const solidEddyRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.032, 10, 32), solidEddyMat);
    solidEddyRing1.rotation.y = Math.PI / 2;
    solidEddyRing1.position.set(1.12, 1.45, 0);
    const solidEddyRing2 = solidEddyRing1.clone();
    solidEddyRing2.position.set(0, 1.45, 0);
    const solidEddyRing3 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 8, 24), solidEddyMat);
    solidEddyRing3.rotation.y = Math.PI / 2;
    solidEddyRing3.position.set(1.12, 1.45, 0);
    solidCoreSub.add(solidEddyRing1, solidEddyRing2, solidEddyRing3);
    coreGroup.add(solidCoreSub);

    // Laminated iron core sub-group (8 insulated thin sheets)
    const lamCoreSub = new THREE.Group();
    const lamCoreMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.35,
      metalness: 0.82,
      emissive: 0xff5500,
      emissiveIntensity: 0,
    });
    const insulMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, metalness: 0.1 });
    const lamEddyMat = new THREE.MeshBasicMaterial({ color: 0x50c8f0, transparent: true, opacity: 0.45 });

    const sliceCount = 8;
    const totalWidth = 1.25;
    const pitch = totalWidth / sliceCount;
    for (let i = 0; i < sliceCount; i++) {
      const zPos = -totalWidth / 2 + pitch * (i + 0.5);
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.25, pitch * 0.72), lamCoreMat);
      sheet.position.set(0, 1.45, zPos);
      lamCoreSub.add(sheet);

      if (i < sliceCount - 1) {
        const ins = new THREE.Mesh(new THREE.BoxGeometry(2.22, 1.26, pitch * 0.24), insulMat);
        ins.position.set(0, 1.45, zPos + pitch * 0.48);
        lamCoreSub.add(ins);
      }

      // Tiny constrained eddy micro-loop inside each thin lamination
      const microLoop = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 6, 16), lamEddyMat);
      microLoop.rotation.y = Math.PI / 2;
      microLoop.scale.set(1, 5.5, 1);
      microLoop.position.set(1.12, 1.45, zPos);
      lamCoreSub.add(microLoop);
    }
    coreGroup.add(lamCoreSub);

    // ================= GROUP 3: INDUCTION FURNACE =================
    const furnaceGroup = new THREE.Group();
    scene.add(furnaceGroup);

    // Refractory ceramic crucible (semi-transparent cut-away)
    const crucibleMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.7,
      metalness: 0.15,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
    });
    const crucible = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.85, 2.1, 32, 1, true), crucibleMat);
    crucible.position.set(0, 1.25, 0);
    const crucibleBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.92, 0.22, 32),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
    );
    crucibleBase.position.set(0, 0.11, 0);
    furnaceGroup.add(crucible, crucibleBase);

    // Heavy water-cooled copper induction coil surrounding crucible
    class FurnaceHelix extends THREE.Curve<THREE.Vector3> {
      constructor() {
        super();
      }
      getPoint(t: number, target = new THREE.Vector3()): THREE.Vector3 {
        const turns = 6.5;
        const angle = t * Math.PI * 2 * turns;
        return target.set(Math.cos(angle) * 1.22, 0.45 + t * 1.65, Math.sin(angle) * 1.22);
      }
    }
    const furnaceCoil = new THREE.Mesh(
      new THREE.TubeGeometry(new FurnaceHelix(), 180, 0.075, 12, false),
      new THREE.MeshStandardMaterial({ color: 0xd97736, roughness: 0.2, metalness: 0.94 })
    );
    furnaceGroup.add(furnaceCoil);

    // Metal billet inside crucible that heats up to molten orange/white
    const billetMat = new THREE.MeshStandardMaterial({
      color: 0x7c8798,
      roughness: 0.3,
      metalness: 0.88,
      emissive: 0xff3b00,
      emissiveIntensity: 0,
    });
    const billet = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.55, 32), billetMat);
    billet.position.set(0, 1.05, 0);
    furnaceGroup.add(billet);

    // Glowing swirling eddy current rings around billet
    const furnaceEddyMat = new THREE.MeshBasicMaterial({ color: 0xffaa52, transparent: true, opacity: 0.75 });
    const furnaceRings: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.69, 0.025, 8, 32), furnaceEddyMat);
      r.rotation.x = Math.PI / 2;
      r.position.set(0, 0.55 + i * 0.34, 0);
      furnaceGroup.add(r);
      furnaceRings.push(r);
    }

    // Alternating magnetic field vertical flux arrows inside furnace
    const furnaceFieldMat = new THREE.MeshBasicMaterial({ color: 0x50c8f0, transparent: true, opacity: 0.6 });
    const furnaceFluxArrow = new THREE.Group();
    const ffShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.5, 10), furnaceFieldMat);
    const ffHead = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 12), furnaceFieldMat);
    ffHead.position.y = 1.35;
    furnaceFluxArrow.add(ffShaft, ffHead);
    furnaceFluxArrow.position.set(0, 1.3, 0);
    furnaceGroup.add(furnaceFluxArrow);

    const _dummy = new THREE.Object3D();
    const scheduler = createAfterDrawScheduler(renderer);
    const clock = new THREE.Clock();
    let hudTimer = 0;
    let phase = 0;

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 300);
      const h = Math.max(container.clientHeight, 260);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const tick = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      const { mode: curMode, coreType: curCore, fieldFrequency: freq, isRunning: running } = stateRef.current;

      plateGroup.visible = curMode === 'solid-plate';
      coreGroup.visible = curMode === 'core-comparison';
      furnaceGroup.visible = curMode === 'furnace';

      if (curMode === 'core-comparison') {
        solidCoreSub.visible = curCore === 'solid';
        lamCoreSub.visible = curCore === 'laminated';
      }

      if (running) {
        phase += dt * freq * 1.4;
      }

      let powerLoss = 0;
      if (curMode === 'solid-plate') {
        const swingX = Math.sin(phase) * 1.1;
        const speed = running ? Math.abs(Math.cos(phase)) * freq : 0;
        plateCarriage.position.x = swingX;

        const normSpeed = THREE.MathUtils.clamp(speed / 8, 0, 1);
        eddyLoopMat.opacity = running ? 0.2 + normSpeed * 0.75 : 0.1;

        for (let i = 0; i < plateBeadCount; i++) {
          const loopIdx = Math.floor(i / 4);
          const localIdx = i % 4;
          const [lx, lz] = loopOffsets[loopIdx];
          const a = (localIdx / 4) * Math.PI * 2 + phase * 2.2 * (loopIdx % 2 === 0 ? 1 : -1);
          _dummy.position.set(lx + Math.cos(a) * 0.32, 0.13, lz + Math.sin(a) * 0.32);
          _dummy.scale.setScalar(running ? 0.8 + normSpeed * 0.5 : 0.0001);
          _dummy.updateMatrix();
          plateBeads.setMatrixAt(i, _dummy.matrix);
        }
        plateBeads.instanceMatrix.needsUpdate = true;

        if (running) {
          tempValRef.current = Math.min(180, tempValRef.current + dt * freq * 1.8);
          powerLoss = Math.round(freq * freq * 3.5);
        } else {
          tempValRef.current = Math.max(25, tempValRef.current - dt * 4);
        }
        const heatNorm = THREE.MathUtils.clamp((tempValRef.current - 25) / 150, 0, 1);
        solidPlateMat.emissiveIntensity = heatNorm * 0.9;
        plateLoops.forEach((l) => l.scale.setScalar(0.92 + normSpeed * 0.14));
      } else if (curMode === 'core-comparison') {
        const acWave = Math.abs(Math.sin(phase * 1.8));
        if (curCore === 'solid') {
          if (running) {
            tempValRef.current = Math.min(260, tempValRef.current + dt * freq * 3.2);
            powerLoss = Math.round(freq * freq * 8.5);
          } else {
            tempValRef.current = Math.max(25, tempValRef.current - dt * 5);
          }
          const heatNorm = THREE.MathUtils.clamp((tempValRef.current - 25) / 220, 0, 1);
          solidCoreMat.emissiveIntensity = heatNorm * 1.15;
          solidEddyMat.opacity = running ? 0.35 + acWave * 0.65 : 0.12;
        } else {
          // Laminated core reduces eddy loss by ~85-90%
          if (running) {
            tempValRef.current = Math.min(62, tempValRef.current + dt * freq * 0.4);
            powerLoss = Math.round(freq * freq * 0.95);
          } else {
            tempValRef.current = Math.max(25, tempValRef.current - dt * 5);
          }
          const heatNorm = THREE.MathUtils.clamp((tempValRef.current - 25) / 220, 0, 1);
          lamCoreMat.emissiveIntensity = heatNorm * 0.45;
          lamEddyMat.opacity = running ? 0.25 + acWave * 0.45 : 0.1;
        }
      } else if (curMode === 'furnace') {
        const dirWave = Math.sin(phase * 2.2);
        furnaceFluxArrow.rotation.x = dirWave >= 0 ? 0 : Math.PI;
        furnaceFieldMat.opacity = running ? 0.25 + Math.abs(dirWave) * 0.65 : 0.15;
        furnaceEddyMat.opacity = running ? 0.35 + Math.abs(dirWave) * 0.65 : 0.1;

        furnaceRings.forEach((r, i) => {
          r.scale.setScalar(0.95 + Math.sin(phase * 3 + i) * 0.06);
        });

        if (running) {
          tempValRef.current = Math.min(1550, tempValRef.current + dt * freq * 18);
          powerLoss = Math.round(freq * freq * 45);
        } else {
          tempValRef.current = Math.max(25, tempValRef.current - dt * 25);
        }

        const heatNorm = THREE.MathUtils.clamp((tempValRef.current - 25) / 1500, 0, 1);
        billetMat.emissive.setRGB(1.0, 0.2 + heatNorm * 0.55, heatNorm * 0.15);
        billetMat.emissiveIntensity = heatNorm * 2.2;
      }

      hudTimer += dt;
      if (hudTimer >= 0.08) {
        hudTimer = 0;
        tempCbRef.current(Math.round(tempValRef.current), powerLoss);
      }

      controls.update();
      renderer.render(scene, camera);
      scheduler.schedule(isSoftwareGl, tick);
    };

    tick();

    return () => {
      scheduler.cancel();
      window.removeEventListener('resize', onResize);
      ctx.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="w-full h-full min-h-[380px] rounded-xl overflow-hidden bg-[#05070B]"
      aria-label="محاكاة ثلاثية الأبعاد للتيارات الدوامية وأفران الحث"
    />
  );
}
