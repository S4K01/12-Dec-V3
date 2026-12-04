import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { StageMode } from '../../types';
import { attachStudioEnvironment, detectSoftwareGl, scheduleSoftwareFrame } from './threeUtils';

interface ProjectorStage3DProps {
  mode: StageMode;
  particlesEnabled: boolean;
  burstSeq: number;
  accentHex?: string;
}

const _dummy = new THREE.Object3D();

export const ProjectorStage3D: React.FC<ProjectorStage3DProps> = ({
  mode,
  particlesEnabled,
  burstSeq,
  accentHex = '#D4AF37',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef(mode);
  const particlesRef = useRef(particlesEnabled);
  const accentRef = useRef(accentHex);
  const triggerBurstFnRef = useRef<(() => void) | null>(null);

  modeRef.current = mode;
  particlesRef.current = particlesEnabled;
  accentRef.current = accentHex;

  useEffect(() => {
    if (burstSeq > 0) {
      triggerBurstFnRef.current?.();
    }
  }, [burstSeq]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05070c, 0.032);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 10.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const envTex = attachStudioEnvironment(renderer, scene);

    const hemi = new THREE.HemisphereLight(0xdbe8ff, 0x18130c, 0.7);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xffe9be, 2.0);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);

    const goldColor = new THREE.Color(accentRef.current);

    // Sweeping Auditorium Volumetric Spotlight Cones
    const beamGeo = new THREE.ConeGeometry(3.8, 16, 32, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: goldColor,
      transparent: true,
      opacity: 0.055,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const beamLeft = new THREE.Mesh(beamGeo, beamMat);
    beamLeft.position.set(-5.8, 4.2, -3.5);
    beamLeft.rotation.z = -0.36;
    scene.add(beamLeft);

    const beamRight = new THREE.Mesh(beamGeo, beamMat);
    beamRight.position.set(5.8, 4.2, -3.5);
    beamRight.rotation.z = 0.36;
    scene.add(beamRight);

    // Ceremonial Backdrop Orbital Rings (subtle behind standby/countdown)
    const backdropRings = new THREE.Group();
    backdropRings.position.set(0, 0.1, -3.8);
    const ringMat = new THREE.MeshPhysicalMaterial({
      color: goldColor,
      metalness: 0.92,
      roughness: 0.24,
      transparent: true,
      opacity: 0.38,
    });
    const r1Geo = new THREE.TorusGeometry(3.8, 0.025, 12, 84);
    const r2Geo = new THREE.TorusGeometry(4.6, 0.018, 12, 96);
    const ring1 = new THREE.Mesh(r1Geo, ringMat);
    const ring2 = new THREE.Mesh(r2Geo, ringMat);
    backdropRings.add(ring1, ring2);
    scene.add(backdropRings);

    // Ambient Golden Bokeh Dust (InstancedMesh)
    const dustCount = 140;
    const dustGeo = new THREE.OctahedronGeometry(0.055, 0);
    const dustMat = new THREE.MeshStandardMaterial({
      color: 0xfaf0ca,
      emissive: goldColor,
      emissiveIntensity: 0.65,
      metalness: 0.85,
      roughness: 0.2,
    });
    const dustInst = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
    dustInst.frustumCulled = false;
    scene.add(dustInst);

    const dustSeeds = Array.from({ length: dustCount }, () => ({
      x: (Math.random() - 0.5) * 22,
      y: (Math.random() - 0.5) * 13,
      z: -6 + Math.random() * 8,
      vy: 0.18 + Math.random() * 0.36,
      phase: Math.random() * Math.PI * 2,
      scale: 0.4 + Math.random() * 1.1,
    }));

    // On-Demand 3D Celebration Gold Confetti & Starburst Physics Pool
    const confettiCount = 160;
    const confettiGeo = new THREE.BoxGeometry(0.18, 0.09, 0.02);
    const confettiMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4df96,
      metalness: 0.9,
      roughness: 0.18,
      clearcoat: 0.8,
    });
    const confettiInst = new THREE.InstancedMesh(confettiGeo, confettiMat, confettiCount);
    confettiInst.frustumCulled = false;
    confettiInst.visible = false;
    scene.add(confettiInst);

    const confettiColors = [0xd4af37, 0xfaf0ca, 0xf59e0b, 0xffffff, 0x38bdf8];
    const tmpColor = new THREE.Color();
    for (let i = 0; i < confettiCount; i++) {
      tmpColor.setHex(confettiColors[i % confettiColors.length]);
      confettiInst.setColorAt(i, tmpColor);
    }
    if (confettiInst.instanceColor) confettiInst.instanceColor.needsUpdate = true;

    interface ConfettiPiece {
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
      rx: number;
      ry: number;
      vrx: number;
      vry: number;
      life: number;
    }

    const confettiPool: ConfettiPiece[] = Array.from({ length: confettiCount }, () => ({
      x: 0,
      y: -50,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      vrx: 0,
      vry: 0,
      life: 0,
    }));

    let burstActive = false;
    triggerBurstFnRef.current = () => {
      burstActive = true;
      confettiInst.visible = true;
      for (let i = 0; i < confettiCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 3.2 + Math.random() * 7.5;
        const p = confettiPool[i];
        p.x = (Math.random() - 0.5) * 1.2;
        p.y = -1.6 + (Math.random() - 0.5) * 0.8;
        p.z = 1.5 + (Math.random() - 0.5) * 1.2;
        p.vx = Math.cos(angle) * speed * (0.6 + Math.random() * 0.6);
        p.vy = 4.5 + Math.random() * 6.2;
        p.vz = Math.sin(angle) * speed * 0.55;
        p.rx = Math.random() * Math.PI;
        p.ry = Math.random() * Math.PI;
        p.vrx = (Math.random() - 0.5) * 9;
        p.vry = (Math.random() - 0.5) * 9;
        p.life = 4.2 + Math.random() * 1.8;
      }
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();
    let frameId = 0;
    let timerId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.getElapsedTime();

      const liveAccent = new THREE.Color(accentRef.current);
      beamMat.color.lerp(liveAccent, 0.08);
      ringMat.color.lerp(liveAccent, 0.08);

      // Gently sweep auditorium spotlights
      beamLeft.rotation.z = -0.36 + Math.sin(t * 0.45) * 0.14;
      beamRight.rotation.z = 0.36 - Math.sin(t * 0.45 + 0.6) * 0.14;

      const showRings = modeRef.current === 'standby' || modeRef.current === 'countdown' || modeRef.current === 'paused';
      backdropRings.visible = showRings;
      if (showRings) {
        ring1.rotation.z = t * 0.16;
        ring1.rotation.x = Math.sin(t * 0.35) * 0.25;
        ring2.rotation.z = -t * 0.12;
        ring2.rotation.y = Math.cos(t * 0.3) * 0.22;
      }

      dustInst.visible = particlesRef.current;
      if (particlesRef.current) {
        for (let i = 0; i < dustCount; i++) {
          const d = dustSeeds[i];
          d.y += d.vy * dt;
          if (d.y > 7) d.y = -7;
          _dummy.position.set(d.x + Math.sin(t * 0.5 + d.phase) * 0.35, d.y, d.z);
          _dummy.rotation.set(t + d.phase, t * 0.6, 0);
          _dummy.scale.setScalar(d.scale);
          _dummy.updateMatrix();
          dustInst.setMatrixAt(i, _dummy.matrix);
        }
        dustInst.instanceMatrix.needsUpdate = true;
      }

      if (burstActive) {
        let aliveCount = 0;
        for (let i = 0; i < confettiCount; i++) {
          const p = confettiPool[i];
          if (p.life > 0) {
            aliveCount++;
            p.life -= dt;
            p.vy -= 5.8 * dt;
            p.vx *= 0.992;
            p.vz *= 0.992;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.z += p.vz * dt;
            p.rx += p.vrx * dt;
            p.ry += p.vry * dt;
            const s = Math.min(1, p.life * 0.8);
            _dummy.position.set(p.x, p.y, p.z);
            _dummy.rotation.set(p.rx, p.ry, 0);
            _dummy.scale.setScalar(Math.max(0.001, s));
          } else {
            _dummy.position.set(0, -100, 0);
            _dummy.scale.setScalar(0.001);
          }
          _dummy.updateMatrix();
          confettiInst.setMatrixAt(i, _dummy.matrix);
        }
        confettiInst.instanceMatrix.needsUpdate = true;
        if (aliveCount === 0) {
          burstActive = false;
          confettiInst.visible = false;
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        scheduleSoftwareFrame(renderer, tick, (id) => {
          timerId = id;
        });
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(timerId);
      window.removeEventListener('resize', onResize);
      beamGeo.dispose();
      beamMat.dispose();
      r1Geo.dispose();
      r2Geo.dispose();
      ringMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      confettiGeo.dispose();
      confettiMat.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    />
  );
};
