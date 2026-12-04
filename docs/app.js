import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { cathedralStoneTexture, marbleTexture, glassTexture } from './textures.js';

const NAVE_W = 21;
const NAVE_L = 72;
const WALL_H = 12;
const VAULT_H = 20;
const SPAWN_Z = 32;
const ALTAR_Z = -32;
const EYE_HEIGHT = 3.0;
const BOUNDS = { x: NAVE_W / 2 - 0.9, z: NAVE_L / 2 - 0.9 };

const scene = new THREE.Scene();
window.scene = scene;
scene.background = new THREE.Color(0x1a1a24);
scene.fog = new THREE.Fog(0x1a1a24, 15, 110);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 150);
window.camera = camera;
camera.position.set(0, EYE_HEIGHT, SPAWN_Z);
camera.lookAt(0, EYE_HEIGHT, ALTAR_Z);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
window.renderer = renderer;
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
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
const marbleMat = new THREE.MeshStandardMaterial({ map: marbleTexture(), roughness: 0.4, metalness: 0.1 });
marbleMat.map.repeat.set(3, 10);
const ceilingMat = new THREE.MeshStandardMaterial({ map: cathedralStoneTexture(), roughness: 0.9, side: THREE.DoubleSide });

function buildCathedral() {
  const floorGeo = new THREE.PlaneGeometry(NAVE_W, NAVE_L);
  const floor = new THREE.Mesh(floorGeo, marbleMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const wallGeo = new THREE.PlaneGeometry(NAVE_L, WALL_H);
  const leftWall = new THREE.Mesh(wallGeo, stoneMat);
  leftWall.position.set(-NAVE_W / 2, WALL_H / 2, 0);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.receiveShadow = true;
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(wallGeo, stoneMat);
  rightWall.position.set(NAVE_W / 2, WALL_H / 2, 0);
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.receiveShadow = true;
  scene.add(rightWall);

  const endGeo = new THREE.PlaneGeometry(NAVE_W, WALL_H);
  const farWall = new THREE.Mesh(endGeo, stoneMat);
  farWall.position.set(0, WALL_H / 2, -NAVE_L / 2);
  farWall.receiveShadow = true;
  scene.add(farWall);

  const nearWall = new THREE.Mesh(endGeo, stoneMat);
  nearWall.position.set(0, WALL_H / 2, NAVE_L / 2);
  nearWall.rotation.y = Math.PI;
  nearWall.receiveShadow = true;
  scene.add(nearWall);

  // --- Gothic ribbed ceiling ---
  const R = NAVE_W / 2;
  const vaultShape = new THREE.Shape();
  vaultShape.absarc(0, 0, R, 0, Math.PI, false);
  vaultShape.lineTo(-R, 0);
  const vaultGeo = new THREE.ExtrudeGeometry(vaultShape, { steps: 1, depth: NAVE_L, bevelEnabled: false });
  vaultGeo.translate(0, 0, -NAVE_L / 2);
  const vault = new THREE.Mesh(vaultGeo, ceilingMat);
  vault.position.set(0, WALL_H, 0);
  vault.receiveShadow = true;
  scene.add(vault);

  // Rib cross-section
  const ribRadius = 0.22;
  const ribGeo = new THREE.CylinderGeometry(ribRadius, ribRadius, 1, 12);
  ribGeo.rotateZ(Math.PI / 2);

  function addRib(points) {
    const curve = new THREE.CatmullRomCurve3(points);
    const tube = new THREE.TubeGeometry(curve, 64, ribRadius, 10, false);
    const rib = new THREE.Mesh(tube, stoneMat);
    rib.castShadow = true;
    rib.receiveShadow = true;
    scene.add(rib);
  }

  function boss(x, y, z) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(ribRadius * 1.8, 16, 16), stoneMat);
    b.position.set(x, y, z);
    b.castShadow = true;
    scene.add(b);
  }

  // Longitudinal crown ribs
  const crownY = WALL_H + R;
  const halfR = R / 2;
  addRib([new THREE.Vector3(0, crownY, -NAVE_L / 2), new THREE.Vector3(0, crownY, NAVE_L / 2)]);
  addRib([new THREE.Vector3(-halfR, WALL_H + halfR * Math.sqrt(3), -NAVE_L / 2), new THREE.Vector3(-halfR, WALL_H + halfR * Math.sqrt(3), NAVE_L / 2)]);
  addRib([new THREE.Vector3(halfR, WALL_H + halfR * Math.sqrt(3), -NAVE_L / 2), new THREE.Vector3(halfR, WALL_H + halfR * Math.sqrt(3), NAVE_L / 2)]);

  // Columns and transverse arches with diagonal ribs
  const colZ = [30, 18, 6, -6, -18, -30];
  const colX = NAVE_W / 2 - 1.8;
  const colGeo = new THREE.CylinderGeometry(0.5, 0.65, WALL_H, 16);
  colZ.forEach(z => {
    [-colX, colX].forEach(x => {
      const col = new THREE.Mesh(colGeo, stoneMat);
      col.position.set(x, WALL_H / 2, z);
      col.castShadow = true;
      col.receiveShadow = true;
      scene.add(col);
    });

    // Transverse arch
    const archGeo = new THREE.TorusGeometry(NAVE_W / 2 - 1.8, ribRadius, 10, 48, Math.PI);
    const arch = new THREE.Mesh(archGeo, stoneMat);
    arch.position.set(0, WALL_H, z);
    arch.castShadow = true;
    arch.receiveShadow = true;
    scene.add(arch);

    // Diagonal ribs crossing the vault bay at this arch
    const yTop = WALL_H + (NAVE_W / 2 - 1.8);
    addRib([new THREE.Vector3(-colX, WALL_H, z), new THREE.Vector3(0, yTop, z)]);
    addRib([new THREE.Vector3(colX, WALL_H, z), new THREE.Vector3(0, yTop, z)]);
    addRib([new THREE.Vector3(-colX, WALL_H, z), new THREE.Vector3(0, crownY, z)]);
    addRib([new THREE.Vector3(colX, WALL_H, z), new THREE.Vector3(0, crownY, z)]);
    boss(0, yTop, z);
  });

  // Bosses where longitudinal ribs meet end walls
  boss(0, crownY, -NAVE_L / 2);
  boss(0, crownY, NAVE_L / 2);

  // Soft ambient ceiling light to reveal the vault
  const vaultLight = new THREE.PointLight(0x9999aa, 100, 60);
  vaultLight.position.set(0, VAULT_H, 0);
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

  // Portrait spotlight with warm fill
  const spot = new THREE.SpotLight(0xffeebb, 120, 12, Math.PI / 3, 0.6, 1);
  spot.position.set(0, 4.2, 1.2);
  spot.target = img;
  spot.castShadow = false;
  group.add(spot);
  group.add(spot.target);

  const fill = new THREE.PointLight(0xffddaa, 25, 8);
  fill.position.set(0, 2.5, 1.0);
  group.add(fill);

  scene.add(group);
}

async function buildPortraits() {
  const loader = new THREE.TextureLoader();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.5 });
  const portraitZ = [33, 21, 9, -3, -15];
  portraitZ.forEach((z, i) => {
    createPortrait(-NAVE_W / 2 + 0.05, z, Math.PI / 2, PORTRAITS[i], frameMat, loader);
    createPortrait(NAVE_W / 2 - 0.05, z, -Math.PI / 2, PORTRAITS[i + 5], frameMat, loader);
  });
}

function buildLighting() {
  const ambient = new THREE.AmbientLight(0xffffff, 0.55);
  scene.add(ambient);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x080820, 0.4);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xaaaaff, 0.6);
  sun.position.set(30, 30, 20);
  sun.castShadow = true;
  sun.shadow.mapSize.width = 2048;
  sun.shadow.mapSize.height = 2048;
  sun.shadow.camera.left = -20;
  sun.shadow.camera.right = 20;
  sun.shadow.camera.top = 30;
  sun.shadow.camera.bottom = -10;
  scene.add(sun);

  const altarLight = new THREE.PointLight(0xffddaa, 60, 40);
  altarLight.position.set(0, 10, ALTAR_Z + 5);
  scene.add(altarLight);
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

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.1);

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
