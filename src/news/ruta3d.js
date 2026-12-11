// The day's route as a model-railway diorama for the news film of the halfway stop (Parada.jsx): a block of Spanish countryside cut out
// of the earth and set on a walnut plinth with a brass plate. Hills with terraces and pines, a patchwork of fields,
// olive groves and orchards, the sea and its beach when the line runs by the coast, whitewashed villages with tiled roofs
// and a blue-domed church, a station at every town, and a little steam train in the app's colours.
//   run(from, to, seconds, onProgress): the train rolls between two points of the line (0 = first town, 1 = last);
//   view("wide" | "start" | "polop" | "end" | "train"): where the camera goes, smoothly; dive(): into the café at the stop.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const W = 8, D = 14, FLOOR = -1; // the block of land, and how deep it is cut
const STOPS = [[-1.5, 5.4], [1.4, 2.7], [-.5, 0], [1.5, -2.7], [-.2, -5.3]]; // the five towns, near end first
const COAST = new Set(["Benidorm", "Alicante", "Dénia", "Xàbia", "Calpe", "El Campello", "Villajoyosa", "Altea", "Santa Pola", "Torrevieja",
  "Guardamar", "Málaga", "Cádiz", "Gijón", "Barcelona", "Valencia", "Albufereta", "L'Alfàs", "Castellón", "Tarragona", "Teulada", "Benissa"]);

// ---------- small tools ----------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x, y, o = 4) => { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += a * noise(x * f, y * f); f *= 2.03; a *= .5; } return s; };
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const canvas2d = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const C = hex => new THREE.Color(hex);
// a primitive painted one colour, ready to merge with others into one low-poly model
const paint = (g, hex) => {
  g = g.index ? g.toNonIndexed() : g;
  const c = C(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g;
};
const piece = (g, hex, [x, y, z] = [0, 0, 0], [sx, sy, sz] = [1, 1, 1], [rx, ry, rz] = [0, 0, 0]) => {
  g.scale(sx, sy, sz); g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return paint(g, hex);
};

// a hipped roof of Roman tiles, w along x, d along z
function hipRoof(w, d, h) {
  if (w < d) return hipRoof(d, w, h).rotateY(Math.PI / 2);
  const a = w / 2, b = d / 2, r = a - b;
  const A = [-a, 0, -b], B = [a, 0, -b], Cc = [a, 0, b], Dd = [-a, 0, b], E = [-r, h, 0], F = [r, h, 0];
  const tris = [[Dd, Cc, F], [Dd, F, E], [B, A, E], [B, E, F], [Cc, B, F], [A, Dd, E], [A, B, Cc], [A, Cc, Dd]];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(tris.flat(2), 3));
  g.computeVertexNormals(); return g;
}

