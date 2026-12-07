// The train passport's stamps (Passport.jsx). Two kinds: the train's destinations, earned on the days the train arrives,
// and the places of the Costa Blanca she has been to, earned the same way. Each with its own shape, ink and emblem.
// stampSVG() is the one drawing of a stamp: the screens put it in the page as it is, and the 3D scene (StampScene.js)
// draws it in black as the mask its ink shader colours.
export const INK = {
  Valencia: "#d4542a", Málaga: "#2457b8", Barcelona: "#2b8a57", Gijón: "#14697f", Cáceres: "#8e2338", Zaragoza: "#b5801c",
  Alicante: "#b8432f", Ibi: "#6a4a9e", Benidorm: "#1f5aa6", Altea: "#2b86b0", Calpe: "#3d7a5c", Villajoyosa: "#c46a1d",
  Alcoy: "#8a2f45", Bernia: "#5b6b2e", Bussot: "#7a5232", "Santa Pola": "#d0567a", Guadalest: "#2f6f6a",
};
export const DESTINATIONS = ["Valencia", "Málaga", "Barcelona", "Gijón", "Cáceres", "Zaragoza"];
// tag: the line along the stamp's foot; about: what its emblem is, for the sheet that opens it
export const PLACES = [
  { name: "Alicante", tag: "COSTA BLANCA", about: "Das Castillo de Santa Bárbara über den Palmen" },
  { name: "Ibi", tag: "CASA DE ADRIÁN", about: "Adriáns Dorf – Heimat der Spielzeuge" },
  { name: "Benidorm", tag: "INTEMPO", about: "Das Intempo: zwei Türme, oben ein M" },
  { name: "Altea", tag: "CÚPULA AZUL", about: "Die blaue Kuppel über den weißen Gassen" },
  { name: "Calpe", tag: "PEÑÓN DE IFACH", about: "Der Peñón de Ifach, mitten aus dem Meer" },
  { name: "Villajoyosa", tag: "LA VILA JOIOSA", about: "Die bunten Häuser am Strand" },
  { name: "Alcoy", tag: "MOROS Y CRISTIANOS", about: "Moros y Cristianos: Säbel gegen Schwert" },
  { name: "Bernia", tag: "EL FORAT", about: "Das Forat: ein Loch quer durch den Berg" },
  { name: "Bussot", tag: "CANELOBRE", about: "Die Tropfsteinhöhle im Cabeçó d'Or" },
  { name: "Santa Pola", tag: "SALINAS", about: "Die Flamingos in den Salinen" },
  { name: "Guadalest", tag: "EL CASTELL", about: "Der Glockenturm oben auf dem Felsen" },
];
const PLACE = Object.fromEntries(PLACES.map(p => [p.name, p]));
export const ABOUT = {
  Valencia: "Eine Orange, mit Blättern frisch vom Baum", Málaga: "Ein Boquerón, die Sonne und das Meer",
  Barcelona: "Die Sagrada Família – mit ihrem Kran", Gijón: "Das Elogio del Horizonte über dem Meer",
  Cáceres: "Ein Storch auf dem Turm der Altstadt", Zaragoza: "Die Basílica del Pilar am Ebro",
  ...Object.fromEntries(PLACES.map(p => [p.name, p.about])),
};

// ---------- drawing helpers; "#fff" marks paper: holes the mask knocks out, halos around what stands in front ----------
const line = (d, w = 1, col = "currentColor") => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const wave = (x, y, n, w = 3, a = 2, sw = 1.3) => line(`M${x} ${y}q${w / 2} ${-a} ${w} 0${` t${w} 0`.repeat(n - 1)}`, sw);
const rects = list => `<path d="${list.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h${-w}Z`).join("")}"/>`;
// a palm: a leaning trunk and five drooping fronds; drawn first in paper, a little fatter, so it stands out in front
const palmOf = (x, y, h, k, col, halo) => {
  const tx = x + 3 * k, ty = y - h;
  const fronds = [[-11, 3], [-8, -4], [-1, -8], [7, -5], [11, 3]]
    .map(([dx, dy]) => `M${tx} ${ty}q${dx * .5} ${dy * .5 - 3.5} ${dx} ${dy + 2}q${-dx * .45} ${-dy * .25 - 1.2} ${-dx} ${-dy - 2}Z`).join("");
  return line(`M${x} ${y}C${x} ${y - h * .45} ${x + k} ${y - h * .8} ${tx} ${ty}`, 2 + halo, col)
    + `<path d="${fronds}" fill="${col}" stroke="${col}" stroke-width="${halo || .01}" stroke-linejoin="round"/>`
    + `<circle cx="${tx - .8}" cy="${ty + 1.8}" r="${1 + halo / 2}" fill="${col}"/><circle cx="${tx + 1.2}" cy="${ty + 1.6}" r="${1 + halo / 2}" fill="${col}"/>`;
};
const palm = (x, y, h, k = 1) => palmOf(x, y, h, k, "#fff", 2.4) + palmOf(x, y, h, k, "currentColor", 0);
const pine = (x, y, h) => `<path d="M${x} ${y - h}l${h * .32} ${h * .5}h${-h * .14}l${h * .3} ${h * .42}H${x - h * .48}l${h * .3}${-h * .42}h${-h * .14}Z"/>` + line(`M${x} ${y - h * .08}v${h * .2}`, .9);
// what stands in front of something drawn in the same ink: a paper halo first, then the thing
const halo = svg => `<g fill="#fff" stroke="#fff" stroke-width="2.6" stroke-linejoin="round">${svg}</g><g>${svg}</g>`;

