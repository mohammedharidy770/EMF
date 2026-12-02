import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  createAfterDrawScheduler,
  createLabBench,
  createLabSceneContext,
} from '../../three/studioSetup';

export type FaradayLawMode = 'B' | 'A' | 'theta';

interface FaradayLawSceneProps {
  mode: FaradayLawMode;
  magneticFieldB: number; // Tesla (0.1 to 2.0)
  areaA: number;          // m^2 (0.01 to 0.10)
  angleDeg: number;       // degrees between coil plane and B (0 to 360)
  resetCameraSeq: number;
}

export default function FaradayLawScene({
  mode,
  magneticFieldB,
  areaA,
  angleDeg,
  resetCameraSeq,
}: FaradayLawSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ mode, magneticFieldB, areaA, angleDeg });
  stateRef.current = { mode, magneticFieldB, areaA, angleDeg };
  const resetCamFnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (resetCameraSeq > 0) resetCamFnRef.current?.();
  }, [resetCameraSeq]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ctx = createLabSceneContext(container, {
      cameraPos: [0.4, 3.6, 7.6],
      target: [0, 1.35, 0],
      fov: 42,
    });
    const { scene, camera, renderer, controls, isSoftwareGl } = ctx;

    resetCamFnRef.current = () => {
      camera.position.set(0.4, 3.6, 7.6);
      controls.target.set(0, 1.35, 0);
      controls.update();
    };

    scene.add(createLabBench(renderer, 11, 6.2));

    // North & South Pole blocks framing uniform magnetic field along +X (from -X to +X)
    const poleMatN = new THREE.MeshStandardMaterial({ color: 0xc93434, roughness: 0.35, metalness: 0.45 });
    const poleMatS = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35, metalness: 0.45 });
    const poleGeo = new THREE.BoxGeometry(0.65, 2.5, 2.8);

    const northPole = new THREE.Mesh(poleGeo, poleMatN);
    northPole.position.set(-4.2, 1.35, 0);
    northPole.castShadow = true;
    scene.add(northPole);

    const southPole = new THREE.Mesh(poleGeo, poleMatS);
    southPole.position.set(4.2, 1.35, 0);
    southPole.castShadow = true;
    scene.add(southPole);

    // Uniform Magnetic Field Arrows (InstancedMesh up to 27 arrows in 3x3x3 grid)
    const maxArrows = 27;
    const shaftGeo = new THREE.CylinderGeometry(0.02, 0.02, 6.8, 8);
    shaftGeo.rotateZ(Math.PI / 2);
    const arrowMat = new THREE.MeshBasicMaterial({
      color: 0x50c8f0,
      transparent: true,
      opacity: 0.55,
    });
    const shaftsInstanced = new THREE.InstancedMesh(shaftGeo, arrowMat, maxArrows);
    shaftsInstanced.frustumCulled = false;
    scene.add(shaftsInstanced);

    const coneGeo = new THREE.ConeGeometry(0.085, 0.24, 10);
    coneGeo.rotateZ(-Math.PI / 2);
    const conesInstanced = new THREE.InstancedMesh(coneGeo, arrowMat, maxArrows);
    conesInstanced.frustumCulled = false;
    scene.add(conesInstanced);

    // Rotating / Resizable Rectangular Copper Coil Assembly at center (0, 1.35, 0)
    const coilPivot = new THREE.Group();
    coilPivot.position.set(0, 1.35, 0);
    scene.add(coilPivot);

    // Pedestal stand beneath coil axle
    const standMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.7 });
    const axleSupport = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 1.35, 16), standMat);
    axleSupport.position.set(0, 0.675, -1.25);
    scene.add(axleSupport);

    const axleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.5, 14), standMat);
    axleBar.rotation.x = Math.PI / 2;
    axleBar.position.set(0, 1.35, 0);
    scene.add(axleBar);

    // Rectangular loop made of 4 copper bars + corner joints so we can scale width/height dynamically
    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xd97736,
      roughness: 0.22,
      metalness: 0.92,
      emissive: 0x50c8f0,
      emissiveIntensity: 0.08,
    });

    const coilFrameGroup = new THREE.Group();
    coilPivot.add(coilFrameGroup);

    const barTop = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1, 14), copperMat);
    barTop.rotation.z = Math.PI / 2;
    const barBottom = barTop.clone();
    const barLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1, 14), copperMat);
    const barRight = barLeft.clone();

    // Translucent area plane inside the coil showing Φ piercing area
    const areaPlaneMat = new THREE.MeshBasicMaterial({
      color: 0x50c8f0,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const areaPlane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), areaPlaneMat);

    // Normal vector arrow perpendicular to coil plane (for clarity)
    const normalMat = new THREE.MeshBasicMaterial({ color: 0xffaa52 });
    const normalArrow = new THREE.Group();
    const normalShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.75, 10), normalMat);
    normalShaft.rotation.x = Math.PI / 2;
    normalShaft.position.z = 0.375;
    const normalHead = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 10), normalMat);
    normalHead.rotation.x = Math.PI / 2;
    normalHead.position.z = 0.78;
    normalArrow.add(normalShaft, normalHead);

    coilFrameGroup.add(barTop, barBottom, barLeft, barRight, areaPlane, normalArrow);

    // Slip rings on back axle
    const slipRingGeo = new THREE.TorusGeometry(0.14, 0.025, 10, 24);
    const slipRing1 = new THREE.Mesh(slipRingGeo, copperMat);
    slipRing1.position.set(0, 1.35, -0.95);
    const slipRing2 = slipRing1.clone();
    slipRing2.position.z = -1.1;
    scene.add(slipRing1, slipRing2);

    const _dummy = new THREE.Object3D();
    const scheduler = createAfterDrawScheduler(renderer);
    const clock = new THREE.Clock();

    let currentAngleRad = THREE.MathUtils.degToRad(stateRef.current.angleDeg);
    let currentAreaScale = 1.0;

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
      const elapsed = clock.getElapsedTime();
      const { magneticFieldB: B, areaA: A, angleDeg: deg } = stateRef.current;

      // Definition: θ is angle between COIL PLANE and B (+X axis).
      // In local coilFrameGroup, coil plane lies in X-Y plane when rotation.y = 0 (parallel to X-axis => θ = 0°).
      // Rotating around Y by θ radians angles the coil plane by θ relative to +X!
      // Wait: at θ = 90°, rotation.y = π/2 => coil plane lies in Y-Z plane (perpendicular to +X field lines => MAX flux!).
      const targetRad = THREE.MathUtils.degToRad(deg);
      currentAngleRad = THREE.MathUtils.damp(currentAngleRad, targetRad, 10, dt);
      coilPivot.rotation.y = currentAngleRad;

      // Area scaling visually mapped from A (0.01 .. 0.10 m^2)
      const targetScale = 0.8 + ((A - 0.01) / 0.09) * 1.1;
      currentAreaScale = THREE.MathUtils.damp(currentAreaScale, targetScale, 10, dt);
      const halfW = 0.85 * currentAreaScale;
      const halfH = 0.72 * currentAreaScale;

      barTop.scale.set(1, halfW * 2 + 0.11, 1);
      barTop.position.set(0, halfH, 0);
      barBottom.scale.set(1, halfW * 2 + 0.11, 1);
      barBottom.position.set(0, -halfH, 0);
      barLeft.scale.set(1, halfH * 2 + 0.11, 1);
      barLeft.position.set(-halfW, 0, 0);
      barRight.scale.set(1, halfH * 2 + 0.11, 1);
      barRight.position.set(halfW, 0, 0);
      areaPlane.scale.set(halfW * 2, halfH * 2, 1);

      // Update flux glow on coil plane based on |sin(θ)| * B
      const fluxFactor = Math.abs(Math.sin(currentAngleRad)) * (B / 2.0);
      areaPlaneMat.opacity = 0.06 + fluxFactor * 0.34;
      copperMat.emissiveIntensity = 0.05 + fluxFactor * 0.25;

      // Update uniform field arrows visibility/spacing based on B (0.1 to 2.0)
      const activeRows = B < 0.5 ? 2 : 3;
      const activeCols = B < 0.9 ? 2 : 3;
      let idx = 0;
      const drift = (elapsed * (0.6 + B * 0.8)) % 1.2;

      for (let iy = 0; iy < 3; iy++) {
        for (let iz = 0; iz < 3; iz++) {
          for (let ik = 0; ik < 3; ik++) {
            const visible = iy < activeRows && iz < activeCols && ik === 0;
            if (!visible) {
              _dummy.scale.setScalar(0.0001);
              _dummy.updateMatrix();
              shaftsInstanced.setMatrixAt(idx, _dummy.matrix);
              conesInstanced.setMatrixAt(idx, _dummy.matrix);
            } else {
              const yPos = activeRows === 2 ? (iy === 0 ? 0.75 : 1.95) : 0.45 + iy * 0.9;
              const zPos = activeCols === 2 ? (iz === 0 ? -0.65 : 0.65) : -0.9 + iz * 0.9;

              _dummy.position.set(0, yPos, zPos);
              _dummy.rotation.set(0, 0, 0);
              const thickness = 0.7 + (B / 2) * 0.85;
              _dummy.scale.set(1, thickness, thickness);
              _dummy.updateMatrix();
              shaftsInstanced.setMatrixAt(idx, _dummy.matrix);

              _dummy.position.set(-2.4 + drift * 3.8, yPos, zPos);
              _dummy.scale.setScalar(0.8 + (B / 2) * 0.6);
              _dummy.updateMatrix();
              conesInstanced.setMatrixAt(idx, _dummy.matrix);
            }
            idx++;
          }
        }
      }
      shaftsInstanced.instanceMatrix.needsUpdate = true;
      conesInstanced.instanceMatrix.needsUpdate = true;
      arrowMat.opacity = 0.28 + (B / 2) * 0.52;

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
      className="w-full h-full min-h-[360px] rounded-xl overflow-hidden bg-[#05070B]"
      aria-label="محاكاة ثلاثية الأبعاد لقانون فاراداي وتغير الفيض المغناطيسي"
    />
  );
}
