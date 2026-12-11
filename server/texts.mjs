// The Spanish texts the app itself reads aloud (not the words from the server) that get a voice: the verbs and the
// halfway stops. Not the postcards or ¿De quién es? (nor the stories). deploy.sh writes it next to server.py as
// texts.json, for the voice (voice_all).
//   node server/texts.mjs > texts.json
import { verbTexts } from "../src/verbs.js";
import { SIGHTS } from "../src/sights.js";

const words = ["Adrián", "el andén", ...Object.values(SIGHTS).map(s => s[1])];
console.log(JSON.stringify({ words: [...new Set(words)], sentences: [...new Set(verbTexts())] }));
