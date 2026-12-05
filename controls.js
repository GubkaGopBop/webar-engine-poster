import { cycleAt, phases, radius, rodLength, shaftY, wrapAngle } from './cycle.js';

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

  const phaseTitle = $('cycle-title');
  const strokeLine = $('stroke-line');
  const point = $('stroke-point');
  const guide = $('stroke-guide');
  const plotX = (degrees) => 5 + 350 * degrees / 720;
  const plotY = (height) => 8 + 66 * (shaftY + rodLength + radius - height) / (2 * radius);
  if (strokeLine) {
    const points = [];
    for (let degrees = 0; degrees <= 720; degrees += 4) {
      points.push(plotX(degrees) + ' ' + plotY(cycleAt(degrees).pistonY).toFixed(2));
    }
    strokeLine.setAttribute('d', 'M' + points.join(' L'));
  }

  function update() {
    const frame = cycleAt(angle);
    if (frame.index !== lastPhase) {
      const phase = phases[frame.index];
      $('phase-text').textContent = phase.text;
      if (phaseTitle) phaseTitle.textContent = phase.name;
      phaseButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === frame.index)));
      lastPhase = frame.index;
    }
    if (angleInput) angleInput.value = String(Math.floor(frame.wrapped));
    if (angleLabel) angleLabel.textContent = Math.floor(frame.wrapped) + '°';
    if (point) {
      const x = plotX(frame.wrapped);
      point.setAttribute('cx', x);
      point.setAttribute('cy', plotY(frame.pistonY));
      guide.setAttribute('x1', x);
      guide.setAttribute('x2', x);
    }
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
