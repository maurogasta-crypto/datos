// herramientas/sonda-reglas.mjs — sonda-1 (8-dic-2026): QUÉ REGLAS ESTÁN PUBLICADAS en cada base, y si el agente entra. La cuenta vive en
// `reglas-sonda.js` (la misma que usa el panel); acá se pone el sello en un archivo y se comprueban todas las bases.
//
//   node herramientas/sonda-reglas.mjs sellar <archivo.rules> <version>     pone o actualiza la sonda (versión sin guiones, p. ej. v11)
//   node herramientas/sonda-reglas.mjs revisar <archivo.rules>              ¿tiene sonda y su sello corresponde al texto?
//   node herramientas/sonda-reglas.mjs comprobar [proyecto…] [--anotar]     cada base: versión del repo, versión publicada, si el agente entra.
//        Con --anotar deja el resultado en `proyectos/<id>.acceso.vivo` del panel (lo que se ve en «Publicadas» y en «Lo primero»).
//
// Mauro, 8-dic-2026: «que avise cuál es la versión que está publicada … para no tener dudas, o evitar que alguien olvide tocar el botón de
// "Ya las publiqué"». Lo corre la ronda (trabajo 225-reglas-vivas) y cualquier chat después de que Mauro publica. Sólo lee las bases (dos `get`
// de un documento que no existe); escribe únicamente `acceso.vivo` del panel, y sólo con --anotar.
import fs from "node:fs";
import { leerSello, selloAlDia, ponerSello, sondear, sondearAgente } from "../reglas-sonda.js";

const args = process.argv.slice(2), cmd = args[0], anotar = args.includes("--anotar"), pos = args.filter((a) => !a.startsWith("--"));

if (cmd === "sellar" || cmd === "revisar") {
  const [, archivo, version] = pos; if (!archivo || (cmd === "sellar" && !version)) { console.error("uso: sellar <archivo> <version> | revisar <archivo>"); process.exit(2); }
  const t = fs.readFileSync(archivo, "utf8");
  if (cmd === "sellar") { const n = ponerSello(t, version); fs.writeFileSync(archivo, n); console.log("✓ " + archivo + " · sello " + leerSello(n).sello); process.exit(0); }
  const s = leerSello(t); if (!s) { console.log("✖ sin sonda"); process.exit(1); }
  console.log((selloAlDia(t) ? "✓ " : "✖ el texto cambió después de sellar — ") + s.sello); process.exit(selloAlDia(t) ? 0 : 1);
}
if (cmd !== "comprobar") { console.error("uso: sonda-reglas.mjs sellar <archivo> <version> | revisar <archivo> | comprobar [proyecto…] [--anotar]"); process.exit(2); }

const F = await import("./firestore.mjs");
const panelCfg = F.PROYECTOS.panel, panel = await F.entrar(panelCfg);
const docs = (await F.listar(panelCfg, panel, "proyectos")).filter((p) => p.acceso && p.acceso.base && p.acceso.reglasUrl);
const solo = pos.slice(1);
const crudo = (u) => { const m = String(u).match(/^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+)$/); return m ? `https://raw.githubusercontent.com/${m[1]}/${m[2]}/${m[3]}/${m[4]}` : null; };
const filas = [];
for (const p of docs.filter((x) => !solo.length || solo.includes(x.id))) {
  const a = p.acceso, previo = a.vivo || {};
  let texto = ""; try { const r = await fetch(crudo(a.reglasUrl), { cache: "no-store" }); if (r.ok) texto = await r.text(); } catch { /* sin señal */ }
  const s = leerSello(texto);
  const vivo = { al: Date.now(), sello: s ? s.sello : "", version: s ? s.version : "", selloAlDia: s ? selloAlDia(texto) : false, publicada: null, anterior: "", agente: null };
  if (s) {
    vivo.publicada = await sondear(a.base, s.sello);
    // la última que se vio publicada, si no es ésta: ¿sigue esa?
    if (vivo.publicada === false && previo.sello && previo.sello !== s.sello && (previo.publicada || previo.anterior)) {
      const viejo = previo.publicada ? previo.sello : previo.anteriorSello;
      if (viejo && await sondear(a.base, viejo)) { vivo.anterior = viejo.slice(0, viejo.lastIndexOf("-")); vivo.anteriorSello = viejo; }
    }
    if (vivo.publicada) vivo.anteriorSello = "";
  }
  const cfg = F.PROYECTOS[p.id];
  // Sólo se le cree a `_reglas/agente` si lo publicado TIENE sonda (si no, un 403 no dice nada y un 404 puede ser una regla abierta al agente).
  if (cfg) { const e = await F.entrarSuave(cfg); if (!e.ok) { vivo.agente = false; vivo.agenteMotivo = e.motivo.split("\n")[0].slice(0, 160); }
    else if (vivo.publicada || vivo.anterior) vivo.agente = await sondearAgente(a.base, e.sesion.token); }
  filas.push([p.id, vivo]);
  const est = !s ? "sin sonda en el archivo" : vivo.publicada ? "✓ publicada " + vivo.version : vivo.publicada === false ? "✖ falta publicar " + vivo.version + (vivo.anterior ? " (está la " + vivo.anterior + ")" : "") : "? no se pudo preguntar";
  const ag = vivo.agente === true ? "el agente entra" : vivo.agente === false ? "✖ EL AGENTE NO ENTRA" + (vivo.agenteMotivo ? " (" + vivo.agenteMotivo + ")" : " (¿se publicó la plantilla sin los UID?)") : s && vivo.publicada ? "" : "agente: sin sonda publicada para saberlo";
  console.log(`▸ ${p.id.padEnd(11)} ${est}${s && !vivo.selloAlDia ? " · OJO: el archivo cambió después de sellarlo" : ""} · ${ag}`);
  if (anotar) await F.fusionarRutas(panelCfg, panel, "proyectos", p.id, [[["acceso", "vivo"], vivo]]);
}
if (anotar) console.log("✓ anotado en el panel (acceso.vivo).");
