// reglas-sonda.js — sonda-1 (8-dic-2026). QUÉ REGLAS ESTÁN PUBLICADAS, preguntándole a la base y no a la memoria de nadie.
//
// Mauro, 8-dic-2026: «que avise cuál es la versión que está publicada … para no tener que entrar a revisar … o si hay otra forma de verificar la
// última versión publicada para no tener dudas, o evitar que alguien olvide tocar el botón de "Ya las publiqué"».
//
// Lo publicado en la consola de Firebase no se puede leer sin una cuenta de Google Cloud con permisos (y el agente nunca tiene una). Pero sí se
// puede PREGUNTAR: cada archivo de reglas lleva un renglón, la SONDA, que deja hacer `get` de UN documento inexistente, `_reglas/<sello>`, y de
// nada más. Si la base contesta «no existe» (404), esas reglas están publicadas; si contesta «sin permiso» (403), lo publicado es otro texto. No
// guarda ni deja leer ningún dato. El sello es la versión más una huella del archivo (con el sello en blanco): si alguien cambia las reglas y
// se olvida del sello, el panel lo nota (`selloAlDia`).
//
// La misma sonda dice si EL AGENTE entra: `_reglas/agente` se deja leer sólo con su UID. Así se ve lo que pasó el 8-dic-2026: se publicó la
// plantilla (con los marcadores en vez de los UID), el sello coincidía y el agente no podía leer nada.
//
// Sin DOM y sin Firebase: lo usan el panel (index.html) y `herramientas/sonda-reglas.mjs`, que lo pone en un archivo y comprueba todas las bases.
export const VERSION = "sonda-1";

const RE = /match \/_reglas\/\{v\} \{ allow get: if v == "([^"]*)"/;
const COMENTARIO = "    // ── SONDA (datos: reglas-sonda.js): dice desde afuera qué versión está publicada y si el agente entra. No hay documentos ni datos.";
const renglon = (sello) => `    match /_reglas/{v} { allow get: if v == "${sello}" || (v == "agente" && request.auth != null && request.auth.uid == "UID-DEL-AGENTE"); }`;

/** La misma huella que el panel usa para comparar textos (FNV-1a + djb2, 16 hex). */
export function huella(texto) {
  const s = String(texto == null ? "" : texto);
  let a = 0x811c9dc5, b = 5381;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619) >>> 0; b = (Math.imul(b, 33) + c) >>> 0; }
  const hex = (n) => (n >>> 0).toString(16).padStart(8, "0");
  return s.length + "-" + hex(a) + hex(b);
}

/** El sello que declara un archivo de reglas: { sello, version, hex } o null si no tiene sonda. */
export function leerSello(texto) {
  const m = String(texto || "").match(RE); if (!m) return null;
  const i = m[1].lastIndexOf("-");
  return { sello: m[1], version: i > 0 ? m[1].slice(0, i) : m[1], hex: i > 0 ? m[1].slice(i + 1) : "" };
}

/** La huella que le corresponde a ESTE texto: la del archivo DEL REPOSITORIO (la plantilla, con marcadores) con el sello en blanco. */
export function hexDe(texto) {
  const s = String(texto || "").replace(RE, 'match /_reglas/{v} { allow get: if v == "SELLO"');
  return huella(s).split("-")[1].slice(0, 8);
}

/** ¿El sello del archivo corresponde a su texto? Si no, alguien cambió las reglas sin volver a sellarlas. */
export function selloAlDia(texto) { const s = leerSello(texto); return !!s && s.hex === hexDe(texto); }

/** Pone (o actualiza) la sonda con la versión dada. Va al principio de `match /databases/{database}/documents {`. */
export function ponerSello(texto, version) {
  if (!/^[A-Za-z0-9.]+$/.test(version || "")) throw new Error("La versión va sin espacios ni guiones (por ejemplo v11).");
  let t = String(texto);
  if (!RE.test(t)) {
    const ancla = t.match(/match \/databases\/\{database\}\/documents \{[^\n]*\n/);
    if (!ancla) throw new Error("No encuentro «match /databases/{database}/documents {» en el archivo.");
    t = t.replace(ancla[0], ancla[0] + COMENTARIO + "\n" + renglon("SELLO") + "\n\n");
  } else t = t.replace(/    match \/_reglas\/\{v\} \{[^\n]*/, renglon("SELLO"));
  const sello = version + "-" + hexDe(t);
  return t.replace(renglon("SELLO"), renglon(sello));
}

const url = (base, id) => `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(base)}/databases/(default)/documents/_reglas/${encodeURIComponent(id)}`;
/** «404» = la regla lo deja (está publicada); «403» = no. Cualquier otra cosa (sin señal, base inexistente) = no se sabe. */
async function preguntar(base, id, token, f) {
  try {
    const r = await (f || fetch)(url(base, id), token ? { headers: { authorization: "Bearer " + token } } : {});
    if (r.status === 404) return true;
    if (r.status === 403) return false;
    return null;
  } catch { return null; }
}
/** ¿Está publicado ESTE sello en esa base? true / false / null (no se pudo preguntar). Sin cuenta: lo puede preguntar cualquiera. */
export const sondear = (base, sello, f) => preguntar(base, sello, null, f);
/** ¿Entra el agente? (con SU sesión) true / false / null. */
export const sondearAgente = (base, token, f) => preguntar(base, "agente", token, f);
