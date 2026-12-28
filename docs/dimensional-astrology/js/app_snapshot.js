import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const scriptUrl = new URL(import.meta.url);
const CACHE_BUST = scriptUrl.searchParams.get("v") || "snapshot";
const __suffix = `?v=${CACHE_BUST}`;

const [{ renderTotem }, { buildSceneData }] = await Promise.all([
  import("./scene.js" + __suffix),
  import("./astro3d.js" + __suffix),
]);

const sceneContainer = document.getElementById("scene-container");
const tableWrapper = document.getElementById("astro-table-wrapper");

let _scene, _camera, _controls;

async function loadConfig() {
  const response = await fetch("data/bodies.json?v=snapshot");
  return await response.json();
}

async function loadSnapshot() {
  const response = await fetch("data/snapshot.json?v=snapshot");
  return await response.json();
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function fitCameraToTotem(camera, controls, scene, sceneData, config) {
  if (!sceneData.events.length) return;
  const maxHeight = sceneData.maxHeight ?? 25;
  const centerY = maxHeight / 2;
  const maxR = config.scene.maxRadius;

  const fovRad = (camera.fov * Math.PI) / 180;
  const distance = Math.max(
    (maxR + 20) / Math.tan(fovRad / 2),
    (maxHeight + 15) / (2 * Math.tan(fovRad / 2))
  );

  camera.position.set(distance * 0.55, centerY + distance * 0.75, distance * 0.55);
  controls.target.set(0, centerY, 0);
  controls.update();
}

function createScene(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0d0d0d");

  const camera = new THREE.PerspectiveCamera(
    50,
    container.clientWidth / container.clientHeight,
    0.1,
    2000
  );

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;

  // Ambient stars
  const starGeo = new THREE.BufferGeometry();
  const starCount = 4000;
  const positions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 400 + Math.random() * 600;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const starMat = new THREE.PointsMaterial({ color: "#ffffff", size: 1.2, sizeAttenuation: true });
  scene.add(new THREE.Points(starGeo, starMat));

  function resize() {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  }
  window.addEventListener("resize", resize);

  function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  _scene = scene;
  _camera = camera;
  _controls = controls;

  return { scene, camera, controls };
}

function renderTable(apiData) {
  if (!apiData.events.length) {
    tableWrapper.innerHTML = `<p class="muted">Add events and render to see the table.</p>`;
    return;
  }
  const rows = apiData.events
    .map((ev) => {
      return `
        <tr>
          <td>${escapeHtml(ev.label)}</td>
          <td>${capitalize(ev.bodies.sun.sign)}</td>
          <td>${capitalize(ev.bodies.moon.sign)}</td>
          <td>${capitalize(ev.ascendant.sign)}</td>
          <td class="interpretation">${escapeHtml(ev.interpretation || "")}</td>
        </tr>
      `;
    })
    .join("");

  tableWrapper.innerHTML = `
    <table id="astro-table">
      <thead>
        <tr>
          <th>Event</th>
          <th>Sun</th>
          <th>Moon</th>
          <th>Ascendant</th>
          <th>Interpretation</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

async function main() {
  const [bodiesConfig, apiData] = await Promise.all([loadConfig(), loadSnapshot()]);
  createScene(sceneContainer);
  const sceneData = buildSceneData(apiData, bodiesConfig);
  renderTotem(_scene, sceneData, bodiesConfig);
  fitCameraToTotem(_camera, _controls, _scene, sceneData, bodiesConfig);
  renderTable(apiData);
}

main().catch((err) => {
  console.error(err);
  document.getElementById("status").textContent = `Error: ${err.message}`;
});
