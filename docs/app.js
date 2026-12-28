import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { cathedralStoneTexture, marbleTexture, glassTexture } from './textures.js';

// ── Notre-Dame-inspired five-aisle Gothic nave ──
const NAVE_W = 14;              // central nave clear width
const INNER_AISLE_W = 6;      // inner side-aisle width
const OUTER_AISLE_W = 5;      // outer side-aisle width
const NAVE_L = 80;            // total length
const ARCADE_H = 14;          // arcade arch springing
const TRIFORIUM_H = 5;        // triforium wall band
const CLERESTORY_H = 6;       // clerestory window band
const VAULT_SPRING = ARCADE_H + TRIFORIUM_H + CLERESTORY_H;
const VAULT_H = VAULT_SPRING + NAVE_W / 2; // rib vault crown
const SPAWN_Z = 34;
const ALTAR_Z = -34;
const EYE_HEIGHT = 3.0;
const INNER_X = NAVE_W / 2;                       // arcade pier line
const MID_AISLE_X = NAVE_W / 2 + INNER_AISLE_W;   // inner/outer aisle wall
const OUTER_X = MID_AISLE_X + OUTER_AISLE_W;        // outer buttress pier line
const BOUNDS = { x: OUTER_X - 1.0, z: NAVE_L / 2 - 1.0 };

const scene = new THREE.Scene();
window.scene = scene;
scene.background = new THREE.Color(0x0a0a0f);
scene.fog = new THREE.Fog(0x0a0a0f, 35, 160);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 250);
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
renderer.toneMappingExposure = 1.15;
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

const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || (window.matchMedia('(pointer: coarse)').matches && !window.matchMedia('(hover: hover)').matches);
if (isMobile) {
  document.body.classList.add('mobile');
}

if (!isMobile) {
  document.body.addEventListener('click', () => {
    if (!overlayOpen && document.pointerLockElement !== document.body) {
      document.body.requestPointerLock();
    }
  });
}
window.isMobile = isMobile;

const keys = { w: false, a: false, s: false, d: false };
document.addEventListener('keydown', (e) => { if (keys.hasOwnProperty(e.key.toLowerCase())) keys[e.key.toLowerCase()] = true; });
document.addEventListener('keyup', (e) => { if (keys.hasOwnProperty(e.key.toLowerCase())) keys[e.key.toLowerCase()] = false; });

