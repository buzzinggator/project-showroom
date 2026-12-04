import * as THREE from 'three';

export function createTexture(width, height, drawFn, linear = true) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = linear ? THREE.LinearFilter : THREE.NearestFilter;
  tex.minFilter = linear ? THREE.LinearMipmapLinearFilter : THREE.NearestFilter;
  tex.generateMipmaps = linear;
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
  return createTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#5a5a64';
    ctx.fillRect(0, 0, w, h);
    const rows = 16, cols = 8, bh = h / rows, bw = w / cols;
    for (let y = 0; y < rows; y++) {
      const offset = (y % 2) * (bw / 2);
      for (let x = -1; x < cols + 1; x++) {
        const shade = 50 + Math.random() * 25;
        ctx.fillStyle = `hsl(225, 8%, ${shade}%)`;
        ctx.fillRect(x * bw + offset + 3, y * bh + 3, bw - 6, bh - 6);
      }
    }
    ctx.strokeStyle = '#2a2a30';
    ctx.lineWidth = 6;
    for (let y = 0; y < rows; y++) {
      const offset = (y % 2) * (bw / 2);
      for (let x = -1; x < cols + 1; x++) {
        ctx.strokeRect(x * bw + offset, y * bh, bw, bh);
      }
    }
    // weathering
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = `rgba(0,0,0,${0.08 + Math.random() * 0.12})`;
      ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  });
}

export function marbleTexture() {
  return createTexture(1024, 1024, (ctx, w, h) => {
    // Light cream marble base
    ctx.fillStyle = '#f0ece2';
    ctx.fillRect(0, 0, w, h);
    // subtle cloudy veins
    for (let i = 0; i < 60; i++) {
      ctx.strokeStyle = `rgba(120,120,130,${0.08 + Math.random() * 0.12})`;
      ctx.lineWidth = 1 + Math.random() * 4;
      ctx.beginPath();
      let x = Math.random() * w;
      let y = Math.random() * h;
      ctx.moveTo(x, y);
      for (let j = 0; j < 6; j++) {
        x += (Math.random() - 0.5) * 240;
        y += (Math.random() - 0.5) * 240;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // faint tile grout
    ctx.strokeStyle = 'rgba(100,90,80,0.15)';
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
