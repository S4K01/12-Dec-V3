import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  attachStudioEnvironment,
  createContactShadowTexture,
  detectSoftwareGl,
  scheduleSoftwareFrame,
} from './threeUtils';

interface HeroMonolith3DProps {
  accentHex?: string;
  canvasHex?: string;
  className?: string;
}

const _dummy = new THREE.Object3D();

export const HeroMonolith3D: React.FC<HeroMonolith3DProps> = ({
  accentHex = '#D4AF37',
  canvasHex = '#07080C',
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const accentRef = useRef(accentHex);
  const canvasRef = useRef(canvasHex);
  accentRef.current = accentHex;
  canvasRef.current = canvasHex;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 640;
    const height = container.clientHeight || 520;

    const scene = new THREE.Scene();
    const bgColor = new THREE.Color(canvasRef.current);
    scene.fog = new THREE.FogExp2(bgColor.getHex(), 0.042);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(0, 1.35, 8.6);
    camera.lookAt(0, 0.35, 0);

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
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const envTex = attachStudioEnvironment(renderer, scene);

    // 3-Point Warm/Cool Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xc8dcff, 0x1b1610, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe7b8, 2.3);
    keyLight.position.set(5.5, 8.5, 6.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(new THREE.Color(accentRef.current), 1.65);
    rimLight.position.set(-5.5, 3.2, -5.0);
    scene.add(rimLight);

    const accentPoint = new THREE.PointLight(new THREE.Color(accentRef.current), 1.8, 16, 1.5);
    accentPoint.position.set(0, 1.2, 2.8);
    scene.add(accentPoint);

    // Shared PBR Materials (distinct roughness & metalness contrast)
    const goldColor = new THREE.Color(accentRef.current);
    const brushedGoldMat = new THREE.MeshPhysicalMaterial({
      color: goldColor,
      metalness: 0.94,
      roughness: 0.2,
      clearcoat: 0.65,
      clearcoatRoughness: 0.16,
    });
    const darkObsidianMat = new THREE.MeshStandardMaterial({
      color: 0x111520,
      metalness: 0.28,
      roughness: 0.62,
    });
    const matteStoneMat = new THREE.MeshStandardMaterial({
      color: 0x1b202d,
      metalness: 0.15,
      roughness: 0.82,
    });
    const satinChampagneMat = new THREE.MeshStandardMaterial({
      color: 0xf4df96,
      metalness: 0.88,
      roughness: 0.34,
      emissive: goldColor,
      emissiveIntensity: 0.14,
    });

    // Composite 9-Part Procedural 12/DEC Ceremony Monolith Crest (grounded at y = -2.2)
    const monolithGroup = new THREE.Group();
    monolithGroup.position.set(0, -0.35, 0);
    scene.add(monolithGroup);

    // Part 1: Soft Contact Shadow Plane beneath plinth
    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(5.6, 5.6);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -2.18;
    monolithGroup.add(shadowPlane);

    // Part 2: Stepped Architectural Octagonal Plinth (lower tier)
    const basePlinthGeo = new THREE.CylinderGeometry(2.05, 2.35, 0.26, 8);
    const basePlinth = new THREE.Mesh(basePlinthGeo, matteStoneMat);
    basePlinth.position.y = -2.02;
    basePlinth.receiveShadow = true;
    monolithGroup.add(basePlinth);

    // Part 3: Upper Plinth Gold Trim Ring
    const trimPlinthGeo = new THREE.CylinderGeometry(1.76, 1.88, 0.14, 8);
    const trimPlinth = new THREE.Mesh(trimPlinthGeo, brushedGoldMat);
    trimPlinth.position.y = -1.82;
    trimPlinth.castShadow = true;
    monolithGroup.add(trimPlinth);

    // Part 4: Extruded Chamfered Octagonal Ceremonial Crest Ring
    const outerShape = new THREE.Shape();
    const sides = 8;
    const outerR = 2.05;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + Math.PI / 8;
      const x = Math.cos(a) * outerR;
      const y = Math.sin(a) * outerR;
      if (i === 0) outerShape.moveTo(x, y);
      else outerShape.lineTo(x, y);
    }
    outerShape.closePath();

    const holePath = new THREE.Path();
    const innerR = 1.72;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + Math.PI / 8;
      const x = Math.cos(a) * innerR;
      const y = Math.sin(a) * innerR;
      if (i === 0) holePath.moveTo(x, y);
      else holePath.lineTo(x, y);
    }
    holePath.closePath();
    outerShape.holes.push(holePath);

    const crestGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.04,
      bevelSegments: 2,
    });
    crestGeo.center();
    const crestRing = new THREE.Mesh(crestGeo, brushedGoldMat);
    crestRing.position.y = 0.65;
    crestRing.castShadow = true;
    monolithGroup.add(crestRing);

    // Part 5: Counter-Rotating Inner Gimbal Meridian Ring
    const gimbal1Geo = new THREE.TorusGeometry(1.48, 0.036, 16, 72);
    const gimbal1 = new THREE.Mesh(gimbal1Geo, satinChampagneMat);
    gimbal1.position.y = 0.65;
    monolithGroup.add(gimbal1);

    // Part 6: Orthogonal Accent Orbital Ring
    const gimbal2Geo = new THREE.TorusGeometry(1.22, 0.025, 14, 64);
    const gimbal2 = new THREE.Mesh(gimbal2Geo, brushedGoldMat);
    gimbal2.position.y = 0.65;
    gimbal2.rotation.x = Math.PI / 3;
    monolithGroup.add(gimbal2);

    // Part 7: Sculpted Central Obsidian Monolith Spire
    const spireGeo = new THREE.OctahedronGeometry(0.86, 0);
    spireGeo.scale(0.76, 1.38, 0.76);
    const spireMesh = new THREE.Mesh(spireGeo, darkObsidianMat);
    spireMesh.position.y = 0.65;
    spireMesh.castShadow = true;
    monolithGroup.add(spireMesh);

    // Part 8: Engraved Gold Waist Collar + Crown Cap around the Monolith Spire
    const collarGeo = new THREE.TorusGeometry(0.68, 0.035, 12, 8);
    const collarMesh = new THREE.Mesh(collarGeo, brushedGoldMat);
    collarMesh.rotation.x = Math.PI / 2;
    collarMesh.position.y = 0.65;
    monolithGroup.add(collarMesh);

    const pylonGroup = new THREE.Group();
    pylonGroup.position.y = 0.65;
    const pylonGeo = new THREE.BoxGeometry(0.11, 0.44, 0.11);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const pylon = new THREE.Mesh(pylonGeo, satinChampagneMat);
      pylon.position.set(Math.cos(a) * 2.42, 0, Math.sin(a) * 2.42);
      pylonGroup.add(pylon);
    }
    monolithGroup.add(pylonGroup);

    // Part 9: Instanced Champagne Gold Dust Motes (110 particles)
    const particleCount = 110;
    const particleGeo = new THREE.OctahedronGeometry(0.032, 0);
    const particleMat = new THREE.MeshStandardMaterial({
      color: 0xf7e3a1,
      emissive: goldColor,
      emissiveIntensity: 0.45,
      metalness: 0.8,
      roughness: 0.2,
    });
    const particles = new THREE.InstancedMesh(particleGeo, particleMat, particleCount);
    particles.frustumCulled = false;
    scene.add(particles);

    const pData = Array.from({ length: particleCount }, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: 1.8 + Math.random() * 4.4,
      y: -2.0 + Math.random() * 5.2,
      speed: 0.12 + Math.random() * 0.25,
      bobOffset: Math.random() * Math.PI * 2,
      scale: 0.55 + Math.random() * 1.05,
    }));

    // Subtle Volumetric Stage Light Beam Cone
    const beamGeo = new THREE.ConeGeometry(2.6, 6.2, 32, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: goldColor,
      transparent: true,
      opacity: 0.048,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.position.y = 1.0;
    monolithGroup.add(beamMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pointer Parallax State
    let targetMouseX = 0;
    let targetMouseY = 0;
    let smoothMouseX = 0;
    let smoothMouseY = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      targetMouseX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      targetMouseY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const clock = new THREE.Clock();
    let frameId = 0;
    let timerId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const t = clock.getElapsedTime();

      smoothMouseX = THREE.MathUtils.damp(smoothMouseX, targetMouseX, 3.8, dt);
      smoothMouseY = THREE.MathUtils.damp(smoothMouseY, targetMouseY, 3.8, dt);

      // Update live palette accent dynamically
      const liveAccent = new THREE.Color(accentRef.current);
      brushedGoldMat.color.lerp(liveAccent, 0.08);
      rimLight.color.lerp(liveAccent, 0.08);
      beamMat.color.lerp(liveAccent, 0.08);

      // Architectural kinematics
      crestRing.rotation.y = t * 0.24 + smoothMouseX * 0.35;
      crestRing.rotation.x = Math.sin(t * 0.45) * 0.09 + smoothMouseY * 0.16;

      gimbal1.rotation.y = -t * 0.42;
      gimbal1.rotation.x = Math.sin(t * 0.55) * 0.35 + 0.4;

      gimbal2.rotation.z = t * 0.36;
      gimbal2.rotation.y = t * 0.28;

      spireMesh.rotation.y = -t * 0.32;
      spireMesh.position.y = 0.65 + Math.sin(t * 1.4) * 0.09;
      collarMesh.position.y = spireMesh.position.y;
      collarMesh.rotation.z = t * 0.5;

      pylonGroup.rotation.y = -t * 0.16;

      camera.position.x = THREE.MathUtils.damp(camera.position.x, smoothMouseX * 0.85, 3, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 1.35 - smoothMouseY * 0.45, 3, dt);
      camera.lookAt(0, 0.25, 0);

      for (let i = 0; i < particleCount; i++) {
        const p = pData[i];
        const a = p.angle + t * p.speed;
        _dummy.position.set(
          Math.cos(a) * p.radius,
          p.y + Math.sin(t * 0.9 + p.bobOffset) * 0.32,
          Math.sin(a) * p.radius
        );
        _dummy.rotation.set(t * 0.6 + i, t * 0.4 + i, 0);
        _dummy.scale.setScalar(p.scale);
        _dummy.updateMatrix();
        particles.setMatrixAt(i, _dummy.matrix);
      }
      particles.instanceMatrix.needsUpdate = true;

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
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      basePlinthGeo.dispose();
      trimPlinthGeo.dispose();
      crestGeo.dispose();
      gimbal1Geo.dispose();
      gimbal2Geo.dispose();
      spireGeo.dispose();
      collarGeo.dispose();
      pylonGeo.dispose();
      particleGeo.dispose();
      beamGeo.dispose();

      brushedGoldMat.dispose();
      darkObsidianMat.dispose();
      matteStoneMat.dispose();
      satinChampagneMat.dispose();
      particleMat.dispose();
      beamMat.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className={`relative w-full h-full min-h-[380px] overflow-hidden ${className}`}
      aria-label="12/DEC 3D Ceremony Monolith Stage"
    />
  );
};
