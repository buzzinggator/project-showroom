import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { cathedralStoneTexture, marbleTexture, glassTexture } from './textures.js';

const NAVE_W = 24;
const NAVE_L = 72;
const WALL_H = 18;
const VAULT_H = 30;
const SPAWN_Z = 32;
const ALTAR_Z = -32;
const EYE_HEIGHT = 3.0;
const PIER_X = NAVE_W / 2 - 0.6;
const BOUNDS = { x: PIER_X - 0.6, z: NAVE_L / 2 - 0.9 };

const scene = new THREE.Scene();
window.scene = scene;
scene.background = new THREE.Color(0x1a1a24);
scene.fog = new THREE.Fog(0x1a1a24, 15, 110);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 150);
window.camera = camera;
camera.position.set(0, EYE_HEIGHT, SPAWN_Z);
camera.lookAt(0, EYE_HEIGHT, ALTAR_Z);

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
window.renderer = renderer;
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
document.body.appendChild(renderer.domElement);

let overlayOpen = false;
const controls = new PointerLockControls(camera, document.body);
window.controls = controls;
const blocker = document.getElementById('blocker');
const statusMsg = document.getElementById('status-msg');
const instructions = document.getElementById('instructions');

function updatePointerLockUI() {
  const locked = document.pointerLockElement === document.body;
  if (locked) {
    blocker.style.display = 'none';
    statusMsg.textContent = '';
  } else if (!overlayOpen) {
    blocker.style.display = 'flex';
    statusMsg.textContent = 'Click anywhere to resume';
  }
}
document.addEventListener('pointerlockchange', updatePointerLockUI);
document.body.addEventListener('click', () => {
  if (!overlayOpen && document.pointerLockElement !== document.body) {
    document.body.requestPointerLock();
  }
});

const keys = { w: false, a: false, s: false, d: false };
document.addEventListener('keydown', (e) => { if (keys.hasOwnProperty(e.key.toLowerCase())) keys[e.key.toLowerCase()] = true; });
document.addEventListener('keyup', (e) => { if (keys.hasOwnProperty(e.key.toLowerCase())) keys[e.key.toLowerCase()] = false; });

const stoneMat = new THREE.MeshStandardMaterial({ map: cathedralStoneTexture(), roughness: 0.85 });
stoneMat.map.repeat.set(2, 3);
const marbleMat = new THREE.MeshStandardMaterial({ map: marbleTexture(), roughness: 0.4, metalness: 0.1 });
marbleMat.map.repeat.set(4, 12);
const ceilingMat = new THREE.MeshStandardMaterial({ map: cathedralStoneTexture(), color: 0x777788, roughness: 0.9, side: THREE.DoubleSide });
ceilingMat.map.repeat.set(2, 3);
const ribMat = new THREE.MeshStandardMaterial({ color: 0x2f2f38, roughness: 0.9 });

