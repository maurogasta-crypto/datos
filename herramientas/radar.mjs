// ─────────────────────────────────────────────────────────────────────────────
// herramientas/radar.mjs — El radar semanal de espacios para familias.
// Sello: radar-1 (14-dic-2026)
//
// Mauro, 14-dic-2026, después de armar la exploración de la escuela Aiyê (Peri):
// «programar un sondeo en internet para la región capturando publicaciones o
// menciones a espacios alternativos familiares en un radio de 50 km de
// Canasvieiras, que es nuestro lugar de trabajo. Quizás mirando opciones hacia
// el continente. Espacios naturales con niños». Y después: «Haz la programación
// semanal en la ronda y automatiza los registros».
//
// Qué hace: lo que la ronda encuentra en la web abierta (trabajo
// `ronda/trabajos/145-radar-familias.md`) se anota ACÁ como una `propuesta`
// clase «deseo» de Timón dentro de la exploración «radar-familias-canasvieiras»
// (la misma forma que las del 6-dic, `deseoDePropuesta` de `nucleo.js` de
// tiempos). Mauro o Florencia las aceptan («⭐ A nuestros deseos») o las
// descartan; nada cambia solo. El agente sólo CREA propuestas (regla de siempre).
//
// Lo que esta herramienta garantiza, para que la ronda no lo tenga que cuidar:
//   · cada hallazgo lleva su fuente (al menos un enlace https);
//   · está dentro del radio (50 km en línea recta desde Canasvieiras), por
//     coordenadas o, a falta de ellas, por el centro de un municipio conocido
//     (entonces NO se guardan coordenadas: una ubicación aproximada no se dibuja
//     como si fuera exacta);
//   · no repite lo que ya está (por id, por título o por enlace) en NINGUNA
//     exploración de Timón;
//   · no lleva teléfonos ni mails: se anotan lugares y organizaciones, nunca
//     personas (LGPD; el contacto se mira en el enlace);
//   · como mucho 8 hallazgos nuevos por corrida;
//   · una vez por semana (`toca` / `hecho`).
// Sin `--aplicar` no escribe nada.
//
//   node herramientas/radar.mjs toca                  ← «toca» o «no toca» (7 días)
//   node herramientas/radar.mjs ver                   ← lo ya anotado (para no repetir)
//   node herramientas/radar.mjs cargar <archivo.json> [--aplicar]
//   node herramientas/radar.mjs hecho [--nota "…"]    ← marca la corrida (y su resumen)
//
// El archivo es una lista de hallazgos, FUERA de cualquier repo:
//   [{ titulo, lugar, municipio?, coords?{lat,lng}, detalle, texto,
//      enlaces:[{t,url}], imagenes?[https], tipoLugar?("colectivo"|"escuela"),
//      requisitos?{plata,filosofia,condiciones}, distancia? }]
// Banco: node pruebas/herramientas/radar.mjs
// ─────────────────────────────────────────────────────────────────────────────

import fs from "node:fs";

export const GRUPO = "radar-familias-canasvieiras";
export const NOMBRE_GRUPO = "Radar de espacios para familias (50 km de Canasvieiras)";
export const INTRO = "Lo que pidió Mauro el 14-dic-2026: espacios alternativos para familias con niños —comunidades, escuelas y cooperativas de familias, chácaras y espacios naturales, vivencias abiertas— en un radio de 50 km de Canasvieiras, incluido el continente. La ronda busca una vez por semana en la web abierta (nada de Facebook ni Instagram) y deja cada hallazgo como ficha para aceptar o descartar. Todo es un dato leído de internet: confirmarlo con el lugar antes de decidir.";
export const ORIGEN = { lat: -27.4305, lng: -48.464 }; // Canasvieiras
export const RADIO_KM = 50;
export const MAXIMO_POR_CORRIDA = 8;
export const DIAS_ENTRE_CORRIDAS = 7;
export const DOC_MARCA = { coleccion: "familia", id: "radar-familias" };

/** Centros APROXIMADOS de municipios del continente y alrededores (a mano,
    redondeados): sirven sólo para saber si cae dentro del radio. Florianópolis no
    está: es muy larga y pide coordenadas del lugar. */
