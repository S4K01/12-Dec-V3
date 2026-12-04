import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { Graduate, Lang } from '../../types';
import {
  attachStudioEnvironment,
  createGraduateCardTexture,
  detectSoftwareGl,
  scheduleSoftwareFrame,
} from './threeUtils';

interface Spiral3DCanvasProps {
  graduates: Graduate[];
  activeIndex: number;
  onSelectIndex: (idx: number) => void;
  lang: Lang;
  isRtl: boolean;
  accentHex?: string;
  bgHex?: string;
}

const _dummy = new THREE.Object3D();
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();

export const Spiral3DCanvas: React.FC<Spiral3DCanvasProps> = ({
  graduates,
  activeIndex,
  onSelectIndex,
  lang,
  isRtl,
  accentHex = '#D4AF37',
  bgHex = '#0B0E17',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const activeIndexRef = useRef(activeIndex);
  const onSelectRef = useRef(onSelectIndex);
  const isRtlRef = useRef(isRtl);
  const accentRef = useRef(accentHex);

  activeIndexRef.current = activeIndex;
  onSelectRef.current = onSelectIndex;
  isRtlRef.current = isRtl;
  accentRef.current = accentHex;

  // Limit active spiral meshes cleanly to up to 36 entries around the roster for 60FPS crispness
  const visibleGraduates = graduates.slice(0, 48);
  const rosterKey = visibleGraduates.map((g) => `${g.id}:${g.photo_url}:${g.full_name_en}`).join('|') + `|${lang}|${bgHex}`;

  useEffect(() => {
    const container = mountRef.current;
    if (!container || visibleGraduates.length === 0) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 720;
    const height = container.clientHeight || 580;

    const scene = new THREE.Scene();
    const bgColor = new THREE.Color(bgHex);
    scene.background = bgColor;
    scene.fog = new THREE.FogExp2(bgColor.getHex(), 0.055);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.set(0, 0.2, 8.8);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const envTex = attachStudioEnvironment(renderer, scene);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Studio Lighting
    const hemi = new THREE.HemisphereLight(0xd9e8ff, 0x16120c, 0.9);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff0cc, 1.9);
    keyLight.position.set(4, 6, 8);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(new THREE.Color(accentRef.current), 1.4);
    rimLight.position.set(-5, -2, -5);
    scene.add(rimLight);

    // Helix Constants
    const RADIUS = 3.6;
    const ANGLE_STEP = 0.56;
    const PITCH_Y = 0.95;

    // Continuous Brushed-Gold 3D Helical Spine
    const spinePoints: THREE.Vector3[] = [];
    const spineSteps = 120;
    for (let i = -24; i <= spineSteps; i++) {
      const t = i * 0.25;
      const theta = t * ANGLE_STEP;
      const dir = isRtlRef.current ? -1 : 1;
      spinePoints.push(
        new THREE.Vector3(dir * Math.sin(theta) * (RADIUS - 0.55), t * PITCH_Y - 12, (Math.cos(theta) - 1) * (RADIUS - 0.55))
      );
    }
    const spineCurve = new THREE.CatmullRomCurve3(spinePoints);
    const spineGeo = new THREE.TubeGeometry(spineCurve, 180, 0.024, 8, false);
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(accentRef.current),
      metalness: 0.92,
      roughness: 0.22,
      clearcoat: 0.6,
    });
    const spineMesh = new THREE.Mesh(spineGeo, goldMat);
    scene.add(spineMesh);

    // Composite 3-Part 3D Framed Portrait Cards
    const frameGeo = new THREE.BoxGeometry(2.14, 2.66, 0.08);
    const backingMat = new THREE.MeshStandardMaterial({
      color: 0x121622,
      metalness: 0.45,
      roughness: 0.45,
    });
    const trimGeo = new THREE.BoxGeometry(2.22, 2.74, 0.05);
    const faceGeo = new THREE.PlaneGeometry(2.04, 2.55);

    const spiralGroup = new THREE.Group();
    scene.add(spiralGroup);

    const cardGroups: THREE.Group[] = [];
    const clickableMeshes: THREE.Mesh[] = [];
    const texturesToDispose: THREE.Texture[] = [];
    const materialsToDispose: THREE.Material[] = [];

    visibleGraduates.forEach((grad, idx) => {
      const cardGroup = new THREE.Group();
      cardGroup.userData = { index: idx };

      const trim = new THREE.Mesh(trimGeo, goldMat);
      trim.position.z = -0.025;
      cardGroup.add(trim);

      const backing = new THREE.Mesh(frameGeo, backingMat);
      cardGroup.add(backing);

      const tex = createGraduateCardTexture(grad, lang, accentRef.current, maxAniso);
      texturesToDispose.push(tex);
      const faceMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.32,
        metalness: 0.12,
      });
      materialsToDispose.push(faceMat);

      const face = new THREE.Mesh(faceGeo, faceMat);
      face.position.z = 0.045;
      face.userData = { index: idx };
      face.layers.enable(1);
      cardGroup.add(face);

      clickableMeshes.push(face);
      cardGroups.push(cardGroup);
      spiralGroup.add(cardGroup);
    });

    // Ambient Instanced Champagne Dust
    const dustCount = 90;
    const dustGeo = new THREE.OctahedronGeometry(0.028, 0);
    const dustMat = new THREE.MeshStandardMaterial({
      color: 0xf7e3a1,
      emissive: new THREE.Color(accentRef.current),
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.25,
    });
    const dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
    dustMesh.frustumCulled = false;
    scene.add(dustMesh);

    const dustSeeds = Array.from({ length: dustCount }, () => ({
      a: Math.random() * Math.PI * 2,
      r: 2.2 + Math.random() * 5.2,
      y: -5 + Math.random() * 10,
      s: 0.08 + Math.random() * 0.22,
      sz: 0.5 + Math.random() * 1.1,
    }));

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Drag-to-orbit & Click Raycasting
    let smoothProgress = activeIndexRef.current;
    let dragStartX = 0;
    let isDragging = false;
    let dragMoved = false;
    let dragOffset = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragMoved = false;
      dragStartX = e.clientX;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      if (Math.abs(dx) > 6) dragMoved = true;
      dragOffset = THREE.MathUtils.clamp(-dx * 0.0085, -3.2, 3.2);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (isDragging) {
        isDragging = false;
        if (dragMoved && Math.abs(dragOffset) > 0.35) {
          const next = THREE.MathUtils.clamp(
            Math.round(activeIndexRef.current + dragOffset),
            0,
            visibleGraduates.length - 1
          );
          onSelectRef.current(next);
        } else if (!dragMoved) {
          const rect = renderer.domElement.getBoundingClientRect();
          _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          _raycaster.setFromCamera(_pointer, camera);
          const hits = _raycaster.intersectObjects(clickableMeshes, false);
          if (hits.length > 0) {
            const hitIdx = hits[0].object.userData.index;
            if (typeof hitIdx === 'number') {
              onSelectRef.current(hitIdx);
            }
          }
        }
        dragOffset = 0;
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 4) return;
      e.preventDefault();
      const step = e.deltaY > 0 ? 1 : -1;
      const next = THREE.MathUtils.clamp(
        activeIndexRef.current + step,
        0,
        visibleGraduates.length - 1
      );
      if (next !== activeIndexRef.current) {
        onSelectRef.current(next);
      }
    };

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    const onResize = () => {
      const w = container.clientWidth || 720;
      const h = container.clientHeight || 580;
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

      const targetProgress = activeIndexRef.current + dragOffset;
      smoothProgress = THREE.MathUtils.damp(smoothProgress, targetProgress, 5.4, dt);

      const dir = isRtlRef.current ? -1 : 1;

      // Position every graduate frame on the 3D helix relative to active focus
      for (let i = 0; i < cardGroups.length; i++) {
        const delta = i - smoothProgress;
        const absD = Math.abs(delta);
        const card = cardGroups[i];

        if (absD > 9.5) {
          card.visible = false;
          continue;
        }
        card.visible = true;

        const theta = delta * ANGLE_STEP;
        const x = dir * Math.sin(theta) * RADIUS;
        const y = -delta * PITCH_Y;
        const z = (Math.cos(theta) - 1) * RADIUS;

        card.position.set(x, y, z);

        // Gently angle cards toward the auditorium viewer with active card dead-on
        const focusWeight = Math.max(0, 1 - absD * 0.45);
        card.rotation.y = -dir * Math.sin(theta) * 0.58;
        card.rotation.x = delta * 0.04;
        const scale = 0.72 + focusWeight * 0.46;
        card.scale.setScalar(scale);

        // Push active card slightly forward into spotlight
        card.position.z += focusWeight * 1.15;
      }

      // Subtle helical spine drift
      spineMesh.position.y = (smoothProgress % 4) * PITCH_Y;

      for (let i = 0; i < dustCount; i++) {
        const d = dustSeeds[i];
        const a = d.a + t * d.s;
        _dummy.position.set(Math.cos(a) * d.r, d.y + Math.sin(t + i) * 0.25, Math.sin(a) * d.r - 2);
        _dummy.rotation.set(t * 0.5 + i, t * 0.3, 0);
        _dummy.scale.setScalar(d.sz);
        _dummy.updateMatrix();
        dustMesh.setMatrixAt(i, _dummy.matrix);
      }
      dustMesh.instanceMatrix.needsUpdate = true;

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
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);

      spineGeo.dispose();
      frameGeo.dispose();
      trimGeo.dispose();
      faceGeo.dispose();
      dustGeo.dispose();
      goldMat.dispose();
      backingMat.dispose();
      dustMat.dispose();
      materialsToDispose.forEach((m) => m.dispose());
      texturesToDispose.forEach((tx) => tx.dispose());
      envTex.dispose();
      renderer.dispose();
    };
  }, [rosterKey]);

  return (
    <div className="relative w-full h-[540px] xl:h-[620px] rounded-2xl overflow-hidden hairline-gold bg-[#090C14]">
      <div ref={mountRef} className="w-full h-full" />
      <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-lg bg-[#090C14]/85 border border-white/10 text-xs text-[#B4BDD0] whitespace-nowrap">
        {lang === 'ar'
          ? 'اسحب للتدوير ثلاثي الأبعاد • مرّر العجلة أو انقر أي بورتريه للتركيز'
          : 'Drag to orbit 3D helix · Scroll or click any portrait to spotlight'}
      </div>
    </div>
  );
};
