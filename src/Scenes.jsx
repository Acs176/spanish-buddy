// Little postcard pictures for the story of the day on the home screen (StoryCard in Story.jsx).
// Stories have no topic, so the picture comes from their words: the first scene whose words appear in the title, then in
// the text. Everything is drawn in the azulejo palette, 334 x 176.
const SKY = "#dfe5f1", SUN = "#e0b050", FAR = "#a9b9de", MID = "#3a5aa8", DEEP = "#1f3570", RED = "#c4572f", RED_D = "#8f3a1c", CREAM = "#fffdf8", GREEN = "#3f9a6c";

const Ground = () => <path d="M0 176V166l334-6v16Z" fill={DEEP} />;

const SCENES = {
  // a red crag, a figure on the rope
  crag: <>
    <rect width="334" height="176" fill={SKY} />
    <circle cx="262" cy="46" r="22" fill={SUN} />
    <path d="M0 120 60 70l50 34 60-52 60 46 60-32 44 26v84H0Z" fill={FAR} />
    <path d="M0 150 70 108l60 28 70-40 60 36 74-20v64H0Z" fill={MID} />
    <path d="M118 176 140 40l32-10 24 146Z" fill={RED} />
    <path d="m140 40 32-10-4 28-22 4Z" fill={RED_D} />
    <path d="M158 34v86" stroke={CREAM} strokeWidth="1.2" strokeDasharray="3 2" />
    <circle cx="158" cy="92" r="3.2" fill={DEEP} />
    <path d="M158 95v9m0-6-5-4m5 4 5 3m-5 3-4 7m4-7 4 6" stroke={DEEP} strokeWidth="1.8" strokeLinecap="round" />
    <Ground />
  </>,
  // snowy peaks and a path winding up
  mountains: <>
    <rect width="334" height="176" fill={SKY} />
    <circle cx="70" cy="44" r="18" fill={SUN} />
    <path d="M0 130 80 50l50 46 70-74 80 80 54-30v104H0Z" fill={FAR} />
    <path d="m200 22 24 24-12-4-12 10-10-8-12 4Z" fill={CREAM} />
    <path d="m80 50 14 13-8-2-6 6-6-5-7 3Z" fill={CREAM} />
    <path d="M0 160 90 110l60 30 80-46 104 50v32H0Z" fill={MID} />
    <path d="M150 176c10-14 40-16 30-30s30-16 22-30 26-12 20-22" fill="none" stroke={SUN} strokeWidth="2.4" strokeDasharray="5 4" strokeLinecap="round" />
    <Ground />
  </>,
  // a little train on a viaduct
  train: <>
    <rect width="334" height="176" fill={SKY} />
    <circle cx="276" cy="40" r="18" fill={SUN} />
    <path d="M0 110 70 70l70 30 80-46 114 56v66H0Z" fill={FAR} />
    <path d="M0 116h334v10H0Z" fill={DEEP} />
    {[20, 80, 140, 200, 260].map(x => <path key={x} d={`M${x} 126h40v50h-6a14 14 0 0 0-28 0h-6Z`} fill={MID} />)}
    <rect x="96" y="92" width="44" height="22" rx="4" fill={RED} />
    <rect x="132" y="84" width="16" height="30" rx="3" fill={MID} />
    <rect x="104" y="80" width="6" height="12" fill={DEEP} />
    <rect x="152" y="94" width="54" height="20" rx="3" fill={CREAM} stroke={DEEP} strokeWidth="1.5" />
    <rect x="210" y="94" width="54" height="20" rx="3" fill={CREAM} stroke={DEEP} strokeWidth="1.5" />
    {[160, 176, 192, 218, 234, 250].map(x => <rect key={x} x={x} y="99" width="9" height="7" rx="1" fill={FAR} />)}
    <circle cx="96" cy="70" r="7" fill={CREAM} opacity=".9" /><circle cx="84" cy="58" r="9" fill={CREAM} opacity=".7" /><circle cx="68" cy="50" r="11" fill={CREAM} opacity=".5" />
  </>,
  // a café table under a striped awning
  cafe: <>
    <rect width="334" height="176" fill={CREAM} />
    <rect x="30" y="20" width="274" height="96" fill={SKY} stroke={MID} strokeWidth="3" />
    <path d="M167 20v96M30 68h274" stroke={MID} strokeWidth="2" />
    <path d="M0 0h334v18H0Z" fill={RED} />
    {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => <path key={i} d={`M${i * 34} 18h17v10a8.5 8.5 0 0 1-17 0Z`} fill={i % 2 ? CREAM : RED} />)}
    <rect x="0" y="130" width="334" height="46" fill={SUN} />
    <ellipse cx="167" cy="132" rx="90" ry="10" fill={MID} />
    <path d="M150 132c0-14 4-22 4-22h26s4 8 4 22Z" fill={CREAM} stroke={DEEP} strokeWidth="2" />
    <path d="M184 116a7 7 0 0 1 0 12" fill="none" stroke={DEEP} strokeWidth="2" />
    <path d="M160 104c-3-5 3-7 0-12M170 104c-3-5 3-7 0-12" fill="none" stroke={MID} strokeWidth="1.6" strokeLinecap="round" />
    <path d="M100 126h28l-4 6h-20Z" fill={RED_D} />
    <path d="M200 124c6-6 18-6 24 0Z" fill={RED_D} />
  </>,
  // the sea, a sailing boat
  water: <>
    <rect width="334" height="176" fill={SKY} />
    <circle cx="240" cy="78" r="26" fill={SUN} />
    <path d="M0 96h334v80H0Z" fill={MID} />
    <path d="M0 96c30-8 60 0 90 0s60-6 90 0 60 4 90 0 50-4 64 0" fill={FAR} />
    {[112, 132, 152].map(y => <path key={y} d={`M${y % 3 * 20} ${y}q15-6 30 0t30 0M${160 + y % 7 * 10} ${y + 6}q15-6 30 0t30 0`} fill="none" stroke={CREAM} strokeWidth="1.6" opacity=".7" />)}
    <path d="M110 120h64l-10 12h-44Z" fill={RED} />
    <path d="M140 116V58l26 52Z" fill={CREAM} />
    <path d="M138 116V66l-22 42Z" fill={FAR} />
    <Ground />
  </>,
  // rooftops and a bell tower
  city: <>
    <rect width="334" height="176" fill={SKY} />
    <circle cx="60" cy="40" r="16" fill={SUN} />
    <path d="M220 176V60h30v116Z" fill={FAR} />
    <path d="m214 60 21-26 21 26Z" fill={RED} />
    <path d="M229 76h12v16h-12Z" fill={DEEP} />
    {[[10, 100, 60], [64, 116, 52], [112, 92, 56], [262, 110, 72]].map(([x, y, w]) => <g key={x}>
      <rect x={x} y={y} width={w} height={176 - y} fill={CREAM} stroke={MID} strokeWidth="1.5" />
      <path d={`M${x - 4} ${y}h${w + 8}l-${w / 2 + 4} -16Z`} fill={RED} />
      {[0, 1].map(r => [0, 1, 2].map(c => <rect key={r + "" + c} x={x + 8 + c * (w - 16) / 3} y={y + 12 + r * 24} width="8" height="12" fill={MID} />))}
    </g>)}
    <path d="M0 176v-6h334v6Z" fill={GREEN} />
  </>,
};