// ---------- the train's destinations: emblems around (0, 0), about 24 units wide ----------
const EMB = {
  // an orange, its leaves and pores
  Valencia: `<circle cy="2" r="7.4"/>${line("M-.2-5.2c.2-1.4 1-2.6 2.2-3.2")}
    <path d="M1.4-7.4c2.2-3.2 6.4-4 9.2-2.4-1.8 3.2-5.8 4.6-9.2 2.4Z"/>${line("M2.4-7.6c2.2-.9 4.6-1.4 6.8-1.6", .6, "#fff")}
    <path d="M-.6-6.4c-1.4-2.6-4.4-3.8-6.8-3.2 1 2.8 4.2 4.2 6.8 3.2Z"/>${line("M-4.6-.4a5.4 5.4 0 0 1 2.8-3.4", 1.3, "#fff")}
    <g fill="#fff"><circle cx="2.4" cy="3.6" r=".5"/><circle cx="4.4" cy=".6" r=".5"/><circle cx="-.8" cy="6" r=".5"/><circle cx="3.4" cy="6.4" r=".5"/><circle cx="-3.8" cy="4" r=".5"/><circle cx=".8" cy="1" r=".5"/></g>`,
  // a boquerón leaping over the waves, the sun behind
  Málaga: `<circle cx="6.5" cy="-6.5" r="3"/>${line("M6.5-12v1.8M6.5-1v-1.8M12-6.5h-1.8M1-6.5h1.8M10.4-10.4l-1.3 1.3M2.6-2.6l1.3-1.3M10.4-2.6l-1.3-1.3M2.6-10.4l1.3 1.3", .9)}
    ${halo(`<path d="M-11 2.5c2.5-4.6 8-7 12.6-5.2l3.2-2.6-.6 4 2 3.4-3.6-1.2C-.2 3.4-6.6 5-11 2.5Z"/>`)}
    <circle cx="-8" cy="1" r=".8" fill="#fff"/>${line("M-6.4 2.2c2.4-1.2 5.4-1.8 8-1.6", .7, "#fff")}
    ${wave(-11, 7, 8, 2.75, 2.2)}${wave(-11, 10.6, 8, 2.75, 2.2)}<circle cx="-12.4" cy="4.8" r=".6"/><circle cx="5.6" cy="4.4" r=".6"/>`,
  // the Sagrada Família, still with its crane
  Barcelona: `${[[-7.5, -6], [-2.6, -11], [2.6, -11], [7.5, -6]].map(([x, t]) => `<path d="M${x - 2} 8V${t + 6}L${x} ${t}L${x + 2} ${t + 6}V8Z"/><circle cx="${x}" cy="${t - 1.3}" r="1.1"/>${line(`M${x} ${t + 8}v1.4M${x} ${t + 11.6}v1.4`, .8, "#fff")}`).join("")}
    <path d="M-10.5 12V3h21v9Z"/><circle cy="5.4" r="1.4" fill="#fff"/><path d="M-1.5 12V9.8a1.5 1.5 0 0 1 3 0V12Z" fill="#fff"/>
    ${line("M12.6 12V-12.4M8.4-11.2h8.4M12.6-12.4l3.8 1.2M15.6-11.2v3", .9)}`,
  // the Elogio del Horizonte on its hill over the sea
  Gijón: `<path d="M-7 3.4L-6.6-5.4C-6.6-8.6-4.4-10-1.4-10H4.6C7.8-10 9.2-8.4 8.8-5.2L8.4 3.4H5.4V-3.6C5.4-5.6 4.4-6.6 2.6-6.6H-1.6C-3.2-6.6-4-5.6-4-4V3.4Z"/>
    <path d="M-12 8.4C-7 3-3 2.4 1 2.6S9 4.4 12 8.4Z"/>${wave(-12, 11.6, 8, 3, 2, 1.2)}${line("M-10.6-7q1.3-1.4 2.6 0q1.3-1.4 2.6 0", .9)}`,
  // a tower of the old town, a stork in its nest on top
  Cáceres: `<path d="M-5.5 12V-2.6h11V12Z"/><path d="M-7-2.6V-6h2.2v1.6h1.8V-6h2v1.6h2V-6h2v1.6h1.8V-6H7v3.4Z"/>
    <path d="M-1.6 12V8.4a1.6 1.6 0 0 1 3.2 0V12Z" fill="#fff"/>${line("M-2.6 0v2.6M2.6 0v2.6M0 3.4v2.2", .9, "#fff")}
    <path d="M-5.4-6.6q5.4 2.4 10.8 0l-.9-1.7q-4.5 1.5-9 0Z"/>
    <path d="M-3-9.6c1.2-2.4 4.6-3 6.6-1.4l-1 2.2c-2 .8-4.2.6-5.6-.8Z"/>${line("M2.8-10.8c.6-1.6.4-3 .2-4.4", 1.1)}<circle cx="3" cy="-15.4" r="1.1"/>
    ${line("M3.8-15.4l3.6 1.2", .9)}${line("M-3.2-9.8l-2.4-.8", 1.1)}${line("M-.4-8.2v1.6M1-8.2v1.6", .6)}`,
  // the Basílica del Pilar, its domes and towers, the Ebro
  Zaragoza: `<path d="M-10 9V2h20v7Z"/><path d="M-7 9V6.4a1 1 0 0 1 2 0V9ZM-1.2 9V5.6a1.2 1.2 0 0 1 2.4 0V9ZM5 9V6.4a1 1 0 0 1 2 0V9Z" fill="#fff"/>
    <path d="M-4.4 2a4.4 5 0 0 1 8.8 0Z"/>${line("M-3.8.4h7.6M-2.8-1.6h5.6", .5, "#fff")}<path d="M-.9-2.6v-2.6h1.8v2.6Z"/>${line("M0-5.2v-1.8", .7)}
    <path d="M-9 2a2.4 2.8 0 0 1 4.8 0ZM4.2 2a2.4 2.8 0 0 1 4.8 0Z"/>
    <path d="M-12.6 9V-6h2.6v15ZM10 9V-6h2.6v15ZM-12.8-6l1.5-4.6 1.5 4.6ZM9.8-6l1.5-4.6 1.5 4.6Z"/>${line("M-11.3-10.6v-1.4M11.3-10.6v-1.4", .6)}
    ${line("M-11.3-3v2M11.3-3v2M-11.3 2v2M11.3 2v2", .7, "#fff")}${wave(-12.6, 11.8, 8, 3.15, 2, 1.1)}`,
};