function buildCathedral() {
  // --- Notre-Dame-inspired nave: arcade, clerestory, flying buttresses, rib vault ---
  const innerX = NAVE_W / 2 - 0.6;   // inner arcade pier face
  const outerX = NAVE_W / 2 + 8;     // flying-buttress pier face
  const bayCenters = [30, 18, 6, -6, -18, -30];
  const sideAisleH = WALL_H * 0.55;
  const pierRadius = 0.7;
  const archThick = 0.45;
  const ribRadius = 0.18;

  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.95, side: THREE.DoubleSide });
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dd, emissive: 0xffd78e, emissiveIntensity: 1.5,
    roughness: 0.1, metalness: 0.2, side: THREE.DoubleSide
  });

  function makePier(x, z, h, rTop, rBot) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 14, 1), stoneMat);
    m.position.set(x, h / 2, z);
    m.castShadow = false;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  }

  function pointedArchShape(w, h, band = 0.42) {
    const s = new THREE.Shape();
    const hw = w / 2;
    s.moveTo(-hw, 0);
    s.lineTo(-hw + band, 0);
    s.quadraticCurveTo(-hw * 0.25, h * 0.55, 0, h);
    s.quadraticCurveTo(hw * 0.25, h * 0.55, hw - band, 0);
    s.lineTo(hw, 0);
    s.lineTo(-hw, 0);

    const hole = new THREE.Path();
    const iw = Math.max(0.1, hw - band);
    const ih = Math.max(0.1, h - band);
    hole.moveTo(-iw, 0);
    hole.lineTo(-iw + band, 0);
    hole.quadraticCurveTo(-iw * 0.25, ih * 0.55, 0, ih);
    hole.quadraticCurveTo(iw * 0.25, ih * 0.55, iw - band, 0);
    hole.lineTo(iw, 0);
    hole.lineTo(-iw, 0);
    s.holes.push(hole);
    return s;
  }

  function makeArch(w, h, depth, x, y, z, rotY = 0, mat = stoneMat) {
    const shape = pointedArchShape(w, h);
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    m.castShadow = false;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  }

  function addRib(points) {
    const curve = new THREE.CatmullRomCurve3(points);
    const tube = new THREE.TubeGeometry(curve, 18, 0.28, 8, false);
    const rib = new THREE.Mesh(tube, ribMat);
    rib.castShadow = false;
    rib.receiveShadow = true;
    scene.add(rib);
  }

  function boss(x, y, z) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(ribRadius * 2, 12, 12), stoneMat);
    b.position.set(x, y, z);
    b.castShadow = false;
    scene.add(b);
  }

  // --- Floor across the full outer footprint ---
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(NAVE_W + 16, NAVE_L), marbleMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // --- Far and near solid walls spanning the outer shell ---
  const endWallGeo = new THREE.PlaneGeometry(NAVE_W + 16, WALL_H);
  const farWall = new THREE.Mesh(endWallGeo, stoneMat);
  farWall.position.set(0, WALL_H / 2, -NAVE_L / 2);
  farWall.receiveShadow = true;
  scene.add(farWall);

  const nearWall = new THREE.Mesh(endWallGeo, stoneMat);
  nearWall.position.set(0, WALL_H / 2, NAVE_L / 2);
  nearWall.rotation.y = Math.PI;
  nearWall.receiveShadow = true;
  scene.add(nearWall);

  // --- Arcade piers, arches, clerestory windows, and side aisle roofs ---
  for (let i = 0; i < bayCenters.length; i++) {
    const zc = bayCenters[i];
    const prevZ = (i === 0) ? NAVE_L / 2 : bayCenters[i - 1];
    const bayLen = Math.abs(prevZ - zc);
    const zMid = (prevZ + zc) / 2;
    const archH = WALL_H - sideAisleH; // clerestory wall height above arcade

    // Inner arcade piers
    makePier(-innerX, zc, WALL_H, pierRadius, pierRadius * 1.35);
    makePier(innerX, zc, WALL_H, pierRadius, pierRadius * 1.35);

    // Outer flying-buttress piers (taller, heavier)
    makePier(-outerX, zc, VAULT_H + 2, 0.8, 1.1);
    makePier(outerX, zc, VAULT_H + 2, 0.8, 1.1);

    if (bayLen > 1) {
      // Arcade arch: spans from this pier to the previous one, opening toward the nave
      makeArch(bayLen - 0.5, WALL_H - sideAisleH + 1.2, archThick, -innerX, sideAisleH - 0.6, zMid, Math.PI / 2);
      makeArch(bayLen - 0.5, WALL_H - sideAisleH + 1.2, archThick, innerX, sideAisleH - 0.6, zMid, Math.PI / 2);

      // Triforium wall strip between the arcade arch and the clerestory
      const triforiumH = (WALL_H - sideAisleH) * 0.65;
      const triforiumY = sideAisleH + triforiumH / 2 + 0.2;
      const triforium = new THREE.Mesh(new THREE.PlaneGeometry(bayLen - 0.5, triforiumH), stoneMat);
      triforium.position.set(-innerX + 0.05, triforiumY, zMid);
      triforium.rotation.y = Math.PI / 2;
      triforium.receiveShadow = true;
      scene.add(triforium);
      const triforiumR = new THREE.Mesh(new THREE.PlaneGeometry(bayLen - 0.5, triforiumH), stoneMat);
      triforiumR.position.set(innerX - 0.05, triforiumY, zMid);
      triforiumR.rotation.y = -Math.PI / 2;
      triforiumR.receiveShadow = true;
      scene.add(triforiumR);

      // Clerestory window above the triforium (above the arcade arch tops)
      const winW = Math.min(3.5, bayLen * 0.55);
      const winH = (VAULT_H - WALL_H) * 0.55;
      const winY = WALL_H + (VAULT_H - WALL_H) * 0.45;
      const leftWin = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), windowMat);
      leftWin.position.set(-innerX + 0.1, winY, zMid);
      leftWin.rotation.y = Math.PI / 2;
      scene.add(leftWin);
      const rightWin = new THREE.Mesh(new THREE.PlaneGeometry(winW, winH), windowMat);
      rightWin.position.set(innerX - 0.1, winY, zMid);
      rightWin.rotation.y = -Math.PI / 2;
      scene.add(rightWin);

      // Side aisle roof between inner and outer piers
      const roof = new THREE.Mesh(new THREE.PlaneGeometry(outerX - innerX, bayLen), roofMat);
      roof.position.set((innerX + outerX) / 2, sideAisleH, zMid);
      roof.rotation.x = -Math.PI / 2;
      roof.receiveShadow = true;
      scene.add(roof);

      const roofL = new THREE.Mesh(new THREE.PlaneGeometry(outerX - innerX, bayLen), roofMat);
      roofL.position.set(-(innerX + outerX) / 2, sideAisleH, zMid);
      roofL.rotation.x = -Math.PI / 2;
      roofL.receiveShadow = true;
      scene.add(roofL);
    }
  }

  // --- Flying buttresses above the side aisle roofs ---
  bayCenters.forEach(zc => {
    const midX = (innerX + outerX) / 2;
    function addFlyer(sign) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sign * (innerX + 0.1), WALL_H, zc),
        new THREE.Vector3(sign * midX, VAULT_H + 2, zc),
        new THREE.Vector3(sign * (outerX - 0.4), VAULT_H - 1, zc)
      ]);
      const flyerGeo = new THREE.TubeGeometry(curve, 16, 0.32, 8, false);
      const flyer = new THREE.Mesh(flyerGeo, ribMat);
      scene.add(flyer);
    }
    addFlyer(-1);
    addFlyer(1);
  });

  // --- Side aisle outer walls (lower walls with windows) ---
  const sideWallWindowCenters = [];
  for (let i = 0; i < bayCenters.length; i++) {
    const zc = bayCenters[i];
    const prevZ = (i === 0) ? NAVE_L / 2 : bayCenters[i - 1];
    sideWallWindowCenters.push((prevZ + zc) / 2);
  }
  [-outerX, outerX].forEach((x, sideIdx) => {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(NAVE_L, sideAisleH), stoneMat);
    wall.position.set(x, sideAisleH / 2, 0);
    wall.rotation.y = sideIdx === 0 ? Math.PI / 2 : -Math.PI / 2;
    wall.receiveShadow = true;
    scene.add(wall);

    sideWallWindowCenters.forEach(zMid => {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(3.5, sideAisleH * 0.55), windowMat);
      win.position.set(sideIdx === 0 ? x + 0.1 : x - 0.1, sideAisleH * 0.6, zMid);
      win.rotation.y = sideIdx === 0 ? Math.PI / 2 : -Math.PI / 2;
      scene.add(win);
    });
  });

  // --- Main ribbed vault over the central nave ---
  const R = innerX;
  const vaultShape = new THREE.Shape();
  vaultShape.absarc(0, 0, R, 0, Math.PI, false);
  vaultShape.lineTo(-R, 0);
  const vaultGeo = new THREE.ExtrudeGeometry(vaultShape, { steps: 1, depth: NAVE_L, bevelEnabled: false });
  vaultGeo.translate(0, 0, -NAVE_L / 2);
  const vault = new THREE.Mesh(vaultGeo, ceilingMat);
  vault.position.set(0, WALL_H, 0);
  vault.receiveShadow = true;
  vault.castShadow = false;
  scene.add(vault);

  // Longitudinal crown rib
  addRib([new THREE.Vector3(0, WALL_H + R, -NAVE_L / 2), new THREE.Vector3(0, WALL_H + R, NAVE_L / 2)]);

  // Transverse arches and diagonal ribs per bay
  const vaultTop = WALL_H + R;
  bayCenters.forEach(zc => {
    makeArch(R * 2, VAULT_H - WALL_H, archThick, 0, WALL_H, zc, 0, ribMat);
    addRib([new THREE.Vector3(-innerX, WALL_H, zc), new THREE.Vector3(0, vaultTop, zc)]);
    addRib([new THREE.Vector3(innerX, WALL_H, zc), new THREE.Vector3(0, vaultTop, zc)]);
    boss(0, vaultTop, zc);
  });
  boss(0, vaultTop, -NAVE_L / 2);
  boss(0, vaultTop, NAVE_L / 2);

  // Extra vault light to reveal the ceiling from below
  const vaultLight = new THREE.PointLight(0x9999aa, 120, 80);
  vaultLight.position.set(0, VAULT_H - 2, 0);
  scene.add(vaultLight);
}


