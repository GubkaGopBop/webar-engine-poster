export const phases = [
  { name: 'Впуск', sample: 90, color: '#67e4e6',
    arText: 'Поршень опускается. В цилиндр поступает смесь воздуха и бензина.',
    text: 'Цилиндр наполняется смесью воздуха и бензина.' },
  { name: 'Сжатие', sample: 270, color: '#ffe28b',
    arText: 'Поршень поднимается и сжимает смесь. В конце такта свеча даёт искру.',
    text: 'Поршень сжимает смесь. В конце такта свеча даёт искру.' },
  { name: 'Рабочий ход', sample: 450, color: '#ff9b72',
    text: 'Газы расширяются и толкают поршень вниз. Шатун передаёт усилие на коленвал.' },
  { name: 'Выпуск', sample: 630, color: '#b8a4ff',
    arText: 'Поршень поднимается и вытесняет отработавшие газы.',
    text: 'Поршень вытесняет отработавшие газы.' },
];

export const radius = 0.61;
export const rodLength = 1.91;
export const shaftY = 0.99;
export const pistonTopOffset = 0.48;
export const chamberCeiling = 4.17;
export const wrapAngle = (angle) => ((angle % 720) + 720) % 720;

// Illustrative valve events in crankshaft degrees. Intake opens before TDC,
// exhaust closes after TDC; the two events overlap across the cycle boundary.
export const intakeEvent = { opens: -8, duration: 208 };
export const exhaustEvent = { opens: 520, duration: 208 };
export function valveLift(angle, event) {
  const elapsed = wrapAngle(angle - event.opens);
  if (elapsed >= event.duration) return 0;
  return 0.125 * Math.sin(Math.PI * elapsed / event.duration) ** 2;
}

export function cycleAt(angle) {
  const wrapped = wrapAngle(angle);
  const index = Math.floor(wrapped / 180);
  const progress = (wrapped % 180) / 180;
  const theta = wrapped * Math.PI / 180;
  const pinX = radius * Math.sin(theta);
  const pinY = shaftY + radius * Math.cos(theta);
  const pistonY = pinY + Math.sqrt(rodLength ** 2 - pinX ** 2);
  return {
    wrapped, index, progress, theta, pinX, pinY, pistonY,
    intakeLift: valveLift(wrapped, intakeEvent),
    exhaustLift: valveLift(wrapped, exhaustEvent),
    spark: wrapped >= 348 && wrapped < 354,
  };
}
