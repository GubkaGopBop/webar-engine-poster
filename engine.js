import { chamberCeiling, cycleAt, exhaustEvent, intakeEvent, valveLift, phases, pistonTopOffset, radius, rodLength, shaftY } from './cycle.js';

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
    cylinder(0.066, 2.82, rim, x, 2.93, -0.40, surface, 14);
    cylinder(0.12, 0.07, steel, x, 4.34, -0.40, surface, 6);
  }
  // The missing sector exposes the piston, valves and chamber from the front.
  const start = 2.64;
  const span = 4.14;
  section(0.862, 0.615, 2.51, 2.89, caseMetal, start, span);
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
  // Main journals end at the webs; the offset pin carries the connecting rod.
  disc(0.151, 0.72, steel, 0, 0, 0.72, crank);
  // The main journal steps down before the timing sprocket. The belt
  // runs on the teeth, with the smaller shaft and its fastener inside the hub.
  disc(0.151, 0.70, steel, 0, 0, -0.71, crank);
  disc(0.066, 0.185, steel, 0, 0, -1.124, crank);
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
  function rodEye(outer, bore, y) {
    const eye = turned([[bore,-0.103],[outer,-0.103],[outer,0.103],[bore,0.103],[bore,-0.103]],
      steel, 0, y, 0, rod);
    eye.rotation.x = Math.PI / 2;
  }
  rodEye(0.226, 0.114, 0);
  rodEye(0.153, 0.079, rodLength);
  ring(0.133, 0.025, gold, 0, 0, 0.117, rod);


  const piston = new T.Group();
  root.add(piston);
  turned([[0.505,0.19],[0.505,-0.13],[0.53,-0.13],[0.592,-0.081],[0.599,0.21],[0.607,0.244],
    [0.607,0.452],[0.576,0.48],[0,0.48]], gold, 0, 0, 0, piston);
  for (const y of [0.285, 0.342, 0.399]) {
    turned([[0.605,y-0.01],[0.613,y-0.01],[0.613,y+0.01],[0.605,y+0.01]], darkSteel, 0, 0, 0, piston);
  }
  const crownRing = ring(0.509, 0.013, gold, 0, 0.481, 0, piston);
  crownRing.rotation.x = Math.PI / 2;
  disc(0.078, 1.214, steel, 0, 0, 0, piston);
  for (const z of [-0.598, 0.598]) disc(0.085, 0.010, darkSteel, 0, 0, z, piston);

  // The head closes the bore; both valve throats and the plug have real openings.
  const deck = new T.Shape();
  deck.absarc(0, 0, 0.67, 0, 2 * Math.PI, false);
  for (const [x, z, bore] of [[-0.385,0.16,0.182],[0.385,0.16,0.182],[0,0.10,0.052]]) {
    const hole = new T.Path();
    hole.absarc(x, -z, bore, 0, 2 * Math.PI, true);
    deck.holes.push(hole);
  }
  const roof = mesh(new T.ExtrudeGeometry(deck, {depth: 0.048, bevelEnabled: false, curveSegments: 36}),
    caseMetal, 0, chamberCeiling, 0, surface);
  roof.rotation.x = -Math.PI / 2;
  box(1.70, 0.072, 0.11, caseMetal, 0, 4.49, 0.31, surface);

  const camY = 5.05;
  const rollerRadius = 0.044;
  const baseCircle = 0.145;
  const rollerY = camY - baseCircle - rollerRadius;
  const valveY = 4.18;
  const springSeatY = 4.43;
  const springLength = valveY + 0.564 - springSeatY;
  const beltZ = -1.16;

  // Envelope of the roller in cam coordinates, using the same lift law as the valve.
  function camProfile(event) {
    const pitch = Array.from({ length: 240 }, (_, i) => {
      const a = i * 2 * Math.PI / 240;
      const r = baseCircle + rollerRadius + valveLift(i * 3, event);
      return new T.Vector2(r * Math.sin(a), -r * Math.cos(a));
    });
    const contour = pitch.map((point, i) => {
      const tangent = pitch[(i + 1) % pitch.length].clone()
        .sub(pitch[(i + pitch.length - 1) % pitch.length]).normalize();
      return point.clone().add(new T.Vector2(-tangent.y, tangent.x).multiplyScalar(rollerRadius));
    });
    return new T.ExtrudeGeometry(new T.Shape(contour), { depth: 0.105, bevelEnabled: false });
  }

  function pulley(r, teeth, parent, z) {
    disc(r, 0.096, darkSteel, 0, 0, z, parent, teeth * 2);
    for (let i = 0; i < teeth; i++) {
      const a = i * 2 * Math.PI / teeth;
      const tooth = box(0.023, 0.014, 0.087, rim, r * Math.sin(a), r * Math.cos(a), z, parent);
      tooth.rotation.z = -a;
    }
  }
  pulley(0.110, 16, crank, beltZ);
  disc(0.085, 0.018, rim, 0, 0, beltZ - 0.056, crank);
  disc(0.055, 0.027, steel, 0, 0, beltZ - 0.075, crank, 6);

  function valve(x, material, event) {
    const item = new T.Group();
    item.position.set(x, valveY, 0.16);
    root.add(item);
    turned([[0,-0.029],[0.146,-0.029],[0.172,-0.012],[0.15,0.011],
      [0.061,0.036],[0.034,0.075],[0.034,0.61],[0,0.61]], material, 0, 0, 0, item);
    turned([[0.146,0.011],[0.172,-0.012],[0.185,-0.012],[0.185,0.027],[0.146,0.027]],
      darkSteel, x, valveY, 0.16, surface);
    cylinder(0.12, 0.072, steel, 0, 0.60, 0, item, 28);
    cylinder(0.122, 0.028, darkSteel, x, springSeatY - 0.014, 0.16, surface);
    const coil = new T.CatmullRomCurve3(Array.from({ length: 65 }, (_, i) => {
      const a = i * Math.PI / 8;
      return new T.Vector3(Math.cos(a) * 0.091, springLength * i / 64, Math.sin(a) * 0.091);
    }));
    const spring = mesh(new T.TubeGeometry(coil, 64, 0.012, 8, false), steel, x, springSeatY, 0.16);
    for (const z of [-0.068, 0.068]) box(0.05, 0.076, 0.026, darkSteel, 0, 0.650, z, item);
    disc(rollerRadius, 0.108, rim, 0, rollerY - valveY, 0, item);
    const cam = new T.Group();
    root.add(cam);
    cam.position.set(x, camY, 0);
    mesh(camProfile(event), darkSteel, 0, 0, 0.108, cam);
    disc(0.05, 1.54, steel, 0, 0, -0.48, cam);
    pulley(0.230, 32, cam, beltZ);
    for (const z of [-0.45, 0.31]) {
      box(0.112, 0.54, 0.102, caseMetal, x, 4.77, z, surface);
      disc(0.091, 0.1, caseMetal, x, camY, z, surface);
    }
    const sign = Math.sign(x);
    const duct = new T.CatmullRomCurve3([
      new T.Vector3(x, 4.21, 0.16), new T.Vector3(x + sign * 0.05, 4.30, 0.16),
      new T.Vector3(sign * 0.65, 4.33, 0.12), new T.Vector3(sign * 1.12, 4.33, 0.12)
    ]);
    const pipe = material.clone();
    pipe.side = T.DoubleSide;
    mesh(new T.TubeGeometry(duct, 20, 0.116, 28, false), pipe, 0, 0, 0, surface);
    const flange = turned([[0.116,0],[0.166,0],[0.166,0.035],[0.116,0.035]],
      material, sign * 1.09, 4.33, 0.12, surface);
    flange.rotation.z = -sign * Math.PI / 2;
    return (lift, theta) => {
      item.position.y = valveY - lift;
      spring.scale.y = (springLength - lift) / springLength;
      cam.rotation.z = -theta / 2;
    };
  }
  const intake = valve(-0.385, intakeMat, intakeEvent);
  const exhaust = valve(0.385, exhaustMat, exhaustEvent);

  // The straight belt spans meet each pitch circle at its common external tangent.
  const beltPath = new T.Shape();
  const halfSpacing = 0.385;
  // Belt pitch line is 0.004 above the inner surface: radii 0.120 and 0.240.
  const lowerR = 0.116, upperR = 0.236;
  const rise = camY - shaftY;
  const tangent = -Math.atan2(halfSpacing, rise) - Math.asin((upperR-lowerR)/Math.hypot(halfSpacing,rise));
  function beltLoop(offset) {
    const path = new T.Path();
    path.absarc(0, shaftY, lowerR + offset, Math.PI - tangent, 2*Math.PI + tangent, false);
    path.absarc(halfSpacing, camY, upperR + offset, tangent, Math.PI/2, false);
    path.absarc(-halfSpacing, camY, upperR + offset, Math.PI/2, Math.PI-tangent, false);
    path.closePath();
    return path.getPoints(48);
  }
  beltPath.setFromPoints(beltLoop(0.018));
  beltPath.holes.push(new T.Path(beltLoop(0).reverse()));
  mesh(new T.ExtrudeGeometry(beltPath, { depth: 0.072, bevelEnabled: false }), recess, 0, 0, beltZ - 0.036);
  cylinder(0.085, 0.28, ceramic, 0, 4.48, 0.10);
  for (const y of [4.48, 4.52, 4.56]) cylinder(0.095, 0.017, ceramic, 0, y, 0.10);
  cylinder(0.117, 0.071, steel, 0, 4.32, 0.10, root, 6);
  cylinder(0.048, 0.166, ceramic, 0, 4.217, 0.10);
  cylinder(0.013, 0.031, steel, 0, 4.124, 0.10);
  box(0.013, 0.081, 0.017, steel, 0.042, 4.13, 0.10);
  box(0.049, 0.012, 0.015, steel, 0.021, 4.092, 0.10);
  const flash = new T.MeshBasicMaterial({ color: 0xe9f3ff });
  const spark = mesh(new T.IcosahedronGeometry(0.012, 1), flash, 0, 4.103, 0.10);
  // The head and the piston already form the ends of the gas volume.
  const gas = mesh(new T.CylinderGeometry(0.583, 0.583, 1, 36, 1, true), gasMat, 0, 0, 0);
  const particles = [];
  for (let i = 0; i < 28; i++) {
    particles.push(mesh(new T.SphereGeometry(0.013 + i % 3 * 0.004, 7, 5), glow, 0, 0, 0));
  }

  function setAngle(angle) {
    const frame = cycleAt(angle);
    crank.rotation.z = -frame.theta;
    rod.position.set(frame.pinX, frame.pinY, 0);
    rod.rotation.z = Math.asin(frame.pinX / rodLength);
    piston.position.y = frame.pistonY;
    intake(frame.intakeLift, frame.theta);
    exhaust(frame.exhaustLift, frame.theta);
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
