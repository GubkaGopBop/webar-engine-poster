import { connectControls } from './controls.js';
import { makeEngine, makeStudioEnvironment } from './engine.js';

const status = document.getElementById('tracking-status');
const controls = document.getElementById('ar-controls');
const guide = document.getElementById('target-guide');
const errorPanel = document.getElementById('camera-error');
let liveVideo;
let watch;
let found = false;
let closing = false;
let environment;

function state(next, message) {
  status.dataset.state = next;
  status.textContent = message;
  guide.hidden = next !== 'searching';
  errorPanel.hidden = next !== 'error';
}

function stopCamera() {
  const video = liveVideo ?? document.getElementById('arjs-video');
  if (!video?.srcObject) return;
  for (const track of video.srcObject.getTracks()) track.stop();
  video.srcObject = null;
}

function fail(message) {
  clearTimeout(watch);
  state('error', message);
  controls.hidden = true;
  found = false;
}

function loadScript(path) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = path;
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
}

document.getElementById('restart').addEventListener('click', () => location.reload());
window.addEventListener('pagehide', () => {
  closing = true;
  stopCamera();
  environment?.dispose();
});
window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload();
});
window.addEventListener('camera-error', () => {
  fail('Не удалось открыть камеру. Разрешите сайту доступ к ней и закройте приложения, которые её используют.');
});
window.addEventListener('arjs-video-loaded', (event) => {
  liveVideo = event.detail?.component ?? document.getElementById('arjs-video');
  if (closing) {
    stopCamera();
    return;
  }
  clearTimeout(watch);
  state('searching', 'Наведите камеру на поршень. Чёрная рамка должна целиком попасть в кадр.');
  liveVideo?.srcObject?.getVideoTracks().forEach((track) => track.addEventListener('ended', () => {
    if (!closing) fail('Камера отключилась.');
  }, { once: true }));
});

async function start() {
  if (!window.isSecureContext) {
    fail('Откройте страницу по HTTPS, чтобы включить камеру.');
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    fail('Этот браузер не даёт сайту доступ к камере. Откройте страницу в другом браузере.');
    return;
  }
  try {
    await loadScript('./aframe-1.6.0.min.js');
    await loadScript('./aframe-ar-3.4.7.js');
    const A = window.AFRAME;
    const T = A.THREE;
    const probe = document.createElement('canvas').getContext('webgl2');
    if (!probe) {
      fail('Для показа модели в AR нужен WebGL 2.');
      return;
    }
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    A.registerComponent('engine-overlay', {
      init() {
        const engine = makeEngine(T);
        const scene = this.el.sceneEl;
        const lightModel = () => {
          if (closing || !scene.renderer) return;
          environment = makeStudioEnvironment(T, scene.renderer);
          scene.object3D.environment = environment.texture;
        };
        if (scene.renderer) lightModel();
        else scene.addEventListener('renderstart', lightModel, { once: true });
        engine.root.scale.setScalar(0.18);
        engine.root.position.set(0, 0.036, -0.12);
        engine.root.rotation.y = -0.24;
        this.el.setObject3D('engine', engine.root);
        this.playback = connectControls(engine.setAngle, { initialPlay: true });
        this.el.addEventListener('markerFound', () => {
          found = true;
          controls.hidden = false;
          state('found', 'Метка найдена');
        });
        this.el.addEventListener('markerLost', () => {
          found = false;
          controls.hidden = true;
          state('searching', 'Метка потеряна. Верните её в кадр целиком.');
        });
      },
      tick(_time, delta) {
        this.playback?.tick(delta / 1000, found && !document.hidden);
      },
    });
    if (closing) return;
    watch = setTimeout(() => {
      if (status.dataset.state === 'loading') {
        status.textContent = 'Разрешите браузеру включить камеру.';
      }
    }, 8500);
    document.body.prepend(document.getElementById('ar-scene').content.cloneNode(true));
  } catch (error) {
    fail('Не удалось загрузить AR. Проверьте соединение и попробуйте ещё раз.');
    stopCamera();
    console.error(error);
  }
}

state('loading', 'Запуск камеры…');
void start();