function buildAltar() {
  const platform = new THREE.Mesh(new THREE.BoxGeometry(9, 1.8, 4.5), stoneMat);
  platform.position.set(0, 0.9, ALTAR_Z);
  platform.castShadow = true;
  platform.receiveShadow = true;
  scene.add(platform);

  for (let i = 1; i <= 2; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(9 + i * 0.8, 0.3, 1.5), stoneMat);
    step.position.set(0, 0.15, ALTAR_Z + 2.25 + i * 0.9);
    step.receiveShadow = true;
    scene.add(step);
  }

  // Neon sign mounted on the far wall above the altar
  const neonCanvas = document.createElement('canvas');
  neonCanvas.width = 4096;
  neonCanvas.height = 260;
  const nc = neonCanvas.getContext('2d');
  nc.clearRect(0, 0, neonCanvas.width, neonCanvas.height);
  // Dark backing for contrast
  nc.fillStyle = 'rgba(10, 0, 10, 0.55)';
  nc.fillRect(40, 20, neonCanvas.width - 80, neonCanvas.height - 40);
  nc.strokeStyle = '#ff1493';
  nc.lineWidth = 8;
  nc.strokeRect(40, 20, neonCanvas.width - 80, neonCanvas.height - 40);
  nc.shadowColor = '#ff00aa';
  nc.shadowBlur = 50;
  nc.fillStyle = '#ff69b4';
  nc.font = 'bold 120px "Courier New", monospace';
  nc.textAlign = 'center';
  nc.textBaseline = 'middle';
  nc.fillText('Accumulation = In - Out + Generation - Consumption', neonCanvas.width / 2, neonCanvas.height / 2);
  const neonTex = new THREE.CanvasTexture(neonCanvas);
  neonTex.colorSpace = THREE.SRGBColorSpace;

  const neonSign = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 2.2),
    new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, side: THREE.DoubleSide })
  );
  neonSign.position.set(0, 10.5, ALTAR_Z + 1.0);
  scene.add(neonSign);

  // Pink neon glow on the wall behind the sign
  const glow = new THREE.PointLight(0xff1493, 120, 22);
  glow.position.set(0, 10.5, ALTAR_Z + 2);
  scene.add(glow);
}

