import * as THREE from 'three';
import { OrbitControls } from './orbit-controls.js';
import { makeEngine } from './engine.js';
import { connectControls } from './controls.js';

const stage = document.getElementById('stage');
const message = document.getElementById('viewer-message');
const reset = document.getElementById('reset-view');
let engine;
const playback = connectControls(
  (angle) => engine?.setAngle(angle),
  { onShellChange: (visible) => engine?.showShell(visible) },
);

try {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 70);
  camera.position.set(3.9, 3.25, 8.6);
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  stage.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', 'Интерактивная 3D-модель двигателя в разрезе');
  renderer.domElement.setAttribute('role', 'img');

  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.target.set(0, 2.45, 0);
  orbit.enableDamping = true;
  orbit.enablePan = false;
  orbit.minDistance = 5.2;
  orbit.maxDistance = 17;
  orbit.maxPolarAngle = Math.PI * 0.67;
  orbit.update();
  orbit.saveState();
  reset.disabled = false;
  reset.addEventListener('click', () => orbit.reset());

  scene.add(new THREE.HemisphereLight(0xdbf8ff, 0x4c5761, 2.5));
  const key = new THREE.DirectionalLight(0xffe6bb, 2.55);
  key.position.set(-4, 7, 5);
  scene.add(key);
  const edge = new THREE.DirectionalLight(0x7ae2ff, 2.2);
  edge.position.set(5, 6, -6);
  scene.add(edge);
  engine = makeEngine(THREE);
  scene.add(engine.root);

  const grid = new THREE.GridHelper(12, 24, 0x294f5f, 0x3e5a65);
  grid.material.opacity = 0.35;
  grid.material.transparent = true;
  grid.position.y = -0.02;
  scene.add(grid);

  const resize = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = stage;
    camera.aspect = clientWidth / Math.max(1, clientHeight);
    camera.zoom = Math.min(1, camera.aspect / 0.88);
    camera.updateProjectionMatrix();
    renderer.setSize(clientWidth, clientHeight, false);
  });
  resize.observe(stage);
  let previous = performance.now();
  renderer.setAnimationLoop((now) => {
    playback.tick((now - previous) / 1000, !document.hidden);
    previous = now;
    orbit.update();
    renderer.render(scene, camera);
  });
  message.hidden = true;
  renderer.domElement.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    message.textContent = 'Графический контекст потерян. Если модель не восстановится, обновите страницу.';
    message.hidden = false;
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => { message.hidden = true; });
  window.addEventListener('pagehide', (event) => {
    if (event.persisted) return;
    resize.disconnect();
    orbit.dispose();
    renderer.setAnimationLoop(null);
    renderer.dispose();
  });
} catch (error) {
  message.textContent = 'Не удалось запустить 3D. Проверьте поддержку WebGL 2 в браузере.';
  console.error(error);
}
