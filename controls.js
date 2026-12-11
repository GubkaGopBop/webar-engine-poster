import { cycleAt, phases, radius, rodLength, shaftY, wrapAngle } from './cycle.js';

function describeParts(frame) {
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

  return { piston, valves, phase: phases[frame.index].text };
}

// Текст не подменяется рывком: старый уходит вверх, новый поднимается снизу.
// Если текст меняется снова до конца анимации, показывается последний.
const swaps = new WeakMap();
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function swapText(element, text, immediate = false) {
  if (!element) return;
  let state = swaps.get(element);
  if (!state) { state = { busy: false, pending: null }; swaps.set(element, state); }
  if (text === (state.pending ?? element.textContent)) return;
  if (immediate || reducedMotion() || document.hidden || !element.animate) {
    state.pending = null;
    element.textContent = text;
    return;
  }
  state.pending = text;
  if (!state.busy) runSwap(element, state);
}

function runSwap(element, state) {
  state.busy = true;
  const leaving = element.animate(
    [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-6px)' }],
    { duration: 120, easing: 'ease-in', fill: 'forwards' },
  );
  leaving.onfinish = () => {
    element.textContent = state.pending;
    state.pending = null;
    const entering = element.animate(
      [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }],
      { duration: 260, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    );
    leaving.cancel();
    entering.onfinish = entering.oncancel = () => {
      state.busy = false;
      if (state.pending !== null) runSwap(element, state);
    };
  };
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
  const stateLine = $('phase-state');
  const statePiston = $('state-piston');
  const stateValves = $('state-valves');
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
    const first = lastPhase === -1;
    const parts = describeParts(frame);
    if (stateLine) {
      swapText(phaseText, parts.phase, first);
      swapText(statePiston, parts.piston, first);
      swapText(stateValves, parts.valves, first);
    } else {
      swapText(phaseText, parts.piston + ' ' + parts.phase + ' ' + parts.valves, first);
    }
    if (frame.index !== lastPhase) {
      const phase = phases[frame.index];
      swapText(phaseTitle, phase.name, first);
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
