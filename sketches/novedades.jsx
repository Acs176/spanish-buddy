// The news film of the halfway stop (src/news/Parada.jsx) on its own, to work on it without the envelope.
// Open /sketches/novedades.html with the dev server running; ?paso=5 starts at a later step.
import { createRoot } from "react-dom/client";
import "../src/styles.css";
import Parada from "../src/news/Parada.jsx";

const start = +new URLSearchParams(location.search).get("paso") || 0;
createRoot(document.getElementById("root")).render(<Parada start={start} done={() => location.reload()} />);