// ---------- painted surfaces ----------
// a whitewashed wall: a painted plinth, windows with shutters, on the ground floor a door
function wallTexture(shutter, plinth, floors) {
  const [c, x] = canvas2d(128, 128);
  x.fillStyle = "#f8f4ea"; x.fillRect(0, 0, 128, 128);
  x.fillStyle = "rgba(160,140,110,.12)"; for (let i = 0; i < 18; i++) x.fillRect(Math.random() * 128, Math.random() * 128, 6 + Math.random() * 20, 3);
  x.fillStyle = plinth; x.fillRect(0, 114, 128, 14);
  const win = (cx, cy, w, h) => { x.fillStyle = "#2d2f3a"; x.fillRect(cx - w / 2, cy - h / 2, w, h); x.fillStyle = shutter; x.fillRect(cx - w / 2 - 7, cy - h / 2, 6, h); x.fillRect(cx + w / 2 + 1, cy - h / 2, 6, h); };
  if (floors === 2) { win(34, 30, 12, 20); win(94, 30, 12, 20); win(34, 80, 12, 20); x.fillStyle = shutter; x.fillRect(84, 70, 20, 44); }
  else { win(34, 54, 14, 24); x.fillStyle = shutter; x.fillRect(80, 48, 22, 66); }
  return tex(c);
}
// the station: ochre plaster, arched doors below and windows above, the clock
function stationTexture() {
  const [c, x] = canvas2d(256, 128);
  x.fillStyle = "#f1dfb8"; x.fillRect(0, 0, 256, 128);
  x.fillStyle = "#d9b77c"; x.fillRect(0, 60, 256, 6); x.fillRect(0, 118, 256, 10);
  for (let i = 0; i < 5; i++) {
    const cx = 26 + i * 51;
    x.fillStyle = "#3a4a6e"; x.beginPath(); x.moveTo(cx - 11, 116); x.lineTo(cx - 11, 86); x.arc(cx, 86, 11, Math.PI, 0); x.lineTo(cx + 11, 116); x.fill();
    if (i !== 2) { x.fillStyle = "#2d2f3a"; x.fillRect(cx - 8, 20, 16, 26); x.fillStyle = "#3f7d5a"; x.fillRect(cx - 14, 20, 5, 26); x.fillRect(cx + 9, 20, 5, 26); }
  }
  x.fillStyle = "#fbf6ea"; x.beginPath(); x.arc(128, 32, 14, 0, 7); x.fill();
  x.strokeStyle = "#1b2f5e"; x.lineWidth = 3; x.stroke(); x.beginPath(); x.moveTo(128, 32); x.lineTo(128, 22); x.moveTo(128, 32); x.lineTo(135, 34); x.stroke();
  return tex(c);
}
// a church front: stone, a rose window, an arched door
function churchTexture() {
  const [c, x] = canvas2d(128, 128);
  x.fillStyle = "#ecdcbc"; x.fillRect(0, 0, 128, 128);
  x.strokeStyle = "rgba(150,120,80,.25)"; x.lineWidth = 1; for (let y = 8; y < 128; y += 10) { x.beginPath(); x.moveTo(0, y); x.lineTo(128, y); x.stroke(); }
  x.fillStyle = "#5a3a26"; x.beginPath(); x.moveTo(50, 128); x.lineTo(50, 92); x.arc(64, 92, 14, Math.PI, 0); x.lineTo(78, 128); x.fill();
  x.fillStyle = "#2f4f9d"; x.beginPath(); x.arc(64, 48, 12, 0, 7); x.fill(); x.strokeStyle = "#ecdcbc"; x.lineWidth = 2; for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(64, 48); x.lineTo(64 + Math.cos(k) * 12, 48 + Math.sin(k) * 12); x.stroke(); }
  return tex(c);
}
// a bell tower: openings for the bells near the top
function belfryTexture() {
  const [c, x] = canvas2d(64, 256);
  x.fillStyle = "#f3ead6"; x.fillRect(0, 0, 64, 256);
  x.fillStyle = "#2b2b33"; x.beginPath(); x.moveTo(20, 70); x.lineTo(20, 34); x.arc(32, 34, 12, Math.PI, 0); x.lineTo(44, 70); x.fill();
  x.fillRect(28, 130, 8, 16); x.fillStyle = "#d9c49a"; x.fillRect(0, 84, 64, 6); x.fillRect(0, 0, 64, 6);
  return tex(c);
}
// a tower block in Benidorm: rows of balconies
function towerTexture(tint) {
  const [c, x] = canvas2d(64, 256);
  x.fillStyle = tint; x.fillRect(0, 0, 64, 256);
  for (let y = 6; y < 256; y += 12) for (let k = 0; k < 4; k++) { x.fillStyle = "#3d5878"; x.fillRect(4 + k * 15, y, 11, 7); x.fillStyle = "rgba(255,255,255,.9)"; x.fillRect(3 + k * 15, y + 7, 13, 2); }
  return tex(c);
}
// red and cream stripes for the awning of the café, running from the wall to its edge
function awningTexture() {
  const [c, x] = canvas2d(32, 128);
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? "#fbf6ea" : "#c4572f"; x.fillRect(0, i * 16, 32, 16); }
  return tex(c);
}
// the brass plate on the plinth: the name of the line, engraved
function plateTexture(text) {
  const [c, x] = canvas2d(1024, 96);
  const g = x.createLinearGradient(0, 0, 0, 96); g.addColorStop(0, "#e9c873"); g.addColorStop(.5, "#c9a24a"); g.addColorStop(1, "#a9822e");
  x.fillStyle = g; x.fillRect(0, 0, 1024, 96);
  x.strokeStyle = "#7d5d1c"; x.lineWidth = 4; x.strokeRect(10, 10, 1004, 76);
  x.fillStyle = "#4a3410"; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "700 46px Georgia, serif";
  x.fillText(text, 512, 52);
  return tex(c);
}
// a station's name board, cream with the town in the app's ink; the halfway stop gets a coffee cup
function board(name, cup) {
  const [c, x] = canvas2d(512, 150), INK = "#1b2f5e";
  x.fillStyle = INK; x.beginPath(); x.roundRect(0, 0, 512, 150, 26); x.fill();
  x.fillStyle = "#fbf6ea"; x.beginPath(); x.roundRect(8, 8, 496, 134, 20); x.fill();
  x.fillStyle = INK; x.textAlign = "center"; x.textBaseline = "middle";
  let px = 74; do { x.font = `700 ${px}px Georgia, serif`; px -= 4; } while (x.measureText(name).width > (cup ? 330 : 440));
  x.fillText(name, cup ? 290 : 256, 80);
  if (cup) {
    x.fillStyle = "#c4572f"; x.beginPath(); x.moveTo(52, 62); x.lineTo(108, 62); x.lineTo(100, 112); x.lineTo(60, 112); x.closePath(); x.fill();
    x.strokeStyle = "#c4572f"; x.lineWidth = 7; x.beginPath(); x.arc(110, 82, 12, -1.2, 1.2); x.stroke();
    x.fillRect(42, 114, 76, 7);
    x.strokeStyle = "rgba(27,47,94,.5)"; x.lineWidth = 4; for (const sx of [68, 84]) { x.beginPath(); x.moveTo(sx, 52); x.bezierCurveTo(sx - 8, 42, sx + 8, 34, sx, 22); x.stroke(); }
  }
  return tex(c);
}