// ── Mobile touch controls ──
function setupMobileControls() {
  if (!isMobile) return;
  const joystickZone = document.getElementById('joystick-zone');
  const joystickBase = document.getElementById('joystick-base');
  const joystickThumb = document.getElementById('joystick-thumb');
  const lookZone = document.getElementById('look-zone');
  const interactBtn = document.getElementById('interact-btn');
  const blocker = document.getElementById('blocker');

  blocker.style.display = 'none';

  const maxRadius = 60;
  let joystickTouchId = null;
  let joystickCenter = { x: 0, y: 0 };
  const joyVec = new THREE.Vector2();

  function updateJoystick(touch) {
    const dx = touch.clientX - joystickCenter.x;
    const dy = touch.clientY - joystickCenter.y;
    const dist = Math.min(Math.sqrt(dx * dx + dy * dy), maxRadius);
    const angle = Math.atan2(dy, dx);
    const tx = Math.cos(angle) * dist;
    const ty = Math.sin(angle) * dist;
    joystickThumb.style.transform = `translate(${tx}px, ${ty}px)`;
    joyVec.set(tx / maxRadius, ty / maxRadius);
  }

  function resetJoystick() {
    joystickTouchId = null;
    joystickThumb.style.transform = 'translate(0,0)';
    joyVec.set(0, 0);
  }

  joystickZone.addEventListener('touchstart', (e) => {
    if (joystickTouchId !== null) return;
    const touch = e.changedTouches[0];
    joystickTouchId = touch.identifier;
    const rect = joystickBase.getBoundingClientRect();
    joystickCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateJoystick(touch);
    e.preventDefault();
  }, { passive: false });

  joystickZone.addEventListener('touchmove', (e) => {
    if (joystickTouchId === null) return;
    for (const t of e.changedTouches) {
      if (t.identifier === joystickTouchId) {
        updateJoystick(t);
        e.preventDefault();
        break;
      }
    }
  }, { passive: false });

  const endJoystick = (e) => {
    if (joystickTouchId === null) return;
    for (const t of e.changedTouches) {
      if (t.identifier === joystickTouchId) {
        resetJoystick();
        break;
      }
    }
  };
  joystickZone.addEventListener('touchend', endJoystick);
  joystickZone.addEventListener('touchcancel', endJoystick);

  // Look controls
  let lookTouchId = null;
  let lookStart = { x: 0, y: 0 };
  let lookStartRot = { x: 0, y: 0 };
  const lookSensitivity = 0.003;
  let lookMoved = false;
  camera.rotation.order = 'YXZ';

  function handleLookMove(touch) {
    const dx = touch.clientX - lookStart.x;
    const dy = touch.clientY - lookStart.y;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) lookMoved = true;
    camera.rotation.y = lookStartRot.y - dx * lookSensitivity;
    camera.rotation.x = Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, lookStartRot.x - dy * lookSensitivity));
  }

  lookZone.addEventListener('touchstart', (e) => {
    if (lookTouchId !== null) return;
    const touch = e.changedTouches[0];
    lookTouchId = touch.identifier;
    lookStart = { x: touch.clientX, y: touch.clientY };
    lookStartRot = { x: camera.rotation.x, y: camera.rotation.y };
    lookMoved = false;
  }, { passive: false });

  lookZone.addEventListener('touchmove', (e) => {
    if (lookTouchId === null) return;
    for (const t of e.changedTouches) {
      if (t.identifier === lookTouchId) {
        handleLookMove(t);
        e.preventDefault();
        break;
      }
    }
  }, { passive: false });

  lookZone.addEventListener('touchend', (e) => {
    if (lookTouchId === null) return;
    for (const t of e.changedTouches) {
      if (t.identifier === lookTouchId) {
        if (!lookMoved) interactCenter();
        lookTouchId = null;
        break;
      }
    }
  });

  // Interact button
  const doInteract = (e) => {
    e.preventDefault();
    e.stopPropagation();
    interactCenter();
  };
  interactBtn.addEventListener('touchstart', doInteract, { passive: false });
  interactBtn.addEventListener('click', doInteract);

  window.joystickVector = joyVec;
}
setupMobileControls();

function interactCenter() {
  if (overlayOpen) return;
  const mouse = new THREE.Vector2(0, 0);
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObjects(caseMeshes);
  if (intersects.length > 0) {
    const hit = intersects[0].object;
    if (hit.userData.project) {
      overlayOpen = true;
      openProject(hit.userData.project);
    }
  }
}

function updateInteractButton() {
  if (!isMobile || overlayOpen) return;
  const mouse = new THREE.Vector2(0, 0);
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObjects(caseMeshes);
  const btn = document.getElementById('interact-btn');
  const hint = document.getElementById('interact-hint');
  if (intersects.length > 0 && intersects[0].object.userData.project) {
    const project = intersects[0].object.userData.project;
    btn.classList.add('active');
    btn.textContent = `Open ${project.display_title || project.name}`;
    if (hint) hint.textContent = 'Tap screen or button to open';
  } else {
    btn.classList.remove('active');
    btn.textContent = 'Open Project';
    if (hint) hint.textContent = '';
  }
}