// the words that pick each scene, in order of priority
const WORDS = [
  ["train", ["tren", "estación", "estacion", "vagón", "vagon", "vía", "billete"]],
  ["crag", ["escalar", "escalo", "escalas", "roca", "cuerda", "búlder", "bulder", "boulder", "pared", "asegura"]],
  ["water", ["mar", "playa", "lago", "barco", "río", "isla", "puerto", "nadar", "lluvia"]],
  ["cafe", ["café", "cafe", "desayuno", "cocina", "comida", "quesito", "taza", "bar", "restaurante"]],
  ["city", ["ciudad", "calle", "plaza", "barcelona", "madrid", "sevilla", "valencia", "hostal", "albergue", "museo"]],
  ["mountains", ["montaña", "montañas", "cima", "sendero", "cumbre", "monte", "nieve", "ruta"]],
];
const has = (text, w) => new RegExp(`(^|[^a-záéíóúñü])${w}([^a-záéíóúñü]|$)`).test(text);
export function sceneFor(story) {
  const title = story.title.toLowerCase(), body = story.sentences.map(s => s.es).join(" ").toLowerCase();
  for (const text of [title, body]) {
    const hit = WORDS.find(([, ws]) => ws.some(w => has(text, w)));
    if (hit) return hit[0];
  }
  return "mountains";
}

export default function Scene({ name, label }) {
  return <svg viewBox="0 0 334 176" width="100%" preserveAspectRatio="xMidYMid slice" style={{ display: "block" }} role="img" aria-label={label}>{SCENES[name] ?? SCENES.mountains}</svg>;
}
