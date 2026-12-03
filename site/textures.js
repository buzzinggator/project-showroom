import * as THREE from 'three';

export function createTexture(width, height, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function brickTexture() {
  return createTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#4a3b2a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#6b5742';
    const rows = 8, cols = 4, bh = h / rows, bw = w / cols;
    for (let y = 0; y < rows; y++) {
      const offset = (y % 2) * (bw / 2);
      for (let x = -1; x <= cols; x++) {
        ctx.strokeStyle = '#2b2218';
        ctx.lineWidth = 3;
        ctx.strokeRect(x * bw + offset + 2, y * bh + 2, bw - 4, bh - 4);
        ctx.fillRect(x * bw + offset + 4, y * bh + 4, bw - 8, bh - 8);
      }
    }
  });
}

export function floorTexture() {
  return createTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#2a2a2a';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#3d3d3d';
    for (let i = 0; i < 40; i++) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const s = 2 + Math.random() * 6;
      ctx.fillRect(x, y, s, s);
    }
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 2;
    const step = 64;
    for (let i = 0; i <= w; i += step) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(w, i); ctx.stroke();
    }
  });
}

export function glassTexture() {
  return createTexture(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#aaddff';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#eef8ff';
    ctx.globalAlpha = 0.4;
    ctx.fillRect(0, 0, w / 2, h / 2);
    ctx.fillRect(w / 2, h / 2, w / 2, h / 2);
    ctx.globalAlpha = 1.0;
  });
}