export const MUNICIPIOS = {
  "biguacu": { lat: -27.494, lng: -48.656 }, "sao jose": { lat: -27.614, lng: -48.627 },
  "palhoca": { lat: -27.645, lng: -48.67 }, "santo amaro da imperatriz": { lat: -27.686, lng: -48.779 },
  "antonio carlos": { lat: -27.518, lng: -48.769 }, "aguas mornas": { lat: -27.696, lng: -48.825 },
  "governador celso ramos": { lat: -27.315, lng: -48.558 }, "tijucas": { lat: -27.241, lng: -48.633 },
  "canelinha": { lat: -27.263, lng: -48.765 }, "porto belo": { lat: -27.158, lng: -48.553 },
  "bombinhas": { lat: -27.138, lng: -48.518 }, "itapema": { lat: -27.09, lng: -48.612 },
  "sao pedro de alcantara": { lat: -27.566, lng: -48.809 },
};

export const sinAcentos = (t) => String(t == null ? "" : t).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const slug = (t, n = 40) => sinAcentos(t).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, n).replace(/-+$/, "");
const corto = (t, n) => String(t == null ? "" : t).trim().slice(0, n);
const esHttps = (u) => typeof u === "string" && u.length <= 500 && /^https:\/\/[^\s"'<>]+$/.test(u);

/** Distancia en línea recta, en km (haversine). */
export function km(a, b) {
  const R = 6371, rad = (g) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** La dirección sin «www», sin consulta ni barra final, para comparar enlaces. */
export function urlClave(u) {
  try {
    const x = new URL(u);
    return (x.hostname.replace(/^www\./, "") + x.pathname.replace(/\/+$/, "")).toLowerCase();
  } catch { return String(u || "").toLowerCase(); }
}

const TELEFONO = /(?:\+?\d[\s().-]{0,2}){9,}/;
const MAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;
export const llevaContacto = (t) => TELEFONO.test(String(t || "")) || MAIL.test(String(t || ""));

/** Un hallazgo → { ok, doc?, motivo?, km }. NO escribe. `para` = los uids a los que va la ficha. */
export function validar(h, { para = [], orden = 99, radio = RADIO_KM } = {}) {
  const no = (motivo) => ({ ok: false, motivo });
  if (!h || typeof h !== "object") return no("no es un hallazgo");
  const titulo = corto(h.titulo, 120), lugar = corto(h.lugar, 120), detalle = corto(h.detalle, 400), texto = corto(h.texto, 2000);
  if (!titulo) return no("falta el título");
  if (!lugar) return no("falta el lugar");
  if (detalle.length < 20) return no("falta el detalle (una o dos frases)");
  if (texto.length < 40) return no("falta el texto (qué es, qué hacen, cómo se participa)");
  if (llevaContacto(`${titulo} ${lugar} ${detalle} ${texto}`)) return no("lleva un teléfono o un mail: el contacto se mira en el enlace, no se copia");
  const enlaces = (Array.isArray(h.enlaces) ? h.enlaces : []).filter((e) => e && esHttps(e.url))
    .map((e) => ({ t: corto(e.t, 80) || "Enlace", url: e.url })).slice(0, 8);
  if (!enlaces.length) return no("falta la fuente (al menos un enlace https)");
  let punto = null, exacto = false;
  const c = h.coords;
  if (c && Number.isFinite(Number(c.lat)) && Number.isFinite(Number(c.lng))) { punto = { lat: Number(c.lat), lng: Number(c.lng) }; exacto = true; }
  else if (h.municipio && MUNICIPIOS[sinAcentos(h.municipio).trim()]) punto = MUNICIPIOS[sinAcentos(h.municipio).trim()];
  if (!punto) return no("no se sabe dónde queda: falta `coords` o un `municipio` conocido (" + Object.keys(MUNICIPIOS).join(", ") + ")");
  const distancia = km(ORIGEN, punto);
  if (distancia > radio) return { ok: false, motivo: `fuera del radio (≈ ${Math.round(distancia)} km en línea recta, el tope es ${radio})`, km: distancia };
  const aprox = Math.round(distancia);
  const datos = {
    paraQuien: "familia", para, grupo: GRUPO, grupoNombre: NOMBRE_GRUPO, grupoIntro: INTRO, orden,
    titulo, lugar,
    distancia: corto(h.distancia, 80) || `≈ ${aprox} km de Canasvieiras (en línea recta${exacto ? "" : ", centro del municipio"})`,
    detalle, texto, enlaces,
    ...(Array.isArray(h.imagenes) && h.imagenes.filter(esHttps).length ? { imagenes: h.imagenes.filter(esHttps).slice(0, 6) } : {}),
    ...(["colectivo", "escuela"].includes(h.tipoLugar) ? { tipoLugar: h.tipoLugar } : {}),
    ...(exacto ? { coords: punto } : {}),
    ...(h.requisitos && typeof h.requisitos === "object" ? { requisitos: {
      ...(h.requisitos.plata ? { plata: corto(h.requisitos.plata, 300) } : {}),
      ...(h.requisitos.filosofia ? { filosofia: corto(h.requisitos.filosofia, 300) } : {}),
      ...(h.requisitos.condiciones ? { condiciones: corto(h.requisitos.condiciones, 300) } : {}) } } : {}),
  };
  return { ok: true, km: distancia, doc: { clase: "deseo", estado: "pendiente", fuente: "claude", resumen: titulo, datos } };
}

export const idDe = (titulo) => "x-radar-" + (slug(titulo, 48) || "lugar");

/** ¿Ya está? Mira TODAS las propuestas «deseo» (de cualquier exploración): por id, por título o por enlace. */
export function repetido(h, existentes) {
  const id = idDe(h.titulo), t = slug(h.titulo, 80);
  const urls = new Set((Array.isArray(h.enlaces) ? h.enlaces : []).filter((e) => e && esHttps(e.url)).map((e) => urlClave(e.url)));
  for (const p of existentes || []) {
    if (!p || p.clase !== "deseo") continue;
    const d = p.datos || {};
    if (p.id === id) return `ya existe ${p.id}`;
    if (slug(d.titulo, 80) === t) return `ya está como «${corto(d.titulo, 60)}» (${p.id})`;
    for (const e of Array.isArray(d.enlaces) ? d.enlaces : []) if (e && urls.has(urlClave(e.url))) return `su enlace ya está en «${corto(d.titulo, 60)}» (${p.id})`;
  }
  return null;
}

/** Los uids a los que va la ficha: la lista más repetida entre las propuestas «deseo» ya hechas. */
export function paraDe(existentes) {
  const cuenta = new Map();
  for (const p of existentes || []) {
    const para = p && p.clase === "deseo" && p.datos && p.datos.para;
    if (Array.isArray(para) && para.length) { const k = JSON.stringify([...para].sort()); cuenta.set(k, (cuenta.get(k) || 0) + 1); }
  }
  let mejor = null, n = 0;
  for (const [k, v] of cuenta) if (v > n) { mejor = k; n = v; }
  return mejor ? JSON.parse(mejor) : [];
}

/** Un lote entero: qué entra, qué se repite, qué se rechaza. Los repetidos DENTRO del lote cuentan. */
export function planear(hallazgos, existentes, { maximo = MAXIMO_POR_CORRIDA, radio = RADIO_KM } = {}) {
  const para = paraDe(existentes);
  let orden = Math.max(0, ...(existentes || []).filter((p) => p && p.datos && p.datos.grupo === GRUPO).map((p) => Number(p.datos.orden) || 0));
  const entran = [], repetidos = [], rechazados = [], sobran = [];
  const vistos = [...(existentes || [])];
  for (const h of Array.isArray(hallazgos) ? hallazgos : []) {
    const nombre = corto(h && h.titulo, 120) || "(sin título)";
    const dup = h && h.titulo ? repetido(h, vistos) : null;
    if (dup) { repetidos.push({ titulo: nombre, motivo: dup }); continue; }
    const r = validar(h, { para, orden: orden + 1, radio });
    if (!r.ok) { rechazados.push({ titulo: nombre, motivo: r.motivo }); continue; }
    if (entran.length >= maximo) { sobran.push({ titulo: nombre, motivo: `ya hay ${maximo} en esta corrida; queda para la próxima` }); continue; }
    orden += 1;
    const id = idDe(h.titulo);
    entran.push({ id, doc: r.doc, km: r.km });
    vistos.push({ id, clase: "deseo", datos: r.doc.datos });
  }
  return { entran, repetidos, rechazados, sobran };
}

/** ¿Toca correr? Una vez cada 7 días (la ronda es diaria). */
export function toca(marca, ahora = new Date(), dias = DIAS_ENTRE_CORRIDAS) {
  const ult = marca && Date.parse(marca.ultimaISO);
  if (!Number.isFinite(ult)) return true;
  return ahora.getTime() - ult >= dias * 86400000 - 3600000; // una hora de margen para la hora de la ronda
}

/* ── La línea de comandos ───────────────────────────────────────────────── */
if (import.meta.url === `file://${process.argv[1]}`) {
  const FS = await import("./firestore.mjs");
  const cfg = FS.PROYECTOS.tiempos;
  const [, , cmd, ...args] = process.argv;
  const fallar = (m) => { console.error("\n✖ " + m + "\n"); process.exit(1); };
  const aplicar = args.includes("--aplicar");
  const iNota = args.indexOf("--nota");
  const nota = iNota >= 0 ? args[iNota + 1] : "";
  const archivo = args.find((a) => !a.startsWith("--") && a !== nota);
  try {
    const sesion = await FS.entrar(cfg);
    const propuestas = async () => (await FS.listar(cfg, sesion, "propuestas")).filter((p) => p.clase === "deseo");
    if (cmd === "toca") {
      const marca = await FS.leerUno(cfg, sesion, DOC_MARCA.coleccion, DOC_MARCA.id);
      console.log(toca(marca) ? "toca" : `no toca (última corrida: ${marca.ultimaISO})`);
    } else if (cmd === "ver") {
      const ps = (await propuestas()).filter((p) => p.datos && p.datos.grupo === GRUPO)
        .sort((a, b) => (Number(a.datos.orden) || 99) - (Number(b.datos.orden) || 99));
      console.log(`  ${ps.length} ficha(s) en ${GRUPO}`);
      for (const p of ps) console.log(`  ${p.id} · ${p.estado} · ${p.datos.titulo} · ${p.datos.lugar || ""} · ${((p.datos.enlaces || [])[0] || {}).url || ""}`);
    } else if (cmd === "cargar") {
      if (!archivo) fallar("falta el archivo .json con los hallazgos (fuera de cualquier repo)");
      const hallazgos = JSON.parse(fs.readFileSync(archivo, "utf8"));
      const r = planear(hallazgos, await propuestas());
      for (const e of r.entran) console.log(`  + ${e.id} · ${e.doc.datos.titulo} · ≈ ${Math.round(e.km)} km`);
      for (const e of r.repetidos) console.log(`  = ${e.titulo} — ${e.motivo}`);
      for (const e of r.rechazados) console.log(`  ✘ ${e.titulo} — ${e.motivo}`);
      for (const e of r.sobran) console.log(`  … ${e.titulo} — ${e.motivo}`);
      console.log(`  ${r.entran.length} nuevo(s), ${r.repetidos.length} repetido(s), ${r.rechazados.length} rechazado(s)`);
      if (!aplicar) console.log("  (nada escrito: falta --aplicar)");
      else {
        for (const e of r.entran) { await FS.escribir(cfg, sesion, "propuestas", e.id, { ...e.doc, creadoEn: new Date().toISOString() }); console.log(`  escrito propuestas/${e.id}`); }
      }
    } else if (cmd === "hecho") {
      const ps = (await propuestas()).filter((p) => p.datos && p.datos.grupo === GRUPO);
      const marca = { ultimaISO: new Date().toISOString(), fichas: ps.length, nota: corto(nota, 400) };
      await FS.escribir(cfg, sesion, DOC_MARCA.coleccion, DOC_MARCA.id, marca);
      console.log(`  corrida marcada (${ps.length} fichas en el radar)`);
    } else fallar("comandos: toca · ver · cargar <archivo> [--aplicar] · hecho [--nota \"…\"]");
  } catch (e) {
    fallar(e && e.message ? e.message : String(e));
  }
}
