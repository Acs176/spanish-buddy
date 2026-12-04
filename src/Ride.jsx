import { useEffect, useRef, useState } from "react";
import {
  BoxGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DoubleSide, Fog, Group,
  HemisphereLight, IcosahedronGeometry, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D,
  PerspectiveCamera, PlaneGeometry, Scene, SRGBColorSpace, WebGLRenderer,
} from "three";
import { RouteLine } from "./Ticket.jsx";

// The daily goal as a little low-poly train crossing Spain, above the flashcards: pos 0..1 is how far she is today, and
// each card she finishes pulls the train a bit further along. Five towns (Ticket.jsx routeFor) stand along the line, the
// last one under a bunting arch; arriving there throws confetti. Without WebGL it falls back to the flat RouteLine.
const LEN = 48; // track length from the first town to the last
const C = {
  sky: "#dfe5f1", ground: "#d9c48e", field: "#c9b06c", olive: "#6f8a46", hill: "#a3ad6a", far: "#a9b9de", mid: "#3a5aa8",
  snow: "#fffdf8", red: "#c4572f", blue: "#2f4f9d", ink: "#1b2f5e", cream: "#fffdf8", gold: "#e0b050", green: "#3f9a6c",
  rail: "#6e6a73", sleeper: "#7a5236", ballast: "#cbbf9f", trunk: "#6b4a2e",
};
const CONFETTI = [C.red, C.gold, C.blue, C.green, C.cream];