const caseMeshes = [];
const caseZ = [26, 14, 2, -10];
const caseX = NAVE_W / 2 - 2.7;
const projectAssignment = [
  { side: -1, z: 26, index: 0 },
  { side: 1, z: 26, index: 1 },
  { side: -1, z: 14, index: 2 },
];

function buildDisplayCases(projects) {
  const glassMat = new THREE.MeshStandardMaterial({
    map: glassTexture(), transparent: true, opacity: 0.25, roughness: 0.1, metalness: 0.1, side: THREE.DoubleSide
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.5 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd700, roughness: 0.3, metalness: 0.6 });

  const assignments = new Map();
  projectAssignment.forEach(a => assignments.set(`${a.side},${a.z}`, projects[a.index]));

  caseZ.forEach(z => {
    [-1, 1].forEach(side => {
      const x = side * caseX;
      const project = assignments.get(`${side},${z}`);
      const group = new THREE.Group();
      group.position.set(x, 0, z);
      group.rotation.y = side === 1 ? -Math.PI / 2 : Math.PI / 2;

      const pedestal = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.95, 1.5), woodMat);
      pedestal.position.y = 0.975;
      pedestal.castShadow = true;
      pedestal.receiveShadow = true;
      group.add(pedestal);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.15, 1.65), goldMat);
      trim.position.y = 1.95;
      group.add(trim);

      const glass = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.25, 1.3), glassMat);
      glass.position.y = 3.0;
      glass.userData = { project };
      group.add(glass);
      caseMeshes.push(glass);

      if (project) {
        const orb = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 16, 16),
          new THREE.MeshStandardMaterial({ color: 0xff4444, emissive: 0xff0000, emissiveIntensity: 1.5 })
        );
        orb.position.y = 3.0;
        group.add(orb);

        const light = new THREE.PointLight(0xff4444, 25, 6);
        light.position.y = 3.0;
        group.add(light);
      }

      const labelCanvas = document.createElement('canvas');
      labelCanvas.width = 420; labelCanvas.height = 80;
      const lctx = labelCanvas.getContext('2d');
      lctx.fillStyle = '#1a0f0a'; lctx.fillRect(0, 0, 420, 80);
      lctx.strokeStyle = project ? '#ff4444' : '#888'; lctx.lineWidth = 4; lctx.strokeRect(2, 2, 416, 76);
      lctx.fillStyle = project ? '#ff4444' : '#888';
      lctx.font = 'bold 28px "Courier New"';
      lctx.textAlign = 'center'; lctx.textBaseline = 'middle';
      lctx.fillText(project ? (project.display_title || project.name) : 'Reserved', 210, 40);
      const labelTex = new THREE.CanvasTexture(labelCanvas);
      labelTex.colorSpace = THREE.SRGBColorSpace;
      const label = new THREE.Mesh(
        new THREE.PlaneGeometry(2.2, 0.42),
        new THREE.MeshBasicMaterial({ map: labelTex })
      );
      label.position.set(0, 1.3, 0.84);
      group.add(label);

      scene.add(group);
    });
  });
}

