// The halfway stop (Trip.jsx Halt): the marble counter of the station bar, seen from above, and nothing laid over it.
// Everything she reads or taps is a thing on the counter:
//   the napkin:  Adrián's note, what to see in the town, and a P.S. saying what the things do
//   the receipt: the first leg, in the bar's own words
//   the flag on the tapa's toothpick: the word of the stop; a tap says it        (onListen)
//   the train ticket: a tap picks it up, and she boards again                     (onGo)
//   the key of the fonda: a tap and she stays in the town today, without a stamp  (onLeave)
// Loaded only for the stop (import()), like StampScene.js.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const INK = "#1c2c80", RED = "#c4372b", NAVY = "#1b2f5e", BLUE = "#2f4f9d";
// Android has no Ink Free or Arial Narrow: cursive and sans-serif-condensed are its own handwriting and narrow faces
const HAND = "'Ink Free','Segoe Print','Bradley Hand',cursive", SERIF = "Georgia,'Times New Roman',serif";
const COND = "'Avenir Next Condensed','Arial Narrow',sans-serif-condensed,sans-serif", MONO = "Consolas,'Courier New',monospace";
const rnd = (a, b) => a + Math.random() * (b - a);
const canvas2d = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
const texture = (c, r = 1) => {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (r !== 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(r, r); }
  return t;
};
const printed = (w, h, draw) => { const [c, x] = canvas2d(w, h); draw(x, w, h); return texture(c); };
// words into lines no wider than w
function wrap(x, text, w) {
  const out = []; let line = "";
  for (const word of text.split(" ")) { const next = line ? line + " " + word : word; if (x.measureText(next).width > w && line) { out.push(line); line = word; } else line = next; }
  return [...out, line];
}
// one line of text at the largest size up to px that fits in w
function fit(x, text, w, px, font) {
  for (; px > 12; px -= 2) { x.font = font(px); if (x.measureText(text).width <= w) break; }
  return px;
}

