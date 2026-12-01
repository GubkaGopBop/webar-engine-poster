import { cycleAt, phases, wrapAngle } from './cycle.js';

export function connectControls(renderAngle, { initialPlay = false, onShellChange } = {}) {
  const $ = (id) => document.getElementById(id);
  const phaseButtons = [...document.querySelectorAll('[data-phase]')];
  const angleLabel = $('angle-value');
  const angleInput = $('angle');
  const play = $('play');
  const speed = $('speed');
  let angle = 90;
  let playing = initialPlay && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lastPhase = -1;

  function update() {
    const frame = cycleAt(angle);
    if (frame.index !== lastPhase) {
      const phase = phases[frame.index];
      $('phase-name').textContent = phase.name;
      $('phase-text').textContent = phase.text;
      $('phase-card').style.setProperty('--phase-color', phase.color);
      if ($('piston-state')) $('piston-state').textContent = phase.move;
      if ($('valve-state')) $('valve-state').textContent = phase.valves;
      phaseButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === frame.index)));
      lastPhase = frame.index;
    }
    if (angleInput) angleInput.value = String(Math.floor(frame.wrapped));
    if (angleLabel) angleLabel.textContent = Math.floor(frame.wrapped) + '° / 720°';
    renderAngle(frame.wrapped);
  }

  function setPlaying(next) {
    playing = next;
    play.textContent = playing ? 'Пауза' : 'Воспроизвести';
    play.setAttribute('aria-pressed', String(playing));
  }
  play.addEventListener('click', () => setPlaying(!playing));
  angleInput?.addEventListener('input', () => {
    setPlaying(false);
    angle = Number(angleInput.value);
    update();
  });
  phaseButtons.forEach((button, index) => button.addEventListener('click', () => {
    setPlaying(false);
    angle = phases[index].sample;
    update();
  }));
  $('shell')?.addEventListener('change', (event) => onShellChange?.(event.target.checked));
  setPlaying(playing);
  update();

  return {
    tick(seconds, visible = true) {
      if (!playing || !visible) return;
      angle = wrapAngle(angle + Math.min(seconds, 0.05) * 90 * Number(speed?.value ?? 1));
      update();
    },
  };
}
