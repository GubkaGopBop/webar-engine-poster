export const phases = [
  { name: 'Впуск', angle: '0–180°', move: 'Поршень опускается', valves: 'Впуск открыт · выпуск закрыт',
    text: 'Через открытый впускной клапан в цилиндр поступает топливовоздушная смесь.', color: '#67e4e6', sample: 90 },
  { name: 'Сжатие', angle: '180–360°', move: 'Поршень поднимается', valves: 'Оба клапана закрыты',
    text: 'Поршень сжимает смесь. В конце такта свеча даёт искру.', color: '#ffe28b', sample: 270 },
  { name: 'Рабочий ход', angle: '360–540°', move: 'Поршень опускается', valves: 'Оба клапана закрыты',
    text: 'Горячие газы расширяются, толкают поршень вниз и через шатун вращают коленвал.', color: '#ff9b72', sample: 450 },
  { name: 'Выпуск', angle: '540–720°', move: 'Поршень поднимается', valves: 'Впуск закрыт · выпуск открыт',
    text: 'Поршень вытесняет отработавшие газы через открытый выпускной клапан.', color: '#b8a4ff', sample: 630 },
];

export const radius = 0.61;
export const rodLength = 1.91;
export const shaftY = 0.99;
export const pistonTopOffset = 0.48;
export const chamberCeiling = 4.17;
export const wrapAngle = (angle) => ((angle % 720) + 720) % 720;

export function cycleAt(angle) {
  const wrapped = wrapAngle(angle);
  const index = Math.floor(wrapped / 180);
  const progress = (wrapped % 180) / 180;
  const theta = wrapped * Math.PI / 180;
  const pinX = radius * Math.sin(theta);
  const pinY = shaftY + radius * Math.cos(theta);
  const pistonY = pinY + Math.sqrt(rodLength ** 2 - pinX ** 2);
  const lift = 0.19 * Math.sin(Math.PI * progress) ** 0.75;
  return {
    wrapped, index, progress, theta, pinX, pinY, pistonY,
    intakeLift: index === 0 ? lift : 0,
    exhaustLift: index === 3 ? lift : 0,
    spark: wrapped >= 354 && wrapped < 368,
  };
}