function marble() {
  const S = 1024, [c, x] = canvas2d(S, S);
  x.fillStyle = "#f1f0ec"; x.fillRect(0, 0, S, S);
  x.filter = "blur(30px)";
  for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(${rnd(150, 190)},${rnd(150, 190)},${rnd(155, 195)},${rnd(.05, .14)})`; x.beginPath(); x.ellipse(rnd(0, S), rnd(0, S), rnd(60, 220), rnd(30, 120), rnd(0, 3), 0, 7); x.fill(); }
  const vein = (w, a, blur) => {
    let px = rnd(-100, S), py = rnd(-100, 0), dir = rnd(.6, 1.4);
    x.filter = `blur(${blur}px)`; x.strokeStyle = `rgba(105,104,112,${a})`; x.lineWidth = w; x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 50; k++) { dir += rnd(-.13, .13); px += Math.cos(dir) * 34; py += Math.sin(dir) * 34; x.lineTo(px, py); }
    x.stroke();
  };
  for (let i = 0; i < 5; i++) { vein(rnd(5, 12), .16, 5); vein(rnd(.8, 1.6), .4, 0); }
  for (let i = 0; i < 6; i++) vein(rnd(.5, 1), .22, 0);
  x.filter = "none";
  return texture(c, 2);
}

// the paper napkin: serrated edge, printed red border, the note in ballpoint, sized to fit whatever the sight says
function napkin({ town, sight }) {
  const S = 1024, [c, x] = canvas2d(S, S), t = 14, a = 9;
  x.beginPath(); x.moveTo(0, 0);
  for (let p = t; p <= S; p += t) x.lineTo(p - t / 2, a), x.lineTo(p, 0);
  for (let p = t; p <= S; p += t) x.lineTo(S - a, p - t / 2), x.lineTo(S, p);
  for (let p = S - t; p >= 0; p -= t) x.lineTo(p + t / 2, S - a), x.lineTo(p, S);
  for (let p = S - t; p >= 0; p -= t) x.lineTo(a, p + t / 2), x.lineTo(0, p);
  x.closePath(); x.fillStyle = "#fffdf8"; x.fill(); x.save(); x.clip();
  for (let i = 0; i < 6000; i++) { x.fillStyle = `rgba(150,140,120,${rnd(0, .06)})`; x.fillRect(rnd(0, S), rnd(0, S), rnd(1, 6), 1); }
  x.fillStyle = "rgba(0,0,0,.05)"; for (let p = 30; p < S - 20; p += 12) for (const q of [26, S - 26]) { x.beginPath(); x.arc(p, q, 2, 0, 7); x.arc(q, p, 2, 0, 7); x.fill(); }
  x.strokeStyle = RED; x.lineWidth = 3; x.strokeRect(56, 56, S - 112, S - 112); x.lineWidth = 1.5; x.strokeRect(68, 68, S - 136, S - 136);
  x.fillStyle = RED; x.textAlign = "center"; x.font = "italic 64px 'Brush Script MT','Segoe Script',cursive"; x.fillText("Gracias por su visita", S / 2, 150);
  x.fillStyle = INK; x.strokeStyle = INK; x.textAlign = "left"; x.lineCap = "round";
  x.save(); x.translate(104, 252); x.rotate(-.02);
  const head = `¡10 min en ${town}!`;
  fit(x, head, 800, 66, px => `700 ${px}px ${HAND}`); x.fillText(head, 0, 0);
  x.lineWidth = 4; x.beginPath(); x.moveTo(0, 16); x.bezierCurveTo(200, 24, 380, 8, Math.min(800, x.measureText(head).width + 20), 18); x.stroke();
  // the sight and the P.S. share the space down to the signature: the largest hand that fits
  const ps = "P.D.: Tipp aufs Fähnchen, dann hörst du's. Fahrkarte: weiterfahren. Schlüssel: heute hier bleiben.";
  let px = 58, a1, a2;
  for (; px > 30; px -= 2) {
    x.font = `${px}px ${HAND}`; a1 = wrap(x, sight, 800);
    x.font = `${px - 4}px ${HAND}`; a2 = wrap(x, ps, 800);
    if (96 + a1.length * px * 1.17 + 26 + a2.length * (px - 4) * 1.15 < 640) break;
  }
  let y = 96;
  x.font = `${px}px ${HAND}`; for (const l of a1) { x.fillText(l, 0, y); y += px * 1.17; }
  y += 26; x.font = `${px - 4}px ${HAND}`; for (const l of a2) { x.fillText(l, 0, y); y += (px - 4) * 1.15; }
  x.restore();
  x.font = `700 66px ${HAND}`; x.fillText("A.", 840, 930);
  x.restore();
  return texture(c);
}

function crema() {
  const S = 256, [c, x] = canvas2d(S, S);
  const g = x.createRadialGradient(118, 112, 10, 128, 128, 128);
  g.addColorStop(0, "#ecd2a8"); g.addColorStop(.55, "#c99a64"); g.addColorStop(.9, "#8e5a2e"); g.addColorStop(1, "#6b4020");
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  x.strokeStyle = "rgba(250,236,210,.35)"; x.lineWidth = 5; x.beginPath();
  for (let k = 0; k < 40; k++) { const a = k * .3, r = 18 + k * 2.2; x.lineTo(128 + Math.cos(a) * r, 120 + Math.sin(a) * r * .8); }
  x.stroke();
  for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(255,245,225,${rnd(.1, .4)})`; x.beginPath(); x.arc(rnd(40, 216), rnd(40, 216), rnd(1, 4), 0, 7); x.fill(); }
  return texture(c);
}

const sugar = ({ town }) => printed(512, 256, (x, w, h) => {
  x.fillStyle = "#fbfaf5"; x.fillRect(0, 0, w, h);
  for (let i = 0; i < w; i += 28) { x.fillStyle = RED; x.fillRect(i, h - 42, 16, 42); }
  x.fillStyle = RED; x.textAlign = "center"; x.font = `800 64px Rockwell,${SERIF}`; x.fillText("AZÚCAR", w / 2, 100);
  x.fillStyle = "#6b4a3a"; fit(x, `Bar Estación, ${town}`, w - 40, 30, px => `italic ${px}px ${SERIF}`); x.fillText(`Bar Estación, ${town}`, w / 2, 150);
});

