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
    const height = container.clientHeight || 560;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 1.35, 8.8);
    camera.lookAt(0, 0.28, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.22;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const envTex = attachStudioEnvironment(renderer, scene);

    // 3-Point Warm Gala Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xffe9c2, 0x10131d, 0.8);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe8ba, 2.6);
    keyLight.position.set(5.2, 8.8, 6.4);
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

    const rimLight = new THREE.DirectionalLight(new THREE.Color(accentRef.current), 2.1);
    rimLight.position.set(-5.8, 3.8, -5.2);
    scene.add(rimLight);

    const accentPoint = new THREE.PointLight(new THREE.Color(accentRef.current), 2.4, 18, 1.4);
    accentPoint.position.set(0, 1.8, 3.2);
    scene.add(accentPoint);

    // Curated Luxury PBR Materials
    const goldColor = new THREE.Color(accentRef.current);
    const brushedGoldMat = new THREE.MeshPhysicalMaterial({
      color: goldColor,
      metalness: 0.96,
      roughness: 0.18,
      clearcoat: 0.72,
      clearcoatRoughness: 0.14,
    });
    const satinChampagneMat = new THREE.MeshPhysicalMaterial({
      color: 0xf7e4a8,
      metalness: 0.9,
      roughness: 0.28,
      emissive: goldColor,
      emissiveIntensity: 0.16,
      clearcoat: 0.4,
    });
    const obsidianVelvetMat = new THREE.MeshPhysicalMaterial({
      color: 0x0e111a,
      metalness: 0.22,
      roughness: 0.42,
      clearcoat: 0.35,
      clearcoatRoughness: 0.38,
    });
    const darkMarbleMat = new THREE.MeshStandardMaterial({
      color: 0x161a26,
      metalness: 0.18,
      roughness: 0.68,
    });

    // Root Ceremonial Sculpture Group
    const monolithGroup = new THREE.Group();
    monolithGroup.position.set(0, -0.25, 0);
    scene.add(monolithGroup);

    // 1. Grounded Contact Shadow
    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(6.2, 6.2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -2.14;
    monolithGroup.add(shadowPlane);

    // 2. Stepped Circular Architectural Stage Pedestal (3 concentric tiers)
    const tier1Geo = new THREE.CylinderGeometry(2.38, 2.58, 0.2, 48);
    const tier1 = new THREE.Mesh(tier1Geo, darkMarbleMat);
    tier1.position.y = -2.02;
    tier1.receiveShadow = true;
    monolithGroup.add(tier1);

    const tier2Geo = new THREE.CylinderGeometry(1.96, 2.08, 0.12, 48);
    const tier2 = new THREE.Mesh(tier2Geo, obsidianVelvetMat);
    tier2.position.y = -1.86;
    tier2.receiveShadow = true;
    monolithGroup.add(tier2);

    const floorGoldRingGeo = new THREE.TorusGeometry(2.14, 0.022, 12, 96);
    const floorGoldRing = new THREE.Mesh(floorGoldRingGeo, brushedGoldMat);
    floorGoldRing.rotation.x = Math.PI / 2;
    floorGoldRing.position.y = -1.91;
    monolithGroup.add(floorGoldRing);

    // 3. Outer Engraved Ceremonial Astrolabe Crest (chamfered gold halo + 12 hour markers)
    const outerCrestGroup = new THREE.Group();
    outerCrestGroup.position.y = 0.65;
    monolithGroup.add(outerCrestGroup);

    const mainHaloGeo = new THREE.TorusGeometry(2.08, 0.055, 20, 96);
    const mainHalo = new THREE.Mesh(mainHaloGeo, brushedGoldMat);
    mainHalo.castShadow = true;
    outerCrestGroup.add(mainHalo);

    const fineOuterHaloGeo = new THREE.TorusGeometry(2.26, 0.015, 12, 96);
    const fineOuterHalo = new THREE.Mesh(fineOuterHaloGeo, satinChampagneMat);
    outerCrestGroup.add(fineOuterHalo);

    const tickGeo = new THREE.BoxGeometry(0.036, 0.16, 0.036);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const tick = new THREE.Mesh(tickGeo, i % 3 === 0 ? brushedGoldMat : satinChampagneMat);
      tick.position.set(Math.cos(a) * 2.17, Math.sin(a) * 2.17, 0);
      tick.rotation.z = a - Math.PI / 2;
      outerCrestGroup.add(tick);
    }

    // 4. Counter-Rotating Inner Meridian Gimbal Rings
    const gimbal1Geo = new THREE.TorusGeometry(1.66, 0.024, 16, 84);
    const gimbal1 = new THREE.Mesh(gimbal1Geo, satinChampagneMat);
    gimbal1.position.y = 0.65;
    monolithGroup.add(gimbal1);

    const gimbal2Geo = new THREE.TorusGeometry(1.42, 0.018, 14, 72);
    const gimbal2 = new THREE.Mesh(gimbal2Geo, brushedGoldMat);
    gimbal2.position.y = 0.65;
    gimbal2.rotation.x = Math.PI / 2.6;
    monolithGroup.add(gimbal2);

    // 5. Sculpted 3D Architectural Graduation Mortarboard & Flowing Gold Tassel (Hero Focal Centerpiece)
    const capGroup = new THREE.Group();
    capGroup.position.y = 0.65;
    capGroup.rotation.z = -0.14;
    capGroup.rotation.x = 0.22;
    monolithGroup.add(capGroup);

    // Curved Obsidian Skullcap
    const skullGeo = new THREE.CylinderGeometry(0.62, 0.72, 0.44, 32, 1, false);
    const skullMesh = new THREE.Mesh(skullGeo, obsidianVelvetMat);
    skullMesh.position.y = -0.16;
    skullMesh.castShadow = true;
    capGroup.add(skullMesh);

    // Brushed Gold Hatband Collar
    const bandGeo = new THREE.TorusGeometry(0.68, 0.028, 12, 48);
    const bandMesh = new THREE.Mesh(bandGeo, brushedGoldMat);
    bandMesh.rotation.x = Math.PI / 2;
    bandMesh.position.y = -0.34;
    capGroup.add(bandMesh);

    // Chamfered Square Mortarboard Diamond (Beveled Extrude)
    const boardShape = new THREE.Shape();
    const bs = 0.96;
    boardShape.moveTo(-bs, -bs);
    boardShape.lineTo(bs, -bs);
    boardShape.lineTo(bs, bs);
    boardShape.lineTo(-bs, bs);
    boardShape.closePath();

    const boardGeo = new THREE.ExtrudeGeometry(boardShape, {
      depth: 0.065,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.024,
      bevelSegments: 3,
    });
    boardGeo.center();
    const boardMesh = new THREE.Mesh(boardGeo, obsidianVelvetMat);
    boardMesh.rotation.x = Math.PI / 2;
    boardMesh.rotation.z = Math.PI / 4;
    boardMesh.position.y = 0.14;
    boardMesh.castShadow = true;
    capGroup.add(boardMesh);

    // Brushed Gold Mortarboard Edge Trim Frame
    const edgeFrameShape = new THREE.Shape();
    const bo = 1.01;
    const bi = 0.96;
    edgeFrameShape.moveTo(-bo, -bo);
    edgeFrameShape.lineTo(bo, -bo);
    edgeFrameShape.lineTo(bo, bo);
    edgeFrameShape.lineTo(-bo, bo);
    edgeFrameShape.closePath();
    const edgeHole = new THREE.Path();
    edgeHole.moveTo(-bi, -bi);
    edgeHole.lineTo(bi, -bi);
    edgeHole.lineTo(bi, bi);
    edgeHole.lineTo(-bi, bi);
    edgeHole.closePath();
    edgeFrameShape.holes.push(edgeHole);

    const edgeTrimGeo = new THREE.ExtrudeGeometry(edgeFrameShape, {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    edgeTrimGeo.center();
    const edgeTrimMesh = new THREE.Mesh(edgeTrimGeo, brushedGoldMat);
    edgeTrimMesh.rotation.x = Math.PI / 2;
    edgeTrimMesh.rotation.z = Math.PI / 4;
    edgeTrimMesh.position.y = 0.14;
    capGroup.add(edgeTrimMesh);

    // Center Gold Crown Button
    const buttonGeo = new THREE.CylinderGeometry(0.085, 0.1, 0.06, 20);
    const buttonMesh = new THREE.Mesh(buttonGeo, brushedGoldMat);
    buttonMesh.position.y = 0.21;
    capGroup.add(buttonMesh);

    // Braided Gold Tassel Cord & Sculpted Tassel Drop
    const tasselCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.22, 0),
      new THREE.Vector3(0.46, 0.23, 0.18),
      new THREE.Vector3(0.95, 0.18, 0.36),
      new THREE.Vector3(1.12, -0.14, 0.42),
      new THREE.Vector3(1.15, -0.58, 0.44),
    ]);
    const tasselCordGeo = new THREE.TubeGeometry(tasselCurve, 32, 0.022, 10, false);
    const tasselCord = new THREE.Mesh(tasselCordGeo, brushedGoldMat);
    capGroup.add(tasselCord);

    const tasselDropGeo = new THREE.ConeGeometry(0.095, 0.34, 16);
    const tasselDrop = new THREE.Mesh(tasselDropGeo, satinChampagneMat);
    tasselDrop.position.set(1.15, -0.74, 0.44);
    capGroup.add(tasselDrop);

    // 6. Twin Sweeping Volumetric Golden Auditorium Light Cones
    const beamGeo = new THREE.ConeGeometry(2.8, 7.6, 32, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: goldColor,
      transparent: true,
      opacity: 0.042,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const beamLeft = new THREE.Mesh(beamGeo, beamMat);
    beamLeft.position.set(-1.3, 1.4, -1.2);
    beamLeft.rotation.z = -0.24;
    monolithGroup.add(beamLeft);

    const beamRight = new THREE.Mesh(beamGeo, beamMat);
    beamRight.position.set(1.3, 1.4, -1.2);
    beamRight.rotation.z = 0.24;
    monolithGroup.add(beamRight);

    // 7. Instanced Champagne Gold Dust Motes (130 particles)
    const particleCount = 130;
    const particleGeo = new THREE.OctahedronGeometry(0.028, 0);
    const particleMat = new THREE.MeshStandardMaterial({
      color: 0xfaf0ca,
      emissive: goldColor,
      emissiveIntensity: 0.65,
      metalness: 0.85,
      roughness: 0.18,
    });
    const particles = new THREE.InstancedMesh(particleGeo, particleMat, particleCount);
    particles.frustumCulled = false;
    scene.add(particles);

    const pData = Array.from({ length: particleCount }, () => ({
      angle: Math.random() * Math.PI * 2,
      radius: 1.5 + Math.random() * 4.6,
      y: -2.2 + Math.random() * 5.6,
      speed: 0.09 + Math.random() * 0.22,
      bobOffset: Math.random() * Math.PI * 2,
      scale: 0.45 + Math.random() * 1.15,
    }));

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Smooth Pointer Parallax State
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
      const h = container.clientHeight || 560;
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

      smoothMouseX = THREE.MathUtils.damp(smoothMouseX, targetMouseX, 3.6, dt);
      smoothMouseY = THREE.MathUtils.damp(smoothMouseY, targetMouseY, 3.6, dt);

      const liveAccent = new THREE.Color(accentRef.current);
      brushedGoldMat.color.lerp(liveAccent, 0.08);
      rimLight.color.lerp(liveAccent, 0.08);
      beamMat.color.lerp(liveAccent, 0.08);
      accentPoint.color.lerp(liveAccent, 0.08);

      // Ceremonial kinematics
      outerCrestGroup.rotation.y = t * 0.18 + smoothMouseX * 0.28;
      outerCrestGroup.rotation.x = Math.sin(t * 0.4) * 0.07 + smoothMouseY * 0.14;

      gimbal1.rotation.y = -t * 0.34;
      gimbal1.rotation.x = Math.sin(t * 0.5) * 0.32 + 0.45;

      gimbal2.rotation.z = t * 0.28;
      gimbal2.rotation.y = t * 0.22;

      // Floating graduation mortarboard gentle poise
      capGroup.rotation.y = t * 0.38 + smoothMouseX * 0.35;
      capGroup.position.y = 0.65 + Math.sin(t * 1.35) * 0.11;
      capGroup.rotation.z = -0.14 + Math.sin(t * 0.9) * 0.04;

      beamLeft.rotation.z = -0.24 + Math.sin(t * 0.42) * 0.07;
      beamRight.rotation.z = 0.24 - Math.sin(t * 0.42 + 0.7) * 0.07;

      camera.position.x = THREE.MathUtils.damp(camera.position.x, smoothMouseX * 0.78, 3, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, 1.35 - smoothMouseY * 0.42, 3, dt);
      camera.lookAt(0, 0.28, 0);

      for (let i = 0; i < particleCount; i++) {
        const p = pData[i];
        const a = p.angle + t * p.speed;
        _dummy.position.set(
          Math.cos(a) * p.radius,
          p.y + Math.sin(t * 0.85 + p.bobOffset) * 0.35,
          Math.sin(a) * p.radius
        );
        _dummy.rotation.set(t * 0.5 + i, t * 0.35 + i, 0);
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
      tier1Geo.dispose();
      tier2Geo.dispose();
      floorGoldRingGeo.dispose();
      mainHaloGeo.dispose();
      fineOuterHaloGeo.dispose();
      tickGeo.dispose();
      gimbal1Geo.dispose();
      gimbal2Geo.dispose();
      skullGeo.dispose();
      bandGeo.dispose();
      boardGeo.dispose();
      edgeTrimGeo.dispose();
      buttonGeo.dispose();
      tasselCordGeo.dispose();
      tasselDropGeo.dispose();
      beamGeo.dispose();
      particleGeo.dispose();

      brushedGoldMat.dispose();
      satinChampagneMat.dispose();
      obsidianVelvetMat.dispose();
      darkMarbleMat.dispose();
      beamMat.dispose();
      particleMat.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className={`relative w-full h-full min-h-[420px] overflow-hidden ${className}`}
      aria-label="12/DEC 3D Ceremonial Graduation Mortarboard & Crest"
    />
  );
};
