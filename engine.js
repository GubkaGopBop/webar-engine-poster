import { chamberCeiling, cycleAt, phases, pistonTopOffset, radius, rodLength, shaftY } from './cycle.js';

export function makeEngine(T) {
  const root = new T.Group();
  const metal = (color, metalness = 0.4, roughness = 0.35) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const caseMetal = metal(0x28586a);
  const darkSteel = metal(0x172b38);
  const rim = metal(0x738a99, 0.54);
  const steel = metal(0x99b3c3, 0.49);
  const gold = metal(0xffb965, 0.43);
  const intakeMat = metal(0x43ccd5, 0.25);
  const exhaustMat = metal(0xe98e6b, 0.25);
  const ceramic = metal(0xe7edf1, 0.12);
  const gasMat = new T.MeshBasicMaterial({ color: phases[0].color, transparent: true, opacity: 0.25, depthWrite: false });
  const glow = new T.MeshBasicMaterial({ color: 0xffc460, transparent: true, opacity: 0.7, depthWrite: false });
  const surface = new T.Group();
  root.add(surface);

  function mesh(geometry, material, x, y, z, parent = root) {
    const item = new T.Mesh(geometry, material);
    item.position.set(x, y, z);
    parent.add(item);
    return item;
  }
  const box = (w, h, d, mat, x, y, z, parent) => mesh(new T.BoxGeometry(w, h, d), mat, x, y, z, parent);
  function cylinder(r, h, mat, x, y, z, parent, segments = 36) {
    return mesh(new T.CylinderGeometry(r, r, h, segments), mat, x, y, z, parent);
  }
  function disc(r, depth, mat, x, y, z, parent, segments) {
    const item = cylinder(r, depth, mat, x, y, z, parent, segments);
    item.rotation.x = Math.PI / 2;
    return item;
  }
  function ring(radius, tube, mat, x, y, z, parent) {
    return mesh(new T.TorusGeometry(radius, tube, 8, 36), mat, x, y, z, parent);
  }
  function section(outer, inner, height, y, material, start, span) {
    const cross = new T.Shape();
    cross.absarc(0, 0, outer, start, start + span, false);
    cross.absarc(0, 0, inner, start + span, start, true);
    cross.closePath();
    const geo = new T.ExtrudeGeometry(cross, { depth: height, bevelEnabled: false, curveSegments: 34 });
    const item = mesh(geo, material, 0, y + height / 2, 0, surface);
    item.rotation.x = Math.PI / 2;
    return item;
  }

  box(2.94, 0.15, 2.26, darkSteel, 0, 0.075, 0);
  box(2.72, 0.13, 2.04, caseMetal, 0, 0.20, 0);
  for (const x of [-1.23, 1.23]) {
    for (const z of [-0.86, 0.86]) cylinder(0.096, 0.075, rim, x, 0.29, z, root, 6);
  }
  for (const z of [-0.63, 0.63]) {
    box(1.38, 0.23, 0.31, caseMetal, 0, 0.37, z);
    box(0.48, 0.62, 0.29, caseMetal, 0, 0.61, z);
    disc(0.31, 0.19, caseMetal, 0, shaftY, z);
    ring(0.245, 0.035, rim, 0, shaftY, z + Math.sign(z) * 0.11);
  }
  for (const x of [-0.91, 0.91]) {
    box(0.16, 1.27, 0.27, caseMetal, x, 0.92, -0.51, surface);
    cylinder(0.066, 2.56, rim, x, 2.96, -0.40, surface, 14);
    cylinder(0.12, 0.07, steel, x, 4.34, -0.40, surface, 6);
  }
  // The missing sector exposes the piston, valves and chamber from the front.
  const start = 2.64;
  const span = 4.14;
  section(0.86, 0.672, 2.54, 2.89, caseMetal, start, span);
  for (const y of [1.73, 1.95, 2.23, 2.51, 2.79, 3.07, 3.35, 3.63, 3.91]) {
    section(0.997, 0.856, 0.061, y, rim, start, span);
  }
  section(1.045, 0.639, 0.34, 4.29, caseMetal, start, span);
  section(1.09, 0.641, 0.075, 4.47, rim, start, span);
  box(1.62, 0.13, 0.42, caseMetal, 0, 4.50, -0.32, surface);

  const crank = new T.Group();
  crank.position.y = shaftY;
  root.add(crank);
  disc(0.151, 2.15, steel, 0, 0, 0, crank);
  for (const z of [-0.35, 0.35]) {
    disc(0.443, 0.15, darkSteel, 0, -0.15, z, crank);
    box(0.40, 0.67, 0.15, steel, 0, 0.285, z, crank);
    disc(0.211, 0.15, steel, 0, radius, z, crank);
  }
  disc(0.113, 0.80, gold, 0, radius, 0, crank);
  const flywheelZ = 0.96;
  disc(0.811, 0.12, darkSteel, 0, 0, flywheelZ, crank);
  ring(0.699, 0.06, rim, 0, 0, flywheelZ + 0.07, crank);
  disc(0.236, 0.17, steel, 0, 0, flywheelZ + 0.07, crank);
  for (let i = 0; i < 24; i++) {
    const a = i * 2 * Math.PI / 24;
    const tooth = box(0.087, 0.122, 0.132, rim, Math.sin(a) * 0.80, Math.cos(a) * 0.80, flywheelZ, crank);
    tooth.rotation.z = -a;
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 2 * Math.PI / 5;
    disc(0.068, 0.02, rim, Math.sin(a) * 0.51, Math.cos(a) * 0.51, flywheelZ + 0.066, crank, 10);
  }
  disc(0.077, 0.025, gold, 0, 0.69, flywheelZ + 0.10, crank, 12);

  const rod = new T.Group();
  root.add(rod);
  box(0.207, rodLength - 0.29, 0.18, steel, 0, rodLength / 2, 0, rod);
  box(0.079, rodLength - 0.42, 0.027, darkSteel, 0, rodLength / 2, 0.102, rod);
  disc(0.226, 0.22, steel, 0, 0, 0, rod);
  disc(0.153, 0.22, steel, 0, rodLength, 0, rod);
  disc(0.112, 0.03, darkSteel, 0, 0, 0.122, rod);

  const piston = new T.Group();
  root.add(piston);
  cylinder(0.60, 0.58, gold, 0, 0.18, 0, piston);
  cylinder(0.613, 0.08, gold, 0, 0.44, 0, piston);
  for (const y of [0.27, 0.34, 0.405]) cylinder(0.608, 0.026, darkSteel, 0, y, 0, piston);
  disc(0.122, 0.04, darkSteel, 0, 0, 0.60, piston);
  disc(0.077, 0.05, steel, 0, 0, 0.624, piston);

  function valve(x, material) {
    const item = new T.Group();
    item.position.set(x, 4.18, 0.16);
    root.add(item);
    cylinder(0.172, 0.065, material, 0, 0, 0, item);
    cylinder(0.048, 0.59, material, 0, 0.29, 0, item, 18);
    cylinder(0.121, 0.072, material, 0, 0.60, 0, item, 24);
    const port = cylinder(0.118, 0.51, material, Math.sign(x) * 0.83, 4.31, -0.055, root, 22);
    port.rotation.z = Math.PI / 2;
    return item;
  }
  const intake = valve(-0.385, intakeMat);
  const exhaust = valve(0.385, exhaustMat);
  cylinder(0.085, 0.28, ceramic, 0, 4.48, 0.10);
  cylinder(0.117, 0.071, steel, 0, 4.32, 0.10, root, 6);
  cylinder(0.049, 0.18, steel, 0, 4.213, 0.10);
  const spark = mesh(new T.IcosahedronGeometry(0.16, 0), glow, 0, 4.115, 0.10);
  const gas = cylinder(0.583, 1, gasMat, 0, 0, 0);
  const particles = [];
  for (let i = 0; i < 28; i++) {
    particles.push(mesh(new T.SphereGeometry(0.023 + i % 3 * 0.008, 7, 5), glow, 0, 0, 0));
  }

  function setAngle(angle) {
    const frame = cycleAt(angle);
    crank.rotation.z = -frame.theta;
    rod.position.set(frame.pinX, frame.pinY, 0);
    rod.rotation.z = Math.asin(frame.pinX / rodLength);
    piston.position.y = frame.pistonY;
    intake.position.y = 4.18 - frame.intakeLift;
    exhaust.position.y = 4.18 - frame.exhaustLift;
    const bottom = frame.pistonY + pistonTopOffset;
    const height = chamberCeiling - bottom;
    gas.position.y = bottom + height / 2;
    gas.scale.y = height;
    gasMat.color.set(phases[frame.index].color);
    gasMat.opacity = [0.20, 0.29, 0.43, 0.23][frame.index];
    glow.color.set(phases[frame.index].color);
    spark.visible = frame.spark;
    particles.forEach((item, i) => {
      const spiral = i * 2.39996 + frame.progress * ([0.7, 0.12, 0.55, 0.9][frame.index]);
      const distance = 0.046 + (i % 11) * 0.045;
      const flow = (i / 28 + frame.progress * (frame.index === 0 ? -0.48 : 0.48) + 1) % 1;
      item.position.set(Math.sin(spiral) * distance, bottom + height * (0.12 + 0.77 * flow), Math.cos(spiral) * distance);
    });
  }

  setAngle(90);
  return { root, setAngle, showShell(visible) { surface.visible = visible; } };
}