const stoneMat = new THREE.MeshStandardMaterial({ map: cathedralStoneTexture(), roughness: 0.9 });
stoneMat.map.repeat.set(3, 4);
const marbleMat = new THREE.MeshStandardMaterial({ map: marbleTexture(), roughness: 0.4, metalness: 0.1 });
marbleMat.map.repeat.set(6, 16);
const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x7a7a85, roughness: 0.95, side: THREE.DoubleSide });
const ribMat = new THREE.MeshStandardMaterial({ color: 0x4a4a55, roughness: 0.9 });
const roofMat = new THREE.MeshStandardMaterial({ color: 0x25252a, roughness: 0.95, side: THREE.DoubleSide });
const windowMat = new THREE.MeshStandardMaterial({
  color: 0xfff6cc, emissive: 0xffcc66, emissiveIntensity: 5.0,
  roughness: 0.1, metalness: 0.1, side: THREE.DoubleSide
});

function buildCathedral() {
  const bayCenters = [35, 25, 15, 5, -5, -15, -25, -35];
  const bayLen = 10;
  const pierRadius = 0.75;
  const archThick = 0.45;

  function makePier(x, z, h, rTop, rBot) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 16, 1), stoneMat);
    m.position.set(x, h / 2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  }

  function pointedArchShape(w, h, band = 0.42) {
    const s = new THREE.Shape();
    const hw = w / 2;
    s.moveTo(-hw, 0);
    s.lineTo(-hw + band, 0);
    s.quadraticCurveTo(-hw * 0.22, h * 0.55, 0, h);
    s.quadraticCurveTo(hw * 0.22, h * 0.55, hw - band, 0);
    s.lineTo(hw, 0);
    s.lineTo(-hw, 0);
    return s;
  }

  function makeArch(w, h, depth, x, y, z, rotY = 0, mat = stoneMat) {
    const shape = pointedArchShape(w, h);
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
    return m;
  }

  function addRib(points, radius = 0.22) {
    const curve = new THREE.CatmullRomCurve3(points);
    const tube = new THREE.TubeGeometry(curve, 14, radius, 7, false);
    const rib = new THREE.Mesh(tube, ribMat);
    rib.castShadow = true;
    rib.receiveShadow = true;
    scene.add(rib);
  }

  function boss(x, y, z) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 10), ribMat);
    b.position.set(x, y, z);
    b.castShadow = true;
    scene.add(b);
  }

  // ── Floor: full five-aisle footprint ──
  const floorW = NAVE_W + 2 * (INNER_AISLE_W + OUTER_AISLE_W) + 2;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(floorW, NAVE_L), marbleMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // ── Far and near end walls ──
  const endWallGeo = new THREE.PlaneGeometry(floorW, VAULT_H + 2);
  const farWall = new THREE.Mesh(endWallGeo, stoneMat);
  farWall.position.set(0, (VAULT_H + 2) / 2, -NAVE_L / 2);
  farWall.receiveShadow = true;
  scene.add(farWall);

  const nearWall = new THREE.Mesh(endWallGeo, stoneMat);
  nearWall.position.set(0, (VAULT_H + 2) / 2, NAVE_L / 2);
  nearWall.rotation.y = Math.PI;
  nearWall.receiveShadow = true;
  scene.add(nearWall);

  // ── Arcade piers (nave / inner aisle boundary) ──
  bayCenters.forEach(zc => {
    makePier(-INNER_X, zc, VAULT_H + 2, pierRadius, pierRadius * 1.45);
    makePier(INNER_X, zc, VAULT_H + 2, pierRadius, pierRadius * 1.45);
  });

  // ── Inner aisle piers and outer buttress piers ──
  bayCenters.forEach(zc => {
    makePier(-MID_AISLE_X, zc, VAULT_SPRING + 1, 0.5, 0.7);
    makePier(MID_AISLE_X, zc, VAULT_SPRING + 1, 0.5, 0.7);
    makePier(-OUTER_X, zc, VAULT_H + 4, 0.9, 1.3);
    makePier(OUTER_X, zc, VAULT_H + 4, 0.9, 1.3);
  });

  // ── Arcade arches, triforium, clerestory, aisle roofs & walls per bay ──
  for (let i = 0; i < bayCenters.length - 1; i++) {
    const zMid = (bayCenters[i] + bayCenters[i + 1]) / 2;

    [-1, 1].forEach(side => {
      const sideIdx = side === -1 ? 0 : 1;
      const inward = sideIdx === 0 ? 1 : -1;

      // Triforium wall band
      const triforium = new THREE.Mesh(new THREE.PlaneGeometry(bayLen - 0.5, TRIFORIUM_H), stoneMat);
      triforium.position.set(side * INNER_X + inward * 0.06, ARCADE_H + TRIFORIUM_H / 2, zMid);
      triforium.rotation.y = sideIdx === 0 ? -Math.PI / 2 : Math.PI / 2;
      triforium.receiveShadow = true;
      scene.add(triforium);

      // Tall clerestory window
      const win = new THREE.Mesh(new THREE.PlaneGeometry(bayLen * 0.55, CLERESTORY_H * 0.85), windowMat);
      win.position.set(side * INNER_X + inward * 0.08, ARCADE_H + TRIFORIUM_H + CLERESTORY_H / 2, zMid);
      win.rotation.y = sideIdx === 0 ? -Math.PI / 2 : Math.PI / 2;
      scene.add(win);

      // Inner aisle roof (flat, at vault springing)
      const innerRoof = new THREE.Mesh(new THREE.PlaneGeometry(INNER_AISLE_W + 0.4, bayLen), roofMat);
      innerRoof.position.set(side * (INNER_X + INNER_AISLE_W / 2), VAULT_SPRING - 0.2, zMid);
      innerRoof.rotation.x = -Math.PI / 2;
      innerRoof.receiveShadow = true;
      scene.add(innerRoof);

      // Inner aisle outer wall (solid, portraits hang here)
      const innerAisleWall = new THREE.Mesh(new THREE.PlaneGeometry(bayLen - 0.4, VAULT_SPRING + 1), stoneMat);
      innerAisleWall.position.set(side * MID_AISLE_X + inward * 0.05, (VAULT_SPRING + 1) / 2 - 0.3, zMid);
      innerAisleWall.rotation.y = sideIdx === 0 ? -Math.PI / 2 : Math.PI / 2;
      innerAisleWall.receiveShadow = true;
      scene.add(innerAisleWall);

      // Outer aisle roof (lower lean-to)
      const outerRoof = new THREE.Mesh(new THREE.PlaneGeometry(OUTER_AISLE_W + 0.4, bayLen), roofMat);
      outerRoof.position.set(side * (MID_AISLE_X + OUTER_AISLE_W / 2), ARCADE_H * 0.55, zMid);
      outerRoof.rotation.x = -Math.PI / 2;
      outerRoof.receiveShadow = true;
      scene.add(outerRoof);

      // Outer aisle outer wall (solid, no lower windows)
      const outerWallH = ARCADE_H * 0.85;
      const outerWall = new THREE.Mesh(new THREE.PlaneGeometry(bayLen - 0.4, outerWallH), stoneMat);
      outerWall.position.set(side * OUTER_X - inward * 0.05, outerWallH / 2, zMid);
      outerWall.rotation.y = sideIdx === 0 ? Math.PI / 2 : -Math.PI / 2;
      outerWall.receiveShadow = true;
      scene.add(outerWall);
    });
  }

  // ── Flying buttresses ──
  bayCenters.forEach(zc => {
    function addFlyer(sign) {
      const midX = INNER_X + INNER_AISLE_W * 0.6;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sign * (INNER_X + 0.15), VAULT_SPRING - TRIFORIUM_H * 0.4, zc),
        new THREE.Vector3(sign * midX, VAULT_H + 3, zc),
        new THREE.Vector3(sign * (OUTER_X - 0.5), VAULT_H - 0.5, zc)
      ]);
      const flyerGeo = new THREE.TubeGeometry(curve, 18, 0.32, 8, false);
      const flyer = new THREE.Mesh(flyerGeo, ribMat);
      flyer.castShadow = true;
      scene.add(flyer);
    }
    addFlyer(-1);
    addFlyer(1);
  });

  // ── Ribbed vault over central nave ──
  const R = INNER_X;
  const vaultShape = new THREE.Shape();
  vaultShape.absarc(0, 0, R, 0, Math.PI, false);
  vaultShape.lineTo(-R, 0);
  const vaultGeo = new THREE.ExtrudeGeometry(vaultShape, { steps: 1, depth: NAVE_L, bevelEnabled: false });
  vaultGeo.translate(0, 0, -NAVE_L / 2);
  const vault = new THREE.Mesh(vaultGeo, ceilingMat);
  vault.position.set(0, VAULT_SPRING, 0);
  vault.receiveShadow = true;
  scene.add(vault);

  const vaultY = VAULT_SPRING + R;

  // Longitudinal crown ribs
  addRib([new THREE.Vector3(0, vaultY, -NAVE_L / 2), new THREE.Vector3(0, vaultY, NAVE_L / 2)], 0.26);
  addRib([new THREE.Vector3(-R * 0.65, vaultY, -NAVE_L / 2), new THREE.Vector3(-R * 0.65, vaultY, NAVE_L / 2)], 0.16);
  addRib([new THREE.Vector3(R * 0.65, vaultY, -NAVE_L / 2), new THREE.Vector3(R * 0.65, vaultY, NAVE_L / 2)], 0.16);

  // Transverse arches and diagonal ribs per bay
  bayCenters.forEach(zc => {
    makeArch(R * 2, R, archThick, 0, VAULT_SPRING, zc, 0, ribMat);
    addRib([new THREE.Vector3(-INNER_X, VAULT_SPRING, zc), new THREE.Vector3(0, vaultY, zc)]);
    addRib([new THREE.Vector3(INNER_X, VAULT_SPRING, zc), new THREE.Vector3(0, vaultY, zc)]);
    boss(0, vaultY, zc);
  });
  boss(0, vaultY, -NAVE_L / 2);
  boss(0, vaultY, NAVE_L / 2);
}

