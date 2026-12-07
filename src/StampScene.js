// The arrival's stamping, in 3D (three.js, loaded only for this screen, see Arrival in Passport.jsx): the passport lies open,
// a wooden rubber stamp shaped like the day's stamp comes down, rocks, lifts, and leaves the ink on the right page.
// Everything is drawn here: the pages on canvases, the stamps from stamps.js, the ink in a small shader.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { INK, stampDate, stampSVG } from "./stamps.js";
import { dateOf } from "./diary.js";

const W = 2.05, H = 2.8, S = 1.3; // a page, the stamp
const MESES = ["ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// the open page: it rises into the gutter, bulges a little, and its outer corners curl up
const bend = (x, z) => {
  const a = Math.abs(x) / W;
  return .16 * Math.exp(-Math.abs(x) * 4) + .03 * Math.sin(Math.min(a, 1) * Math.PI) - .012 * a
    + .07 * smooth(.72, 1, a) * smooth(.55, 1, Math.abs(z) / (H / 2)) ** 2;
};

// ---------- canvases ----------
const canvas2d = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
const texture = (c, repeat) => {
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); }
  return t;
};
function noiseTexture(size, dots, alpha) {
  const [c, x] = canvas2d(size, size);
  x.fillStyle = "#808080"; x.fillRect(0, 0, size, size);
  for (let i = 0; i < dots; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? "0,0,0" : "255,255,255"},${Math.random() * alpha})`; x.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 2, 1 + Math.random() * 2); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// a stamp as a black mask (alpha = ink); white (holes, Barcelona's band) knocks out
async function stampMask(city, day) {
  const img = new Image();
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(stampSVG(city, day, { ink: "#000", paper: "#fff", size: 1024, opacity: 1 }));
  await img.decode();
  const [c, x] = canvas2d(1024, 1024);
  x.drawImage(img, 0, 0, 1024, 1024);
  const d = x.getImageData(0, 0, 1024, 1024), p = d.data;
  for (let i = 0; i < p.length; i += 4) { p[i + 3] *= 1 - (p[i] + p[i + 1] + p[i + 2]) / 765; p[i] = p[i + 1] = p[i + 2] = 0; }
  x.putImageData(d, 0, 0);
  return c;
}
// a mask in a colour, with pores where the rubber didn't touch
function inked(mask, color, pores, alpha) {
  const [c, x] = canvas2d(mask.width, mask.height);
  x.drawImage(mask, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 9000 * pores; i++) { x.globalAlpha = Math.random() * .8; x.beginPath(); x.arc(Math.random() * c.width, Math.random() * c.height, Math.random() * 3.2 + .4, 0, 7); x.fill(); }
  x.globalAlpha = 1 - alpha; x.fillRect(0, 0, c.width, c.height);
  return c;
}
// ---------- the pages ----------
// A page is drawn 1024 units wide, PX canvas pixels to the unit, so it stays sharp when the camera comes close.
const PX = 1.5, NAVY = "47,79,157", GOLD = "168,123,42", RED = "179,38,47", PAPER = "#fbf5e6";
const COND = "'Avenir Next Condensed','Arial Narrow',sans-serif", HAND = "'Bradley Hand','Segoe Print','Ink Free','Noteworthy',cursive";
const rgba = (c, a) => `rgba(${c},${a})`;

// azulejo tiles printed over the whole page: four-petal flowers, and stars where four tiles meet
function lattice(x, w, h) {
  const t = 128;
  x.save(); x.lineWidth = 1.2; x.strokeStyle = rgba(NAVY, .13); x.fillStyle = rgba(NAVY, .045);
  for (let ty = 0; ty <= h + t; ty += t) for (let tx = 0; tx <= w + t; tx += t) {
    x.save(); x.translate(tx, ty);
    for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.beginPath(); x.ellipse(0, -28, 12, 28, 0, 0, 7); x.fill(); x.stroke(); }
    x.beginPath(); x.arc(0, 0, 6, 0, 7); x.stroke();
    x.translate(t / 2, t / 2); x.beginPath(); x.moveTo(-26, 0);
    x.quadraticCurveTo(0, 0, 0, -26); x.quadraticCurveTo(0, 0, 26, 0); x.quadraticCurveTo(0, 0, 0, 26); x.quadraticCurveTo(0, 0, -26, 0); x.stroke();
    x.restore();
  }
  x.restore();
}
// the security rosette: bands of interwoven waves around a centre, as on banknotes
function guilloche(x, cx, cy) {
  x.save(); x.translate(cx, cy); x.lineWidth = 1;
  const band = (r0, amp, k, n, col) => {
    x.strokeStyle = col;
    for (let j = 0; j < n; j++) {
      x.beginPath();
      for (let i = 0; i <= 960; i++) { const a = i / 960 * Math.PI * 2, r = r0 + amp * Math.sin(k * a + j * Math.PI * 2 / n); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      x.stroke();
    }
  };
  band(430, 20, 32, 8, rgba(GOLD, .32)); band(330, 32, 22, 10, rgba(NAVY, .24)); band(215, 44, 14, 12, rgba(GOLD, .3)); band(100, 62, 8, 14, rgba(NAVY, .2));
  x.restore();
}
// an engraved view for the foot of a page: the sun going down behind a sierra, a viaduct over a river
// with the little train on it, cypresses on the hills. Drawn on its own sheet: each thing in front first
// rubs out what is behind it, then gets its outline and its shading in fine lines.
function engraving(lw, lh) {
  const [c, x] = canvas2d(lw * PX, lh * PX); x.scale(PX, PX);
  const ink = a => rgba(NAVY, Math.min(.85, a * 2));
  const hatch = (path, gap, a, tilt = 0, rule = "nonzero") => {
    x.save(); x.beginPath(); path();
    x.globalCompositeOperation = "destination-out"; x.fill(rule); x.globalCompositeOperation = "source-over";
    x.clip(rule); x.strokeStyle = ink(a); x.lineWidth = .9;
    const lean = lw * Math.abs(tilt);
    for (let y = -lean; y < lh + lean; y += gap) { x.beginPath(); x.moveTo(0, y); x.lineTo(lw, y + lw * tilt); x.stroke(); }
    x.restore();
    x.save(); x.beginPath(); path(); x.strokeStyle = ink(Math.min(.6, a * 2.2)); x.lineWidth = 1.2; x.stroke(); x.restore();
  };
  const shape = f => () => { x.moveTo(0, lh + 2); for (let i = 0; i <= lw; i += 4) x.lineTo(i, f(i)); x.lineTo(lw, lh + 2); x.closePath(); };
  // the sun and its rays, birds
  const sx = lw * .74, sy = lh * .5;
  x.lineWidth = 1; x.strokeStyle = ink(.3);
  for (let i = 0; i <= 44; i++) { const a = Math.PI + i / 44 * Math.PI, r = i % 2 ? 160 : 110; x.beginPath(); x.moveTo(sx + Math.cos(a) * 46, sy + Math.sin(a) * 46); x.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); x.stroke(); }
  hatch(() => x.arc(sx, sy, 40, 0, 7), 3, .24);
  x.strokeStyle = ink(.45); x.lineWidth = 1.3;
  for (const [bx, by, s] of [[lw * .3, 30, 1], [lw * .34, 44, .8], [lw * .27, 52, .7]]) { x.beginPath(); x.moveTo(bx - 9 * s, by - 3 * s); x.quadraticCurveTo(bx - 4 * s, by - 7 * s, bx, by); x.quadraticCurveTo(bx + 4 * s, by - 7 * s, bx + 9 * s, by - 3 * s); x.stroke(); }
  // the sierra, and the hills in front of it
  hatch(shape(i => lh * .66 - 74 * (Math.abs(Math.sin(i * .011 + 1.3)) * .7 + Math.abs(Math.sin(i * .043 + 3)) * .22 + Math.sin(i * .12) * .06)), 5, .14, -.04);
  hatch(shape(i => lh * .82 - 38 * (Math.sin(i * .008 + 4) * .6 + Math.sin(i * .027 + 1) * .4 + .3)), 3.4, .17, .05);
  // the river, seen through the arches
  x.strokeStyle = ink(.3); x.lineWidth = 1;
  for (let y = lh - 26; y < lh; y += 4) for (let i = Math.random() * 30; i < lw; i += 20 + Math.random() * 30) { x.beginPath(); x.moveTo(i, y); x.lineTo(i + 8 + Math.random() * 14, y); x.stroke(); }
  // the viaduct: a deck on tall round arches
  const yd = lh * .52, v0 = lw * .04, v1 = lw * .96, bay = 64;
  hatch(() => {
    x.rect(v0, yd - 6, v1 - v0, lh - yd + 8);
    for (let px = v0 + 4; px + bay <= v1; px += bay) { x.moveTo(px + 8, lh + 2); x.lineTo(px + 8, yd + 40); x.arc(px + bay / 2, yd + 40, bay / 2 - 8, Math.PI, 0); x.lineTo(px + bay - 8, lh + 2); x.closePath(); }
  }, 2.6, .17, 0, "evenodd");
  x.strokeStyle = ink(.5); x.lineWidth = 1;
  x.beginPath(); x.moveTo(v0, yd + 2); x.lineTo(v1, yd + 2); x.stroke();
  for (let px = v0; px <= v1; px += 8) { x.beginPath(); x.moveTo(px, yd - 6); x.lineTo(px, yd - 12); x.stroke(); }
  x.beginPath(); x.moveTo(v0, yd - 12); x.lineTo(v1, yd - 12); x.stroke();
  // the train: three carriages and the engine, puffing
  const t0 = lw * .27, car = 62;
  for (let k = 0; k < 3; k++) {
    const px = t0 + k * (car + 6);
    hatch(() => { x.moveTo(px, yd - 10); x.lineTo(px, yd - 32); x.quadraticCurveTo(px + car / 2, yd - 42, px + car, yd - 32); x.lineTo(px + car, yd - 10); x.closePath(); }, 2.4, .2);
    x.save(); x.globalCompositeOperation = "destination-out"; for (let i = 0; i < 4; i++) x.fillRect(px + 7 + i * 13.5, yd - 29, 8, 9); x.restore();
    x.strokeStyle = ink(.55); for (let i = 0; i < 4; i++) x.strokeRect(px + 7 + i * 13.5, yd - 29, 8, 9);
    for (const wx of [px + 11, px + car - 11]) hatch(() => x.arc(wx, yd - 10, 5, 0, 7), 1.8, .3);
    if (k) { x.beginPath(); x.moveTo(px - 6, yd - 16); x.lineTo(px, yd - 16); x.stroke(); }
  }
  const lx = t0 + 3 * (car + 6);
  hatch(() => { x.rect(lx + 24, yd - 34, 50, 22); x.moveTo(lx + 74, yd - 34); x.arc(lx + 74, yd - 23, 11, -Math.PI / 2, Math.PI / 2); }, 2, .24);
  hatch(() => { x.rect(lx, yd - 46, 26, 36); }, 2.2, .22);
  x.save(); x.globalCompositeOperation = "destination-out"; x.fillRect(lx + 6, yd - 40, 12, 11); x.restore();
  x.strokeStyle = ink(.55); x.strokeRect(lx + 6, yd - 40, 12, 11); x.beginPath(); x.moveTo(lx - 3, yd - 47); x.lineTo(lx + 29, yd - 47); x.stroke();
  hatch(() => { x.moveTo(lx + 60, yd - 34); x.lineTo(lx + 58, yd - 50); x.lineTo(lx + 72, yd - 50); x.lineTo(lx + 70, yd - 34); x.closePath(); }, 1.8, .26);
  hatch(() => { x.moveTo(lx + 82, yd - 14); x.lineTo(lx + 94, yd - 6); x.lineTo(lx + 82, yd - 6); x.closePath(); }, 1.8, .26);
  for (const [wx, r] of [[lx + 12, 6], [lx + 40, 9], [lx + 62, 9]]) hatch(() => x.arc(wx, yd - 6 - r + 2, r, 0, 7), 1.8, .3);
  for (let i = 0; i < 8; i++) { const r = 7 + i * 2.6; hatch(() => x.arc(lx + 64 - i * 24, yd - 58 - i * 7 - i * i * .9, r, 0, 7), 3.2, .1); }
  // hills in front, at both ends, with cypresses
  const near = i => lh + 4 - 70 * (Math.exp(-i / lw * 7) + Math.exp(-(1 - i / lw) * 7)) - 4 * Math.sin(i * .05);
  hatch(shape(near), 3, .2, -.07);
  for (const [cx, hgt] of [[lw * .035, 82], [lw * .07, 64], [lw * .955, 76], [lw * .925, 56]]) {
    const b = near(cx) + 6;
    hatch(() => { x.moveTo(cx, b); x.quadraticCurveTo(cx - 12, b - hgt * .45, cx, b - hgt); x.quadraticCurveTo(cx + 12, b - hgt * .45, cx, b); }, 2, .26, .3);
  }
  // fade it out at its ends and into the sky
  x.globalCompositeOperation = "destination-in";
  const fx = x.createLinearGradient(0, 0, lw, 0); fx.addColorStop(0, "rgba(0,0,0,0)"); fx.addColorStop(.06, "#000"); fx.addColorStop(.94, "#000"); fx.addColorStop(1, "rgba(0,0,0,0)");
  x.fillStyle = fx; x.fillRect(0, 0, lw, lh);
  const fy = x.createLinearGradient(0, 0, 0, lh); fy.addColorStop(0, "rgba(0,0,0,0)"); fy.addColorStop(.12, "#000");
  x.fillStyle = fy; x.fillRect(0, 0, lw, lh);
  return c;
}
// the last trip's ticket, glued into the diary: a coloured band, the route, a stub torn at its perforation, the conductor's punch
function ticketCanvas({ from, to, day, cards }) {
  const tw = 430, th = 170, [c, x] = canvas2d(tw * PX, th * PX); x.scale(PX, PX);
  x.fillStyle = "#f3e5c8"; x.fillRect(0, 0, tw, th);
  x.lineWidth = .8;
  for (let k = 0; k < 26; k++) { x.strokeStyle = rgba(k % 2 ? GOLD : NAVY, .12); x.beginPath(); for (let i = 50; i <= tw; i += 6) { const y = k * 7 + Math.sin(i * .05 + k * .6) * 3; i > 50 ? x.lineTo(i, y) : x.moveTo(i, y); } x.stroke(); }
  for (let i = 0; i < 1600; i++) { x.fillStyle = `rgba(120,90,40,${Math.random() * .08})`; x.fillRect(Math.random() * tw, Math.random() * th, Math.random() * 2.5, Math.random() * 1.2); }
  x.fillStyle = rgba(NAVY, .92); x.fillRect(0, 0, 50, th);
  x.save(); x.translate(31, th / 2); x.rotate(-Math.PI / 2); x.fillStyle = PAPER; x.font = `800 17px ${COND}`; x.textAlign = "center"; x.letterSpacing = "7px"; x.fillText("BILLETE", 0, 0); x.restore();
  x.textAlign = "left";
  x.fillStyle = rgba(NAVY, .95); x.font = `700 13px ${COND}`; x.letterSpacing = "4px"; x.fillText("TREN DE ANGELA · 2ª CLASE", 66, 32);
  x.fillStyle = "rgba(30,28,24,.9)"; x.font = `800 36px ${COND}`; x.letterSpacing = "1px"; x.fillText(`${from.toUpperCase()} → ${to.toUpperCase()}`, 66, 78, 244);
  const field = (k, v, fx) => {
    x.fillStyle = "rgba(110,78,36,.95)"; x.font = `600 11px ${COND}`; x.letterSpacing = "3px"; x.fillText(k, fx, 106);
    x.fillStyle = "rgba(30,28,24,.85)"; x.font = "700 17px 'Courier New', monospace"; x.letterSpacing = "0px"; x.fillText(v, fx, 128);
  };
  field("FECHA", stampDate(day), 66); field("COCHE", "3", 176); field("PLAZA", "15A", 236);
  x.strokeStyle = rgba(NAVY, .35); x.setLineDash([3, 3]); x.beginPath(); x.moveTo(66, 142); x.lineTo(310, 142); x.stroke(); x.setLineDash([]);
  x.fillStyle = rgba(NAVY, .6); x.font = `700 9px ${COND}`; x.letterSpacing = "3px"; x.fillText("VÁLIDO SOLO CON UNA SONRISA", 66, 158);
  // the stub: the cards she did, a barcode
  const sx = tw - 104;
  x.textAlign = "center"; x.fillStyle = rgba(NAVY, .95); x.font = `800 46px ${COND}`; x.letterSpacing = "0px"; x.fillText(String(cards ?? 15), sx + 52, 92);
  x.font = `700 10px ${COND}`; x.letterSpacing = "3px"; x.fillText("TARJETAS", sx + 54, 108);
  x.fillStyle = "rgba(30,28,24,.85)";
  for (let bx = sx + 14; bx < tw - 12;) { const bw = 1 + Math.floor(Math.random() * 3); x.fillRect(bx, 118, bw, 34); bx += bw + 1 + Math.floor(Math.random() * 3); }
  // perforation, the torn edge, the punch
  x.globalCompositeOperation = "destination-out";
  for (let y = 5; y < th; y += 9) { x.beginPath(); x.arc(sx, y, 1.8, 0, 7); x.fill(); }
  x.beginPath(); x.moveTo(tw + 1, -1); for (let y = 0; y <= th; y += 4) x.lineTo(tw - 1 - Math.random() * 4, y); x.lineTo(tw + 1, th + 1); x.closePath(); x.fill();
  x.beginPath(); x.arc(sx + 52, 28, 8, 0, 7); x.fill();
  return c;
}
// a strip of washi tape, translucent, striped, with torn ends
function tape(x, cx, cy, rot, color, len = 150, wid = 40) {
  x.save(); x.translate(cx, cy); x.rotate(rot);
  x.beginPath(); x.moveTo(-len / 2, -wid / 2); x.lineTo(len / 2, -wid / 2);
  for (let y = -wid / 2; y <= wid / 2; y += 4) x.lineTo(len / 2 + Math.random() * 5 - 2.5, y);
  x.lineTo(-len / 2, wid / 2);
  for (let y = wid / 2; y >= -wid / 2; y -= 4) x.lineTo(-len / 2 + Math.random() * 5 - 2.5, y);
  x.closePath(); x.fillStyle = rgba(color, .48); x.fill(); x.clip();
  x.strokeStyle = "rgba(255,255,255,.3)"; x.lineWidth = 6;
  for (let i = -len; i < len; i += 16) { x.beginPath(); x.moveTo(i, -wid); x.lineTo(i + wid * 2, wid); x.stroke(); }
  x.restore();
}
// where a cup of café con leche stood
function coffee(x, cx, cy, r) {
  const g = x.createRadialGradient(cx, cy, r * .2, cx, cy, r);
  g.addColorStop(0, "rgba(150,100,40,.02)"); g.addColorStop(.92, "rgba(150,100,40,.06)"); g.addColorStop(1, "rgba(150,100,40,0)");
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
  for (let i = 0; i < 7; i++) {
    const a0 = Math.random() * 6;
    x.strokeStyle = `rgba(130,82,30,${.05 + Math.random() * .08})`; x.lineWidth = 1.5 + Math.random() * 4;
    x.beginPath(); x.arc(cx + Math.random() * 4, cy + Math.random() * 4, r - Math.random() * 6, a0, a0 + 2.5 + Math.random() * 3.5); x.stroke();
  }
}
// side: -1 left, 1 right; stamps: earlier ones [{ city, day }]; trip: today's { from, to, cards, day }, written in at the foot
// of the right page; ticket: the trip before today's, glued on the left page
async function pageCanvas(side, month, number, stamps, { trip, ticket } = {}) {
  const w = 1024, h = Math.round(w * H / W), m = 46, [c, x] = canvas2d(w * PX, h * PX);
  x.scale(PX, PX);
  // paper: a pale peach-to-sky tint, older at the edges, fibres, a few foxing spots
  x.fillStyle = PAPER; x.fillRect(0, 0, w, h);
  const tint = x.createLinearGradient(0, 0, 0, h);
  tint.addColorStop(0, "rgba(246,196,150,.24)"); tint.addColorStop(.5, "rgba(250,240,220,0)"); tint.addColorStop(1, "rgba(160,200,215,.24)");
  x.fillStyle = tint; x.fillRect(0, 0, w, h);
  const edge = x.createRadialGradient(w / 2, h / 2, w * .35, w / 2, h / 2, w * .85);
  edge.addColorStop(0, "rgba(0,0,0,0)"); edge.addColorStop(1, "rgba(150,110,40,.15)"); x.fillStyle = edge; x.fillRect(0, 0, w, h);
  lattice(x, w, h);
  x.lineWidth = 1;
  for (let k = 0; k < 92; k++) {
    x.strokeStyle = rgba(k % 2 ? GOLD : NAVY, k % 2 ? .2 : .1); x.beginPath();
    for (let i = 0; i <= w; i += 8) { const y = k * (h / 90) + Math.sin(i / w * Math.PI * 5 + k * .38) * 9 * Math.sin(k * .21 + i / w * 3); i ? x.lineTo(i, y) : x.moveTo(i, y); }
    x.stroke();
  }
  guilloche(x, w / 2, side > 0 ? 674 : 700);
  for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(120,90,40,${Math.random() * .06})`; x.fillRect(Math.random() * w, Math.random() * h, Math.random() * 3, Math.random() * 1.2); }
  for (let i = 0; i < 9; i++) {
    const fx = Math.random() * w, fy = Math.random() * h, r = 6 + Math.random() * 26, g = x.createRadialGradient(fx, fy, 0, fx, fy, r);
    g.addColorStop(0, "rgba(160,110,40,.1)"); g.addColorStop(1, "rgba(160,110,40,0)"); x.fillStyle = g; x.fillRect(fx - r, fy - r, 2 * r, 2 * r);
  }
  // the printed frame, microtext around it and along the outer edge
  x.strokeStyle = rgba(NAVY, .45); x.lineWidth = 2.5; x.strokeRect(m, m, w - 2 * m, h - 2 * m);
  x.strokeStyle = rgba(GOLD, .55); x.lineWidth = 1.2; x.strokeRect(m + 8, m + 8, w - 2 * m - 16, h - 2 * m - 16);
  x.fillStyle = rgba(NAVY, .5); x.font = `700 11px ${COND}`; x.textAlign = "left"; x.letterSpacing = "1px";
  const micro = "PASAPORTE DEL TREN · ESPAÑA · ".repeat(14);
  x.fillText(micro, m + 14, m - 8); x.fillText(micro, m + 14, h - m + 18);
  x.save(); x.translate(side > 0 ? w - 22 : 22, h / 2); x.rotate(Math.PI / 2 * side); x.textAlign = "center"; x.letterSpacing = "3px"; x.fillText(micro, 0, 4); x.restore();
  // the head: what the page is for, its serial number in red, the month between two rules
  const outer = side > 0 ? w - m - 26 : m + 26, inner = side > 0 ? m + 26 : w - m - 26;
  x.font = `700 13px ${COND}`; x.letterSpacing = "5px"; x.fillStyle = rgba(NAVY, .7);
  x.textAlign = side > 0 ? "left" : "right"; x.fillText("VISADOS · VISAS · STEMPEL", inner, m + 46);
  x.textAlign = side > 0 ? "right" : "left"; x.fillStyle = rgba(RED, .85); x.font = "700 21px 'Courier New', monospace"; x.letterSpacing = "2px";
  x.fillText(`Nº ${String(number * 7919 % 1e6).padStart(6, "0")}`, outer, m + 48);
  x.textAlign = "center"; x.fillStyle = "#8a7756"; x.font = `800 36px ${COND}`; x.letterSpacing = "14px"; x.fillText(month, w / 2 + 7, m + 104);
  x.letterSpacing = "0px"; x.fillStyle = rgba(GOLD, .7);
  x.fillRect(w / 2 - 190, m + 124, 160, 1.6); x.fillRect(w / 2 + 30, m + 124, 160, 1.6);
  x.save(); x.translate(w / 2, m + 125); x.rotate(Math.PI / 4); x.fillRect(-7, -7, 14, 14); x.restore();
  // the page number, in an oval at the outer foot
  const nx = side > 0 ? w - m - 52 : m + 52, ny = h - m - 38;
  x.strokeStyle = rgba(NAVY, .45); x.lineWidth = 1.3; x.beginPath(); x.ellipse(nx, ny, 36, 24, 0, 0, 7); x.stroke();
  x.beginPath(); x.ellipse(nx, ny, 31, 19, 0, 0, 7); x.stroke();
  x.fillStyle = "#8a7756"; x.font = "italic 28px 'New York', Georgia, serif"; x.fillText(String(number), nx, ny + 9);
  // the right page's foot: the engraved view, and today's trip written in by hand
  if (trip) {
    x.drawImage(engraving(884, 220), 70, 982, 884, 220);
    const d = dateOf(trip.day);
    const fields = [["FECHA", `${d.getUTCDate()}.${d.getUTCMonth() + 1}.${String(d.getUTCFullYear()).slice(2)}`, 90, 250], ["TRAYECTO", `${trip.from} → ${trip.to}`, 280, 720], ["TARJETAS", String(trip.cards), 750, 852]];
    for (const [k, v, x0, x1] of fields) {
      x.textAlign = "left"; x.fillStyle = rgba(NAVY, .65); x.font = `700 12px ${COND}`; x.letterSpacing = "3px"; x.fillText(k, x0, 1226);
      x.fillStyle = rgba(NAVY, .45); for (let i = x0; i < x1; i += 6) x.fillRect(i, 1272, 2.2, 1.4);
      x.letterSpacing = "0px"; x.fillStyle = "rgba(29,58,138,.88)"; x.font = `34px ${HAND}`; x.fillText(v, x0 + 6, 1264, x1 - x0 - 8);
    }
  }
  // the stamps already on this page
  const spots = [[320, 380, -.21], [690, 600, .16]];
  for (const [i, { city, day }] of stamps.entries()) {
    const [cx, cy, r] = spots[i % spots.length], s = 470;
    x.save(); x.translate(cx, cy); x.rotate(r + (day % 5 - 2) * .04); x.globalCompositeOperation = "multiply";
    x.drawImage(inked(await stampMask(city, day), INK[city], .45, .86), -s / 2, -s / 2, s, s); x.restore();
  }
  // the left page: the last ticket taped in, a pencil note, a coffee ring
  if (ticket) {
    x.save(); x.translate(560, 1030); x.rotate(-.07);
    x.shadowColor = "rgba(60,40,10,.3)"; x.shadowBlur = 14 * PX; x.shadowOffsetY = 4 * PX;
    x.drawImage(ticketCanvas(ticket), -215, -85, 430, 170); x.restore();
    tape(x, 365, 950, -.62, "214,96,60"); tape(x, 770, 1102, -.5, "20,105,127", 130, 36);
  }
  if (side < 0) {
    x.save(); x.translate(110, 1250); x.rotate(-.07); x.textAlign = "left"; x.letterSpacing = "0px";
    x.fillStyle = "rgba(70,70,78,.62)"; x.font = `42px ${HAND}`; x.fillText("¡Olé, Angela!", 0, 0);
    x.translate(x.measureText("¡Olé, Angela!").width + 34, -14); x.strokeStyle = "rgba(70,70,78,.55)"; x.lineWidth = 2.2;
    x.beginPath(); x.moveTo(0, 10); x.bezierCurveTo(-22, -6, -10, -24, 0, -9); x.bezierCurveTo(10, -24, 22, -6, 0, 10); x.stroke();
    x.restore();
    coffee(x, 860, 200, 92);
  }
  // the gutter: darker towards the spine
  const g = side > 0 ? x.createLinearGradient(0, 0, 210, 0) : x.createLinearGradient(w, 0, w - 210, 0);
  g.addColorStop(0, "rgba(90,60,20,.34)"); g.addColorStop(1, "rgba(90,60,20,0)"); x.fillStyle = g; x.fillRect(0, 0, w, h);
  return c;
}
// the navy leather of the cover, with a tooled gold border and azulejo flowers in its corners
function coverCanvas(cw, ch) {
  const w = 2048, h = Math.round(w * ch / cw), [c, x] = canvas2d(w, h);
  const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#2a4384"); g.addColorStop(.55, "#17264d"); g.addColorStop(1, "#0f1a38");
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 60000; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * .18})`; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  x.strokeStyle = "#e2b75e"; x.lineWidth = 4; x.setLineDash([16, 10]); x.strokeRect(22, 22, w - 44, h - 44);
  x.setLineDash([]); x.lineWidth = 2; x.strokeRect(40, 40, w - 80, h - 80);
  x.fillStyle = "#e2b75e";
  for (const [px, py] of [[40, 40], [w - 40, 40], [40, h - 40], [w - 40, h - 40]]) {
    x.save(); x.translate(px, py);
    for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.beginPath(); x.ellipse(0, -11, 6, 11, 0, 0, 7); x.fill(); }
    x.restore();
  }
  return c;
}
function woodCanvas() {
  const [c, x] = canvas2d(512, 512);
  x.fillStyle = "#9a6034"; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 180; i++) {
    const y0 = Math.random() * 512, a = Math.random() * 18 + 4, f = Math.random() * .02 + .004;
    x.strokeStyle = `rgba(${Math.random() < .5 ? "60,30,10" : "200,140,80"},${Math.random() * .22 + .04})`; x.lineWidth = Math.random() * 2.4 + .4;
    x.beginPath(); for (let j = 0; j <= 512; j += 8) { const y = y0 + Math.sin(j * f + y0) * a; j ? x.lineTo(j, y) : x.moveTo(j, y); } x.stroke();
  }
  return c;
}
function plateCanvas(city) {
  const [c, x] = canvas2d(512, 128), g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, "#f3d58a"); g.addColorStop(.5, "#c99a3e"); g.addColorStop(1, "#8a6220"); x.fillStyle = g; x.fillRect(0, 0, 512, 128);
  x.fillStyle = "#3b2a08"; x.font = "800 62px 'Avenir Next Condensed','Arial Narrow',sans-serif"; x.textAlign = "center"; x.letterSpacing = "12px";
  x.fillText(city.toUpperCase(), 256, 86);
  return c;
}

// ---------- shapes ----------
// the rubber stamp's outline matches its stamp (stamps.js, 200x200 units)
function outline(city, k = 1) {
  const s = new THREE.Shape(), q = (x, y) => [(100 + (x - 100) * k - 100) / 200 * S, -(100 + (y - 100) * k - 100) / 200 * S];
  const poly = pts => { pts.forEach(([x, y], i) => i ? s.lineTo(...q(x, y)) : s.moveTo(...q(x, y))); s.closePath(); };
  if (city === "Valencia") s.absellipse(0, 0, S * .47 * k, S * .47 * k, 0, Math.PI * 2);
  else if (city === "Málaga") s.absellipse(0, 0, S * .49 * k, S * .355 * k, 0, Math.PI * 2);
  else if (city === "Barcelona") poly([[12, 30], [188, 30], [188, 170], [12, 170]]);
  else if (city === "Gijón") poly([[100, 4], [184, 52], [184, 148], [100, 196], [16, 148], [16, 52]]);
  else if (city === "Zaragoza") poly([[62, 6], [138, 6], [194, 62], [194, 138], [138, 194], [62, 194], [6, 138], [6, 62]]);
  else { s.moveTo(...q(20, 16)); s.lineTo(...q(180, 16)); s.lineTo(...q(180, 96)); s.bezierCurveTo(...q(180, 144), ...q(142, 174), ...q(100, 188)); s.bezierCurveTo(...q(58, 174), ...q(20, 144), ...q(20, 96)); s.closePath(); }
  return s;
}
const roundedRect = (w, h, r) => {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
};
const extrude = (shape, depth, bevel) => {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: !!bevel, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 64 });
  g.rotateX(-Math.PI / 2); return g;
};
function pageGeo(side, inset = 0, drop = 0) {
  const g = new THREE.PlaneGeometry(W - inset, H - inset * 1.4, 96, 28);
  g.rotateX(-Math.PI / 2); g.translate(side * (W - inset) / 2, 0, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, bend(p.getX(i), p.getZ(i)) - drop);
  g.computeVertexNormals(); return g;
}
// a ribbon along a curve, flat side up
function ribbonGeo(points, width) {
  const curve = new THREE.CatmullRomCurve3(points), n = 80, pos = [], idx = [];
  let side = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i <= n; i++) {
    const p = curve.getPoint(i / n), t = curve.getTangent(i / n), s = new THREE.Vector3().crossVectors(t, new THREE.Vector3(0, 1, 0));
    if (s.length() > .2) side = s.normalize();
    const v = i === n ? .0 : 1; // the cut end narrows into a V
    pos.push(...p.clone().addScaledVector(side, width / 2).toArray(), ...p.clone().addScaledVector(side, -width / 2 * v).toArray());
    if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// ---------- the ink ----------
const NOISE = `
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}`;
// reveal: how much the rubber has pressed (fills from the middle out as it rocks); wet: 1 just stamped, 0 dry
const inkMaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
  uniforms: { map: { value: null }, color: { value: new THREE.Color() }, reveal: { value: 0 }, wet: { value: 1 }, seed: { value: Math.random() * 10 } },
  vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform sampler2D map;uniform vec3 color;uniform float reveal,wet,seed;varying vec2 vUv;${NOISE}
  void main(){
    float a=texture2D(map,vUv).a;
    float pores=smoothstep(.28,.6,fbm(vUv*70.+seed));
    float blot=smoothstep(.1,.9,fbm(vUv*3.2+seed*1.7));
    float fill=smoothstep(0.,.22,reveal-length(vUv-.5)*1.1+(fbm(vUv*7.+seed)-.5)*.5);
    float ink=a*fill*mix(.62,1.,pores)*mix(.8,1.,blot);
    float sheen=wet*smoothstep(.55,.85,fbm(vUv*18.+seed))*.55;
    gl_FragColor=vec4(color*mix(1.,.72,wet)+sheen,min(1.,ink*1.05));
    #include <colorspace_fragment>
  }`,
});