const PORTRAITS = [
  { name: 'Irving Langmuir', file: 'portraits/Langmuir.jpg' },
  { name: 'Daniel Bernoulli', file: 'portraits/Daniel Bernoulli by Grooth.jpg' },
  { name: 'John Nash', file: 'portraits/John f nash 20061102 2.jpg' },
  { name: 'Robert Moog', file: 'portraits/Bob Moog3.jpg' },
  { name: 'Lord Kelvin', file: 'portraits/Portrait of Lord Kelvin.jpg' },
  { name: 'Alan Turing', file: 'portraits/Alan Turing (1951) (crop).jpg' },
  { name: 'Gottfried Leibniz', file: 'portraits/Gottfried Wilhelm Leibniz c1700.jpg' },
  { name: 'Philip K. Dick', file: 'portraits/Philip K Dick in early 1960s (photo by Arthur Knight).jpg' },
  { name: 'John von Neumann', file: 'portraits/John von Neumann in New Mexico.jpg' },
  { name: 'Isaac Newton', file: 'portraits/Portrait of Sir Isaac Newton, 1689.jpg' },
];

function createPortrait(x, z, rotY, meta, frameMat, loader) {
  const group = new THREE.Group();
  group.position.set(x, WALL_H / 2 + 0.6, z);
  group.rotation.y = rotY;

  // Portrait frames and nameplates — doubled in size
  const fw = 4.0, fh = 5.2;
  const back = new THREE.Mesh(new THREE.BoxGeometry(fw + 0.24, fh + 0.24, 0.1), frameMat);
  group.add(back);

  const tex = loader.load(meta.file);
  tex.colorSpace = THREE.SRGBColorSpace;
  const img = new THREE.Mesh(
    new THREE.PlaneGeometry(fw - 0.3, fh - 0.3),
    new THREE.MeshBasicMaterial({ map: tex })
  );
  img.position.z = 0.05;
  group.add(img);

  const canvas = document.createElement('canvas');
  canvas.width = 840; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1a0f0a'; ctx.fillRect(0, 0, 840, 128);
  ctx.strokeStyle = '#c5a059'; ctx.lineWidth = 6; ctx.strokeRect(4, 4, 832, 120);
  ctx.fillStyle = '#c5a059';
  ctx.font = 'bold 52px "Courier New"';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(meta.name, 420, 64);
  const plateTex = new THREE.CanvasTexture(canvas);
  plateTex.colorSpace = THREE.SRGBColorSpace;
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(fw, 0.7),
    new THREE.MeshBasicMaterial({ map: plateTex })
  );
  plate.position.set(0, -fh / 2 - 0.5, 0.06);
  group.add(plate);

  scene.add(group);
}