// the till receipt: the first leg
const receipt = ({ town, cards, first, date }) => printed(420, 840, (x, w) => {
  x.fillStyle = "#fbfbf7"; x.fillRect(0, 0, w, 840);
  x.fillStyle = "#333"; x.textAlign = "center"; x.font = `700 34px ${MONO}`;
  x.fillText("BAR ESTACIÓN", w / 2, 74);
  fit(x, town.toUpperCase(), w - 40, 34, px => `700 ${px}px ${MONO}`); x.fillText(town.toUpperCase(), w / 2, 116);
  x.textAlign = "left";
  const row = (a, b, y, bold) => { x.font = `${bold ? "700 " : ""}29px ${MONO}`; x.fillText(a, 28, y); x.textAlign = "right"; x.fillText(b, w - 28, y); x.textAlign = "left"; };
  const rule = y => { x.setLineDash([6, 6]); x.strokeStyle = "#999"; x.lineWidth = 2; x.beginPath(); x.moveTo(28, y); x.lineTo(w - 28, y); x.stroke(); x.setLineDash([]); };
  row("Barra", date, 180); rule(206);
  row("1 CAFÉ C/LECHE", "1,40", 254); row("1 TAPA DEL DÍA", "INV.", 296); rule(326);
  row("1.ª ETAPA", `${cards} KART.`, 376, true); row("AUF ANHIEB", String(first), 418, true); rule(448);
  row("TOTAL", "1,40 €", 498, true);
  x.textAlign = "center"; x.font = `28px ${MONO}`; x.fillText("¡Buen viaje!", w / 2, 572);
  for (let i = 0; i < 46; i++) x.fillRect(60 + i * 6.5, 620, Math.random() < .5 ? 2 : 5, 70);
});

// the tapa's flag: the word, and what it means underneath
const flagFace = ({ word, de }) => printed(512, 256, (x, w, h) => {
  x.fillStyle = "#fffdf6"; x.fillRect(0, 0, w, h);
  x.strokeStyle = RED; x.lineWidth = 6; x.strokeRect(10, 10, w - 20, h - 20);
  x.fillStyle = RED; fit(x, word, w - 64, 96, px => `700 ${px}px ${HAND}`); x.fillText(word, 34, 124);
  x.fillStyle = "#5a4a40"; fit(x, de, w - 130, 60, px => `${px}px ${HAND}`); x.fillText(de, 38, 206);
  x.fillStyle = RED; x.beginPath(); x.moveTo(w - 70, 170); x.lineTo(w - 70, 214); x.lineTo(w - 36, 192); x.closePath(); x.fill();
});