function rng(seed) { let s = seed % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// a town's sign: blue tile frame, gold inner line, the name in serif
function signTexture(name) {
  const cv = document.createElement("canvas");
  cv.width = 320; cv.height = 112;
  const g = cv.getContext("2d");
  g.fillStyle = C.cream; g.fillRect(0, 0, 320, 112);
  g.strokeStyle = C.blue; g.lineWidth = 12; g.strokeRect(6, 6, 308, 100);
  g.strokeStyle = C.gold; g.lineWidth = 3; g.strokeRect(17, 17, 286, 78);
  g.fillStyle = C.ink; g.font = "700 46px Georgia, 'Times New Roman', serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(name, 160, 59, 270);
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function build(route, seed) {
  const scene = new Scene();
  scene.background = new Color(C.sky);
  scene.fog = new Fog(C.sky, 34, 95);
  const mats = new Map();
  const m = color => mats.get(color) ?? mats.set(color, new MeshLambertMaterial({ color, flatShading: true })).get(color);
  const add = (geo, color, x, y, z, parent = scene) => { const o = new Mesh(geo, m(color)); o.position.set(x, y, z); parent.add(o); return o; };
  const box = (w, h, d, color, x, y, z, parent) => add(new BoxGeometry(w, h, d), color, x, y, z, parent);
  const r = rng(seed);

  scene.add(new HemisphereLight("#fff8e8", "#b59a62", 2.2));
  const sun = new DirectionalLight("#fff1d0", 2.2);
  sun.position.set(8, 14, 10);
  scene.add(sun);

  // ground, fields, olive groves, hills, mountains with snow, clouds
  const ground = add(new PlaneGeometry(420, 140), C.ground, LEN / 2, 0, -30);
  ground.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 18; i++) {
    const f = add(new PlaneGeometry(6 + r() * 10, 3 + r() * 6), r() < .5 ? C.field : C.hill, -30 + r() * (LEN + 70), .01, -6 - r() * 22);
    f.rotation.x = -Math.PI / 2;
  }
  const crown = new IcosahedronGeometry(.45, 0), trunk = new CylinderGeometry(.06, .08, .5, 5);
  for (let i = 0; i < 90; i++) {
    const front = i % 5 === 0, x = -24 + r() * (LEN + 60), z = front ? 3.8 + r() * 3 : -3 - r() * 20;
    add(trunk, C.trunk, x, .25, z);
    const c = add(crown, C.olive, x, .7, z);
    c.scale.set(1, .75, 1);
    c.rotation.y = r() * 3;
  }
  for (let i = 0; i < 16; i++) {
    const h = add(new IcosahedronGeometry(3 + r() * 4, 0), r() < .5 ? C.hill : C.olive, -30 + i * (LEN + 70) / 16 + r() * 4, 0, -20 - r() * 10);
    h.scale.y = .38;
  }
  for (let i = 0; i < 11; i++) {
    const rad = 6 + r() * 5, ht = 7 + r() * 6, x = -40 + i * (LEN + 90) / 11 + r() * 6, z = -48 - r() * 10;
    const peak = add(new ConeGeometry(rad, ht, 5), i % 2 ? C.far : C.mid, x, ht / 2 - .5, z);
    peak.rotation.y = r();
    add(new ConeGeometry(rad * .34, ht * .34, 5), C.snow, x, ht - .5 - ht * .17 + .02, z).rotation.y = peak.rotation.y;
  }
  const sunDisc = new Mesh(new CircleGeometry(4.5, 28), new MeshBasicMaterial({ color: C.gold, fog: false }));
  sunDisc.position.set(0, 17, -80);
  scene.add(sunDisc);
  const clouds = [];
  for (let i = 0; i < 6; i++) {
    const cl = new Group();
    for (let k = 0; k < 3; k++) add(new IcosahedronGeometry(1.2 + r(), 0), C.cream, k * 1.4 - 1.4, r() * .4, 0, cl).scale.y = .6;
    cl.position.set(-20 + i * (LEN + 40) / 6, 11 + r() * 4, -38 - r() * 8);
    scene.add(cl);
    clouds.push(cl);
  }

  // the track: ballast, two rails, sleepers
  const span = LEN + 90, mid = LEN / 2;
  box(span, .08, 2.2, C.ballast, mid, .04, 0);
  box(span, .1, .08, C.rail, mid, .2, .5);
  box(span, .1, .08, C.rail, mid, .2, -.5);
  const n = Math.floor(span / .7), sleepers = new InstancedMesh(new BoxGeometry(.24, .08, 1.5), m(C.sleeper), n), o = new Object3D();
  for (let i = 0; i < n; i++) { o.position.set(mid - span / 2 + i * .7, .12, 0); o.updateMatrix(); sleepers.setMatrixAt(i, o.matrix); }
  scene.add(sleepers);

  // the five towns: a platform and a sign; the last one under a bunting arch
  route.forEach((town, i) => {
    const x = i / 4 * LEN;
    box(3.4, .36, 1.2, C.cream, x, .18, -1.75);
    box(3.4, .05, .1, C.gold, x, .38, -1.18);
    box(.08, 1.3, .08, C.ink, x - 1, .9, -2.1);
    box(.08, 1.3, .08, C.ink, x + 1, .9, -2.1);
    const s = new Mesh(new PlaneGeometry(2.6, .91), new MeshBasicMaterial({ map: signTexture(town) }));
    s.position.set(x, 1.55, -2.05);
    scene.add(s);
  });
  const end = LEN + 1.2;
  box(.18, 3.2, .18, C.red, end, 1.6, 1.4);
  box(.18, 3.2, .18, C.red, end, 1.6, -1.4);
  box(.14, .14, 3, C.ink, end, 3.1, 0);
  for (let k = 0; k < 7; k++) {
    const f = new Mesh(new ConeGeometry(.17, .38, 3), m(k % 2 ? C.gold : C.red));
    f.position.set(end, 2.85, -1.2 + k * .4);
    f.rotation.x = Math.PI;
    scene.add(f);
  }

  // the train: a red locomotive with a blue cab, two cream carriages; front towards +x
  const train = new Group(), wheels = [];
  const wheel = (x, z, rad = .28) => { const w = add(new CylinderGeometry(rad, rad, .12, 12), C.ink, x, rad, z, train); w.rotation.x = Math.PI / 2; wheels.push(w); };
  box(2, .35, 1, C.ink, 0, .45, 0, train);
  add(new CylinderGeometry(.42, .42, 1.5, 14), C.red, .25, 1, 0, train).rotation.z = Math.PI / 2;
  box(.8, 1.25, 1.05, C.blue, -.65, 1.15, 0, train);
  box(1, .12, 1.2, C.ink, -.65, 1.83, 0, train);
  box(.5, .35, 1.08, C.sky, -.65, 1.35, 0, train);
  const chimney = add(new CylinderGeometry(.16, .11, .55, 10), C.ink, .7, 1.6, 0, train);
  box(.12, .3, .9, C.gold, 1.02, .5, 0, train);
  add(new CylinderGeometry(.1, .1, .08, 10), C.gold, 1.02, 1, 0, train).rotation.z = Math.PI / 2;
  [.6, 0, -.6].forEach(x => { wheel(x, .5); wheel(x, -.5); });
  [-2.85, -5.45].forEach((x, i) => {
    box(2.4, .95, 1.05, C.cream, x, 1, 0, train);
    box(2.42, .16, 1.07, i ? C.red : C.blue, x, .7, 0, train);
    box(2.5, .12, 1.15, C.blue, x, 1.53, 0, train);
    [-.75, 0, .75].forEach(dx => box(.45, .32, 1.08, C.far, x + dx, 1.12, 0, train));
    box(2.2, .2, .9, C.ink, x, .45, 0, train);
    [-.8, .8].forEach(dx => { wheel(x + dx, .5, .24); wheel(x + dx, -.5, .24); });
  });
  scene.add(train);

  // steam puffs and confetti, from small pools
  const puffs = Array.from({ length: 16 }, () => {
    const p = new Mesh(new IcosahedronGeometry(.22, 0), new MeshLambertMaterial({ color: C.cream, transparent: true, flatShading: true }));
    p.visible = false; p.life = 0; scene.add(p); return p;
  });
  const confetti = Array.from({ length: 70 }, (_, i) => {
    const c = new Mesh(new PlaneGeometry(.16, .26), new MeshBasicMaterial({ color: CONFETTI[i % CONFETTI.length], side: DoubleSide }));
    c.visible = false; c.life = 0; c.v = { x: 0, y: 0, z: 0 }; scene.add(c); return c;
  });
  return { scene, train, wheels, chimney, puffs, confetti, sunDisc, clouds, end };
}

export default function Ride({ pos, route, arrived }) {
  const box = useRef(null);
  const want = useRef({ pos, arrived });
  want.current = { pos, arrived };
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = box.current;
    let renderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, powerPreference: "low-power" });
    } catch { setFailed(true); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    el.appendChild(renderer.domElement);
    const day = Math.floor(Date.now() / 864e5);
    const w = build(route, day * 7919);
    const camera = new PerspectiveCamera(30, 2, .1, 220);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let x = still ? want.current.pos * LEN : Math.max(0, want.current.pos * LEN - 4); // it pulls in when the screen opens
    let camX = x + 3, last = performance.now(), puffAt = 0, cheered = false, raf;

    const size = () => {
      const { clientWidth: cw, clientHeight: ch } = el;
      renderer.setSize(cw, ch, false);
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(size);
    ro.observe(el);
    size();

    const frame = now => {
      raf = requestAnimationFrame(frame);
      if (document.hidden) { last = now; return; }
      const dt = Math.min(.05, (now - last) / 1000);
      last = now;
      const target = want.current.pos * LEN, prev = x;
      x = still ? target : x + (target - x) * Math.min(1, dt * 1.6);
      if (Math.abs(target - x) < .002) x = target;
      const moved = x - prev;
      w.train.position.x = x;
      w.wheels.forEach(wh => { wh.rotation.y -= moved / .28; });
      camX += (x + 3 - camX) * Math.min(1, dt * 2.5);
      camera.position.set(camX, 4.4, 14);
      camera.lookAt(camX - .6, 1.1, -2);
      w.sunDisc.position.x = camX + 16;
      w.clouds.forEach(cl => { cl.position.x += dt * .35; if (cl.position.x > camX + 45) cl.position.x -= 90; });

      // steam: thick while moving, a lazy puff now and then while waiting
      puffAt -= dt;
      if (!still && puffAt <= 0) {
        const p = w.puffs.find(q => !q.visible);
        if (p) {
          w.chimney.getWorldPosition(p.position);
          p.position.y += .35;
          p.visible = true; p.life = 1; p.scale.setScalar(.6);
        }
        puffAt = moved / dt > .3 ? .08 : .7;
      }
      w.puffs.forEach(p => {
        if (!p.visible) return;
        p.life -= dt / 1.6;
        if (p.life <= 0) { p.visible = false; return; }
        p.position.y += dt * .9;
        p.position.x -= dt * (.4 + Math.max(0, moved / dt) * .6);
        p.scale.setScalar(.6 + (1 - p.life) * 1.6);
        p.material.opacity = p.life * .85;
      });

      // arrival: confetti over the last town, once
      if (want.current.arrived && !cheered && Math.abs(LEN - x) < .1) {
        cheered = true;
        w.confetti.forEach(c => {
          c.visible = true; c.life = 1 + Math.random() * 1.5;
          c.position.set(w.end + (Math.random() - .5) * 3, 3 + Math.random(), (Math.random() - .5) * 2);
          c.v = { x: (Math.random() - .5) * 5, y: 3 + Math.random() * 4, z: (Math.random() - .3) * 4 };
        });
      }
      w.confetti.forEach(c => {
        if (!c.visible) return;
        c.life -= dt / 2.2;
        if (c.life <= 0 || c.position.y < 0) { c.visible = false; return; }
        c.v.y -= dt * 7;
        c.position.x += c.v.x * dt; c.position.y += c.v.y * dt; c.position.z += c.v.z * dt;
        c.rotation.x += dt * 7; c.rotation.y += dt * 5;
      });
      renderer.render(w.scene, camera);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      w.scene.traverse(obj => {
        obj.geometry?.dispose();
        obj.material?.map?.dispose();
        obj.material?.dispose();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [route]);

  if (failed) return <div className="ride-fallback"><RouteLine pos={pos} route={route} /></div>;
  return <div className="ride-canvas" ref={box} role="img" aria-label={`Ein kleiner Zug fährt von ${route[0]} nach ${route[4]}`} />;
}
