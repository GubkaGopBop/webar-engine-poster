export const phases = [
  { name: 'Впуск', sample: 90, color: '#67e4e6',
    text: 'Поршень опускается. Через открытый впускной клапан в цилиндр поступает смесь бензина и воздуха. Выпускной клапан закрыт.' },
  { name: 'Сжатие', sample: 270, color: '#ffe28b',
    text: 'Оба клапана закрыты. Поршень поднимается и сжимает смесь. В конце такта свеча даёт искру.' },
  { name: 'Рабочий ход', sample: 450, color: '#ff9b72',
    text: 'Оба клапана закрыты. После воспламенения смеси газы расширяются и толкают поршень вниз. Через шатун поршень вращает коленвал.' },
  { name: 'Выпуск', sample: 630, color: '#b8a4ff',
    text: 'Поршень поднимается и выталкивает отработавшие газы через открытый выпускной клапан. Впускной клапан закрыт.' },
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