// ---------- the Costa Blanca: emblems around (0, 0), about 60 units wide ----------
const ADRIAN = `<g transform="scale(.5) translate(-100 -100)" stroke-linejoin="round" stroke-linecap="round">
    <path d="M44 196Q48 168 84 162L116 162Q152 168 156 196Z"/>${line("M84 164Q100 182 116 164", 4, "#fff")}
    <path d="M88 144L88 168Q100 177 112 168L112 144Z" fill="#fff" stroke="currentColor" stroke-width="5"/>
    <g fill="#fff" stroke="currentColor" stroke-width="5"><ellipse cx="57" cy="108" rx="7" ry="10"/><ellipse cx="143" cy="108" rx="7" ry="10"/>
      <path d="M100 48C130 48 144 72 144 102C144 134 126 160 100 160C74 160 56 134 56 102C56 72 70 48 100 48Z"/></g>
    ${line("M96 112Q93 122 99 124Q101 125 103 124Q108 122 105 112", 4)}
    <path d="M82 130Q91 122 100 127Q109 122 118 130Q109 134 100 131Q91 134 82 130Z"/><path d="M92 146Q100 143 108 146Q109 155 100 158Q91 155 92 146Z"/>
    <path d="M89 135Q100 152 111 135Z"/>
    <ellipse cx="81" cy="100" rx="6" ry="8"/><ellipse cx="119" cy="100" rx="6" ry="8"/><circle cx="83" cy="97" r="2.6" fill="#fff"/><circle cx="121" cy="97" r="2.6" fill="#fff"/>
    ${line("M68 84Q80 77 92 83M108 83Q120 77 132 84", 6)}
    <path d="M54 100C44 62 58 30 100 28C142 30 156 62 146 100C144 84 138 72 128 66C118 66 108 68 100 62C94 68 86 66 82 60C80 72 68 74 62 82C58 88 56 94 54 100Z"/>
    <path d="M58 66C52 60 50 52 52 44C56 50 60 54 66 56ZM64 46C60 38 62 30 68 24C68 32 72 38 80 40ZM76 38C76 28 82 20 92 18C90 26 94 32 100 34ZM92 34C94 24 102 18 112 18C108 26 110 32 114 36ZM108 36C112 26 120 20 130 20C126 28 128 34 130 40ZM124 42C130 34 138 30 146 32C140 38 142 44 144 52ZM138 58C144 54 150 56 154 60C148 62 146 68 144 74ZM68 64C68 72 75 79 85 79C80 72 82 66 85 60ZM92 62C94 71 101 77 110 75C105 69 107 63 109 59ZM112 62C116 70 125 74 134 70C129 66 129 62 131 57Z"/>
    ${line("M72 42Q76 36 82 34M96 30Q102 26 108 26M118 32Q124 28 130 28", 3, "#fff")}
  </g>`;