async function buildPortraits() {
  const loader = new THREE.TextureLoader();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.5 });
  const portraitZ = [33, 21, 9, -3, -15];
  portraitZ.forEach((z, i) => {
    createPortrait(-PIER_X + 0.05, z, Math.PI / 2, PORTRAITS[i], frameMat, loader);
    createPortrait(PIER_X - 0.05, z, -Math.PI / 2, PORTRAITS[i + 5], frameMat, loader);
  });
}

function buildLighting() {
  const ambient = new THREE.AmbientLight(0xffffff, 0.85);
  scene.add(ambient);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x080820, 0.6);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xaaaaff, 0.8);
  sun.position.set(40, 40, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 1024;
  sun.shadow.mapSize.height = 1024;
  sun.shadow.camera.left = -25;
  sun.shadow.camera.right = 25;
  sun.shadow.camera.top = 40;
  sun.shadow.camera.bottom = -10;
  scene.add(sun);

  const altarLight = new THREE.PointLight(0xffddaa, 60, 40);
  altarLight.position.set(0, 10, ALTAR_Z + 5);
  scene.add(altarLight);

  // Soft vertical fill lights along the nave to keep the side aisles visible.
  for (let z = -30; z <= 30; z += 20) {
    const fill = new THREE.PointLight(0xffeedd, 35, 50);
    fill.position.set(0, 14, z);
    scene.add(fill);
  }
}

const overlay = document.getElementById('overlay');
const overlayFrame = document.getElementById('overlay-frame');
const overlayTitle = document.getElementById('overlay-title');
const overlayClose = document.getElementById('overlay-close');

function closeOverlay() {
  overlay.classList.add('hidden');
  overlayFrame.src = 'about:blank';
  overlayOpen = false;
  window.focus();
  document.body.focus();
  setTimeout(() => {
    if (!overlayOpen) document.body.requestPointerLock();
  }, 50);
}
overlayClose.addEventListener('click', (e) => {
  e.preventDefault();
  e.stopPropagation();
  closeOverlay();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && overlayOpen) closeOverlay(); });

function openProject(project) {
  overlayTitle.textContent = project.name;
  overlayFrame.src = `${project.id}.html`;
  overlay.classList.remove('hidden');
  overlayOpen = true;
}

document.addEventListener('mousedown', (event) => {
  if (document.pointerLockElement !== document.body || overlayOpen) return;
  const mouse = new THREE.Vector2();
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObjects(caseMeshes);
  if (intersects.length > 0) {
    const hit = intersects[0].object;
    if (hit.userData.project) {
      overlayOpen = true;
      document.exitPointerLock();
      openProject(hit.userData.project);
    }
  }
});

const velocity = new THREE.Vector3();
const direction = new THREE.Vector3();
const clock = new THREE.Clock();
const speed = 4.0;
let frameCount = 0;

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.1);

  if (frameCount === 2) {
    // Scene and lights don't move; bake the shadow map once.
    renderer.shadowMap.autoUpdate = false;
  }
  frameCount += 1;

  if (controls.isLocked) {
    velocity.x -= velocity.x * 10 * delta;
    velocity.z -= velocity.z * 10 * delta;
    direction.z = Number(keys.w) - Number(keys.s);
    direction.x = Number(keys.d) - Number(keys.a);
    direction.normalize();
    if (keys.w || keys.s) velocity.z -= direction.z * speed * 10 * delta;
    if (keys.a || keys.d) velocity.x -= direction.x * speed * 10 * delta;
    controls.moveRight(-velocity.x * delta);
    controls.moveForward(-velocity.z * delta);

    camera.position.x = Math.max(-BOUNDS.x, Math.min(BOUNDS.x, camera.position.x));
    camera.position.z = Math.max(-BOUNDS.z, Math.min(BOUNDS.z, camera.position.z));
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

async function init() {
  buildCathedral();
  buildAltar();
  buildLighting();
  await buildPortraits();

  const res = await fetch('projects.json');
  const data = await res.json();
  buildDisplayCases(data.projects);

  animate();
}

init().catch(err => {
  console.error('Failed to init trophy room:', err);
  instructions.innerHTML += `<p style="color:#f44">Error loading room: ${err.message}</p>`;
});
