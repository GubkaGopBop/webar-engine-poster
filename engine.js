import { chamberCeiling, cycleAt, phases, pistonTopOffset, radius, rodLength, shaftY } from './cycle.js';

export function makeEngine(T) {
  const root = new T.Group();
  const metal = (color, metalness = 0.4, roughness = 0.35) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const caseMetal = metal(0x466064, 0.55, 0.41);
  const darkSteel = metal(0x364043, 0.74, 0.33);
  const rim = metal(0x849593, 0.71, 0.3);
  const steel = metal(0xb8c3c0, 0.85, 0.22);
  const gold = metal(0xd29558, 0.74, 0.27);
  const gasket = metal(0x88442d, 0.48, 0.47);
  const recess = metal(0x10191b, 0.22, 0.55);
  const intakeMat = metal(0x409a8d, 0.56, 0.29);
  const exhaustMat = metal(0xb55a35, 0.57, 0.31);
  const ceramic = metal(0xf5ebd7, 0.08, 0.32);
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
  function turned(profile, material, x, y, z, parent) {
    const points = profile.map(([r, height]) => new T.Vector2(r, height));
    return mesh(new T.LatheGeometry(points, 56), material, x, y, z, parent);
  }
  function section(outer, inner, height, y, material, start, span, bevel = 0.009) {
    const cross = new T.Shape();
    cross.absarc(0, 0, outer, start, start + span, false);
    cross.absarc(0, 0, inner, start + span, start, true);
    cross.closePath();
    const geo = new T.ExtrudeGeometry(cross, {
      depth: height, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 40,
    });
    const item = mesh(geo, [steel, material], 0, y + height / 2, 0, surface);
    item.rotation.x = Math.PI / 2;
    return item;
  }

  box(2.94, 0.12, 2.26, darkSteel, 0, 0.061, 0);
  box(2.84, 0.032, 2.16, rim, 0, 0.136, 0);
  box(2.72, 0.13, 2.04, caseMetal, 0, 0.21, 0);
  for (const x of [-1.23, 1.23]) {
    for (const z of [-0.86, 0.86]) {
      cylinder(0.123, 0.027, darkSteel, x, 0.286, z);
      cylinder(0.088, 0.061, steel, x, 0.318, z, root, 6);
    }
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
  section(0.862, 0.645, 2.51, 2.89, caseMetal, start, span);
  for (let i = 0; i < 13; i++) {
    const y = 1.74 + i * 0.184;
    const radius = 1.041 - (i < 2 ? (2 - i) * 0.045 : 0);
    section(radius, 0.838, 0.045, y, rim, start, span, 0.006);
  }
  section(1.04, 0.641, 0.037, 4.14, gasket, start, span, 0.004);
  section(1.075, 0.639, 0.29, 4.31, caseMetal, start, span, 0.021);
  section(1.10, 0.641, 0.056, 4.47, rim, start, span);
  box(1.66, 0.11, 0.36, caseMetal, 0, 4.50, -0.32, surface);
  for (const x of [-0.81, 0.81]) {
    cylinder(0.105, 0.065, steel, x, 4.55, -0.45, surface, 6);
    cylinder(0.098, 0.034, darkSteel, x, 4.51, -0.45, surface, 22);
  }

  const crank = new T.Group();
  crank.position.y = shaftY;
  root.add(crank);
  disc(0.151, 2.15, steel, 0, 0, 0, crank);
  for (const z of [-0.35, 0.35]) {
    disc(0.443, 0.15, darkSteel, 0, -0.15, z, crank);
    // Recess both web faces just inside the circular ends.
    box(0.40, 0.67, 0.144, steel, 0, 0.285, z, crank);
    disc(0.211, 0.15, steel, 0, radius, z, crank);
  }
  disc(0.113, 0.80, gold, 0, radius, 0, crank);
  const flywheelZ = 0.96;
  const plate = turned([[0,-0.076],[0.69,-0.076],[0.786,-0.058],[0.786,0.053],
    [0.746,0.071],[0.66,0.071],[0.641,0.039],[0.239,0.039],[0.224,0.113],[0,0.113]],
  darkSteel, 0, 0, flywheelZ, crank);
  plate.rotation.x = Math.PI / 2;
  ring(0.696, 0.034, steel, 0, 0, flywheelZ + 0.071, crank);
  ring(0.664, 0.009, rim, 0, 0, flywheelZ + 0.085, crank);
  disc(0.158, 0.098, steel, 0, 0, flywheelZ + 0.117, crank, 8);
  disc(0.073, 0.012, darkSteel, 0, 0, flywheelZ + 0.17, crank, 6);
  for (let i = 0; i < 38; i++) {
    const a = i * 2 * Math.PI / 38;
    const tooth = box(0.056, 0.084, 0.116, rim, Math.sin(a) * 0.795, Math.cos(a) * 0.795, flywheelZ, crank);
    tooth.rotation.z = -a;
  }
  for (let i = 0; i < 6; i++) {
    const a = i * 2 * Math.PI / 6;
    const x = Math.sin(a) * 0.492;
    const y = Math.cos(a) * 0.492;
    ring(0.092, 0.014, rim, x, y, flywheelZ + 0.051, crank);
    disc(0.075, 0.016, recess, x, y, flywheelZ + 0.044, crank, 24);
  }
  disc(0.077, 0.025, gold, 0, 0.69, flywheelZ + 0.10, crank, 12);

  const rod = new T.Group();
  root.add(rod);
  const rodFace = new T.Shape();
  rodFace.moveTo(-0.174, 0.08);
  rodFace.lineTo(0.174, 0.08);
  rodFace.quadraticCurveTo(0.091, rodLength * 0.61, 0.116, rodLength - 0.075);
  rodFace.lineTo(-0.116, rodLength - 0.075);
  rodFace.quadraticCurveTo(-0.091, rodLength * 0.61, -0.174, 0.08);
  mesh(new T.ExtrudeGeometry(rodFace, {depth:0.14,bevelEnabled:true,bevelSize:0.025,bevelThickness:0.019,bevelSegments:2}),
    steel, 0, 0, -0.07, rod);
  box(0.075, rodLength - 0.42, 0.025, darkSteel, 0, rodLength / 2, 0.088, rod);
  disc(0.226, 0.205, steel, 0, 0, 0, rod);
  disc(0.153, 0.205, steel, 0, rodLength, 0, rod);
  ring(0.133, 0.025, gold, 0, 0, 0.117, rod);
  disc(0.09, 0.032, darkSteel, 0, 0, 0.128, rod, 10);

  const piston = new T.Group();
  root.add(piston);
  turned([[0,-0.13],[0.53,-0.13],[0.592,-0.081],[0.599,0.21],[0.607,0.244],
    [0.607,0.452],[0.576,0.48],[0,0.48]], gold, 0, 0, 0, piston);
  for (const y of [0.285, 0.342, 0.399]) {
    turned([[0.605,y-0.01],[0.613,y-0.01],[0.613,y+0.01],[0.605,y+0.01]], darkSteel, 0, 0, 0, piston);
  }
  const crownRing = ring(0.509, 0.013, gold, 0, 0.481, 0, piston);
  crownRing.rotation.x = Math.PI / 2;
  disc(0.122, 0.04, darkSteel, 0, 0, 0.60, piston);
  disc(0.077, 0.05, steel, 0, 0, 0.624, piston);

  function valve(x, material) {
    const item = new T.Group();
    item.position.set(x, 4.18, 0.16);
    root.add(item);
    cylinder(0.172, 0.065, material, 0, 0, 0, item);
    cylinder(0.048, 0.59, material, 0, 0.29, 0, item, 18);
    cylinder(0.121, 0.072, material, 0, 0.60, 0, item, 24);
    const coil = new T.CatmullRomCurve3(Array.from({ length: 49 }, (_, i) => {
      const a = i * Math.PI / 6;
      return new T.Vector3(Math.cos(a) * 0.091, 0.36 + i * 0.0045, Math.sin(a) * 0.091);
    }));
    mesh(new T.TubeGeometry(coil, 48, 0.012, 6, false), steel, 0, 0, 0, item);
    const port = cylinder(0.118, 0.51, material, Math.sign(x) * 0.83, 4.31, -0.055, root, 22);
    port.rotation.z = Math.PI / 2;
    const flange = cylinder(0.166, 0.058, material, Math.sign(x)*1.07, 4.31, -0.055, root, 26);
    flange.rotation.z = Math.PI / 2;
    return item;
  }
  const intake = valve(-0.385, intakeMat);
  const exhaust = valve(0.385, exhaustMat);
  cylinder(0.085, 0.28, ceramic, 0, 4.48, 0.10);
  for (const y of [4.48, 4.52, 4.56]) cylinder(0.095, 0.017, ceramic, 0, y, 0.10);
  cylinder(0.117, 0.071, steel, 0, 4.32, 0.10, root, 6);
  cylinder(0.049, 0.18, steel, 0, 4.213, 0.10);
  const spark = mesh(new T.IcosahedronGeometry(0.16, 0), glow, 0, 4.115, 0.10);
  const gas = cylinder(0.583, 1, gasMat, 0, 0, 0);
  // The piston crown closes this volume. Draw the side and top cap only.
  const bottomCap = gas.geometry.groups.find((group) => group.materialIndex === 2);
  gas.geometry.setDrawRange(0, bottomCap.start);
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

export function makeStudioEnvironment(T, renderer) {
  const studio = new T.Scene();
  studio.background = new T.Color(0x6d7978);
  const panels = [
    { size: [10, 7], position: [-4, 6, 6], tone: [2.4, 2.24, 1.99] },
    { size: [2, 8], position: [5, 4, 4], tone: [1.71, 2.02, 2.16] },
    { size: [9, 3], position: [0, 7, -5], tone: [2.0, 2.2, 2.1] },
  ];
  for (const { size, position, tone } of panels) {
    const panel = new T.Mesh(new T.PlaneGeometry(...size), new T.MeshBasicMaterial({
      color: new T.Color(...tone), side: T.DoubleSide,
    }));
    panel.position.set(...position);
    panel.lookAt(0, 1.9, 0);
    studio.add(panel);
  }
  const generator = new T.PMREMGenerator(renderer);
  const environment = generator.fromScene(studio, 0.035);
  generator.dispose();
  for (const panel of studio.children) {
    panel.geometry.dispose();
    panel.material.dispose();
  }
  return environment;
}