// ---------- the scene ----------
// canvas: fills the screen; city, day: today's stamp, and from, cards: the rest of today's trip;
// before: this month's earlier trips [{ city, day, from, to, cards }];
// onHit: the moment the stamp touches the page. Returns stop().
export async function stampScene(canvas, { city, from, cards, day, before = [], onHit }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .45;
  const camera = new THREE.PerspectiveCamera(40, 1, .1, 80);

  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x1a2440, .8));
  const key = new THREE.DirectionalLight(0xffe6c0, 2.6);
  key.position.set(-3.2, 9, 3.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 25 });
  key.shadow.bias = -.0004; key.shadow.normalBias = .02;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fb6ff, .8); rim.position.set(5, 4, -6); scene.add(rim);

  const book = new THREE.Group(); scene.add(book);
  const d = dateOf(day), month = MESES[d.getUTCMonth()], pageNo = 2 * d.getUTCDate() + 4;
  const [left, right] = await Promise.all([
    pageCanvas(-1, month, pageNo - 1, before.slice(-2), { ticket: before.at(-1) }),
    pageCanvas(1, month, pageNo, [], { trip: { from, to: city, cards, day } }),
  ]);
  const paperBump = noiseTexture(512, 26000, .5); paperBump.repeat.set(3, 4);
  for (const [side, c] of [[-1, left], [1, right]]) {
    const page = new THREE.Mesh(pageGeo(side), new THREE.MeshStandardMaterial({ map: texture(c), roughness: .9, bumpMap: paperBump, bumpScale: .6 }));
    page.castShadow = page.receiveShadow = true; book.add(page);
    // the leaves under it: their edges show as fine layered lines
    for (let i = 1; i <= 7; i++) {
      const leaf = new THREE.Mesh(pageGeo(side, i * .006, i * .013), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xeadcbf : 0xf4ead4, roughness: 1 }));
      leaf.receiveShadow = true; book.add(leaf);
    }
    const block = new THREE.Mesh(new THREE.BoxGeometry(W - .07, .1, H - .1), new THREE.MeshStandardMaterial({ color: 0xe3d3b1, roughness: 1 }));
    block.position.set(side * W / 2, -.07, 0); book.add(block);
  }
  // the cover: rounded leather, a little larger than the pages
  const CW = 2 * W + .3, CH = H + .26;
  const coverTex = texture(coverCanvas(CW, CH)); coverTex.repeat.set(1 / CW, 1 / CH); coverTex.offset.set(.5, .5);
  const leatherBump = noiseTexture(512, 40000, .7); leatherBump.repeat.set(4, 3);
  const cover = new THREE.Mesh(extrude(roundedRect(CW, CH, .09), .05, .02), [
    new THREE.MeshStandardMaterial({ map: coverTex, roughness: .55, bumpMap: leatherBump, bumpScale: 1.5 }),
    new THREE.MeshStandardMaterial({ color: 0x14214a, roughness: .6 }),
  ]);
  cover.position.y = -.17; cover.castShadow = cover.receiveShadow = true; book.add(cover);
  // headbands at both ends of the spine, red and gold
  const band = new THREE.MeshStandardMaterial({ color: 0xb3262f, roughness: .5, metalness: .1 });
  for (const z of [-H / 2 - .005, H / 2 + .005]) {
    const hb = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .14, 24), band);
    hb.rotation.z = Math.PI / 2; hb.position.set(0, .03, z); book.add(hb);
  }
  // a red ribbon bookmark along the left page, hanging over the bottom edge
  const rib = [[-.06, -H / 2 - .02], [-.16, -.6], [-.24, .4], [-.3, H / 2 - .05]].map(([x, z]) => new THREE.Vector3(x, bend(x, z) + .006, z));
  rib.push(new THREE.Vector3(-.31, -.06, H / 2 + .09), new THREE.Vector3(-.29, -.32, H / 2 + .14));
  const ribbon = new THREE.Mesh(ribbonGeo(rib, .1), new THREE.MeshPhysicalMaterial({ color: 0xa81f2a, roughness: .45, sheen: 1, sheenColor: 0xff9a9a, side: THREE.DoubleSide }));
  ribbon.castShadow = true; book.add(ribbon);
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .45 }));
  catcher.rotation.x = -Math.PI / 2; catcher.position.y = -.25; catcher.receiveShadow = true; scene.add(catcher);
  book.rotation.y = .025;

  // today's stamp: the ink on the page, and its rubber stamp
  const SPOT = new THREE.Vector3(W * .5, 0, -.05), SPIN = -.16; SPOT.y = bend(SPOT.x, SPOT.z) + .004;
  const mask = await stampMask(city, day);
  const ink = inkMaterial(); ink.uniforms.map.value = new THREE.CanvasTexture(mask); ink.uniforms.color.value.set(INK[city]);
  const decal = new THREE.Mesh(new THREE.PlaneGeometry(S, S, 48, 48), ink); decal.geometry.rotateX(-Math.PI / 2);
  { // the ink follows the page as it rises towards the spine
    const p = decal.geometry.attributes.position, c = Math.cos(SPIN), s = Math.sin(SPIN);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, bend(SPOT.x + x * c + z * s, SPOT.z - x * s + z * c) + .004 - SPOT.y); }
  }
  decal.position.copy(SPOT); decal.rotation.y = SPIN; book.add(decal);

  const woodTex = texture(woodCanvas(), 1.6);
  const wood = new THREE.MeshPhysicalMaterial({ map: woodTex, roughness: .42, clearcoat: .8, clearcoatRoughness: .22 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd2a74c, metalness: 1, roughness: .26 });
  const tool = new THREE.Group(), body = new THREE.Group(); tool.add(body); book.add(tool);
  const pad = new THREE.Mesh(extrude(outline(city, .97), .05, .008), new THREE.MeshStandardMaterial({ color: 0x2c2422, roughness: .95 }));
  pad.position.y = .008;
  const base = new THREE.Mesh(extrude(outline(city), .2, .035), wood); base.position.y = .095;
  // the rubber face: the stamp in mirror (seen from below), stained with ink
  const [fc, fx] = canvas2d(1024, 1024);
  fx.fillStyle = "#3a2e2b"; fx.fillRect(0, 0, 1024, 1024); fx.drawImage(inked(mask, INK[city], .2, .95), 0, 0);
  const fg = new THREE.ShapeGeometry(outline(city, .97), 64), fp = fg.attributes.position, fuv = fg.attributes.uv;
  for (let i = 0; i < fp.count; i++) fuv.setXY(i, fp.getX(i) / S + .5, fp.getY(i) / S + .5);
  fg.rotateX(-Math.PI / 2);
  const face = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: texture(fc), roughness: .85, side: THREE.DoubleSide })); face.position.y = .001;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(.5, .125), new THREE.MeshStandardMaterial({ map: texture(plateCanvas(city)), metalness: .85, roughness: .3 }));
  plate.rotation.x = -Math.PI / 2; plate.position.set(0, .332, city === "Málaga" ? .3 : .4);
  const profile = [[0, 0], [.25, 0], [.24, .04], [.16, .1], [.105, .2], [.088, .4], [.098, .56], [.15, .64], [.21, .73], [.235, .83], [.21, .93], [.13, 1], [0, 1.03]];
  const handle = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y * 1.15)), 64), wood); handle.position.y = .33;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.17, .024, 16, 64), brass); ring.rotation.x = Math.PI / 2; ring.position.y = .4;
  for (const m of [pad, base, handle, ring]) m.castShadow = true;
  body.add(pad, base, face, plate, handle, ring);

  // drops of ink and gold at the blow
  const N = 60, sp = new Float32Array(N * 3), sc = new Float32Array(N * 3), sv = [];
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3)); sparkGeo.setAttribute("color", new THREE.BufferAttribute(sc, 3));
  const [dc, dx] = canvas2d(64, 64), dg = dx.createRadialGradient(32, 32, 0, 32, 32, 32);
  dg.addColorStop(0, "#fff"); dg.addColorStop(.4, "rgba(255,255,255,.9)"); dg.addColorStop(1, "rgba(255,255,255,0)"); dx.fillStyle = dg; dx.fillRect(0, 0, 64, 64);
  const sparkMat = new THREE.PointsMaterial({ size: .055, map: new THREE.CanvasTexture(dc), vertexColors: true, transparent: true, depthWrite: false, opacity: 0 });
  book.add(new THREE.Points(sparkGeo, sparkMat));
  const burst = () => {
    const gold = new THREE.Color("#f6dc95"), col = new THREE.Color(INK[city]);
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2, r = S * (.42 + Math.random() * .12), c = Math.random() < .3 ? gold : col;
      sp.set([SPOT.x + Math.cos(a) * r, SPOT.y + .03, SPOT.z + Math.sin(a) * r], i * 3); sc.set([c.r, c.g, c.b], i * 3);
      sv[i] = new THREE.Vector3(Math.cos(a) * (.6 + Math.random() * 1.6), .8 + Math.random() * 1.8, Math.sin(a) * (.6 + Math.random() * 1.6));
    }
    sparkGeo.attributes.position.needsUpdate = sparkGeo.attributes.color.needsUpdate = true; sparkMat.opacity = 1;
  };

  // ---------- framing: the whole spread fits the width, a little above the middle ----------
  const DIR = new THREE.Vector3(0, .85, .53).normalize(), LOOK = new THREE.Vector3(.1, 0, .35);
  let CAM, NEAR;
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), dist = Math.max(9, 2.8 / (half * Math.min(1, camera.aspect)));
    CAM = LOOK.clone().addScaledVector(DIR, dist); NEAR = SPOT.clone().addScaledVector(DIR, dist * .48);
  };
  resize();
  const ro = new ResizeObserver(resize); ro.observe(canvas);

  // ---------- the timeline (seconds) ----------
  const T = { hover: 1.0, antic: 1.3, hit: 1.44, rock: 2.05, lift: 2.65, exit: 3.4 };
  const ease = { out: k => 1 - (1 - k) ** 3, inOut: k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, in: k => k ** 3 };
  const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
  const mix = (a, b, k) => new THREE.Vector3().lerpVectors(a, b, k);
  const C = SPOT.clone(), start = new THREE.Vector3(4.2, 4.6, -2.8), hover = new THREE.Vector3(C.x, 1.15, C.z), high = new THREE.Vector3(C.x + .04, 1.42, C.z - .04);
  const up = new THREE.Vector3(C.x + .5, 1.05, C.z + .15), out = new THREE.Vector3(5.2, 1.9, .9);
  let t = 0, last = performance.now(), hit = false, raf;
  const look = new THREE.Vector3();
  function pose(dt) {
    let p, rx = 0, ry = SPIN, rz = 0;
    if (t < T.hover) { const k = ease.out(seg(t, 0, T.hover)); p = mix(start, hover, k); rx = (1 - k) * -.5; ry = SPIN + (1 - k) * 1.4; rz = (1 - k) * .7; p.y += Math.sin(t * 6) * .03 * (1 - k); }
    else if (t < T.antic) { const k = ease.inOut(seg(t, T.hover, T.antic)); p = mix(hover, high, k); rz = -.06 * k; rx = .04 * k; }
    else if (t < T.hit) { const k = ease.in(seg(t, T.antic, T.hit)); p = mix(high, C, k); rz = -.06 * (1 - k); rx = .04 * (1 - k); }
    else if (t < T.rock) { const k = seg(t, T.hit, T.rock), w = Math.sin(k * Math.PI) * .055, a = k * Math.PI * 4; rx = Math.sin(a) * w; rz = Math.cos(a) * w; p = C.clone(); p.y += Math.max(Math.abs(rx), Math.abs(rz)) * S * .48; }
    else if (t < T.lift) { const k = ease.out(seg(t, T.rock, T.lift)); p = mix(C, up, k); rx = -.75 * k; rz = .12 * k; }
    else { const k = ease.inOut(seg(t, T.lift, T.exit)); p = mix(up, out, k); rx = -.75 + .4 * k; rz = .12 + .5 * k; ry = SPIN - .9 * k; }
    tool.position.copy(p); tool.rotation.set(rx, ry, rz); tool.visible = t < T.exit + .05;
    const since = t - T.hit;
    body.scale.y = since > 0 ? 1 - .09 * Math.exp(-since * 16) * Math.cos(since * 42) : 1;
    ink.uniforms.reveal.value = since < 0 ? 0 : .85 + .6 * ease.out(seg(t, T.hit, T.rock));
    ink.uniforms.wet.value = 1 - ease.inOut(seg(t, T.lift, 6));
    book.position.y = since > 0 ? -.03 * Math.exp(-since * 11) * Math.cos(since * 34) : 0;
    const push = ease.inOut(seg(t, T.hit + .2, 6.5));
    camera.position.lerpVectors(CAM, NEAR, push);
    if (since > 0) { const s = .06 * Math.exp(-since * 10); camera.position.x += (Math.random() - .5) * s; camera.position.y += (Math.random() - .5) * s; }
    camera.position.x += Math.sin(t * .5) * .05;
    camera.lookAt(look.lerpVectors(LOOK, SPOT, push));
    if (since >= 0 && !hit) { hit = true; burst(); onHit?.(); }
    if (sparkMat.opacity > 0) {
      sparkMat.opacity = Math.max(0, sparkMat.opacity - dt * 1.1);
      for (let i = 0; i < N; i++) { sv[i].y -= 6 * dt; sp[i * 3] += sv[i].x * dt; sp[i * 3 + 1] = Math.max(SPOT.y + .01, sp[i * 3 + 1] + sv[i].y * dt); sp[i * 3 + 2] += sv[i].z * dt; }
      sparkGeo.attributes.position.needsUpdate = true;
    }
  }
  const frame = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    pose(dt); renderer.render(scene, camera); raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  return {
    seek(s) { t = s; hit = s > T.hit; pose(0); renderer.render(scene, camera); }, // for looking at one moment (dev)
    stop() {
      cancelAnimationFrame(raf); ro.disconnect();
      scene.traverse(o => { o.geometry?.dispose(); [o.material].flat().forEach(m => { if (!m) return; Object.values(m).forEach(v => v?.isTexture && v.dispose()); m.uniforms?.map?.value?.dispose(); m.dispose(); }); });
      pmrem.dispose(); renderer.dispose();
    },
  };
}
