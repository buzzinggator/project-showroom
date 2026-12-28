import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { longitudeToXY } from "./astro3d.js";

export function createScene(container, onHover, config) {
  const width = container.clientWidth;
  const height = container.clientHeight;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(window.devicePixelRatio);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#0a0a10");

  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
  camera.position.set(35, 35, 45);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.target.set(0, 10, 0);

  scene.add(new THREE.AmbientLight("#ffffff", 0.4));
  const dirLight = new THREE.DirectionalLight("#ffffff", 0.8);
  dirLight.position.set(20, 50, 20);
  scene.add(dirLight);

  // Zodiac ring on the ground plane for orientation.
  const ringRadius = config?.scene?.maxRadius ?? 19;
  const ringGeo = new THREE.RingGeometry(ringRadius, ringRadius + 0.5, 64);
  const ringMat = new THREE.MeshBasicMaterial({ color: "#333", side: THREE.DoubleSide });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.5;
  scene.add(ring);

  // Zodiac markers
  const zodiac = [
    { sign: "♈︎", angle: 0 }, { sign: "♉︎", angle: 30 }, { sign: "♊︎", angle: 60 },
    { sign: "♋︎", angle: 90 }, { sign: "♌︎", angle: 120 }, { sign: "♍︎", angle: 150 },
    { sign: "♎︎", angle: 180 }, { sign: "♏︎", angle: 210 }, { sign: "♐︎", angle: 240 },
    { sign: "♑︎", angle: 270 }, { sign: "♒︎", angle: 300 }, { sign: "♓︎", angle: 330 },
  ];
  for (const { sign, angle } of zodiac) {
    const { x, z } = longitudeToXY(angle, ringRadius + 1.5);
    const sprite = createGlyphSprite(sign, "#888", 1.0);
    sprite.position.set(x, 0, z);
    scene.add(sprite);
  }

  function onResize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener("resize", onResize);

  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  function onPointerMove(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const totem = scene.getObjectByName("totem-root");
    const intersects = totem ? raycaster.intersectObjects(totem.children, true) : [];
    const hit = intersects.find((i) => i.object.userData?.body);
    if (onHover) onHover(hit ? hit.object.userData : null);
  }
  renderer.domElement.addEventListener("pointermove", onPointerMove);

  function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  return {
    scene,
    camera,
    renderer,
    controls,
    cleanup: () => {
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
    },
  };
}