function buildAltar() {
  // Altar platform and steps
  const platform = new THREE.Mesh(new THREE.BoxGeometry(10, 1.6, 5), stoneMat);
  platform.position.set(0, 0.8, ALTAR_Z);
  platform.castShadow = true;
  platform.receiveShadow = true;
  scene.add(platform);

  for (let i = 1; i <= 3; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(10 + i * 0.9, 0.25, 1.6), stoneMat);
    step.position.set(0, 0.125, ALTAR_Z + 2.5 + i * 1.0);
    step.receiveShadow = true;
    scene.add(step);
  }

  // Rose window on the far wall above the altar
  const roseCanvas = document.createElement('canvas');
  roseCanvas.width = 512;
  roseCanvas.height = 512;
  const rc = roseCanvas.getContext('2d');
  rc.fillStyle = '#1a0a1a';
  rc.fillRect(0, 0, 512, 512);
  rc.strokeStyle = '#c5a059';
  rc.lineWidth = 8;
  rc.beginPath();
  rc.arc(256, 256, 230, 0, Math.PI * 2);
  rc.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    rc.beginPath();
    rc.moveTo(256, 256);
    rc.lineTo(256 + Math.cos(a) * 230, 256 + Math.sin(a) * 230);
    rc.stroke();
  }
  const roseTex = new THREE.CanvasTexture(roseCanvas);
  roseTex.colorSpace = THREE.SRGBColorSpace;
  const roseWin = new THREE.Mesh(
    new THREE.CircleGeometry(5.5, 32),
    new THREE.MeshBasicMaterial({ map: roseTex, side: THREE.DoubleSide })
  );
  roseWin.position.set(0, 21, -NAVE_L / 2 + 0.1);
  scene.add(roseWin);

  // Neon sign on the far wall, above altar at original height
  const neonCanvas = document.createElement('canvas');
  neonCanvas.width = 4096;
  neonCanvas.height = 260;
  const nc = neonCanvas.getContext('2d');
  nc.clearRect(0, 0, neonCanvas.width, neonCanvas.height);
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
  neonSign.position.set(0, 10.5, -NAVE_L / 2 + 0.2);
  scene.add(neonSign);

  const glow = new THREE.PointLight(0xff1493, 120, 22);
  glow.position.set(0, 10.5, -NAVE_L / 2 + 1);
  scene.add(glow);
}

