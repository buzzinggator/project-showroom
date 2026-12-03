import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { brickTexture, floorTexture, glassTexture } from './textures.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111111);
scene.fog = new THREE.Fog(0x111111, 5, 25);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 1.7, 6);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

let overlayOpen = false;
const controls = new PointerLockControls(camera, document.body);
const blocker = document.getElementById('blocker');
const instructions = document.getElementById('instructions');

const statusMsg = document.getElementById('status-msg');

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

document.body.addEventListener('click', (e) => {
  // Ignore clicks inside overlay
  if (overlayOpen) return;
  if (document.pointerLockElement !== document.body) {
    document.body.requestPointerLock();
  }
});

// Fallback: if something else grabs pointer lock (like an iframe), release it when overlay closes is handled by pointerlockchange.

// Movement
const keys = { w: false, a: false, s: false, d: false };
document.addEventListener('keydown', (e) => { if (keys.hasOwnProperty(e.key.toLowerCase())) keys[e.key.toLowerCase()] = true; });
document.addEventListener('keyup', (e) => { if (keys.hasOwnProperty(e.key.toLowerCase())) keys[e.key.toLowerCase()] = false; });

// Room
const roomW = 16, roomH = 4, roomD = 12;
const wallMat = new THREE.MeshStandardMaterial({ map: brickTexture(), roughness: 0.8 });
const floorMat = new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.6 });
const ceilingMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.9 });

function makePlane(w, h, mat, pos, rot) {
  const geo = new THREE.PlaneGeometry(w, h);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(pos);
  mesh.rotation.set(rot.x, rot.y, rot.z);
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

makePlane(roomW, roomD, floorMat, new THREE.Vector3(0, 0, 0), { x: -Math.PI / 2, y: 0, z: 0 });
makePlane(roomW, roomD, ceilingMat, new THREE.Vector3(0, roomH, 0), { x: Math.PI / 2, y: 0, z: 0 });
makePlane(roomW, roomH, wallMat, new THREE.Vector3(0, roomH / 2, -roomD / 2), { x: 0, y: 0, z: 0 });
makePlane(roomW, roomH, wallMat, new THREE.Vector3(0, roomH / 2, roomD / 2), { x: 0, y: Math.PI, z: 0 });
makePlane(roomD, roomH, wallMat, new THREE.Vector3(-roomW / 2, roomH / 2, 0), { x: 0, y: Math.PI / 2, z: 0 });
makePlane(roomD, roomH, wallMat, new THREE.Vector3(roomW / 2, roomH / 2, 0), { x: 0, y: -Math.PI / 2, z: 0 });

// Lighting
const ambient = new THREE.AmbientLight(0xffffff, 0.4);
scene.add(ambient);
const spot = new THREE.SpotLight(0xffaa88, 200);
spot.position.set(0, roomH - 0.5, 0);
spot.angle = Math.PI / 3;
spot.penumbra = 0.5;
spot.castShadow = true;
scene.add(spot);

// Load projects and build display cases
const projects = [];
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
    document.body.requestPointerLock();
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

async function loadProjects() {
  const res = await fetch('projects.json');
  const data = await res.json();
  const positions = [
    { x: -4, z: -2 },
    { x: 0, z: -2 },
    { x: 4, z: -2 }
  ];
  data.projects.forEach((p, i) => {
    const pos = positions[i] || { x: 0, z: 0 };
    projects.push(createDisplayCase(p, pos.x, pos.z));
  });
}

function createDisplayCase(project, x, z) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  // Podium
  const podiumGeo = new THREE.BoxGeometry(2, 1.1, 1.4);
  const podiumMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.5 });
  const podium = new THREE.Mesh(podiumGeo, podiumMat);
  podium.position.y = 0.55;
  podium.castShadow = true;
  podium.receiveShadow = true;
  group.add(podium);

  // Glass case
  const glassGeo = new THREE.BoxGeometry(1.8, 1.4, 1.2);
  const glassMat = new THREE.MeshStandardMaterial({
    map: glassTexture(), transparent: true, opacity: 0.25, roughness: 0.1, metalness: 0.1
  });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.position.y = 1.8;
  glass.userData = { project };
  group.add(glass);

  // Glowing orb placeholder
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.35, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xff4444, emissive: 0xaa0000, emissiveIntensity: 1 })
  );
  orb.position.y = 1.8;
  group.add(orb);

  // Label plate
  const labelGeo = new THREE.PlaneGeometry(1.6, 0.3);
  const canvas = document.createElement('canvas');
  canvas.width = 320; canvas.height = 60;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 320, 60);
  ctx.strokeStyle = '#ff4444'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, 316, 56);
  ctx.fillStyle = '#ff4444'; ctx.font = 'bold 24px Courier New';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(project.display_title || project.name, 160, 30);
  const labelTex = new THREE.CanvasTexture(canvas);
  labelTex.colorSpace = THREE.SRGBColorSpace;
  const labelMat = new THREE.MeshBasicMaterial({ map: labelTex });
  const label = new THREE.Mesh(labelGeo, labelMat);
  label.position.set(0, 0.8, 0.71);
  group.add(label);

  scene.add(group);
  return glass;
}

// Raycasting for clicks
document.addEventListener('mousedown', (event) => {
  if (document.pointerLockElement !== document.body || overlayOpen) return;
  const mouse = new THREE.Vector2();
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(mouse, camera);
  const intersects = raycaster.intersectObjects(projects);
  if (intersects.length > 0) {
    const hit = intersects[0].object;
    if (hit.userData.project) {
      overlayOpen = true;
      document.exitPointerLock();
      openProject(hit.userData.project);
    }
  }
});

// Collision bounds (keep inside room)
const bounds = { x: roomW / 2 - 0.5, z: roomD / 2 - 0.5 };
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

    // Clamp
    camera.position.x = Math.max(-bounds.x, Math.min(bounds.x, camera.position.x));
    camera.position.z = Math.max(-bounds.z, Math.min(bounds.z, camera.position.z));
  }

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

loadProjects().then(() => {
  animate();
}).catch(err => {
  console.error('Failed to load projects:', err);
  instructions.innerHTML += `<p style="color:#f44">Error loading projects: ${err.message}</p>`;
});