const sword = `<path d="M-1.5 6V-26L0-30 1.5-26V6Z"/>${line("M0 4V-25", .6, "#fff")}<path d="M-7.5 6h15v2.4h-15Z"/><path d="M-1.2 8.4h2.4v7h-2.4Z"/><circle cy="17.2" r="2"/>`;
const scimitar = `<path d="M-1.8 6V-8C-1.8-17 2-24 9-29 6.6-21 4-14 2.6-7L1.8 6Z"/><path d="M-6.5 6h13v2.4h-13Z"/><circle cx="-6.5" cy="7.2" r="1.5"/><circle cx="6.5" cy="7.2" r="1.5"/><path d="M-1.2 8.4h2.4v7h-2.4Z"/><circle cy="17.2" r="2"/>`;
const blades = `<g transform="translate(0 -3) rotate(-38)">${sword}</g><g transform="translate(0 -3) rotate(38) scale(-1 1)">${scimitar}</g>`;
const HOUSES = [30, 24, 34, 27, 36, 25, 32, 22].map((h, i) => {
  const x = -36 + i * 9, top = 14 - h, w = 8.6, wins = [];
  for (let y = top + 4; y < 6; y += 6) wins.push([x + 1.8, y, 1.8, 2.6], [x + 4.8, y, 1.8, 2.6]);
  const door = [x + 3.2, 10, 2.2, 4];
  if (i % 3 === 1) return `<path d="M${x} 14V${top}h${w}V14Z" fill="#fff" stroke="currentColor" stroke-width="1.2"/>${rects([...wins, door])}`;
  if (i % 3 === 2) return `<path d="M${x} 14V${top}h${w}V14Z"/>${line(Array.from({ length: Math.floor(h / 2.6) }, (_, k) => `M${x + .6} ${top + 1.6 + k * 2.6}h${w - 1.2}`).join(""), .8, "#fff")}<g fill="#fff">${rects([door])}</g>`;
  return `<path d="M${x} 14V${top}h${w}V14Z"/><g fill="#fff">${rects([...wins, door])}</g>`;
}).join("");
const PEMB = {
  // the castle of Santa Bárbara on the Benacantil, palms of the Explanada, the sea
  Alicante: `<path d="M-30 22L-23 13C-17 5-11-3-6-7L-3-13H6L9-7C15-3 22 6 30 22Z"/>
    <path d="M-8-13v-6h2v1.6h2V-19h2v1.6h2V-19h2v1.6h2V-19h2V-13Z"/><path d="M2-13V-25h7v12Z"/>${rects([[2, -27, 1.6, 2], [4.7, -27, 1.6, 2], [7.4, -27, 1.6, 2]])}
    ${line("M5.5-27v-6", .9)}<path d="M5.5-33l5 1.6-5 1.6Z"/>${line("M5.5-22v2.4M-3-16v1.6M1-16v1.6", 1, "#fff")}
    ${line("M-16 8l5-4M13 6l5 6M-4 0l4 3M6-2l3 4", 1, "#fff")}
    ${palm(-21, 25, 25, -1)}${palm(22, 25, 19, 1)}${wave(-30, 27, 20, 3, 1.8, 1.2)}`,
  Ibi: ADRIAN,
  // the Intempo: two towers joined at the top into an M, the Puig Campana behind, the moon
  Benidorm: `${line("M-46 40L-40 26L-35 18L-32 22L-28 12L-25 16", 1.4)}
    <path d="M-44 40V16h9v24ZM35 40V6h9v34ZM-34 40V24h6v16ZM28 40V20h6v20Z"/>
    <g fill="#fff">${rects([[-41, 20, 1.6, 2], [-38, 20, 1.6, 2], [-41, 26, 1.6, 2], [-38, 26, 1.6, 2], [-41, 32, 1.6, 2], [-38, 32, 1.6, 2], [38, 10, 1.6, 2], [41, 10, 1.6, 2], [38, 16, 1.6, 2], [41, 16, 1.6, 2], [38, 22, 1.6, 2], [41, 22, 1.6, 2], [38, 28, 1.6, 2], [41, 28, 1.6, 2]])}</g>
    <path d="M-21 40V-30l4-4H-6V40ZM21 40V-30l-4-4H6V40Z"/>
    ${line(Array.from({ length: 21 }, (_, k) => `M-19.4 ${-28 + k * 3.2}H-7.6M7.6 ${-28 + k * 3.2}H19.4`).join(""), .9, "#fff")}${line("M-13.5-31V40M13.5-31V40", .7, "#fff")}
    <path d="M-6-34H6L0-21Z"/><path d="M-11-35Q0-44 11-35L7-33H-7Z"/>${line("M-4.6-31.4h9.2M-2.9-27.6h5.8M-1.3-24h2.6", .9, "#fff")}
    <path d="M-28 40h56v4h-56Z"/><path d="M32-36a7 7 0 1 0 7 9 5.4 5.4 0 1 1-7-9Z"/>
    <circle cx="-34" cy="-30" r=".9"/><circle cx="-26" cy="-38" r=".7"/><circle cx="25" cy="-22" r=".7"/><circle cx="-38" cy="-16" r=".6"/>`,
  // the blue-tiled dome of the church over the white houses, its bell tower, the sea
  Altea: `<path d="M-12-4Q-12-21 0-23Q12-21 12-4Z"/>${line("M-6.5-4.6Q-6.8-16 0-22.4M6.5-4.6Q6.8-16 0-22.4M0-4.6V-22.4", .9, "#fff")}${line("M-11.4-8.4Q0-11 11.4-8.4", .7, "#fff")}
    <path d="M-2.4-22.6V-27h4.8v4.4Z"/><path d="M-3.2-27L0-30.6 3.2-27Z"/>${line("M0-30.6v-3", 1)}
    <path d="M-13.5-4h27v7h-27Z"/><path d="M-8 3V0a1.2 1.2 0 0 1 2.4 0V3ZM-1.2 3V0a1.2 1.2 0 0 1 2.4 0V3ZM5.6 3V0a1.2 1.2 0 0 1 2.4 0V3Z" fill="#fff"/>
    <path d="M-27 18V-10h8v28Z"/><path d="M-28-10L-23-15-18-10Z"/><path d="M-24.4-2V-6a1.4 1.4 0 0 1 2.8 0V-2Z" fill="#fff"/>
    <g fill="#fff" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M-18 18V6h10v12Z"/><path d="M-9 18V3h20v15Z"/><path d="M10 18V8h9v10Z"/><path d="M19 18V11h10v7Z"/><path d="M-31 18V12h4v6Z"/></g>
    ${rects([[-15, 9, 2, 2.4], [-11.6, 13, 2, 5], [-5, 7, 2.4, 3], [3.6, 7, 2.4, 3], [-.6, 12, 3, 6], [13, 11, 2, 2.4], [22, 13, 2, 2.4], [25.4, 13, 2, 5]])}
    ${wave(-30, 22, 20, 3, 1.6, 1.2)}${wave(-28.5, 25.6, 19, 3, 1.6, 1.2)}`,
  // the Peñón de Ifach rising out of the sea, the town on the isthmus, gulls, the sun
  Calpe: `<circle cx="-18" cy="-10" r="4.4"/>${line("M-8-18q1.6-1.6 3 0 1.4-1.6 3 0M-2-24q1.2-1.2 2.4 0 1.2-1.2 2.4 0", .9)}
    <path d="M-7 18L-3.6 4 0-10Q4-22 11-23.4 19-23 22.4-12L25.6 2 28.4 18Z"/>${line("M7-17l-2 9M13-18l.6 10M18.6-12l1.6 9M3-4l-1.6 8M10-6l.4 9M20 2l1.4 7", .9, "#fff")}
    <path d="M-30 18v-4h5v-5h5v5h4v-8h5v4h4v8Z"/><g fill="#fff">${rects([[-28, 15, 1.4, 1.6], [-23, 11, 1.4, 1.6], [-14, 8, 1.4, 1.6], [-14, 12, 1.4, 1.6], [-10, 12, 1.4, 1.6]])}</g>
    ${wave(-30, 22, 20, 3, 1.8, 1.3)}${wave(-28.5, 26.4, 19, 3, 1.8, 1.3)}`,
  // the coloured houses along the beach, the sea
  Villajoyosa: `${HOUSES}${line("M-36 17.4h72", 1.1)}${wave(-36, 21.4, 24, 3, 1.6, 1.2)}${wave(-34.5, 25, 23, 3, 1.6, 1.2)}`,
  // Moros y Cristianos: scimitar crossed with sword over the festival castle
  Alcoy: `<path d="M-20 26V13h40v13Z"/>${rects([[-20, 10.4, 3, 2.6], [-14, 10.4, 3, 2.6], [11, 10.4, 3, 2.6], [17, 10.4, 3, 2.6]])}
    <path d="M-7 26V6h14v20Z"/>${rects([[-7, 3.4, 3, 2.6], [-1.5, 3.4, 3, 2.6], [4, 3.4, 3, 2.6]])}
    <path d="M-3 26v-6a3 3 0 0 1 6 0v6Z" fill="#fff"/>${line("M-14 16v3M14 16v3", 1, "#fff")}
    ${halo(blades)}<circle cx="-22" cy="-20" r="1.2"/><circle cx="22" cy="-20" r="1.2"/><circle cx="0" cy="-27" r="1"/>`,
  // the Forat: the hole through the ridge, the sea and the sun seen through it, pines below
  Bernia: `<path d="M-32 22L-26 9-21 11-15-4-10 0-4-15 2-9 7-19 13-12 18-14 24-2 32 22Z"/>
    <ellipse cx="1" cy="2" rx="6.4" ry="4.6" fill="#fff"/>${line("M-4.4 4.2h10.8", .8)}<path d="M-1.4 4.2a2.4 2.4 0 0 1 4.8 0Z"/>
    ${line("M-24 12l4-5M-12 2l3-4M10-10l3 5M20-4l3 6M-2-8l2 3", .9, "#fff")}
    <path d="M-8 21l7-4-5-3 7-3" fill="none" stroke="#fff" stroke-width=".9" stroke-dasharray="1.6 1.4"/>
    <path d="M-34 22Q0 15 34 22V28H-34Z" fill="#fff"/>${pine(-24, 25, 9)}${pine(-17.6, 24, 6.4)}${pine(19, 24, 7)}${pine(25.4, 25, 9.6)}`,
  // the cave of the Canelobre under the Cabeçó d'Or: stalactites, the great "candelabrum"
  Bussot: `<path d="M-28 24V2L-21-7-14-3-5-24 1-18 7-22 15-7 22-9 28-2V24Z"/>${line("M-5-24v-4.4M-6.6-26.8h3.2", .9)}
    <path d="M-19 24V12C-19-1-10-5 0-5S19-1 19 12V24Z" fill="#fff"/>
    <path d="M-14.6-.8l1.8 7.4 1.8-7.4ZM-8.8-3.6l1.7 9 1.7-9ZM4.2-4.2l1.6 9 1.6-9ZM10.2-2l1.6 6.6 1.6-6.6Z"/>
    <path d="M-1.4-5.4C-1.6 2-3.4 6-2.6 10.4-1 9 1 9 2.6 10.4 3.4 6 1.6 2 1.4-5.4Z"/>
    <path d="M-13 24l2-6.4 2 6.4ZM9 24l1.6-5 1.6 5ZM-3 24l1.4-3.6 1.4 3.6Z"/>${line("M-22 2l4 4M18 0l4 4M-6-16l2 4M8-14l2 5", .9, "#fff")}`,
  // two flamingos in the salt pans: one standing on one leg, one feeding
  "Santa Pola": `<circle cx="17" cy="-17" r="4.6"/>
    <ellipse cx="-10" cy="-1" rx="8.6" ry="5.2" transform="rotate(-14 -10 -1)"/><path d="M-17.6 0l-4.4 2.4 1.6-4.6Z"/>${line("M-15-1.4c3.6-2.8 7.6-3 10.6-1.2", .9, "#fff")}
    ${line("M-3.4-3.6C.6-9-7-14.6-3.2-21.6", 2.2)}<circle cx="-2.6" cy="-22.6" r="2.3"/>${line("M-.6-23c2.8-.2 4 1.6 3 4.6", 1.7)}<circle cx="-2.4" cy="-23" r=".55" fill="#fff"/>
    ${line("M-10.4 3.6V25M-8.6 3.6l4 7.4-5 3.4", 1.1)}
    <ellipse cx="11" cy="1" rx="8.2" ry="5" transform="rotate(12 11 1)"/><path d="M3.4 0l-4.4-1.6 2.8 4Z"/>${line("M5.6.4c3-2.2 6.6-2.4 9.6-.8", .9, "#fff")}
    ${line("M17.6-.6C24.6-3 25.6 9 20.6 17", 2.1)}<circle cx="20" cy="18.4" r="2.1"/>${line("M19 20.4c-.6 1.8-2.4 2.8-4.6 2.4", 1.6)}
    ${line("M9.4 5.6V25M12.6 5.6V25", 1.1)}${wave(-30, 26, 20, 3, 1.6, 1.1)}${line("M-24 29.4h6M-6 29.4h8M12 29.4h6", .8)}`,
  // the white bell tower on its crag above the reservoir, the sierra behind
  Guadalest: `${line("M-30 6L-24-4-19 0-14-6M15-8L20-14 25-8 30-12", 1.3)}${wave(-30, 21.6, 20, 3, 1.4, 1.1)}${wave(-28.5, 25.2, 19, 3, 1.4, 1.1)}
    ${halo(`<path d="M-15 26L-11 12-12.6 1-8.6-8-7.6-17H7.4L8.6-8 12 3 15 26Z"/>`)}${line("M-9 12l2-6M5 10l-1-6M-3 18l1-7M8 20l-1-5M-5-4l1-5", .9, "#fff")}
    <path d="M-4.2-17V-31h8.4v14Z"/><path d="M-2-23.4v-3.6a2 2 0 0 1 4 0v3.6Z" fill="#fff"/><path d="M-1.1-24c0-2 .5-2.6 1.1-2.6s1.1.6 1.1 2.6Z"/>
    <path d="M-5.4-31L0-37.4 5.4-31Z"/>${line("M0-37.4v-3.4", .9)}${line("M0-20.4v2", 1, "#fff")}`,
};

