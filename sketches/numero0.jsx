// The news film of El Andén (src/news/Numero0.jsx) on its own, to work on it without the envelope.
// Open /sketches/numero0.html with the dev server running; ?paso=3 starts at a later step.
import { createRoot } from "react-dom/client";
import "../src/styles.css";
import { Home } from "../src/App.jsx";
import Numero0 from "../src/news/Numero0.jsx";

const start = +new URLSearchParams(location.search).get("paso") || 0;
const papers = [{ url: "x", day: "2026-12-10", category: "Noticias del mundo", title: "Un proyecto europeo muestra el mapa más detallado de la galaxia",
  sentences: [{ es: "La Agencia Espacial Europea ha presentado el mapa más detallado de nuestra galaxia, que se llama Vía Láctea." }] }];
// the real words (public), as on a day without a new one, so that the paper has its place
const words = await fetch("https://spanish-buddy.51-170-52-105.sslip.io/api/data").then(r => r.json()).then(d => d.words.filter(w => !w.basic).map(({ added, ...w }) => w), () => []);
const home = <Home words={words} progress={{}} go={() => {}} stories={[]} papers={papers} calm read={() => {}} />;
createRoot(document.getElementById("root")).render(<Numero0 start={start} home={home} done={() => location.reload()} />);
