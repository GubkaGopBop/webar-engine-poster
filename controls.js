import { cycleAt, phases, radius, rodLength, shaftY, wrapAngle } from './cycle.js';

function pistonState(angle) {
  const turn = angle % 360;
  if (turn === 0) return 'В верхней мёртвой точке';
  if (turn === 180) return 'В нижней мёртвой точке';
  return turn < 180 ? 'Опускается' : 'Поднимается';
}

function valveSummary(intake, exhaust) {
  if (intake && exhaust) return 'Оба клапана открыты.';
  if (intake) return 'Впускной клапан открыт, выпускной закрыт.';
  if (exhaust) return 'Выпускной клапан открыт, впускной закрыт.';
  return 'Оба клапана закрыты.';
}

function setText(element, text) {
  if (element && element.textContent !== text) element.textContent = text;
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
  const statePiston = $('state-piston');
  const stateIntake = $('state-intake');
  const stateExhaust = $('state-exhaust');
  const strokeLine = $('stroke-line');
  const point = $('stroke-point');
  const guide = $('stroke-guide');
  const plotX = (degrees) => 5 + 350 * degrees / 720;
  const plotY = (height) => 8 + 136 * (shaftY + rodLength + radius - height) / (2 * radius);
  if (strokeLine) {
    const points = [];
    for (let degrees = 0; degrees <= 720; degrees += 4) {
      points.push(plotX(degrees) + ' ' + plotY(cycleAt(degrees).pistonY).toFixed(2));
    }
    strokeLine.setAttribute('d', 'M' + points.join(' L'));
  }

  function update() {
    const frame = cycleAt(angle);
    const phase = phases[frame.index];
    const piston = pistonState(frame.wrapped);
    const intake = frame.intakeLift > 0;
    const exhaust = frame.exhaustLift > 0;
    if (statePiston) {
      setText(phaseText, phase.text);
      setText(statePiston, piston);
      setText(stateIntake, intake ? 'Открыт' : 'Закрыт');
      setText(stateExhaust, exhaust ? 'Открыт' : 'Закрыт');
    } else {
      // В режиме AR все сведения помещаются в одной подписи.
      const motion = frame.wrapped % 180 === 0
        ? `Поршень ${piston.toLowerCase()}.`
        : phase.arText ?? phase.text;
      setText(phaseText, `${motion} ${valveSummary(intake, exhaust)}`);
    }
    if (frame.index !== lastPhase) {
      setText(phaseTitle, phase.name);
      phaseButtons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === frame.index)));
      lastPhase = frame.index;
    }
    if (angleInput) angleInput.value = String(Math.floor(frame.wrapped));
    setText(angleLabel, Math.floor(frame.wrapped) + '°');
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
