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
  const grad = ctx.createRadialGradient(size / 2, size / 2, 10, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.25)');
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
  const w = 512;
  const h = 640;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy || 1);

  const drawFrame = (img?: HTMLImageElement) => {
    // Rich obsidian editorial backing
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#131722');
    bgGrad.addColorStop(1, '#07090E');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Portrait window
    const pad = 22;
    const imgW = w - pad * 2;
    const imgH = 445;

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(pad, pad, imgW, imgH, 12);
    ctx.clip();

    if (img && img.complete && img.naturalWidth > 0) {
      const scale = Math.max(imgW / img.naturalWidth, imgH / img.naturalHeight);
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const fx = (grad.focal_x ?? 50) / 100;
      const fy = (grad.focal_y ?? 30) / 100;
      const dx = pad + (imgW - drawW) * fx;
      const dy = pad + (imgH - drawH) * fy;
      ctx.drawImage(img, dx, dy, drawW, drawH);
    } else {
      // Crisp monogram fallback while SVG renders
      const fallbackGrad = ctx.createLinearGradient(pad, pad, pad + imgW, pad + imgH);
      fallbackGrad.addColorStop(0, '#1B2130');
      fallbackGrad.addColorStop(1, '#0B0E17');
      ctx.fillStyle = fallbackGrad;
      ctx.fillRect(pad, pad, imgW, imgH);
      ctx.fillStyle = accentHex;
      ctx.font = '700 84px "Playfair Display", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`#${grad.stage_number}`, w / 2, pad + imgH / 2);
    }

    // Subtle bottom contrast scrim
    const scrim = ctx.createLinearGradient(0, pad + imgH - 130, 0, pad + imgH);
    scrim.addColorStop(0, 'rgba(7, 8, 12, 0)');
    scrim.addColorStop(1, 'rgba(7, 8, 12, 0.88)');
    ctx.fillStyle = scrim;
    ctx.fillRect(pad, pad + imgH - 130, imgW, 130);
    ctx.restore();

    // Inner gold hairline border around portrait
    ctx.strokeStyle = accentHex;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(pad, pad, imgW, imgH, 12);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Stage number & department kicker
    ctx.fillStyle = accentHex;
    ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(`STAGE #${grad.stage_number}  ·  ${grad.department_code}`, pad + 8, 512);

    // Graduate name
    const name = lang === 'ar' ? grad.full_name_ar : grad.full_name_en;
    ctx.fillStyle = '#F9F7F2';
    ctx.font = lang === 'ar' ? '700 30px "Cairo", sans-serif' : '700 28px "Playfair Display", Georgia, serif';
    ctx.textAlign = lang === 'ar' ? 'right' : 'left';
    const textX = lang === 'ar' ? w - pad - 8 : pad + 8;
    ctx.fillText(name.slice(0, 28), textX, 558);

    // Honors / specialization subtitle
    const sub = lang === 'ar' ? grad.specialization_ar : grad.specialization_en;
    ctx.fillStyle = '#B4BDD0';
    ctx.font = '500 20px "Cairo", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(sub.slice(0, 36), textX, 598);

    // Valedictorian corner diamond accent
    if (grad.is_valedictorian) {
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.moveTo(w - 44, 40);
      ctx.lineTo(w - 30, 54);
      ctx.lineTo(w - 44, 68);
      ctx.lineTo(w - 58, 54);
      ctx.closePath();
      ctx.fill();
    }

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
