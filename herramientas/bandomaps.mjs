// bandomaps.mjs — lo que el agente hace por BandoMaps (base tocatoca-621a5, proyecto «harmonia» de firestore.mjs).
// Mauro, 7-dic-2026: «el agente tiene que poder hacer absolutamente todo dentro de la página».
//   node herramientas/bandomaps.mjs invitar <archivo> [--rol alumno|docente] --autorizado "<lo que dijo Mauro>" [--aplicar]
//        una persona por renglón: «mail» o «mail, usuario viejo» (como la planilla de Usuarios → «Invitar varios»).
//        Sin --aplicar sólo dice qué haría. NUNCA invita administradores. La invitación NO manda mails: la manda una persona
//        (la herramienta imprime el texto para pegar). No hay «códigos»: la persona entra con su mail verificado.
//   node herramientas/bandomaps.mjs resumen <mail|uid|nombre>     avance de una persona (56 días): minutos, racha, precisión, notas y ejercicios flojos
//   node herramientas/bandomaps.mjs estadisticas                  todos los alumnos: quién entra, quién no, qué falla más (para ver problemas)
// Las cuentas de `resumir` son las de la app (tocatoca/public/cuenta/estadisticas.js, UNA copia): se importan de ahí (BANDOMAPS_REPO o ../tocatoca).
import path from "path";
import { pathToFileURL, fileURLToPath } from "url";
import fs from "fs";

const aca = path.dirname(fileURLToPath(import.meta.url));
const REPO = process.env.BANDOMAPS_REPO || path.join(aca, "..", "..", "tocatoca");
const limpiarMail = (m) => String(m || "").trim().toLowerCase();
const MAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

/** Lee el texto de la lista: devuelve las que sirven y cada renglón que no, con su motivo (nada se invita a medias sin decirlo). */
export function leerLista(texto, rol, existentes = new Set()) {
  const ok = [], mal = [], vistos = new Set();
  for (const crudo of String(texto || "").split(/\r?\n/)) {
    const linea = crudo.trim();
    if (!linea || linea.startsWith("#")) continue;
    const [mail, usuario = ""] = linea.split(/[,;\t]/).map((x) => x.trim());
    const m = limpiarMail(mail);
    if (!MAIL.test(m)) { mal.push({ linea, motivo: "El mail no parece un mail." }); continue; }
    if (vistos.has(m)) { mal.push({ linea, motivo: "Repetido en la lista." }); continue; }
    if (existentes.has(m)) { mal.push({ linea, motivo: "Ya tiene ficha o invitación." }); continue; }
    vistos.add(m); ok.push({ mail: m, rol, usuario });
  }
  return { ok, mal };
}

export function documentoInvitacion({ rol, usuario, docente }, autorizado, ahora = Date.now()) {
  if (rol === "admin") throw new Error("El agente no invita administradores.");
  const i = { rol, por: "Claude (agente)", creado: ahora, autorizado: String(autorizado).slice(0, 300) };
  if (usuario) i.usuario = String(usuario).trim();
  if (docente) i.docente = String(docente);
  return i;
}

export const TEXTO_PARA_PEGAR = (mail) =>
  `Hola! Te invitamos a BandoMaps. Entrá al sitio, tocá «Crear mi cuenta» con este mail (${mail}) y una contraseña que elijas vos. `
  + `Te llega un mail para confirmar la dirección (si no lo ves, buscalo en Spam); tocá el enlace y volvé a entrar.`;