const MES = ["ENE", "FEB", "MAR", "ABR", "MAY", "JUN", "JUL", "AGO", "SEP", "OCT", "NOV", "DIC"];
const COND = `font-family="Avenir Next Condensed, DIN Condensed, Arial Narrow, sans-serif"`;
// a day number (srs.js today()) as the date printed on the stamp: "07 DIC 26"
export const stampDate = day => {
  const d = new Date(day * 864e5);
  return `${String(d.getUTCDate()).padStart(2, "0")} ${MES[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`;
};

let uid = 0;
// city: a destination or a place; day: the date on a destination's stamp (none: one not yet earned); ink: its colour,
// or "#000" for a mask. paper: what the knocked-out parts show (Barcelona's band, the emblems' holes and halos).
export function stampSVG(city, day, { ink = INK[city], paper = "#fbf6e8", size = 120, rot = 0, filter = "", opacity = .93 } = {}) {
  const c = ink, id = `st${uid++}`, U = city.toUpperCase(), date = day ? stampDate(day) : "";
  const T = (y, s, txt, ls = 3, w = 800, fill = c) => `<text x="100" y="${y}" text-anchor="middle" ${COND} font-weight="${w}" font-size="${s}" letter-spacing="${ls}" fill="${fill}">${txt}</text>`;
  const M = y => date ? `<text x="100" y="${y}" text-anchor="middle" font-family="Courier New, monospace" font-weight="700" font-size="17" fill="${c}">${date}</text>` : "";
  const E = (y, s, emb = EMB[city], x = 100) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}" color="${c}">${emb.replaceAll("#fff", paper)}</g>`;
  const S = `fill="none" stroke="${c}"`;
  const tag = PLACE[city]?.tag, P = (y, s) => E(y, s, PEMB[city]);
  // a round stamp: the name along the top, the tag along the foot
  const round = (r, name = 21, nls = 5) => `<circle cx="100" cy="100" r="92" ${S} stroke-width="7"/><circle cx="100" cy="100" r="80" ${S} stroke-width="2"/>
      <path id="${id}a" d="M32 100a68 68 0 0 1 136 0" fill="none"/><path id="${id}b" d="M24 100a76 76 0 0 0 152 0" fill="none"/>
      <text ${COND} font-weight="800" font-size="${name}" letter-spacing="${nls}" fill="${c}"><textPath href="#${id}a" startOffset="50%" text-anchor="middle">${U}</textPath></text>
      <text ${COND} font-weight="700" font-size="12" letter-spacing="4" fill="${c}"><textPath href="#${id}b" startOffset="50%" text-anchor="middle">★ ${r} ★</textPath></text>`;
  const art = {
    Valencia: () => `${round("LLEGADA").replace('font-size="12" letter-spacing="4"', 'font-size="13" letter-spacing="6"')}<circle cx="100" cy="100" r="48" ${S} stroke-width="2.5"/>${E(90, 2.6)}${M(132)}`,
    Málaga: () => `<ellipse cx="100" cy="100" rx="96" ry="68" ${S} stroke-width="7"/><ellipse cx="100" cy="100" rx="84" ry="57" ${S} stroke-width="2"/>${T(78, 22, U, 6)}${E(103, 1.9)}<path d="M40 128h120" ${S} stroke-width="2"/>${M(148)}`,
    Barcelona: () => `<rect x="14" y="32" width="172" height="136" rx="6" ${S} stroke-dasharray="1 7" stroke-linecap="round" stroke-width="5"/><rect x="24" y="42" width="152" height="116" rx="3" ${S} stroke-width="5"/>
      <rect x="24" y="42" width="152" height="34" fill="${c}"/>${T(66, 21, U, 5, 800, paper)}${E(104, 1.9)}${M(148)}`,
    Gijón: () => `<path d="M100 8l80 46v92l-80 46-80-46V54Z" ${S} stroke-width="7" stroke-linejoin="round"/><path d="M100 22l68 39v78l-68 39-68-39V61Z" ${S} stroke-width="2" stroke-linejoin="round"/>${T(66, 20, U, 6)}${E(98, 1.9)}${T(134, 11, "LLEGADA", 5, 700)}${M(156)}`,
    Cáceres: () => `<path d="M24 20h152v76c0 46-36 74-76 88-40-14-76-42-76-88Z" ${S} stroke-width="7" stroke-linejoin="round"/><path d="M36 32h128v64c0 38-30 62-64 74-34-12-64-36-64-74Z" ${S} stroke-width="2"/>${T(62, 20, U, 5)}${E(101, 2)}${M(140)}`,
    Zaragoza: () => `<path d="M64 10h72l54 54v72l-54 54H64l-54-54V64Z" ${S} stroke-width="7" stroke-linejoin="round"/><path d="M70 24h60l46 46v60l-46 46H70l-46-46V70Z" ${S} stroke-width="2"/>${T(70, 20, U, 5)}${E(104, 2)}${M(146)}`,
    // the Costa Blanca
    Alicante: () => `${round(tag, 20, 4)}${P(104, 1.35)}`,
    Calpe: () => `${round(tag, 22, 6)}${P(104, 1.35)}`,
    "Santa Pola": () => `${round(tag, 18, 3)}${P(100, 1.5)}`,
    Ibi: () => `<rect x="22" y="10" width="156" height="180" rx="4" ${S} stroke-dasharray="1 7" stroke-linecap="round" stroke-width="5"/><rect x="32" y="20" width="136" height="160" rx="2" ${S} stroke-width="4"/>
      ${T(52, 28, U, 12)}${P(112, 1)}<rect x="32" y="160" width="136" height="20" fill="${c}"/>${T(174, 11, tag, 3, 800, paper)}`,
    Benidorm: () => `<rect x="38" y="6" width="124" height="188" rx="5" ${S} stroke-width="6"/><rect x="48" y="16" width="104" height="168" rx="2" ${S} stroke-width="2"/>
      <rect x="48" y="16" width="104" height="30" fill="${c}"/>${T(37, 16, U, 2, 800, paper)}${P(112, 1)}${T(174, 12, tag, 5)}`,
    Altea: () => `<ellipse cx="100" cy="100" rx="96" ry="70" ${S} stroke-width="7"/><ellipse cx="100" cy="100" rx="84" ry="58" ${S} stroke-width="2"/>${T(62, 22, U, 7)}${P(106, 1.2)}${T(150, 10, tag, 2)}`,
    Villajoyosa: () => `<rect x="8" y="30" width="184" height="140" rx="6" ${S} stroke-dasharray="1 7" stroke-linecap="round" stroke-width="5"/><rect x="18" y="40" width="164" height="120" rx="3" ${S} stroke-width="4"/>
      ${T(64, 19, U, 3)}${P(102, 1.45)}${T(152, 11, tag, 3)}`,
    Alcoy: () => `<path d="M64 10h72l54 54v72l-54 54H64l-54-54V64Z" ${S} stroke-width="7" stroke-linejoin="round"/><path d="M70 24h60l46 46v60l-46 46H70l-46-46V70Z" ${S} stroke-width="2"/>
      ${T(60, 22, U, 6)}${P(101, 1.25)}${T(151, 9.5, tag, 1)}`,
    Bernia: () => `<path d="M100 8l80 46v92l-80 46-80-46V54Z" ${S} stroke-width="7" stroke-linejoin="round"/><path d="M100 22l68 39v78l-68 39-68-39V61Z" ${S} stroke-width="2" stroke-linejoin="round"/>
      ${T(62, 20, U, 6)}${P(100, 1.4)}${T(153, 12, tag, 4)}`,
    Bussot: () => `<path d="M24 20h152v76c0 46-36 74-76 88-40-14-76-42-76-88Z" ${S} stroke-width="7" stroke-linejoin="round"/><path d="M36 32h128v64c0 38-30 62-64 74-34-12-64-36-64-74Z" ${S} stroke-width="2"/>
      ${T(58, 20, U, 5)}${P(100, 1.35)}${T(153, 11, tag, 3)}`,
    Guadalest: () => `<path d="M28 192V84a72 72 0 0 1 144 0v108Z" ${S} stroke-width="7" stroke-linejoin="round"/><path d="M40 180V84a60 60 0 0 1 120 0v96Z" ${S} stroke-width="2"/>
      ${T(74, 16, U, 2)}${P(129, 1.22)}${T(176, 11, tag, 4)}`,
  }[city]();
  return `<svg xmlns="http://www.w3.org/2000/svg" class="stampsvg" width="${size}" height="${size}" viewBox="0 0 200 200" style="transform:rotate(${rot}deg)" aria-hidden="true"><g ${filter ? `filter="url(#${filter})"` : ""} opacity="${opacity}">${art}</g></svg>`;
}
