import { cycleAt, phases, radius, rodLength, shaftY, wrapAngle } from './cycle.js';

function describeFrame(frame) {
  const turn = frame.wrapped % 360;
  let piston = turn < 180 ? 'Поршень опускается.' : 'Поршень поднимается.';
  if (turn === 0) piston = 'Поршень в верхней мёртвой точке.';
  if (turn === 180) piston = 'Поршень в нижней мёртвой точке.';

  const intakeOpen = frame.intakeLift > 0;
  const exhaustOpen = frame.exhaustLift > 0;
  let valves = 'Оба клапана закрыты.';
  if (intakeOpen && exhaustOpen) valves = 'Оба клапана открыты.';
  else if (intakeOpen) valves = 'Впускной клапан открыт, выпускной закрыт.';
  else if (exhaustOpen) valves = 'Выпускной клапан открыт, впускной закрыт.';

  return piston + ' ' + phases[frame.index].text + ' ' + valves;
}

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
  const phaseText = $('phase-text');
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
    const description = describeFrame(frame);
    if (phaseText.textContent !== description) phaseText.textContent = description;
    if (frame.index !== lastPhase) {
      const phase = phases[frame.index];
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
    play.textContent = playing ? 'Пауза' : 'Запустить';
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