// the train ticket, like the one on her home screen: the way back on board
const ticketFace = ({ town, next, left, day }) => printed(1024, 440, (x, w, h) => {
  x.fillStyle = "#fbf6ea"; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 2500; i++) { x.fillStyle = `rgba(120,100,60,${rnd(0, .05)})`; x.fillRect(rnd(0, w), rnd(0, h), rnd(1, 4), 1); }
  x.fillStyle = "#3f9a6c"; x.fillRect(0, 0, w, 14);
  const stub = 784;
  x.setLineDash([10, 9]); x.strokeStyle = "rgba(27,47,94,.45)"; x.lineWidth = 3; x.beginPath(); x.moveTo(stub, 24); x.lineTo(stub, h - 10); x.stroke(); x.setLineDash([]);
  x.fillStyle = "#3f9a6c"; x.font = `800 30px ${COND}`; x.fillText("BILLETE DE 2ª CLASE", 40, 62);
  x.fillStyle = NAVY; x.textAlign = "right"; x.font = `700 30px ${MONO}`; x.fillText(day, stub - 30, 62); x.textAlign = "left";
  x.fillStyle = "rgba(27,47,94,.6)"; x.font = `800 24px ${COND}`; x.fillText("DE", 40, 112); x.textAlign = "right"; x.fillText("A", stub - 30, 112); x.textAlign = "left";
  x.fillStyle = NAVY;
  const px = Math.min(fit(x, town.toUpperCase(), 330, 50, p => `800 ${p}px ${COND}`), fit(x, next.toUpperCase(), 330, 50, p => `800 ${p}px ${COND}`));
  x.font = `800 ${px}px ${COND}`; x.fillText(town.toUpperCase(), 40, 160); x.textAlign = "right"; x.fillText(next.toUpperCase(), stub - 30, 160); x.textAlign = "left";
  x.strokeStyle = NAVY; x.lineWidth = 4; x.beginPath(); x.moveTo(60, 196); x.lineTo(stub - 50, 196); x.stroke();
  for (let i = 0; i < 5; i++) { const cx = 60 + i * (stub - 110) / 4; x.fillStyle = i < 3 ? NAVY : "#fbf6ea"; x.beginPath(); x.arc(cx, 196, 11, 0, 7); x.fill(); x.stroke(); }
  x.font = `700 62px ${SERIF}`; x.fillStyle = NAVY; x.fillText("Einsteigen", 40, 296);
  x.font = `italic 34px ${SERIF}`; x.fillStyle = "#5a5560"; x.fillText(`noch ${left} ${left === 1 ? "Karte" : "Karten"} bis zum Stempel`, 40, 350);
  x.fillStyle = BLUE; x.beginPath(); x.moveTo(stub - 110, 250); x.lineTo(stub - 46, 290); x.lineTo(stub - 110, 330); x.closePath(); x.fill();
  x.textAlign = "center"; x.fillStyle = "rgba(27,47,94,.6)"; x.font = `800 26px ${COND}`; x.fillText("KARTEN", (stub + w) / 2, 112);
  x.fillStyle = NAVY; x.font = `700 110px ${SERIF}`; x.fillText(String(left), (stub + w) / 2, 220);
  for (let i = 0; i < 26; i++) x.fillRect(stub + 50 + i * 6, 270, Math.random() < .5 ? 2 : 5, 80);
});

// the key's wooden tag, the letters burnt in
const tagFace = ({ town }) => printed(512, 230, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, "#a86f3e"); g.addColorStop(.5, "#c08650"); g.addColorStop(1, "#a06838");
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.strokeStyle = "rgba(90,50,20,.25)"; x.lineWidth = 2;
  for (let i = 0; i < 26; i++) { x.beginPath(); const y = rnd(0, h); x.moveTo(0, y); x.bezierCurveTo(w / 3, y + rnd(-8, 8), w * 2 / 3, y + rnd(-8, 8), w, y + rnd(-6, 6)); x.stroke(); }
  x.fillStyle = "#3b1f0c"; x.textAlign = "center";
  const name = `FONDA ${town.toUpperCase()}`;
  fit(x, name, w - 110, 40, px => `800 ${px}px ${COND}`); x.fillText(name, w / 2 + 30, 74);
  x.font = `700 50px ${SERIF}`; x.fillText("Hier bleiben", w / 2 + 30, 140);
  x.font = `italic 30px ${SERIF}`; x.fillText("heute ohne Stempel", w / 2 + 30, 186);
  x.fillStyle = "#2a1608"; x.beginPath(); x.arc(52, h / 2, 16, 0, 7); x.fill();
});

function steam() {
  const [c, x] = canvas2d(128, 128), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128); return texture(c);
}

