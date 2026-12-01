import * as THREE from 'three';
import { OrbitControls } from './orbit-controls.js';
import { makeEngine, makeStudioEnvironment } from './engine.js';
import { connectControls } from './controls.js';

const stage = document.getElementById('stage');
const message = document.getElementById('viewer-message');
const reset = document.getElementById('reset-view');
const front = document.getElementById('front-view');
let engine;
const playback = connectControls(
  (angle) => engine?.setAngle(angle),
  { onShellChange: (visible) => engine?.showShell(visible) },
);

try {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 70);
  camera.position.set(4.32, 3.85, 8.5);
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const environment = makeStudioEnvironment(THREE, renderer);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.83;
  stage.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', 'Интерактивная 3D-модель двигателя в разрезе');
  renderer.domElement.setAttribute('role', 'img');

  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.target.set(0, 2.41, 0);
  orbit.enableDamping = true;
  orbit.enablePan = false;
  orbit.minDistance = 5.2;
  orbit.maxDistance = 17;
  orbit.maxPolarAngle = Math.PI * 0.67;
  orbit.update();
  orbit.saveState();
  reset.disabled = false;
  front.disabled = false;
  reset.addEventListener('click', () => orbit.reset());
  front.addEventListener('click', () => {
    camera.position.set(0, 2.41, 9.5);
    orbit.update();
  });

  scene.add(new THREE.HemisphereLight(0xe4f6f7, 0x3c4748, 1.42));
  const key = new THREE.DirectionalLight(0xffe5c4, 2.35);
  key.position.set(-3, 5, 4);
  scene.add(key);
  const edge = new THREE.DirectionalLight(0xc3ebee, 2.0);
  edge.position.set(5, 6, -6);
  scene.add(edge);
  engine = makeEngine(THREE);
  scene.add(engine.root);

  const grid = new THREE.GridHelper(12, 24, 0x647d7f, 0x526266);
  grid.material.opacity = 0.2;
  grid.material.transparent = true;
  grid.position.y = -0.02;
  scene.add(grid);
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 96;
  const context = shadowCanvas.getContext('2d');
  if (context) {
    const shadow = context.createRadialGradient(48, 48, 7, 48, 48, 46);
    shadow.addColorStop(0, 'rgba(0,0,0,.72)');
    shadow.addColorStop(0.62, 'rgba(0,0,0,.31)');
    shadow.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = shadow;
    context.fillRect(0, 0, 96, 96);
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.8),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shadowCanvas), transparent: true, depthWrite: false }));
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = -0.015;
    scene.add(plane);
  }

  const resize = new ResizeObserver(() => {
    const { clientWidth, clientHeight } = stage;
    camera.aspect = clientWidth / Math.max(1, clientHeight);
    camera.zoom = Math.min(0.94, camera.aspect / 0.88);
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
    environment.dispose();
    renderer.dispose();
  });
} catch (error) {
  message.textContent = 'Не удалось запустить 3D. Проверьте поддержку WebGL 2 в браузере.';
  console.error(error);
}
