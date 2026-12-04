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

export function stoneTexture() { return brickTexture(); }

export function cathedralStoneTexture() {
  return createTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#4a4a52';
    ctx.fillRect(0, 0, w, h);
    const rows = 8, cols = 4, bh = h / rows, bw = w / cols;
    for (let y = 0; y < rows; y++) {
      const offset = (y % 2) * (bw / 2);
      for (let x = -1; x < cols + 1; x++) {
        const shade = 45 + Math.random() * 25;
        ctx.fillStyle = `hsl(220, 6%, ${shade}%)`;
        ctx.fillRect(x * bw + offset + 3, y * bh + 3, bw - 6, bh - 6);
      }
    }
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 4;
    for (let y = 0; y < rows; y++) {
      const offset = (y % 2) * (bw / 2);
      for (let x = -1; x < cols + 1; x++) {
        ctx.strokeRect(x * bw + offset, y * bh, bw, bh);
      }
    }
    // speckle
    for (let i = 0; i < 300; i++) {
      ctx.fillStyle = `rgba(0,0,0,${0.1 + Math.random() * 0.2})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  });
}

export function marbleTexture() {
  return createTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#0a0a0e';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      ctx.strokeStyle = `rgba(180,180,190,${0.03 + Math.random() * 0.06})`;
      ctx.lineWidth = 1 + Math.random() * 3;
      ctx.beginPath();
      let x = Math.random() * w;
      let y = Math.random() * h;
      ctx.moveTo(x, y);
      for (let j = 0; j < 5; j++) {
        x += (Math.random() - 0.5) * 160;
        y += (Math.random() - 0.5) * 160;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // tile grout
    ctx.strokeStyle = '#0a0a0a';
    ctx.lineWidth = 2;
    const tiles = 8, ts = w / tiles;
    for (let y = 0; y <= tiles; y++) {
      for (let x = 0; x <= tiles; x++) {
        ctx.strokeRect(x * ts, y * ts, ts, ts);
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