if (import.meta.url === `file://${process.argv[1]}`) {
  const { PROYECTOS, entrar, listar, escribir } = await import("./firestore.mjs");
  const cfg = PROYECTOS.harmonia, [, , cmd, arg] = process.argv;
  const opt = (n) => { const i = process.argv.indexOf("--" + n); return i > 0 ? process.argv[i + 1] : undefined; };
  const sale = (m) => { console.error("\n✖ " + m + "\n"); process.exit(1); };
  const sesion = await entrar(cfg);
  const personas = async () => (await listar(cfg, sesion, "usuarios")).filter((u) => u.id);

  if (cmd === "invitar") {
    if (!arg || !fs.existsSync(arg)) sale("falta el archivo con la lista (un mail por renglón).");
    const rol = opt("rol") || "alumno";
    if (!["alumno", "docente"].includes(rol)) sale("el agente invita sólo alumnos o docentes (administradores, nunca).");
    const aut = String(opt("autorizado") || "").trim();
    if (!aut) sale("falta --autorizado \"<lo que dijo Mauro>\": invitar da acceso, y eso lo decide él.");
    const existentes = new Set([...(await personas()).map((u) => limpiarMail(u.mail)), ...(await listar(cfg, sesion, "invitaciones")).map((i) => limpiarMail(i.id))]);
    const { ok, mal } = leerLista(fs.readFileSync(arg, "utf8"), rol, existentes);
    for (const m of mal) console.log(`  ✖ ${m.linea} — ${m.motivo}`);
    for (const p of ok) {
      if (process.argv.includes("--aplicar")) await escribir(cfg, sesion, "invitaciones", p.mail, documentoInvitacion(p, aut));
      console.log(`  ${process.argv.includes("--aplicar") ? "✓ invitado" : "· invitaría"} ${p.mail}${p.usuario ? " (usuario viejo: " + p.usuario + ")" : ""}`);
    }
    console.log(`\n  ${ok.length} ${process.argv.includes("--aplicar") ? "invitadas" : "para invitar (falta --aplicar)"}, ${mal.length} con problema.`);
    if (ok.length) console.log("\n  Texto para mandar (lo manda una persona, no la herramienta):\n  " + TEXTO_PARA_PEGAR("<su mail>") + "\n");
    process.exit(0);
  }

  if (cmd === "resumen" || cmd === "estadisticas") {
    const E = await import(pathToFileURL(path.join(REPO, "public/cuenta/estadisticas.js")).href).catch(() => sale("no encuentro tocatoca/public/cuenta/estadisticas.js (BANDOMAPS_REPO)."));
    const hoy = E.hoyLocal(), desde = E.desdeLectura(hoy);
    const gente = (await personas()).filter((u) => u.rol === "alumno" && u.activo !== false);
    const quienes = cmd === "resumen"
      ? (() => { const q = limpiarMail(arg); const r = gente.filter((u) => u.id === arg || limpiarMail(u.mail) === q || String(u.nombre || "").toLowerCase().includes(q) || String(u.usuario || "").toLowerCase() === q); return r; })()
      : gente;
    if (!quienes.length) sale("no encontré a nadie con «" + arg + "» entre los alumnos activos.");
    const filas = [];
    for (const u of quienes) {
      const dias = (await listar(cfg, sesion, `progreso/${u.id}/dias`).catch(() => [])).filter((d) => d.id >= desde);
      filas.push({ u, r: E.resumir(dias, hoy) });
    }
    if (cmd === "resumen") {
      for (const { u, r } of filas) {
        console.log(`\n  ${u.nombre || u.mail} (${u.mail || u.id})  — ${E.hace(r.sinEntrar)}`);
        console.log(`  7 días: ${r.min7} min en ${r.dias7} días · 30 días: ${r.min30} min en ${r.dias30} días · racha ${r.racha}`);
        console.log(`  precisión 30 días: ${E.pct(r.prec)} (7 días: ${E.pct(r.prec7)}) · aciertos ${r.aciertos}, fallos ${r.fallos}`);
        console.log(`  herramientas: ${r.porHerr.map((h) => E.nombreHerramienta(h.id) + " " + h.min + " min").join(", ") || "—"}`);
        console.log(`  notas flojas: ${r.flojas.map((n) => E.NOTAS[n.nota] + " " + E.pct(n.prec)).join(", ") || "—"}`);
        console.log(`  ejercicios con más fallos: ${r.ejercicios.map((e) => e.id + " (" + e.f + ")").join(", ") || "—"}`);
        console.log(`  semanas (min): ${r.semanas.map((s) => s.min).join(" · ")}\n`);
      }
    } else {
      console.log(`\n  ${filas.length} alumnos activos (hoy ${hoy})\n`);
      for (const { u, r } of filas.sort((a, b) => b.r.min7 - a.r.min7))
        console.log(`  ${(u.nombre || u.mail || u.id).padEnd(28)} 7d ${String(r.min7).padStart(5)} min · prec ${E.pct(r.prec).padStart(5)} · ${E.hace(r.sinEntrar)}${E.inactivo(r) ? "  ⚠ sin entrar" : ""}`);
      const fallo = {};
      for (const { r } of filas) for (const e of r.ejercicios) fallo[e.id] = (fallo[e.id] || 0) + e.f;
      const nf = Array(12).fill(0); for (const { r } of filas) for (const n of r.flojas) nf[n.nota]++;
      console.log("\n  ejercicios donde más se falla: " + (Object.entries(fallo).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => k + " (" + v + ")").join(", ") || "—"));
      console.log("  notas flojas más comunes: " + (nf.map((n, i) => [E.NOTAS[i], n]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => k + " (" + v + " alumnos)").join(", ") || "—") + "\n");
    }
    process.exit(0);
  }
  sale("comandos: invitar <archivo> | resumen <mail|uid|nombre> | estadisticas");
}
