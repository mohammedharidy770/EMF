import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  createAfterDrawScheduler,
  createBarMagnetGroup,
  createLabSceneContext,
} from '../../three/studioSetup';

export default function HeroMagnetScene() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const ctx = createLabSceneContext(container, {
      cameraPos: [3.6, 2.5, 6.2],
      target: [0, 0.4, 0],
      fov: 40,
      enableShadows: false,
    });
    const { scene, camera, renderer, controls, isSoftwareGl } = ctx;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.autoRotate = !isSoftwareGl;
    controls.autoRotateSpeed = 0.6;

    // Helical copper coil group centered at x = 0.8
    const coilGroup = new THREE.Group();
    coilGroup.position.set(0.8, 0.4, 0);

    class HelixCurve extends THREE.Curve<THREE.Vector3> {
      constructor() {
        super();
      }
      getPoint(t: number, optionalTarget = new THREE.Vector3()): THREE.Vector3 {
        const turns = 12;
        const length = 2.6;
        const radius = 0.85;
        const angle = t * Math.PI * 2 * turns;
        const x = (t - 0.5) * length;
        const y = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        return optionalTarget.set(x, y, z);
      }
    }

    const helixGeo = new THREE.TubeGeometry(new HelixCurve(), 240, 0.055, 10, false);
    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xd97736,
      roughness: 0.24,
      metalness: 0.92,
      emissive: 0x000000,
    });
    const coilMesh = new THREE.Mesh(helixGeo, copperMat);
    coilGroup.add(coilMesh);

    // Translucent acrylic support rings
    const ringGeo = new THREE.TorusGeometry(0.92, 0.035, 12, 48);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.3,
      metalness: 0.6,
    });
    const ringL = new THREE.Mesh(ringGeo, ringMat);
    ringL.rotation.y = Math.PI / 2;
    ringL.position.x = -1.35;
    coilGroup.add(ringL);

    const ringR = ringL.clone();
    ringR.position.x = 1.35;
    coilGroup.add(ringR);

    scene.add(coilGroup);

    // Bar magnet oscillating gently into and out of the coil
    const magnet = createBarMagnetGroup(renderer, 2.2, 0.54, 0.5);
    magnet.position.set(-2.2, 0.4, 0);
    scene.add(magnet);

    // Magnetic field lines attached to magnet
    const fieldLinesGroup = new THREE.Group();
    const fieldMat = new THREE.MeshBasicMaterial({
      color: 0x50c8f0,
      transparent: true,
      opacity: 0.42,
    });
    const angles = [0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, (4 * Math.PI) / 3, (5 * Math.PI) / 3];
    angles.forEach((phi) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.1, Math.cos(phi) * 0.18, Math.sin(phi) * 0.18),
        new THREE.Vector3(2.1, Math.cos(phi) * 0.72, Math.sin(phi) * 0.72),
        new THREE.Vector3(0, Math.cos(phi) * 1.15, Math.sin(phi) * 1.15),
        new THREE.Vector3(-2.1, Math.cos(phi) * 0.72, Math.sin(phi) * 0.72),
        new THREE.Vector3(-1.1, Math.cos(phi) * 0.18, Math.sin(phi) * 0.18),
      ]);
      const lineGeo = new THREE.TubeGeometry(curve, 36, 0.014, 6, false);
      fieldLinesGroup.add(new THREE.Mesh(lineGeo, fieldMat));
    });
    magnet.add(fieldLinesGroup);

    // Subtle flux pulse ring inside coil
    const glowRingGeo = new THREE.TorusGeometry(0.74, 0.025, 10, 48);
    const glowRingMat = new THREE.MeshBasicMaterial({
      color: 0x50c8f0,
      transparent: true,
      opacity: 0.25,
    });
    const glowRing = new THREE.Mesh(glowRingGeo, glowRingMat);
    glowRing.rotation.y = Math.PI / 2;
    coilGroup.add(glowRing);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 240);
      const h = Math.max(container.clientHeight, 220);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const scheduler = createAfterDrawScheduler(renderer);
    const clock = new THREE.Clock();

    const tick = () => {
      const elapsed = clock.getElapsedTime();
      // Smooth harmonic oscillation of the magnet
      const xPos = -1.35 + Math.sin(elapsed * 1.35) * 1.45;
      const vel = Math.cos(elapsed * 1.35) * 1.35 * 1.45;
      magnet.position.x = xPos;

      const intensity = Math.min(1, Math.abs(vel) * 0.6);
      copperMat.emissive.setHex(vel > 0 ? 0x50c8f0 : 0xffaa52);
      copperMat.emissiveIntensity = intensity * 0.28;
      glowRingMat.opacity = 0.12 + intensity * 0.55;
      glowRing.scale.setScalar(0.95 + intensity * 0.12);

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
      className="w-full h-full min-h-[280px] rounded-2xl overflow-hidden bg-[#05070B]"
      aria-label="محاكاة ثلاثية الأبعاد لحركة مغناطيس داخل ملف نحاسي"
    />
  );
}