const caseMeshes = [];
const caseZ = [26, 14, 2, -10];
const caseX = MID_AISLE_X + OUTER_AISLE_W / 2;
const projectAssignment = [
  { side: -1, z: 26, index: 0 },
  { side: 1, z: 26, index: 1 },
  { side: -1, z: 14, index: 2 },
  { side: 1, z: 14, index: 3 },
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

function createPortrait(x, y, z, rotY, meta, frameMat, loader, scale = 1) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const maxW = 2.8 * scale, maxH = 4.0 * scale;

  return new Promise(resolve => {
    loader.load(meta.file, tex => {
      tex.colorSpace = THREE.SRGBColorSpace;

      let fw = maxW, fh = maxH;
      if (tex.image && tex.image.width && tex.image.height) {
        const aspect = tex.image.width / tex.image.height;
        fw = Math.min(maxW, maxH * aspect);
        fh = maxH;
      } else {
        const nameLower = meta.name.toLowerCase();
        const aspects = {
          'alan turing': 500/666,
          'bob moog': 500/372,
          'daniel bernoulli': 351/432,
          'gottfried leibniz': 500/605,
          'john nash': 500/399,
          'john von neumann': 500/730,
          'langmuir': 280/396,
          'philip k. dick': 500/791,
          'lord kelvin': 500/720,
          'isaac newton': 500/602
        };
        let aspect = 0.75;
        for (const [key, val] of Object.entries(aspects)) {
          if (nameLower.includes(key)) { aspect = val; break; }
        }
        fw = Math.min(maxW, maxH * aspect);
        fh = maxH;
      }

      // Thin wooden frame around the image
      const frameDepth = 0.06;
      const frameThick = 0.12;
      const top = new THREE.Mesh(new THREE.BoxGeometry(fw + frameThick * 2, frameThick, frameDepth), frameMat);
      top.position.set(0, fh / 2 + frameThick / 2, 0);
      top.castShadow = true;
      group.add(top);
      const bottom = new THREE.Mesh(new THREE.BoxGeometry(fw + frameThick * 2, frameThick, frameDepth), frameMat);
      bottom.position.set(0, -fh / 2 - frameThick / 2, 0);
      bottom.castShadow = true;
      group.add(bottom);
      const left = new THREE.Mesh(new THREE.BoxGeometry(frameThick, fh, frameDepth), frameMat);
      left.position.set(-fw / 2 - frameThick / 2, 0, 0);
      left.castShadow = true;
      group.add(left);
      const right = new THREE.Mesh(new THREE.BoxGeometry(frameThick, fh, frameDepth), frameMat);
      right.position.set(fw / 2 + frameThick / 2, 0, 0);
      right.castShadow = true;
      group.add(right);

      const img = new THREE.Mesh(
        new THREE.PlaneGeometry(fw, fh),
        new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
      );
      img.position.z = frameDepth / 2 + 0.001;
      group.add(img);

      // Dark backing panel behind the frame so the wall doesn't show through
      const backing = new THREE.Mesh(
        new THREE.PlaneGeometry(fw + frameThick * 2, fh + frameThick * 2),
        new THREE.MeshBasicMaterial({ color: 0x1a0f0a, side: THREE.DoubleSide })
      );
      backing.position.z = -frameDepth / 2 - 0.001;
      group.add(backing);

      const canvas = document.createElement('canvas');
      canvas.width = 560; canvas.height = 84;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#1a0f0a'; ctx.fillRect(0, 0, 560, 84);
      ctx.strokeStyle = '#c5a059'; ctx.lineWidth = 4; ctx.strokeRect(3, 3, 554, 78);
      ctx.fillStyle = '#c5a059';
      ctx.font = 'bold 36px "Courier New"';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(meta.name, 280, 42);
      const plateTex = new THREE.CanvasTexture(canvas);
      plateTex.colorSpace = THREE.SRGBColorSpace;
      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(fw, 0.48),
        new THREE.MeshBasicMaterial({ map: plateTex, side: THREE.DoubleSide })
      );
      plate.position.set(0, -fh / 2 - frameThick - 0.24, frameDepth / 2 + 0.01);
      group.add(plate);

      scene.add(group);
      resolve(group);
    }, undefined, err => {
      console.warn('Failed to load portrait', meta.file, err);
      resolve(null);
    });
  });
}