export function createGlyphSprite(text, color, size = 0.7) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const fontSize = 64;
  ctx.font = `${fontSize}px sans-serif`;
  const metrics = ctx.measureText(text);
  canvas.width = Math.ceil(metrics.width) + 8;
  canvas.height = fontSize + 8;

  ctx.font = `${fontSize}px sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true });
  const sprite = new THREE.Sprite(material);
  const aspect = canvas.width / canvas.height;
  sprite.scale.set(size * aspect, size, 1);
  return sprite;
}

export function renderEventPlane(parent, eventData, config) {
  const group = new THREE.Group();
  group.position.y = eventData.y;
  group.userData = {
    eventIndex: eventData.index,
    eventLabel: eventData.label,
    isEventPlane: true,
  };

  const maxR = config.scene.maxRadius;
  const planeGeo = new THREE.CircleGeometry(maxR, 64);
  const planeMat = new THREE.MeshBasicMaterial({
    color: "#1a1a2e",
    transparent: true,
    opacity: 0.15,
    side: THREE.DoubleSide,
  });
  const plane = new THREE.Mesh(planeGeo, planeMat);
  plane.rotation.x = -Math.PI / 2;
  group.add(plane);

  for (const body of config.bodies) {
    const pos = eventData.positions[body.id];
    const glyph = createGlyphSprite(body.glyph || body.fallback, body.color, config.scene.glyphSize);
    glyph.position.set(pos.x, 0.5, pos.z);
    glyph.userData = {
      body,
      longitude: pos.longitude,
      sign: pos.sign,
      event: { label: eventData.label, bodies: eventData.bodies, ascendant: eventData.ascendant },
    };
    group.add(glyph);
  }

  const label = createGlyphSprite(eventData.label, "#ffffff", 2.4);
  label.position.set(maxR + 6, 0.4, 0);
  label.userData = { isLabel: true };
  group.add(label);

  parent.add(group);
  return group;
}

export function renderTotem(scene, sceneData, config) {
  const existing = scene.getObjectByName("totem-root");
  if (existing) scene.remove(existing);

  const root = new THREE.Group();
  root.name = "totem-root";
  const maxR = config.scene.maxRadius;

  // Earth pillar spanning all event planes.
  const topY = sceneData.maxHeight ?? 100;
  const pillarHeight = topY + 10;
  const pillarGeo = new THREE.CylinderGeometry(1.2, 1.2, pillarHeight, 32);
  const pillarMat = new THREE.MeshStandardMaterial({ color: "#2a3a4a", roughness: 0.6 });
  const pillar = new THREE.Mesh(pillarGeo, pillarMat);
  pillar.position.y = pillarHeight / 2 - 2;
  root.add(pillar);

  for (const ev of sceneData.events) {
    renderEventPlane(root, ev, config);
  }

  // Vertical lines connecting each body across time planes.
  for (const body of config.bodies) {
    const points = sceneData.events
      .map((ev) => ev.positions[body.id])
      .map((pos) => new THREE.Vector3(pos.x, pos.y, pos.z));
    if (points.length < 2) continue;

    const curve = new THREE.CatmullRomCurve3(points);
    const tubeGeo = new THREE.TubeGeometry(
      curve,
      Math.max(2, points.length * 8),
      config.scene.sunHelixTubeRadius,
      16,
      false
    );
    const bodyColor = config.bodies.find((b) => b.id === body.id).color;
    const tubeMat = new THREE.MeshBasicMaterial({
      color: bodyColor,
      transparent: false,
      opacity: 1.0,
    });
    const tube = new THREE.Mesh(tubeGeo, tubeMat);
    root.add(tube);
  }

  // Vertical timeline ruler.
  const maxHeight = sceneData.maxHeight ?? 100;
  const rulerGeo = new THREE.CylinderGeometry(0.15, 0.15, maxHeight, 16);
  const rulerMat = new THREE.MeshBasicMaterial({ color: "#666" });
  const ruler = new THREE.Mesh(rulerGeo, rulerMat);
  ruler.position.y = maxHeight / 2;
  root.add(ruler);

  // Timeline markers: year labels along the right-side ruler.
  const minDate = new Date(sceneData.events[0].utc_iso || sceneData.events[0].date);
  const maxDate = new Date(sceneData.events[sceneData.events.length - 1].utc_iso || sceneData.events[sceneData.events.length - 1].date);
  const startYear = minDate.getUTCFullYear();
  const endYear = maxDate.getUTCFullYear();
  const yearSpan = endYear - startYear;
  const step = yearSpan >= 30 ? 5 : 1;
  const firstTickYear = Math.ceil(startYear / step) * step;
  for (let year = firstTickYear; year <= endYear; year += step) {
    const yearDate = new Date(Date.UTC(year, 0, 1));
    if (yearDate < minDate || yearDate > maxDate) continue;
    const fraction = (yearDate - minDate) / (maxDate - minDate);
    const y = fraction * maxHeight;

    const tickGeo = new THREE.TorusGeometry(1.2, 0.16, 8, 24);
    const tickMat = new THREE.MeshBasicMaterial({ color: "#888" });
    const tick = new THREE.Mesh(tickGeo, tickMat);
    tick.rotation.x = -Math.PI / 2;
    tick.position.set(maxR + 10, y, 0);
    root.add(tick);

    const yearLabel = createGlyphSprite(String(year), "#ccc", 2.4);
    yearLabel.position.set(maxR + 18, y + 0.4, 0);
    root.add(yearLabel);
  }

  // Inter-event duration labels.
  for (let i = 1; i < sceneData.events.length; i++) {
    const prev = sceneData.events[i - 1];
    const cur = sceneData.events[i];
    const years = (new Date(cur.utc_iso || cur.date) - new Date(prev.utc_iso || prev.date)) / (365.25 * 24 * 60 * 60 * 1000);
    const midY = (prev.y + cur.y) / 2;
    const durationLabel = createGlyphSprite(`${years.toFixed(1)} yrs`, "#fff", 3.0);
    durationLabel.position.set(maxR + 20, midY, 0);
    durationLabel.userData = { isLabel: true };
    root.add(durationLabel);
  }

  scene.add(root);
  return root;
}