export async function routeScene(canvas, { towns }) {
  const rnd = seeded([...towns.join()].reduce((h, ch) => h * 31 + ch.charCodeAt(0) | 0, 7));
  const r = (a, b) => a + rnd() * (b - a);
  const coastal = towns.some(t => COAST.has(t));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .45;
  const camera = new THREE.PerspectiveCamera(46, 1, .05, 100);
  const std = o => new THREE.MeshStandardMaterial({ roughness: .85, ...o });
  const lowpoly = std({ vertexColors: true, flatShading: true, roughness: .9 });
  const add = (m, parent = scene, cast = true) => { m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };

  scene.add(new THREE.HemisphereLight(0xe4eef8, 0xb8976a, 1.05));
  const sun = new THREE.DirectionalLight(0xffefd2, 2.7);
  sun.position.set(-6, 10, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3; sun.shadow.normalBias = .02;
  Object.assign(sun.shadow.camera, { left: -9.5, right: 9.5, top: 9.5, bottom: -9.5, near: 1, far: 40 });
  scene.add(sun);

  // ---------- the line, and the land shaped around it ----------
  const curve = new THREE.CatmullRomCurve3(STOPS.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal");
  const up = new THREE.Vector3(0, 1, 0);
  const side = t => new THREE.Vector3().crossVectors(curve.getTangent(t), up).normalize();
  const at = i => i / (STOPS.length - 1); // a town's point on the line
  const line = curve.getSpacedPoints(300);
  const toTrack = (x, z) => { let m = 1e9; for (const p of line) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); };
  const seaX = z => coastal ? -3.1 + .5 * Math.sin(z * .5) + .25 * Math.sin(z * 1.7) : -99;

  // every station stands beside the line, on alternate sides; its village spreads out behind it
  const stations = STOPS.map(([x, z], i) => {
    const t = at(i), away = side(t).multiplyScalar(i % 2 ? 1 : -1), p = curve.getPoint(t);
    return { i, p, away, tangent: curve.getTangent(t), pos: p.clone().addScaledVector(away, .5), town: p.clone().addScaledVector(away, 1.35) };
  });
  const toTown = (x, z) => Math.min(...stations.map(s => Math.hypot(s.town.x - x, s.town.z - z)));

  const HILLS = [[-2.6, -1.3, 1.15, 2.1], [2.9, 4.6, 1.2, 1.2], [3.0, .9, 1.2, 1.5], [2.9, -1.6, 1.0, 1.1], [-2.5, -3.6, 1.2, 1.5], [2.7, -4.6, 1.2, 1.6], [-.1, 3.4, .8, .55]];
  const base = (x, z) => .14 + .06 * noise(x * .35 + 3, z * .35);
  function ground(x, z) {
    let rest = .3 * fbm(x * .55 + 11, z * .55 - 4) - .07;
    for (const [hx, hz, hr, hh] of HILLS) { const t = ((x - hx) ** 2 + (z - hz) ** 2) / (hr * hr); if (t < 1) rest += hh * (1 - t) ** 2 * (.7 + .6 * fbm(x * 1.3, z * 1.3, 3)); }
    rest += 1.35 * smooth(5.6, 7, -z) * (.5 + .75 * fbm(x * .9 + 2, z * .9, 3)); // the sierra at the far end
    rest = Math.max(0, rest) * smooth(.32, 1.05, toTrack(x, z)) * smooth(.7, 1.4, toTown(x, z));
    let h = base(x, z) + rest;
    // terraces (bancales) on the lower slopes
    if (h > .36 && h < 1.3) { const s = .1, q = h / s, f = q - Math.floor(q); h += ((Math.floor(q) + smooth(.75, 1, f)) * s - h) * .8; }
    if (coastal) { const d = x - seaX(z), shore = d < 0 ? Math.max(-.42, d * .7) + .03 : .03 + d * .16, k = smooth(.25, 1.1, d); h = shore * (1 - k) + h * k; }
    return h;
  }
  // fields: a patchwork, each with what grows in it
  const FIELD = ["orchard", "olive", "ploughed", "stubble", "stubble", "green", "olive", "ploughed"];
  const field = (x, z) => FIELD[Math.floor(hash(Math.floor((x + .15 * z + .7 * fbm(z * .9, x * .9)) * 1.3), Math.floor((z - .2 * x + .7 * fbm(x * .9 + 5, z * .9)) * .95)) * FIELD.length)];
  const SOIL = { orchard: "#c39b66", olive: "#cdab72", ploughed: "#b07f55", stubble: "#d9c07f", green: "#a5ad5e" };

  // the terrain: one low-poly sheet, every facet coloured by what it is
  const SEG_X = 104, SEG_Z = 182;
  const land = new THREE.PlaneGeometry(W, D, SEG_X, SEG_Z).rotateX(-Math.PI / 2);
  { const p = land.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), p.getZ(i))); }
  const sheet = land.toNonIndexed(); land.dispose();
  sheet.computeVertexNormals();
  {
    const p = sheet.attributes.position, n = sheet.attributes.normal, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let f = 0; f < p.count; f += 3) {
      const x = (p.getX(f) + p.getX(f + 1) + p.getX(f + 2)) / 3, z = (p.getZ(f) + p.getZ(f + 1) + p.getZ(f + 2)) / 3;
      const h = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3, ny = n.getY(f), d = x - seaX(z), wob = fbm(x * 2.2, z * 2.2, 2);
      if (h < -.01) c.set("#7ccdc9").lerp(C("#1c5a8e"), clamp(-h / .3));
      else if (coastal && h < .05 && d < .2) c.set("#efe2c2");
      else if (coastal && d < .5) c.set("#ead6a4");
      else if (ny < .48) c.set(wob > .5 ? "#b9a88c" : "#a8977b");
      else if (h > .36 && h < 1.3 && ny < .8) c.set(wob > .5 ? "#a99270" : "#9c9a62");
      else if (h > .55 + .25 * wob) c.set(wob > .55 ? "#6f7b45" : wob > .45 ? "#86904f" : "#9a9a62");
      else if (toTown(x, z) < .8) c.set("#dccaa0");
      else c.set(SOIL[field(x, z)]);
      c.multiplyScalar(.94 + hash(x * 91, z * 57) * .12);
      for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
    }
    sheet.setAttribute("color", new THREE.BufferAttribute(col, 3));
  }
  add(new THREE.Mesh(sheet, lowpoly), scene, false);

  // the cut: layers of earth down the four sides, and the walnut plinth with its brass plate
  {
    const STRATA = ["#7a5236", "#b07a4c", "#c8925c", "#a56d42", "#c29060", "#8f5e3a"], pos = [], col = [], c = new THREE.Color();
    const edges = [[[-W / 2, D / 2], [W / 2, D / 2]], [[W / 2, D / 2], [W / 2, -D / 2]], [[W / 2, -D / 2], [-W / 2, -D / 2]], [[-W / 2, -D / 2], [-W / 2, D / 2]]];
    for (const [[x0, z0], [x1, z1]] of edges) {
      const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / (W / SEG_X));
      for (let k = 0; k < n; k++) {
        const pts = [k / n, (k + 1) / n].map(u => [x0 + (x1 - x0) * u, z0 + (z1 - z0) * u]);
        const tops = pts.map(([x, z]) => ground(x, z));
        const layer = (j, [x, z], top) => j === 0 ? top : Math.min(top - .02, -.02 - j * .16 + .035 * Math.sin(x * 2.1 + z * 1.7 + j * 2));
        for (let j = 0; j < 7; j++) {
          const yA = [layer(j, pts[0], tops[0]), layer(j, pts[1], tops[1])], yB = j === 6 ? [FLOOR, FLOOR] : [layer(j + 1, pts[0], tops[0]), layer(j + 1, pts[1], tops[1])];
          const q = [[pts[0][0], yA[0], pts[0][1]], [pts[1][0], yA[1], pts[1][1]], [pts[1][0], yB[1], pts[1][1]], [pts[0][0], yB[0], pts[0][1]]];
          pos.push(...q[0], ...q[2], ...q[1], ...q[0], ...q[3], ...q[2]);
          c.set(j === 0 ? "#6b4a30" : STRATA[j % STRATA.length]).multiplyScalar(.93 + hash(k, j) * .1);
          for (let v = 0; v < 6; v++) col.push(c.r, c.g, c.b);
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    add(new THREE.Mesh(g, std({ vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide })), scene, false);
  }
  const plinth = add(new THREE.Mesh(new RoundedBoxGeometry(W + .5, .3, D + .5, 3, .06), std({ color: 0x4a3122, roughness: .45 })), scene, false);
  plinth.position.y = FLOOR - .15;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(3.4, .32), std({ map: plateTexture(`Línea ${towns[0]} – ${towns[4]}`), metalness: .8, roughness: .35 }));
  plate.position.set(0, FLOOR - .15, D / 2 + .251); scene.add(plate);
  {
    const [sc, sx] = canvas2d(256, 256), g = sx.createRadialGradient(128, 128, 40, 128, 128, 128);
    g.addColorStop(0, "rgba(70,45,25,.4)"); g.addColorStop(1, "rgba(70,45,25,0)"); sx.fillStyle = g; sx.fillRect(0, 0, 256, 256);
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.8, D * 1.4), new THREE.MeshBasicMaterial({ map: tex(sc), transparent: true, depthWrite: false }));
    shade.rotation.x = -Math.PI / 2; shade.position.y = FLOOR - .31; scene.add(shade);
  }

  // the sea: a clear sheet over the sand and the deep, gently moving, and its side behind glass
  let water = null;
  if (coastal) {
    const reach = -W / 2 + 2.2;
    const wg = new THREE.PlaneGeometry(reach + W / 2, D, 36, 64).rotateX(-Math.PI / 2).translate((reach - W / 2) / 2, 0, 0);
    water = new THREE.Mesh(wg, new THREE.MeshPhysicalMaterial({ color: 0x3f9fcf, roughness: .08, metalness: 0, transparent: true, opacity: .55, clearcoat: 1, clearcoatRoughness: .1 }));
    water.userData.rest = Float32Array.from(wg.attributes.position.array);
    water.receiveShadow = true; scene.add(water);
    const pos = [], step = .08;
    const wall = (x0, z0, x1, z1) => {
      const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / step);
      for (let k = 0; k < n; k++) {
        const a = [x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n], b = [x0 + (x1 - x0) * (k + 1) / n, z0 + (z1 - z0) * (k + 1) / n];
        const ga = Math.min(0, ground(...a)), gb = Math.min(0, ground(...b));
        if (ga >= 0 && gb >= 0) continue;
        pos.push(a[0], 0, a[1], b[0], gb, b[1], b[0], 0, b[1], a[0], 0, a[1], a[0], ga, a[1], b[0], gb, b[1]);
      }
    };
    wall(-W / 2, D / 2, -W / 2 + 2.2, D / 2); wall(-W / 2, -D / 2, -W / 2, D / 2); wall(-W / 2, -D / 2, -W / 2 + 2.2, -D / 2);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x2f7fb5, transparent: true, opacity: .7, roughness: .1, side: THREE.DoubleSide })));
  }

  // ---------- the track: ballast, sleepers, two steel rails ----------
  {
    const N = 500, pos = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, p = curve.getPoint(t), s = side(t), b = base(p.x, p.z);
      for (const [o, y] of [[-.21, .005], [-.15, .055], [.15, .055], [.21, .005]]) pos.push(p.x + s.x * o, b + y, p.z + s.z * o);
      if (i) for (let k = 0; k < 3; k++) { const a = (i - 1) * 4 + k, c = i * 4 + k; idx.push(a, c, a + 1, a + 1, c, c + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    add(new THREE.Mesh(g, std({ color: 0xbdb4a4, roughness: 1, side: THREE.DoubleSide })), scene, false);
    const M = 320, sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(.32, .02, .032), std({ color: 0x7a5a40 }), M), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < M; i++) { const t = i / (M - 1), p = curve.getPointAt(t); q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), curve.getTangentAt(t)); m4.compose(p.setY(base(p.x, p.z) + .066), q, new THREE.Vector3(1, 1, 1)); sleepers.setMatrixAt(i, m4); }
    add(sleepers, scene, false);
    const steel = std({ color: 0x8a8782, metalness: .85, roughness: .3 });
    for (const off of [-.105, .105]) {
      const pts = Array.from({ length: N + 1 }, (_, i) => { const t = i / N, p = curve.getPoint(t).addScaledVector(side(t), off); return p.setY(base(p.x, p.z) + .086); });
      add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 900, .013, 5), steel), scene, false);
    }
  }

  // ---------- villages ----------
  const WALLS = [["#3f7d5a", "#d9b36a"], ["#2f6fae", "#8fb4d6"], ["#7a4a2a", "#c9a27a"], ["#2f6fae", "#d9b36a"]].map(([sh, pl]) => [wallTexture(sh, pl, 1), wallTexture(sh, pl, 2)]);
  const roofMats = ["#c4572f", "#b54e2b", "#cf6a3c", "#b9603a"].map(c => std({ color: c, flatShading: true, roughness: .8 }));
  const flatTop = std({ color: 0xeee6d6 }), whiteMat = std({ color: 0xf6f1e6 });
  const wallMats = WALLS.map(([one, two]) => [std({ map: one }), std({ map: two })]);
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const spots = []; // what is built already, so nothing stands on top of anything else
  const free = (x, z, rad) => Math.abs(x) < W / 2 - .22 && Math.abs(z) < D / 2 - .22 && toTrack(x, z) > .34 + rad && (!coastal || x - seaX(z) > .45 + rad) && spots.every(([sx, sz, sr]) => Math.hypot(sx - x, sz - z) > sr + rad);
  function house(x, z, yaw, w, d, h, flat) {
    const g = new THREE.Group(), y = ground(x, z) - .02, floors = h > .21 ? 2 : 1, wm = wallMats[Math.floor(rnd() * wallMats.length)][floors - 1];
    const box = add(new THREE.Mesh(unit, flat ? [wm, wm, flatTop, flatTop, wm, wm] : wm), g); box.scale.set(w, h, d); box.position.y = h / 2;
    if (flat) { const tank = add(new THREE.Mesh(unit, whiteMat), g); tank.scale.set(.05, .04, .05); tank.position.set(w * r(-.25, .25), h + .02, d * r(-.25, .25)); }
    else { const roof = add(new THREE.Mesh(hipRoof(w + .04, d + .04, Math.min(w, d) * .42), roofMats[Math.floor(rnd() * roofMats.length)]), g); roof.position.y = h; }
    g.position.set(x, y, z); g.rotation.y = yaw; scene.add(g); spots.push([x, z, Math.hypot(w, d) / 2]);
  }
  const stoneMat = std({ map: churchTexture() }), domeMat = new THREE.MeshPhysicalMaterial({ color: 0x2c6db5, roughness: .25, clearcoat: .8 }), belfryMat = std({ map: belfryTexture() });
  function church(x, z, yaw) {
    const g = new THREE.Group();
    const nave = add(new THREE.Mesh(unit, [stoneMat, stoneMat, flatTop, flatTop, stoneMat, stoneMat]), g); nave.scale.set(.24, .24, .46); nave.position.y = .12;
    add(new THREE.Mesh(hipRoof(.28, .5, .1), roofMats[0]), g).position.y = .24;
    const drum = add(new THREE.Mesh(new THREE.CylinderGeometry(.085, .085, .07, 8), whiteMat), g); drum.position.set(0, .33, -.06);
    const dome = add(new THREE.Mesh(new THREE.SphereGeometry(.088, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), domeMat), g); dome.position.set(0, .365, -.06);
    const lantern = add(new THREE.Mesh(new THREE.CylinderGeometry(.018, .022, .05, 8), whiteMat), g); lantern.position.set(0, .47, -.06);
    const tower = add(new THREE.Mesh(unit, belfryMat), g); tower.scale.set(.12, .52, .12); tower.position.set(.1, .26, .2);
    const cap = add(new THREE.Mesh(new THREE.ConeGeometry(.095, .1, 4), roofMats[1]), g); cap.position.set(.1, .57, .2); cap.rotation.y = Math.PI / 4;
    g.position.set(x, ground(x, z) - .02, z); g.rotation.y = yaw; scene.add(g); spots.push([x, z, .32]);
  }
  function guadalest(x, z) { // the rock with the white bell tower and the castle on top
    const rock = new THREE.IcosahedronGeometry(1, 2), p = rock.attributes.position;
    for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i), k = .8 + .4 * fbm(v.x * 2 + 5, v.z * 2 + v.y); v.multiplyScalar(k); v.y = Math.min(v.y, .62); p.setXYZ(i, v.x * .55, v.y + .45, v.z * .5); }
    rock.computeVertexNormals();
    const g = new THREE.Group(); add(new THREE.Mesh(rock, std({ color: 0xb8a582, flatShading: true, roughness: 1 })), g);
    const top = 1.05;
    const bell = add(new THREE.Mesh(unit, belfryMat), g); bell.scale.set(.13, .42, .13); bell.position.set(.12, top + .21, .05);
    const bcap = add(new THREE.Mesh(new THREE.ConeGeometry(.1, .1, 4), roofMats[2]), g); bcap.position.set(.12, top + .47, .05); bcap.rotation.y = Math.PI / 4;
    for (const [wx, wz, ww, wd, wh] of [[-.15, -.05, .3, .08, .14], [-.28, .06, .08, .26, .12], [-.12, -.16, .12, .12, .26]]) { const m = add(new THREE.Mesh(unit, std({ color: 0xd8c7a3, flatShading: true })), g); m.scale.set(ww, wh, wd); m.position.set(wx, top + wh / 2 - .02, wz); }
    g.position.set(x, ground(x, z) - .1, z); scene.add(g); spots.push([x, z, .7]);
  }
  const towerMats = ["#f4f1ea", "#e7eef4", "#f3e6d2"].map(c => std({ map: towerTexture(c), roughness: .5 }));
  const UMBRELLA = ["#c4572f", "#2f4f9d", "#e8b84a", "#3f9a6c"];
  for (const s of stations) {
    const name = towns[s.i], yaw = Math.atan2(s.tangent.x, s.tangent.z);
    if (name === "Benidorm" && coastal) { // the towers along the beach, and the umbrellas
      for (let k = 0; k < 9; k++) {
        const z = s.town.z + r(-1.3, 1.3), x = seaX(z) + r(.75, 1.4), w = r(.2, .3), d = r(.16, .24), h = r(.7, 2.1);
        if (!free(x, z, .2)) continue;
        const m = add(new THREE.Mesh(unit, towerMats[k % 3])); m.scale.set(w, h, d); m.position.set(x, ground(x, z) + h / 2 - .02, z); m.rotation.y = r(-.2, .2); spots.push([x, z, .2]);
      }
      for (let k = 0; k < 16; k++) {
        const z = s.town.z + r(-1.6, 1.6), x = seaX(z) + r(.1, .4), u = new THREE.Group();
        add(new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .09, 4), whiteMat), u).position.y = .045;
        add(new THREE.Mesh(new THREE.ConeGeometry(.05, .025, 8), std({ color: UMBRELLA[k % 4] })), u).position.y = .095;
        u.position.set(x, ground(x, z), z); scene.add(u);
      }
    }
    if (name === "Guadalest") guadalest(s.town.x + s.away.x * .2, s.town.z + s.away.z * .2);
    else if (free(s.town.x, s.town.z, .3)) church(s.town.x, s.town.z, yaw + r(-.3, .3));
    // the houses around it, along two directions, like streets
    let built = 0;
    for (let k = 0; k < 260 && built < (name === "Benidorm" ? 6 : 13); k++) {
      const ang = r(0, Math.PI * 2), rad = r(.3, 1.05), x = s.town.x + Math.cos(ang) * rad, z = s.town.z + Math.sin(ang) * rad;
      const w = r(.15, .3), d = r(.13, .22), h = rnd() < .45 ? r(.22, .3) : r(.12, .17);
      if (!free(x, z, Math.hypot(w, d) / 2 + .02)) continue;
      house(x, z, yaw + (rnd() < .5 ? 0 : Math.PI / 2) + r(-.12, .12), w, d, h, rnd() < .35); built++;
    }
  }

  // ---------- stations ----------
  const stationMat = std({ map: stationTexture() }), platformMat = std({ color: 0xcfc6b4, roughness: .95 }), edgeMat = std({ color: 0xf2ede2 });
  const ironMat = std({ color: 0x2b3340, metalness: .4, roughness: .5 }), lampMat = new THREE.MeshBasicMaterial({ color: 0xffe2a0 });
  let cafe = null;
  for (const s of stations) {
    const g = new THREE.Group(); g.position.copy(s.p).setY(base(s.p.x, s.p.z)); g.rotation.y = Math.atan2(s.tangent.x, s.tangent.z); scene.add(g);
    const ax = s.i % 2 ? -1 : 1; // which way "away from the line" is, in the station's own frame
    const plat = add(new THREE.Mesh(unit, platformMat), g); plat.scale.set(.24, .07, 1.15); plat.position.set(ax * .33, .035, 0);
    const edge = add(new THREE.Mesh(unit, edgeMat), g); edge.scale.set(.025, .072, 1.15); edge.position.set(ax * .22, .036, 0);
    const bld = add(new THREE.Mesh(unit, [stationMat, stationMat, flatTop, flatTop, whiteMat, whiteMat]), g); bld.scale.set(.27, .3, .72); bld.position.set(ax * .58, .15, 0);
    add(new THREE.Mesh(hipRoof(.31, .78, .13), roofMats[0]), g).position.set(ax * .58, .3, 0);
    for (const z of [-.45, .45]) { // the platform lamps
      const post = add(new THREE.Mesh(new THREE.CylinderGeometry(.007, .009, .26, 5), ironMat), g); post.position.set(ax * .3, .2, z);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(.018, 8, 6), lampMat); glow.position.set(ax * .3, .34, z); g.add(glow);
    }
    if (s.i === 2) { // the halfway stop: the café, with its awning and tables on the platform
      add(new THREE.Mesh(new THREE.PlaneGeometry(.16, .5).rotateX(-Math.PI / 2).rotateZ(ax * .35).translate(ax * .37, .24, 0), std({ map: awningTexture(), side: THREE.DoubleSide })), g);
      for (const z of [-.15, .1]) {
        const tbl = add(new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .05, 10), whiteMat), g); tbl.position.set(ax * .36, .095, z);
        for (const dz of [-.045, .045]) { const ch = add(new THREE.Mesh(unit, std({ color: 0x3f7d5a })), g); ch.scale.set(.025, .04, .025); ch.position.set(ax * .36, .09, z + dz); }
      }
      g.updateMatrixWorld(true);
      cafe = new THREE.Vector3(ax * .36, .1, 0).applyMatrix4(g.matrixWorld);
    }
    const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: board(towns[s.i], s.i === 2), depthTest: false }));
    sign.scale.set(1.25, .37, 1); sign.position.copy(s.pos).setY(base(s.pos.x, s.pos.z) + (towns[s.i] === "Guadalest" ? 2.0 : 1.05)); sign.renderOrder = 5; scene.add(sign);
  }

  // ---------- trees: olives, orchards in rows, pines on the hills, cypresses and palms by the villages ----------
  const TREES = {
    olive: mergeGeometries([piece(new THREE.CylinderGeometry(.012, .018, .08, 5), "#6b5038", [0, .04, 0]), piece(new THREE.IcosahedronGeometry(.06, 0), "#7f8c5a", [0, .11, 0], [1.25, .75, 1.1]), piece(new THREE.IcosahedronGeometry(.042, 0), "#8d9a66", [.04, .09, .02])]),
    orchard: mergeGeometries([piece(new THREE.CylinderGeometry(.008, .012, .05, 5), "#6b5038", [0, .025, 0]), piece(new THREE.IcosahedronGeometry(.048, 1), "#5d7e3a", [0, .085, 0], [1, .9, 1])]),
    pine: mergeGeometries([piece(new THREE.CylinderGeometry(.008, .014, .2, 5), "#6a4c34", [0, .1, 0], [1, 1, 1], [0, 0, .12]), piece(new THREE.IcosahedronGeometry(.08, 0), "#4d6a3a", [-.012, .21, 0], [1.3, .42, 1.2]), piece(new THREE.IcosahedronGeometry(.055, 0), "#59763f", [.03, .17, -.03], [1.3, .45, 1.2])]),
    cypress: mergeGeometries([piece(new THREE.CylinderGeometry(.006, .008, .04, 4), "#5a4030", [0, .02, 0]), piece(new THREE.ConeGeometry(.04, .32, 6), "#3c5a34", [0, .19, 0])]),
    palm: mergeGeometries([
      ...[0, 1, 2, 3].map(k => piece(new THREE.CylinderGeometry(.01, .012, .075, 5), "#8a6d4c", [k * k * .004, .037 + k * .07, 0], [1, 1, 1], [0, 0, -.08 * k])),
      ...Array.from({ length: 7 }, (_, k) => piece(new THREE.ConeGeometry(.018, .17, 3), "#6d8f3c", [0, 0, 0], [1, 1, .4]).translate(0, .085, 0).rotateZ(-1.9).rotateY(k / 7 * Math.PI * 2).translate(.036, .29, 0)),
    ]),
    shrub: piece(new THREE.IcosahedronGeometry(.035, 0), "#6e7a46", [0, .018, 0], [1.3, .7, 1.2]),
  };
  const plant = Object.fromEntries(Object.keys(TREES).map(k => [k, []]));
  const put = (kind, x, z, s = 1) => { plant[kind].push([x, ground(x, z) - .01, z, r(0, Math.PI * 2), s * r(.8, 1.2)]); };
  const plain = (x, z, rad = .06) => free(x, z, rad) && toTown(x, z) > .95;
  // rows in the orchards and olive groves
  for (let x = -W / 2 + .3; x < W / 2 - .3; x += .19) for (let z = -D / 2 + .3; z < D / 2 - .3; z += .19) {
    const f = field(x, z);
    if (ground(x, z) > .5) continue;
    if (f === "orchard" && plain(x, z)) put("orchard", x, z);
    else if (f === "olive" && Math.round((x + 9) / .19) % 2 === 0 && Math.round((z + 9) / .19) % 2 === 0 && plain(x, z)) put("olive", x + r(-.03, .03), z + r(-.03, .03));
  }
  // the wild: pines and scrub on the hills, olives on the terraces
  for (let k = 0; k < 3000; k++) {
    const x = r(-W / 2 + .2, W / 2 - .2), z = r(-D / 2 + .2, D / 2 - .2), h = ground(x, z);
    if (!free(x, z, .03)) continue;
    if (h > .55 && rnd() < .55) put(rnd() < .55 ? "pine" : "shrub", x, z, 1 + h * .1);
    else if (h > .36 && h <= .55 && rnd() < .3) put("olive", x, z);
    else if (h <= .36 && rnd() < .04) put("shrub", x, z);
  }
  // cypresses and palms near the villages and the stations, palms along the beach
  for (const s of stations) for (let k = 0; k < 18; k++) {
    const a = r(0, 7), d = r(.5, 1.4), x = s.town.x + Math.cos(a) * d, z = s.town.z + Math.sin(a) * d;
    if (free(x, z, .04)) put(rnd() < (coastal ? .5 : .25) ? "palm" : "cypress", x, z);
  }
  if (coastal) for (let k = 0; k < 40; k++) { const z = r(-D / 2 + .4, D / 2 - .4), x = seaX(z) + r(.5, .7); if (free(x, z, .04)) put("palm", x, z); }
  {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), tint = new THREE.Color();
    for (const [kind, list] of Object.entries(plant)) {
      if (!list.length) continue;
      const mesh = new THREE.InstancedMesh(TREES[kind], lowpoly, list.length);
      list.forEach(([x, y, z, yaw, s], i) => { q.setFromAxisAngle(up, yaw); m4.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s)); mesh.setMatrixAt(i, m4); mesh.setColorAt(i, tint.setScalar(r(.85, 1.12))); });
      add(mesh, scene, true);
    }
  }

  // ---------- the train: a little steam engine and two coaches in the app's colours ----------
  const NAVY = std({ color: 0x2f4f9d, roughness: .45, metalness: .2 }), CREAM = std({ color: 0xfbf6ea, roughness: .5 }), RED = std({ color: 0xc4572f, roughness: .55 });
  const BLACK = std({ color: 0x23242a, roughness: .5, metalness: .3 }), BRASS = std({ color: 0xd7ae52, metalness: .9, roughness: .3 }), GLASS = std({ color: 0x24324a, roughness: .1, metalness: .3 });
  const wheels = [];
  const bit = (g, geo, mat, x, y, z) => { const m = add(new THREE.Mesh(geo, mat), g); m.position.set(x, y, z); return m; };
  const wheel = (g, rad, x, z, hub = RED) => {
    const w = new THREE.Group(); w.position.set(x, rad, z); g.add(w); w.userData.r = rad; wheels.push(w);
    bit(w, new THREE.CylinderGeometry(rad, rad, .02, 14).rotateZ(Math.PI / 2), BLACK, 0, 0, 0);
    bit(w, new THREE.CylinderGeometry(rad * .72, rad * .72, .024, 14).rotateZ(Math.PI / 2), hub, 0, 0, 0);
    bit(w, new THREE.BoxGeometry(.026, rad * 1.5, .008), BLACK, 0, 0, 0); // a spoke, to see it turn
  };
  function engine() {
    const g = new THREE.Group();
    bit(g, new THREE.BoxGeometry(.19, .045, .52), BLACK, 0, .085, 0);
    bit(g, new THREE.BoxGeometry(.196, .014, .52), RED, 0, .112, 0);
    for (const z of [.15, 0, -.15]) for (const x of [-.1, .1]) wheel(g, .05, x, z);
    bit(g, new THREE.CylinderGeometry(.078, .078, .34, 20).rotateX(Math.PI / 2), NAVY, 0, .178, .07);
    for (const z of [-.06, .07, .2]) bit(g, new THREE.CylinderGeometry(.081, .081, .012, 20).rotateX(Math.PI / 2), BRASS, 0, .178, z);
    bit(g, new THREE.CylinderGeometry(.08, .08, .06, 20).rotateX(Math.PI / 2), BLACK, 0, .178, .25);
    bit(g, new THREE.CylinderGeometry(.034, .024, .09, 12), BLACK, 0, .29, .21);
    bit(g, new THREE.CylinderGeometry(.042, .036, .02, 12), BLACK, 0, .34, .21);
    bit(g, new THREE.SphereGeometry(.032, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), BRASS, 0, .25, .06);
    bit(g, new THREE.BoxGeometry(.21, .17, .15), CREAM, 0, .215, -.17);
    for (const x of [-.106, .106]) bit(g, new THREE.BoxGeometry(.004, .06, .07), GLASS, x, .25, -.17);
    bit(g, new THREE.BoxGeometry(.25, .02, .2), RED, 0, .31, -.17);
    bit(g, new THREE.BoxGeometry(.18, .05, .07), RED, 0, .05, .29).rotation.x = .55;
    bit(g, new THREE.SphereGeometry(.02, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe9a8 }), 0, .2, .285);
    scene.add(g); return g;
  }
  function coach() {
    const g = new THREE.Group(), L = .5;
    bit(g, new RoundedBoxGeometry(.2, .15, L, 2, .02), CREAM, 0, .195, 0);
    bit(g, new THREE.BoxGeometry(.205, .06, L - .02), NAVY, 0, .145, 0);
    bit(g, new THREE.BoxGeometry(.207, .012, L - .02), RED, 0, .178, 0);
    for (let k = -2; k <= 2; k++) bit(g, new THREE.BoxGeometry(.207, .045, .062), GLASS, 0, .215, k * .088);
    bit(g, new THREE.CylinderGeometry(.112, .112, L + .01, 18, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).scale(1, .35, 1), std({ color: 0x8d8984, roughness: .6 }), 0, .268, 0);
    for (const z of [-.16, .16]) { bit(g, new THREE.BoxGeometry(.16, .04, .12), BLACK, 0, .07, z); for (const x of [-.09, .09]) for (const dz of [-.04, .04]) wheel(g, .032, x, z + dz, BLACK); }
    scene.add(g); return g;
  }
  const cars = [engine(), coach(), coach()];
  const gaps = [0, .56, 1.1];
  const len = curve.getLength();
  let pos = 0, moving = false, rolled = 0;
  const placeTrain = t => {
    cars.forEach((car, i) => {
      const tt = Math.max(0, t - gaps[i] / len), p = curve.getPoint(tt), ahead = tt >= .998 ? p.clone().add(curve.getTangent(1)) : curve.getPoint(tt + .002);
      const y = base(p.x, p.z) + .1;
      car.position.set(p.x, y, p.z); car.lookAt(ahead.x, y, ahead.z);
    });
  };
  placeTrain(0);

  // steam: little low-poly puffs from the chimney while it runs
  const puffGeo = new THREE.IcosahedronGeometry(.05, 0), puffs = [], chimney = new THREE.Vector3();

  // ---------- camera ----------
  const S2 = stations[2], mid = S2.p.clone().lerp(S2.pos, .5);
  const VIEWS = {
    wide: [[0, 15.5, 10.5], [0, 0, 1.6]],
    start: [[-1.2, 4.6, 9.6], [-1.2, 0, 4.4]],
    polop: [[mid.x + .1, 3.9, mid.z + 3.6], [mid.x - .05, .2, mid.z + .1]],
    end: [[0, 7, .2], [-.6, .4, -4.4]],
  };
  const eye = new THREE.Vector3(...VIEWS.wide[0]), look = new THREE.Vector3(...VIEWS.wide[1]);
  const wantEye = eye.clone(), wantLook = look.clone();
  let follow = false, speed = 1.6;
  const view = (name, rate = 1.6) => { follow = name === "train"; speed = rate; if (!follow) { wantEye.set(...VIEWS[name][0]); wantLook.set(...VIEWS[name][1]); } };
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(size); ro.observe(canvas); size();

  const runs = [];
  const run = (from, to, secs, onProgress) => new Promise(done => { moving = true; runs.push({ from, to, secs, t0: performance.now(), onProgress, done }); });
  const ease = k => k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
  let last = 0, puffClock = 0, paused = false;
  renderer.setAnimationLoop(t => {
    if (paused) { last = t; return; } // hidden under another scene: nothing to draw
    const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    const job = runs[0];
    if (job) {
      const k = Math.min(1, (performance.now() - job.t0) / (job.secs * 1000)), before = pos;
      pos = job.from + (job.to - job.from) * ease(k); placeTrain(pos); job.onProgress?.(pos);
      rolled += (pos - before) * len;
      if (k >= 1) { runs.shift(); moving = !!runs.length; job.done(); }
    }
    for (const w of wheels) w.rotation.x = rolled / w.userData.r;
    if (follow) { const p = cars[0].position; wantLook.set(p.x * .6, .2, p.z - 1.2); wantEye.set(p.x * .5, 7.4, p.z + 5.6); }
    const a = 1 - Math.exp(-dt * speed);
    eye.lerp(wantEye, a); look.lerp(wantLook, a);
    camera.position.copy(eye); camera.lookAt(look);
    if (water) { // a slow swell
      const p = water.geometry.attributes.position, rest = water.userData.rest, s = t / 1000;
      for (let i = 0; i < p.count; i++) { const x = rest[i * 3], z = rest[i * 3 + 2]; p.setY(i, .006 * Math.sin(x * 5 + s * 1.4) + .005 * Math.cos(z * 4 - s * 1.1)); }
      p.needsUpdate = true; water.geometry.computeVertexNormals();
    }
    puffClock += dt;
    if (moving && puffClock > .12) {
      puffClock = 0;
      cars[0].localToWorld(chimney.set(0, .36, .21));
      const m = new THREE.Mesh(puffGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, transparent: true, opacity: .9, roughness: 1 }));
      m.position.copy(chimney); m.rotation.set(rnd() * 3, rnd() * 3, 0); m.userData.age = 0; m.userData.drift = new THREE.Vector3(r(-.05, .05), .32, r(-.05, .05));
      scene.add(m); puffs.push(m);
    }
    for (let i = puffs.length - 1; i >= 0; i--) {
      const m = puffs[i]; m.userData.age += dt; const k = m.userData.age / 1.8;
      m.position.addScaledVector(m.userData.drift, dt); m.scale.setScalar(.5 + k * 2.2); m.material.opacity = .9 * (1 - k) ** 1.5;
      if (k >= 1) { scene.remove(m); m.material.dispose(); puffs.splice(i, 1); }
    }
    renderer.render(scene, camera);
  });

  return {
    run, view, at,
    pause(on) { paused = on; }, // while another scene covers it, it stops drawing
    // into the café at the halfway stop: the camera swoops down to its striped awning and tables, then the screen fades
    dive: () => new Promise(done => {
      const dir = cafe.clone().sub(S2.p).setY(0).normalize();
      wantEye.copy(cafe).addScaledVector(dir, -.75).setY(cafe.y + .55);
      wantLook.copy(cafe).addScaledVector(dir, .1).setY(cafe.y + .05); follow = false; speed = 2.2; setTimeout(done, 1300);
    }),
    stop() {
      renderer.setAnimationLoop(null); ro.disconnect();
      scene.traverse(o => { o.geometry?.dispose(); [o.material].flat().forEach(m => { if (!m) return; Object.values(m).forEach(v => v?.isTexture && v.dispose()); m.dispose(); }); });
      scene.environment?.dispose(); pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss(); // the GPU memory goes back now, not at the next GC
    },
  };
}
