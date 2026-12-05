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
  bgHex = '#090C14',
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

  const visibleGraduates = graduates.slice(0, 48);
  const rosterKey =
    visibleGraduates.map((g) => `${g.id}:${g.photo_url}:${g.full_name_en}`).join('|') +
    `|${lang}|${bgHex}`;

  useEffect(() => {
    const container = mountRef.current;
    if (!container || visibleGraduates.length === 0) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 780;
    const height = container.clientHeight || 640;

    const scene = new THREE.Scene();
    const bgColor = new THREE.Color(bgHex);
    scene.background = bgColor;
    scene.fog = new THREE.FogExp2(bgColor.getHex(), 0.052);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    camera.position.set(0, 0.18, 8.9);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const envTex = attachStudioEnvironment(renderer, scene);
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    // Cinema Stage Lighting
    const hemi = new THREE.HemisphereLight(0xffe9c2, 0x10131e, 0.95);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff1d0, 2.2);
    keyLight.position.set(4.5, 6.5, 8.5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(new THREE.Color(accentRef.current), 1.65);
    rimLight.position.set(-5.5, -1.5, -5.5);
    scene.add(rimLight);
    const spotPoint = new THREE.PointLight(new THREE.Color(accentRef.current), 2.2, 14, 1.4);
    spotPoint.position.set(0, 1.2, 3.8);
    scene.add(spotPoint);

    // Helix Constants
    const RADIUS = 3.75;
    const ANGLE_STEP = 0.56;
    const PITCH_Y = 0.98;

    const goldColor = new THREE.Color(accentRef.current);
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: goldColor,
      metalness: 0.95,
      roughness: 0.2,
      clearcoat: 0.65,
    });
    const satinGoldMat = new THREE.MeshPhysicalMaterial({
      color: 0xf7e3a1,
      metalness: 0.88,
      roughness: 0.3,
      transparent: true,
      opacity: 0.65,
    });

    // Twin Braided Brushed-Gold 3D Helical Spine Rails
    const buildHelixRail = (radiusOffset: number, phaseOffset: number, tubeRadius: number, mat: THREE.Material) => {
      const pts: THREE.Vector3[] = [];
      for (let i = -24; i <= 120; i++) {
        const t = i * 0.25;
        const theta = t * ANGLE_STEP + phaseOffset;
        const dir = isRtlRef.current ? -1 : 1;
        pts.push(
          new THREE.Vector3(
            dir * Math.sin(theta) * (RADIUS + radiusOffset),
            t * PITCH_Y - 12,
            (Math.cos(theta) - 1) * (RADIUS + radiusOffset)
          )
        );
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 180, tubeRadius, 8, false);
      const mesh = new THREE.Mesh(geo, mat);
      scene.add(mesh);
      return { geo, mesh };
    };

    const railPrimary = buildHelixRail(-0.62, 0, 0.024, goldMat);
    const railSecondary = buildHelixRail(-0.85, 0.32, 0.012, satinGoldMat);

    // Architectural Focal Halo Ring framing the active centered portrait
    const focalHaloGeo = new THREE.TorusGeometry(2.15, 0.016, 12, 96);
    const focalHaloMat = new THREE.MeshBasicMaterial({
      color: goldColor,
      transparent: true,
      opacity: 0.35,
    });
    const focalHalo = new THREE.Mesh(focalHaloGeo, focalHaloMat);
    focalHalo.position.set(0, 0, 0.55);
    scene.add(focalHalo);

    // Subtle Stage Floor Concentric Gold Rings
    const floorRingGeo1 = new THREE.TorusGeometry(3.4, 0.014, 10, 96);
    const floorRing1 = new THREE.Mesh(floorRingGeo1, satinGoldMat);
    floorRing1.rotation.x = Math.PI / 2;
    floorRing1.position.set(0, -3.15, -1.8);
    scene.add(floorRing1);

    // Subtle Volumetric Overhead Stage Cone
    const coneGeo = new THREE.ConeGeometry(3.2, 8.8, 32, 1, true);
    const coneMat = new THREE.MeshBasicMaterial({
      color: goldColor,
      transparent: true,
      opacity: 0.036,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const coneMesh = new THREE.Mesh(coneGeo, coneMat);
    coneMesh.position.set(0, 1.4, 0.4);
    scene.add(coneMesh);

    // Composite 3-Part 3D Museum Portrait Frames
    const frameGeo = new THREE.BoxGeometry(2.2, 2.74, 0.075);
    const backingMat = new THREE.MeshStandardMaterial({
      color: 0x0e111b,
      metalness: 0.42,
      roughness: 0.42,
    });
    const trimGeo = new THREE.BoxGeometry(2.26, 2.8, 0.042);
    const faceGeo = new THREE.PlaneGeometry(2.12, 2.65);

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
        roughness: 0.28,
        metalness: 0.08,
      });
      materialsToDispose.push(faceMat);

      const face = new THREE.Mesh(faceGeo, faceMat);
      face.position.z = 0.044;
      face.userData = { index: idx };
      face.layers.enable(1);
      cardGroup.add(face);

      clickableMeshes.push(face);
      cardGroups.push(cardGroup);
      spiralGroup.add(cardGroup);
    });

    // Ambient Instanced Champagne Dust
    const dustCount = 110;
    const dustGeo = new THREE.OctahedronGeometry(0.026, 0);
    const dustMat = new THREE.MeshStandardMaterial({
      color: 0xfaf0ca,
      emissive: goldColor,
      emissiveIntensity: 0.55,
      metalness: 0.85,
      roughness: 0.22,
    });
    const dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
    dustMesh.frustumCulled = false;
    scene.add(dustMesh);

    const dustSeeds = Array.from({ length: dustCount }, () => ({
      a: Math.random() * Math.PI * 2,
      r: 2.0 + Math.random() * 5.6,
      y: -5 + Math.random() * 10,
      s: 0.07 + Math.random() * 0.2,
      sz: 0.45 + Math.random() * 1.15,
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
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      if (Math.abs(dx) > 6) dragMoved = true;
      dragOffset = THREE.MathUtils.clamp(-dx * 0.0085, -3.5, 3.5);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (isDragging) {
        isDragging = false;
        renderer.domElement.style.cursor = 'grab';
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
      const w = container.clientWidth || 780;
      const h = container.clientHeight || 640;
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
      smoothProgress = THREE.MathUtils.damp(smoothProgress, targetProgress, 5.2, dt);

      const dir = isRtlRef.current ? -1 : 1;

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

        const focusWeight = Math.max(0, 1 - absD * 0.45);
        card.rotation.y = -dir * Math.sin(theta) * 0.56;
        card.rotation.x = delta * 0.036;
        const scale = 0.72 + focusWeight * 0.48;
        card.scale.setScalar(scale);

        // Bring focused card gently forward into the golden halo spotlight
        card.position.z += focusWeight * 1.28;
      }

      railPrimary.mesh.position.y = (smoothProgress % 4) * PITCH_Y;
      railSecondary.mesh.position.y = (smoothProgress % 4) * PITCH_Y;

      focalHalo.rotation.z = t * 0.14;
      focalHalo.scale.setScalar(1 + Math.sin(t * 1.4) * 0.025);
      floorRing1.rotation.z = -t * 0.08;

      for (let i = 0; i < dustCount; i++) {
        const d = dustSeeds[i];
        const a = d.a + t * d.s;
        _dummy.position.set(
          Math.cos(a) * d.r,
          d.y + Math.sin(t + i) * 0.28,
          Math.sin(a) * d.r - 2
        );
        _dummy.rotation.set(t * 0.45 + i, t * 0.3, 0);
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

      railPrimary.geo.dispose();
      railSecondary.geo.dispose();
      focalHaloGeo.dispose();
      focalHaloMat.dispose();
      floorRingGeo1.dispose();
      coneGeo.dispose();
      coneMat.dispose();
      frameGeo.dispose();
      trimGeo.dispose();
      faceGeo.dispose();
      dustGeo.dispose();
      goldMat.dispose();
      satinGoldMat.dispose();
      backingMat.dispose();
      dustMat.dispose();
      materialsToDispose.forEach((m) => m.dispose());
      texturesToDispose.forEach((tx) => tx.dispose());
      envTex.dispose();
      renderer.dispose();
    };
  }, [rosterKey]);

  return (
    <div className="relative cinema-frame-corners w-full h-[580px] xl:h-[660px] rounded-xl overflow-hidden hairline-gold bg-[#07090F]">
      <div ref={mountRef} className="w-full h-full" />
      <div className="pointer-events-none absolute top-5 inset-x-6 flex items-center justify-between text-[11px] font-mono-tabular text-[#D4AF37]/85 tracking-wider">
        <span>{lang === 'ar' ? 'الحلزون ثلاثي الأبعاد' : '3D HELICAL ARCHIVE'}</span>
        <span>
          {String(activeIndex + 1).padStart(2, '0')} / {String(graduates.length).padStart(2, '0')}
        </span>
      </div>
      <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-[#07090F]/80 backdrop-blur-sm border border-white/10 text-[11px] text-[#B4BDD0] whitespace-nowrap tracking-wide">
        {lang === 'ar'
          ? 'اسحب للتدوير ثلاثي الأبعاد · مرّر العجلة أو انقر أي بورتريه للتركيز'
          : 'Drag to orbit 3D helix · Scroll or click any portrait to spotlight'}
      </div>
    </div>
  );
};