async function buildPortraits() {
  const loader = new THREE.TextureLoader();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.5 });
  // Portraits hang on the outer aisle wall, where the lower windows used to be.
  const portraitZ = [30, 20, 10, 0, -10, -20, -30];
  const portraitY = 6.0;
  const portraitX = OUTER_X - 0.05;
  const portraitScale = 1.0;
  const promises = [];
  portraitZ.forEach((z, i) => {
    if (i >= PORTRAITS.length) return;
    // Outer left wall faces inward (+x); outer right wall faces inward (-x)
    promises.push(createPortrait(-portraitX, portraitY, z, Math.PI / 2, PORTRAITS[i], frameMat, loader, portraitScale));
    if (i + 7 < PORTRAITS.length) {
      promises.push(createPortrait(portraitX, portraitY, z, -Math.PI / 2, PORTRAITS[i + 7], frameMat, loader, portraitScale));
    }
  });
  await Promise.all(promises);
}

function buildLighting() {
  const ambient = new THREE.AmbientLight(0xffffff, 0.95);
  scene.add(ambient);

  const hemi = new THREE.HemisphereLight(0xddeeff, 0x080820, 0.7);
  scene.add(hemi);

  // Cool directional light from clerestory windows
  const sun = new THREE.DirectionalLight(0xaaccff, 1.4);
  sun.position.set(20, 55, 15);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 1024;
  sun.shadow.mapSize.height = 1024;
  sun.shadow.camera.left = -25;
  sun.shadow.camera.right = 25;
  sun.shadow.camera.top = 40;
  sun.shadow.camera.bottom = -10;
  scene.add(sun);

  // Warm altar light
  const altarLight = new THREE.PointLight(0xffddaa, 140, 55);
  altarLight.position.set(0, 16, ALTAR_Z + 6);
  scene.add(altarLight);

  // Nave fills
  for (let z = -30; z <= 30; z += 20) {
    const fill = new THREE.PointLight(0xffeedd, 60, 70);
    fill.position.set(0, 16, z);
    scene.add(fill);
  }

  // Vault fill
  const vaultLight = new THREE.PointLight(0x9999aa, 140, 90);
  vaultLight.position.set(0, VAULT_H - 2, 0);
  scene.add(vaultLight);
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
    if (!overlayOpen && !isMobile) document.body.requestPointerLock();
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
  } else if (isMobile) {
    const joy = window.joystickVector;
    if (joy && (joy.x !== 0 || joy.y !== 0)) {
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      forward.y = 0;
      forward.normalize();
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      right.y = 0;
      right.normalize();
      const move = new THREE.Vector3()
        .addScaledVector(forward, -joy.y * speed)
        .addScaledVector(right, joy.x * speed);
      camera.position.addScaledVector(move, delta);
      camera.position.x = Math.max(-BOUNDS.x, Math.min(BOUNDS.x, camera.position.x));
      camera.position.z = Math.max(-BOUNDS.z, Math.min(BOUNDS.z, camera.position.z));
    }
    updateInteractButton();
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
