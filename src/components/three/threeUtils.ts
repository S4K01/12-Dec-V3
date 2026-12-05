import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Graduate, Lang } from '../../types';

let cachedSoftwareGl: boolean | null = null;

export function detectSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

export function scheduleSoftwareFrame(
  renderer: THREE.WebGLRenderer,
  cb: () => void,
  setTimer: (id: number) => void
): void {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  if (gl && typeof gl.fenceSync === 'function') {
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        setTimer(window.setTimeout(poll, 5));
      } else {
        if (sync) gl.deleteSync(sync);
        setTimer(window.setTimeout(cb, 80));
      }
    };
    setTimer(window.setTimeout(poll, 5));
  } else {
    setTimer(window.setTimeout(cb, 90));
  }
}

export function attachStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene
): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();
  return envTex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.82)');
  grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.32)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGraduateCardTexture(
  grad: Graduate,
  lang: Lang,
  accentHex: string,
  maxAnisotropy: number,
  onImageReady?: () => void
): THREE.CanvasTexture {
  const w = 640;
  const h = 800;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy || 1);

  const drawFrame = (img?: HTMLImageElement) => {
    // Deep architectural obsidian backing
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#141824');
    bgGrad.addColorStop(0.65, '#0A0D14');
    bgGrad.addColorStop(1, '#06070B');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle warm top zenith aura
    const topGlow = ctx.createRadialGradient(w / 2, 120, 20, w / 2, 180, 360);
    topGlow.addColorStop(0, 'rgba(212, 175, 55, 0.14)');
    topGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = topGlow;
    ctx.fillRect(0, 0, w, h);

    // Full-bleed gallery portrait window
    const pad = 26;
    const imgW = w - pad * 2;
    const imgH = 564;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(pad, pad, imgW, imgH, 8);
    ctx.clip();

    if (img && img.complete && img.naturalWidth > 0) {
      const scale = Math.max(imgW / img.naturalWidth, imgH / img.naturalHeight);
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const fx = (grad.focal_x ?? 50) / 100;
      const fy = (grad.focal_y ?? 26) / 100;
      const dx = pad + (imgW - drawW) * fx;
      const dy = pad + (imgH - drawH) * fy;
      ctx.drawImage(img, dx, dy, drawW, drawH);
    } else {
      const fallbackGrad = ctx.createLinearGradient(pad, pad, pad + imgW, pad + imgH);
      fallbackGrad.addColorStop(0, '#1D2335');
      fallbackGrad.addColorStop(1, '#0B0E17');
      ctx.fillStyle = fallbackGrad;
      ctx.fillRect(pad, pad, imgW, imgH);
      ctx.fillStyle = accentHex;
      ctx.font = '700 96px "Playfair Display", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`#${grad.stage_number}`, w / 2, pad + imgH / 2);
    }

    // Crisp museum bottom gradient scrim
    const scrim = ctx.createLinearGradient(0, pad + imgH - 180, 0, pad + imgH);
    scrim.addColorStop(0, 'rgba(6, 7, 11, 0)');
    scrim.addColorStop(0.6, 'rgba(6, 7, 11, 0.65)');
    scrim.addColorStop(1, 'rgba(6, 7, 11, 0.96)');
    ctx.fillStyle = scrim;
    ctx.fillRect(pad, pad + imgH - 180, imgW, 180);
    ctx.restore();

    // Museum hairline frame & architectural corner ticks
    ctx.strokeStyle = accentHex;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(pad, pad, imgW, imgH, 8);
    ctx.stroke();

    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 2.5;
    const tick = 22;
    // Top-left & bottom-right L-ticks
    ctx.beginPath();
    ctx.moveTo(pad + 12, pad + 12 + tick);
    ctx.lineTo(pad + 12, pad + 12);
    ctx.lineTo(pad + 12 + tick, pad + 12);
    ctx.moveTo(pad + imgW - 12 - tick, pad + imgH - 12);
    ctx.lineTo(pad + imgW - 12, pad + imgH - 12);
    ctx.lineTo(pad + imgW - 12, pad + imgH - 12 - tick);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Fine gold divider rule beneath portrait
    ctx.strokeStyle = accentHex;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, pad + imgH + 24);
    ctx.lineTo(w - pad, pad + imgH + 24);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Stage number & department metadata line
    const isAr = lang === 'ar';
    ctx.fillStyle = accentHex;
    ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = isAr ? 'right' : 'left';
    ctx.textBaseline = 'alphabetic';
    const textX = isAr ? w - pad : pad;
    const kicker = grad.is_valedictorian
      ? `STAGE #${grad.stage_number}  ·  ${grad.department_code}  ·  ${isAr ? 'الأول على الدفعة' : 'VALEDICTORIAN'}`
      : `STAGE #${grad.stage_number}  ·  ${grad.department_code}  ·  GPA ${grad.gpa_value.toFixed(2)}`;
    ctx.fillText(kicker, textX, pad + imgH + 62);

    // Graduate display name
    const name = isAr ? grad.full_name_ar : grad.full_name_en;
    ctx.fillStyle = '#F9F7F2';
    ctx.font = isAr ? '700 36px "Cairo", sans-serif' : '700 34px "Playfair Display", Georgia, serif';
    ctx.fillText(name.slice(0, 26), textX, pad + imgH + 114);

    // Specialization subtitle
    const sub = isAr ? grad.specialization_ar : grad.specialization_en;
    ctx.fillStyle = '#B4BDD0';
    ctx.font = '500 22px "Cairo", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(sub.slice(0, 38), textX, pad + imgH + 154);

    texture.needsUpdate = true;
  };

  drawFrame();

  if (grad.photo_url) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      drawFrame(img);
      onImageReady?.();
    };
    img.src = grad.photo_url;
  }

  return texture;
}