// stop: { town, next, left, cards, first, sight, word, de, day, date }; fade(k): the screen goes to the app's paper, 0..1
// onReady: the first frame is drawn; reveal() then starts the walk up to the counter
export async function barScene(canvas, stop, { onListen, onGo, onLeave, onReady, fade = () => {} }) {
  // the handwriting has to be there before it goes onto the canvases
  await Promise.race([Promise.all([`700 60px ${HAND}`, `60px ${HAND}`].map(f => document.fonts?.load(f))), new Promise(r => setTimeout(r, 800))]).catch(() => {});
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .86;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2b1d14);
  scene.fog = new THREE.Fog(0x2b1d14, 13, 30); // the far end of the bar goes into its warm dark; seen from above, nothing reaches it
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .3;
  const camera = new THREE.PerspectiveCamera(48, 1, .1, 60);

  const place = (obj, [x, y, z], ry = 0) => { obj.position.set(x, y, z); obj.rotation.y = ry; obj.traverse(m => { m.castShadow = m.receiveShadow = true; }); scene.add(obj); return obj; };
  const std = o => new THREE.MeshStandardMaterial(o);
  const porcelain = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .18, clearcoat: 1, clearcoatRoughness: .1 });
  const steel = std({ color: 0xd0d3d6, metalness: 1, roughness: .22 });
  const brass = std({ color: 0xc9a24a, metalness: 1, roughness: .3 });
  const lathe = (pts, m) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 64), m);
  // a box with a printed top: the ticket, the sugar, the key's tag
  const slab = (w, h, d, map, side) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [0, 0, 1, 0, 0, 0].map(k => k ? std({ map, roughness: .7 }) : std({ color: side, roughness: .8 })));

  scene.add(new THREE.HemisphereLight(0xfff2df, 0x6a5444, .5));
  const lamp = new THREE.DirectionalLight(0xffe1bb, 2.2);
  lamp.position.set(-3.2, 9, .5); lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.radius = 6; lamp.shadow.bias = -.0003;
  Object.assign(lamp.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 24 });
  scene.add(lamp);

  const counterGeo = new THREE.PlaneGeometry(60, 60); counterGeo.rotateX(-Math.PI / 2);
  const marbleMap = marble(); marbleMap.repeat.set(7.5, 7.5);
  const counter = new THREE.Mesh(counterGeo, new THREE.MeshPhysicalMaterial({ map: marbleMap, roughness: .2, clearcoat: .7, clearcoatRoughness: .12 }));
  counter.receiveShadow = true; scene.add(counter);

  // the napkin, folded in four and opened out
  const napGeo = new THREE.PlaneGeometry(3.4, 3.4, 60, 60);
  { const p = napGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i), Y = p.getY(i), r = Math.max(Math.abs(X), Math.abs(Y)) / 1.7;
      p.setZ(i, .012 + .022 * Math.exp(-Math.abs(X) * 16) - .01 * Math.exp(-Math.abs(Y) * 16) + .4 * Math.max(0, r - .8) ** 2 + .004 * Math.sin(X * 4 + Y * 3));
    }
    napGeo.rotateX(-Math.PI / 2); napGeo.computeVertexNormals(); }
  const napkinMesh = place(new THREE.Mesh(napGeo, std({ map: napkin(stop), alphaTest: .5, roughness: .95, side: THREE.DoubleSide })), [.02, 0, -1.45], .03);

  // the coffee, the spoon, the sugar, the steam
  const cup = new THREE.Group();
  cup.add(lathe([[0, 0], [.42, 0], [.52, .02], [.66, .08], [.65, .095], [.52, .055], [.36, .04], [0, .04]], porcelain));
  cup.add(lathe([[0, .04], [.22, .04], [.26, .07], [.34, .32], [.385, .52], [.37, .54], [.335, .5], [.305, .32], [.21, .11], [0, .11]], porcelain));
  const top = new THREE.Mesh(new THREE.CircleGeometry(.322, 48), new THREE.MeshPhysicalMaterial({ map: crema(), roughness: .35, clearcoat: .4 }));
  top.rotation.x = -Math.PI / 2; top.position.y = .45; cup.add(top);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(.12, .032, 12, 24, Math.PI * 1.1), porcelain); handle.position.set(.4, .3, 0); handle.rotation.z = -Math.PI / 2 + .1; cup.add(handle);
  const spoon = new THREE.Group();
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(.09, 20, 12), steel); bowl.scale.set(1, .25, 1.45); spoon.add(bowl);
  const stem = new THREE.Mesh(new THREE.BoxGeometry(.045, .02, .62), steel); stem.position.z = .38; spoon.add(stem);
  spoon.position.set(-.3, .1, .3); spoon.rotation.y = -.7; cup.add(spoon);
  const CUP = [-1.05, 0, -3.55];
  place(cup, CUP);
  place(slab(.95, .03, .46, sugar(stop), 0xf5f1e6), [.95, .016, -3.75], .3);
  const puffMat = new THREE.SpriteMaterial({ map: steam(), transparent: true, depthWrite: false, opacity: 0 });
  const puffs = Array.from({ length: 10 }, (_, i) => { const s = new THREE.Sprite(puffMat.clone()); s.userData.t = i / 10; scene.add(s); return s; });

  // the receipt, curling at its ends
  const recGeo = new THREE.PlaneGeometry(1.2, 2.4, 1, 40);
  { const p = recGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .008 + .16 * Math.max(0, Math.abs(p.getY(i)) - .75) ** 2); recGeo.rotateX(-Math.PI / 2); recGeo.computeVertexNormals(); }
  const receiptMesh = place(new THREE.Mesh(recGeo, std({ map: receipt(stop), roughness: .9, side: THREE.DoubleSide })), [-1.05, 0, 1.4], .16);

  // the tapa: plate, tortilla, toothpick, flag
  const plate = new THREE.Group();
  plate.add(lathe([[0, 0], [.55, 0], [.68, .035], [.82, .095], [.81, .11], [.68, .07], [.52, .045], [0, .045]], porcelain));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(.79, .008, 6, 80), std({ color: 0x2f4f9d })); rim.rotation.x = -Math.PI / 2; rim.position.y = .102; plate.add(rim);
  const tortillaMap = printed(256, 256, (x, w, h) => {
    x.fillStyle = "#f0c55a"; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(${rnd(200, 240)},${rnd(160, 200)},${rnd(70, 110)},.8)`; x.beginPath(); x.ellipse(rnd(0, w), rnd(0, h), rnd(5, 14), rnd(4, 9), rnd(0, 3), 0, 7); x.fill(); }
    for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(150,95,30,${rnd(.15, .4)})`; x.beginPath(); x.arc(rnd(0, w), rnd(0, h), rnd(2, 7), 0, 7); x.fill(); }
  });
  tortillaMap.wrapS = tortillaMap.wrapT = THREE.RepeatWrapping; tortillaMap.repeat.set(1.6, 1.6);
  const wedge = new THREE.Shape(); wedge.moveTo(0, 0); wedge.lineTo(.62, 0); wedge.absarc(0, 0, .62, 0, .78, false); wedge.lineTo(0, 0);
  const tortilla = new THREE.Mesh(new THREE.ExtrudeGeometry(wedge, { depth: .2, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 3, curveSegments: 24 }),
    [std({ map: tortillaMap, roughness: .65, color: 0xe5a84a }), std({ map: tortillaMap, roughness: .7 })]);
  tortilla.rotation.set(-Math.PI / 2, 0, .6); tortilla.position.set(-.3, .07, .22); plate.add(tortilla);
  const pick = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .95, 8), std({ color: 0xdcc39a, roughness: .8 }));
  pick.position.set(-.02, .55, -.02); pick.rotation.set(.12, 0, -.16); plate.add(pick);
  const flagGeo = new THREE.PlaneGeometry(1, .5, 12, 1); flagGeo.translate(-.5, 0, 0);
  { const p = flagGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, .03 * Math.sin(p.getX(i) * 6)); flagGeo.computeVertexNormals(); }
  const flag = new THREE.Mesh(flagGeo, std({ map: flagFace(stop), roughness: .8, side: THREE.DoubleSide }));
  const pole = new THREE.Group(); pole.position.set(-.04, .9, -.06); pole.add(flag); flag.rotation.set(-.75, -.1, .08); plate.add(pole);
  place(plate, [1.12, 0, .95]);

  // the ticket, at the front, where her hand is; the key beside it
  const ticket = new THREE.Group();
  const card = slab(3, .02, 1.29, ticketFace(stop), 0xefe7d4); card.position.y = .012; ticket.add(card);
  place(ticket, [.1, 0, 3.58], -.03);
  const key = new THREE.Group();
  const torus = (r, t, at) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, 28), brass); m.rotation.x = Math.PI / 2; m.position.set(...at); key.add(m); };
  torus(.13, .028, [-.58, .03, 0]); torus(.11, .035, [-.86, .04, 0]);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .78, 10), brass); shaft.rotation.z = Math.PI / 2; shaft.position.set(-1.35, .04, 0); key.add(shaft);
  const bit = new THREE.Mesh(new THREE.BoxGeometry(.12, .03, .2), brass); bit.position.set(-1.66, .04, .1); key.add(bit);
  const tag = slab(1.12, .07, .5, tagFace(stop), 0x8a5530); tag.position.y = .035; key.add(tag);
  place(key, [1.05, 0, 2.52], .08);

  // ---------- touching things ----------
  const targets = [{ obj: plate, act: "listen" }, { obj: ticket, act: "go" }, { obj: key, act: "leave" }];
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), pointer = new THREE.Vector2();
  const owner = o => targets.find(t => { for (let p = o; p; p = p.parent) if (p === t.obj) return true; return false; });
  const hit = e => {
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    for (const h of ray.intersectObjects(targets.map(t => t.obj), true)) { const t = owner(h.object); if (t) return t; }
    return null;
  };
  let hover = null, pressed = null, busy = false, gone = false, allowed = null; // allowed: the acts a guided tour lets through
  const anims = [];
  const animate = (dur, step, done) => anims.push({ t0: performance.now(), dur, step, done });
  const ease = k => 1 - (1 - k) ** 3;

  function act(name) {
    if (busy || gone || (allowed && !allowed.includes(name))) return;
    if (name === "listen") {
      onListen?.();
      animate(900, k => { flag.rotation.z = .08 + Math.sin(k * 18) * .18 * (1 - k); });
      return;
    }
    busy = true;
    if (name === "go") { // she picks the ticket up: it rises towards her, the screen turns to paper, the next card
      const p0 = ticket.position.clone();
      animate(1000, k => { const e = ease(k); ticket.position.set(p0.x, p0.y + e * 3.6, p0.z + e * 1.6); ticket.rotation.x = -e * .9; fade(k); }, () => onGo?.());
    } else { // she takes the key: it lifts and jingles, the screen turns to paper, the fiestas, postponed
      const p0 = key.position.clone();
      animate(1000, k => { key.position.y = p0.y + Math.sin(Math.min(k * 2, 1) * Math.PI / 2) * .5; key.rotation.z = Math.sin(k * 26) * .12 * (1 - k); fade(Math.max(0, k - .3) / .7); }, () => onLeave?.());
    }
  }
  const move = e => {
    pointer.set(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5);
    if (e.pointerType === "mouse") { hover = hit(e); canvas.style.cursor = hover ? "pointer" : ""; }
  };
  const down = e => { pressed = hit(e); };
  const up = e => { const t = hit(e); if (t && t === pressed) act(t.act); pressed = null; };
  const cancel = () => { pressed = null; };
  canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", cancel);

  // ---------- camera and loop ----------
  // she walks up to the bar and looks down at the counter: the camera starts low at the edge of the marble and rises
  // over it once the screen is uncovered (reveal)
  const eye = new THREE.Vector3(0, 9.3, 2.6), look = new THREE.Vector3(0, 0, .15);
  const eye0 = new THREE.Vector3(-.8, 4.2, 8.8), look0 = new THREE.Vector3(0, 0, -.9);
  const at = new THREE.Vector3(), aim = new THREE.Vector3();
  let shown = null, ready = false; // when the walk-up began
  const smooth = k => k * k * (3 - 2 * k);
  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(size); ro.observe(canvas); size();
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lift = new Map(targets.map(t => [t, 0]));

  // a guided tour (the news of the halfway stop) can lean the camera over one thing on the counter, framed in gold.
  // The thing sits in the upper part of the screen, clear of what the guide says at the bottom.
  const parts = { napkin: napkinMesh, flag: plate, receipt: receiptMesh, ticket, key };
  const frame = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xe8b84a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
  frame.rotation.x = -Math.PI / 2; frame.position.y = .2; frame.renderOrder = 2; scene.add(frame);
  const rounded = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  const focusEye = new THREE.Vector3(), focusLook = new THREE.Vector3(), wantEye = new THREE.Vector3(), wantLook = new THREE.Vector3();
  const tilt = new THREE.Vector3(0, .93, .37).normalize(); // the way she leans over the counter
  let focused = null, fk = 0, last = 0;
  function focus(name) {
    focused = parts[name] ?? null;
    if (!focused) return;
    const box = new THREE.Box3().setFromObject(focused), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
    // far enough that it fits across the screen with a margin (the phone is narrow), or along it
    const across = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    const d = Math.max(sz.x * .62 / across, sz.z * 1.7, 2.4);
    wantLook.set(c.x, 0, c.z + Math.min(d * .16, .55));
    wantEye.copy(wantLook).addScaledVector(tilt, d);
    if (!fk) { focusEye.copy(wantEye); focusLook.copy(wantLook); }
    const pad = .14, w = sz.x + pad * 2, h = sz.z + pad * 2, o = rounded(w, h, .18);
    o.holes.push(rounded(w - .07, h - .07, .15));
    frame.geometry.dispose(); frame.geometry = new THREE.ShapeGeometry(o, 6);
    frame.position.x = c.x; frame.position.z = c.z;
  }

  renderer.setAnimationLoop(t => {
    const s = still ? 0 : t / 1000, dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    const k = still ? 1 : shown === null ? 0 : smooth(Math.min(1, (performance.now() - shown) / 2600));
    at.lerpVectors(eye0, eye, k); aim.lerpVectors(look0, look, k);
    // leaning over the focused thing, and back
    const damp = still ? 1 : 1 - Math.exp(-dt * 2.4);
    fk += ((focused ? 1 : 0) - fk) * damp;
    if (focused) { focusEye.lerp(wantEye, damp); focusLook.lerp(wantLook, damp); }
    at.lerp(focusEye, fk); aim.lerp(focusLook, fk);
    const sway = k * (1 - fk * .7);
    camera.position.set(at.x + (Math.sin(s * .2) * .1 + pointer.x * .25) * sway, at.y, at.z + (Math.sin(s * .15) * .06 + pointer.y * .15) * sway);
    camera.lookAt(aim);
    frame.material.opacity = fk * (.6 + .3 * Math.sin(s * 4));
    // what is under the finger (or the mouse) lifts a little off the marble
    for (const tg of targets) {
      const cur = lift.get(tg) + ((tg === hover || tg === pressed ? 1 : 0) - lift.get(tg)) * .2;
      lift.set(tg, cur);
      if (!busy) tg.obj.position.y = cur * .08;
    }
    // now and then the ticket nudges, so it reads as something to pick up
    if (!busy && !still) { const k = (s % 5) / 5; card.position.y = .012 + (k > .9 ? Math.sin((k - .9) * 10 * Math.PI) * .05 : 0); }
    for (const p of puffs) {
      const k = (p.userData.t + s * .12) % 1;
      p.position.set(CUP[0] + Math.sin(k * 6 + p.userData.t * 9) * .08, .55 + k * 1.3, CUP[2] + Math.cos(k * 5) * .05);
      p.scale.setScalar(.25 + k * .55); p.material.opacity = Math.sin(k * Math.PI) * .32;
    }
    const now = performance.now();
    for (let i = anims.length - 1; i >= 0; i--) { const a = anims[i], k = Math.min(1, (now - a.t0) / a.dur); a.step(k); if (k >= 1) { anims.splice(i, 1); a.done?.(); } }
    renderer.render(scene, camera);
    if (!ready) { ready = true; onReady?.(); } // the first frame is on the canvas: the cover can lift
  });

  return {
    act, // the same three things from the buttons kept for a keyboard or a screen reader
    reveal() { shown ??= performance.now(); },
    focus, // focus("napkin" | "flag" | "receipt" | "ticket" | "key"), focus(null): the whole counter again
    allow(names) { allowed = names; }, // only these acts answer a tap (null: all)
    stop() {
      gone = true; renderer.setAnimationLoop(null); ro.disconnect();
      canvas.removeEventListener("pointermove", move); canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointerup", up); canvas.removeEventListener("pointercancel", cancel);
      scene.traverse(o => { o.geometry?.dispose(); [o.material].flat().forEach(m => { if (!m) return; Object.values(m).forEach(v => v?.isTexture && v.dispose()); m.dispose(); }); });
      pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss(); // the GPU memory goes back now, not at the next GC
    },
  };
}
