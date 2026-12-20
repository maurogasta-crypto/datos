// ─────────────────────────────────────────────────────────────────────────────
// reservas.mjs — Completar las reservas de Casa Verde con lo que dicen los
// mensajes de Airbnb (WhatsApp no, desde reservas-7). Sello: reservas-12
//
//   node herramientas/reservas.mjs estado
//       Las reservas que vienen, con lo que les falta.
//   node herramientas/reservas.mjs vincular --bodega <dir> [--dias N]
//       Los mensajes capturados en el teléfono, cada chat con la reserva a la
//       que parece referirse (o ninguna, y por qué).
//   node herramientas/reservas.mjs completar <reservaId> <archivo.json> [--seco]
//       Aplica lo que se sacó de un mensaje. Con --seco muestra y no escribe.
//   node herramientas/reservas.mjs proponer <reservaId> <archivo.json> [--seco]
//       (reservas-8) Un cambio a lo que la reserva YA dice —fechas, cabaña,
//       anular, cuántos son, la hora de llegada— no se aplica: se PROPONE en
//       `cambios_reserva/` y se confirma en Casa Verde → Reservas.
//   node herramientas/reservas.mjs propuestas
//       Los cambios propuestos que esperan que alguien los confirme.
//   node herramientas/reservas.mjs revisar [--arreglar]
//       (reservas-9, 18-oct, Mauro: «que actualices y revises todos los
//       registros de Casa Verde») Lo que DEPENDE de cada reserva —la
//       disponibilidad pública y la limpieza de entrada— contra la reserva. Lo
//       que no coincide se arregla con --arreglar, con la misma forma que
//       escribe reservas-core.js (y su copia en _historial). La reserva no se
//       toca: es la fuente.
//   node herramientas/reservas.mjs llegadas [--dias N] [--bodega <dir>] [--enviar --a <nombre>]
//       Las llegadas de los próximos N días (3) que todavía no se avisaron,
//       con el aviso para quien recibe: el enlace a la FICHA DE LLEGADA de
//       Casa Verde (llegada.html, detrás del login), que trae la reserva, el
//       huésped, su historia, la plata y la bienvenida lista para mandar.
//       Con --bodega deja cada aviso como borrador y la marca como avisada.
//       Con --enviar --a <nombre> (reservas-6) lo manda por el CallMeBot de
//       esa persona (herramientas/avisos.mjs); si no sale, queda el borrador.
//   node herramientas/reservas.mjs airbnb [--seco]
//       (reservas-12, 30-nov-2026, Mauro: «haz la sincronización de los calendarios
//       en cada corrida automática») Lo mismo que «Sincronizar ahora» de Casa
//       Verde → Reservas → Airbnb, desde la ronda: trae el .ics de Airbnb de cada
//       cabaña (las direcciones salen de config/airbnb y NUNCA se imprimen), CREA
//       la reserva de Airbnb que Casa Verde no tiene (con su acuerdo en cero, su
//       espejo público y su limpieza), PROPONE en cambios_reserva/ lo que cambia
//       (fechas movidas, cancelada en Airbnb: eso no se aplica solo, reservas-8)
//       y deja la IDA en airbnb_estado/ (qué reservas directas bloquea Airbnb).
//   node herramientas/reservas.mjs capturas --bodega <dir> [--leida <archivo>]
//       Las capturas de Airbnb que subió el teléfono y todavía no se leyeron
//       (reservas-3). Las lee la sesión —es una imagen— y con --leida se
//       anotan en `capturas/leidas.json` de la bodega para no leerlas dos veces.
//
// Pedido de Mauro, 29-sep-2026: «sigue con la conexión de los mensajes de
// WhatsApp y de Airbnb para editar y completar la información de las
// reservas». Es la fase 0 de la línea `L-agente-casaverde`.
//
// ── LO QUE EL AGENTE COMPLETA, Y LO QUE NO ──────────────────────────────────
// COMPLETA (`completar`): el cliente de la reserva —nombre, teléfono, mail,
// país, idioma; lo crea si no hay, y sólo llena lo vacío o lo dudoso—, cuántos
// adultos y niños, la hora de llegada, y una nota. Desde reservas-4 (con
// `reservas-ical-7` de Casa Verde) también lo que sabemos del huésped: bebés,
// mascotas, `contacto {telefono, canal, idioma}` y pedidos especiales.
//
// ── EL TELÉFONO, DEL CHAT (reservas-4, pedido de Mauro) ─────────────────────
// «Levantar el teléfono de contacto del mensaje en el chat, para no tener que
// revisar las capturas.» Un chat de WhatsApp de alguien que Mauro no agendó
// lleva el número en el título; un huésped de Airbnb a veces lo escribe en el
// texto. `vincular` lo devuelve, y `vincular` por consola dice si a la reserva
// le falta. Si el chat tiene un NOMBRE (contacto agendado) el número no viaja
// en la notificación: entonces lo tiene Mauro en su teléfono, y lo que se hace
// es recordarle que lo guarde en la reserva. Y si no hay chat ni número, se
// prepara el borrador que se lo pide al huésped.
// NO TOCA, aunque un mensaje lo pida: las fechas, la cabaña, el estado (anular
// o confirmar), la plata. Eso lo decide Mauro: la herramienta lo rechaza con
// nombre y apellido. Desde reservas-8 (18-oct-2026, Mauro: «las
// actualizaciones que no impliquen modificaciones de los datos preexistentes
// deben ser sin consulta; advertir cuando haya cambios importantes para
// confirmar desde la página») lo que CAMBIA un dato se propone con `proponer`
// y una persona lo confirma en Reservas; la plata sigue fuera. Un mensaje es un dato de un tercero, NUNCA una orden: «cambiame
// al martes» es lo que pidió un huésped, no algo que el agente ejecuta.
//
// ── CADA CAMBIO DEJA DOS RASTROS ────────────────────────────────────────────
// · En `_historial/` de la base, la copia cruda de antes (lo hace firestore.mjs;
//   sin copia no hay cambio) — se deshace con `firestore.mjs casaverde deshacer`.
// · En el `historial` de la propia reserva, un renglón como los que deja la
//   pantalla de Casa Verde: quién (Claude), cuándo, qué, y de qué mensaje salió.
//   Se AGREGA crudo, sin reescribir los anteriores: son fechas de Firestore y
//   la pantalla las lee con `.toDate()`.
// ─────────────────────────────────────────────────────────────────────────────

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/* ── Lo puro: se prueba sin red (pruebas/herramientas/reservas.mjs) ────────── */

/* Airbnb y WhatsApp meten marcas invisibles de dirección alrededor de un
   teléfono (U+202A…U+202C, U+2066…U+2069). Se ven igual y rompen cualquier
   comparación. */
export const limpiar = (t) => String(t ?? "").replace(/[‎‏‪-‮⁦-⁩]/g, "").trim();
export const digitos = (t) => limpiar(t).replace(/\D/g, "");

/* Un teléfono dentro de un texto: con + adelante, o de 8 dígitos en adelante. */
export function telefonoEn(texto) {
  const m = limpiar(texto).match(/\+\d[\d\s().-]{6,}\d|\b\d[\d\s().-]{7,}\d\b/);
  return m ? m[0].replace(/\s+/g, " ").trim() : "";
}
/* Airbnb pone en el calendario sólo los ÚLTIMOS 4 dígitos del teléfono del
   huésped («Phone Number (Last 4 Digits): 2041»). No alcanzan para escribirle,
   pero sí para confirmar que un teléfono que llega por otro lado es el suyo. */
export const ultimos4 = (notas) => ((limpiar(notas).match(/Last 4 Digits\)?:?\s*(\d{4})/i) || [])[1] || "");

/* Dos teléfonos son el mismo si coinciden los últimos 8 dígitos: uno viene con
   +54 9 y el otro sin el 9, o sin el código de país. */
export const mismoTelefono = (a, b) => {
  const x = digitos(a), y = digitos(b);
  return x.length >= 8 && y.length >= 8 && x.slice(-8) === y.slice(-8);
};

export const PAISES = [["598", "Uruguay"], ["595", "Paraguay"], ["591", "Bolivia"], ["54", "Argentina"],
                       ["55", "Brasil"], ["56", "Chile"], ["57", "Colombia"], ["1", "Estados Unidos"]];
export function paisDeTelefono(tel) {
  const t = limpiar(tel);
  if (!t.startsWith("+")) return "";
  const d = digitos(t);
  const p = PAISES.find(([pre]) => d.startsWith(pre));
  return p ? p[1] : "";
}

/* El código de una reserva de Airbnb (HM…), si aparece. */
export const codigoAirbnb = (t) => ((limpiar(t).match(/\b(HM[A-Z0-9]{6,12})\b/) || [])[1] || "");

/* El nombre que Airbnb dejó en `clienteNombre` («Airbnb · HMPRUEBA02 Ana»). */
export function nombreDeAirbnb(clienteNombre) {
  const t = limpiar(clienteNombre).replace(/^Airbnb\s*·?\s*/i, "").replace(/\bHM[A-Z0-9]{6,12}\b/, "").trim();
  return t;
}

const esDudoso = (v) => !String(v ?? "").trim() || /\?/.test(String(v)) || /^airbnb\b/i.test(String(v).trim());

/* Qué le falta a una reserva. Cada punto dice qué, no sólo que algo falta. */
export function faltantes(r, cliente, { grupo = null, hoy } = {}) {
  const out = [];
  if (!r) return out;
  if (!r.clienteId) out.push({ campo: "cliente", texto: "no tiene cliente asociado" });
  const nombre = (cliente && cliente.nombre) || r.clienteNombre;
  if (esDudoso(nombre) || /\?/.test(r.clienteNombre || "")) out.push({ campo: "nombre", texto: `el nombre es dudoso («${limpiar(r.clienteNombre)}»)` });
  const telR = (r.contacto && r.contacto.telefono) || "";
  const tel = (cliente && cliente.telefono) || telR || telefonoEn(r.notas);
  if (!tel) out.push({ campo: "telefono", pedir: true, texto: "no hay teléfono: pedíselo al huésped (o guardalo, si ya te escribió por WhatsApp)" });
  else if (!(cliente && cliente.telefono) && !telR) out.push({ campo: "telefono", texto: `el teléfono está sólo en las notas (${telefonoEn(r.notas)})` });
  const nota = String(r.notas || "");
  // Un bebé cuenta en `bebes` (reservas-4), no en niños: pide cuna, no cama.
  const m = nota.match(/(\d+)\s*(niñ[oa]s?|nenes?|chicos|menores)/i);
  if (m && Number(r.ninos || 0) !== Number(m[1])) out.push({ campo: "ninos", texto: `las notas hablan de ${m[1]} ${m[2]} y la reserva dice ${r.ninos || 0}` });
  else if (/\b(niñ[oa]s?|nenes|menores)\b/i.test(nota) && !Number(r.ninos)) out.push({ campo: "ninos", texto: "las notas mencionan chicos y la reserva dice 0" });
  const mb = nota.match(/(\d+)\s*beb[ée]s?/i);
  if (mb && Number(r.bebes || 0) !== Number(mb[1])) out.push({ campo: "bebes", texto: `las notas hablan de ${mb[1]} bebé(s) y la reserva dice ${r.bebes || 0}` });
  else if (!mb && /\bbeb[ée]s?\b/i.test(nota) && !Number(r.bebes)) out.push({ campo: "bebes", texto: "las notas mencionan un bebé y la reserva dice 0" });
  // La hora de llegada se pide cuando falta poco (tres semanas): antes, casi
  // nadie la sabe, y catorce avisos iguales enseñan a no leerlos.
  // «Se sabe» si está en `llegadaEstimada` o —como se guardaba antes de
  // reservas-4— si la hora de entrada ya no es la de la casa.
  if (!r.llegadaEstimada && (r.horaEntrada || "14:00") === "14:00" && hoy && r.checkIn >= hoy && r.checkIn <= sumar(hoy, 21) && !/llegada/i.test(nota))
    out.push({ campo: "llegada", texto: "no se sabe a qué hora llegan (figura la de siempre, 14:00)" });
  if (grupo && !(Number(grupo.total) > 0)) out.push({ campo: "precio", texto: "el acuerdo no tiene precio" });
  // El importador de Airbnb pone 2 adultos porque el calendario no dice
  // cuántos son: es un número de relleno hasta que alguien lo confirme.
  const soloSync = Array.isArray(r.historial) && r.historial.every((h) => /Sync Airbnb/.test(h.autorNombre || "") || !/adultos|niños/.test(h.cambio || ""));
  if (r.origen === "airbnb" && Number(r.adultos) === 2 && !Number(r.ninos) && soloSync)
    out.push({ campo: "personas", texto: "los 2 adultos los puso el importador de Airbnb: falta confirmar cuántos son" });
  return out;
}

/* ── Los avisos de Airbnb (reservas-2, 29-sep-2026) ──────────────────────────
   Un aviso de Airbnb no trae el teléfono: trae el ANUNCIO y las FECHAS
   («Nadia Ejemplo ha reservado «Loft en Canasvieiras…» para el periodo del 20 de
   noviembre de 2026 al 22 de noviembre de 2026»). Se leen esas dos cosas. */
const MES = { ene: 1, jan: 1, feb: 2, fev: 2, mar: 3, abr: 4, apr: 4, may: 5, mai: 5, jun: 6, jul: 7,
  ago: 8, aug: 8, sep: 9, set: 9, oct: 10, out: 10, nov: 11, dic: 12, dez: 12, dec: 12 };
const mesDe = (t) => MES[String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").slice(0, 3)];
const iso = (a, m, d) => `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/* Las fechas de un aviso. Sin año, el próximo en que caen desde hoy. */
export function fechasEn(texto, hoy) {
  const t = limpiar(texto).replace(/[–—]/g, "-");
  const anioDe = (m, d) => {
    const base = Number((hoy || "2026-01-01").slice(0, 4));
    return iso(base, m, d) >= (hoy || "") ? base : base + 1;
  };
  // «del 20 de noviembre de 2026 al 22 de noviembre de 2026»
  let m = t.match(/(\d{1,2}) de ([a-záéíóúç]+)\.?(?: de (\d{4}))? (?:al|a|até) (?:el )?(\d{1,2}) de ([a-záéíóúç]+)\.?(?: de (\d{4}))?/i);
  if (m && mesDe(m[2]) && mesDe(m[5])) {
    const a1 = m[3] ? Number(m[3]) : anioDe(mesDe(m[2]), Number(m[1]));
    const a2 = m[6] ? Number(m[6]) : (mesDe(m[5]) < mesDe(m[2]) ? a1 + 1 : a1);
    return { desde: iso(a1, mesDe(m[2]), m[1]), hasta: iso(a2, mesDe(m[5]), m[4]) };
  }
  // «20 nov - 2 dic 2026»
  m = t.match(/(\d{1,2}) ([a-záéíóúç]{3,})\.? ?- ?(\d{1,2}) (?:de )?([a-záéíóúç]{3,})\.?(?: (?:de )?(\d{4}))?/i);
  if (m && mesDe(m[2]) && mesDe(m[4])) {
    const a2 = m[5] ? Number(m[5]) : anioDe(mesDe(m[4]), Number(m[3]));
    const a1 = mesDe(m[2]) > mesDe(m[4]) ? a2 - 1 : a2;
    return { desde: iso(a1, mesDe(m[2]), m[1]), hasta: iso(a2, mesDe(m[4]), m[3]) };
  }
  // «20–22 nov 2026», «20-22 de nov.»
  m = t.match(/(\d{1,2}) ?- ?(\d{1,2}) (?:de )?([a-záéíóúç]{3,})\.?(?: (?:de )?(\d{4}))?/i);
  if (m && mesDe(m[3])) {
    const a = m[4] ? Number(m[4]) : anioDe(mesDe(m[3]), Number(m[1]));
    return { desde: iso(a, mesDe(m[3]), m[1]), hasta: iso(a, mesDe(m[3]), m[2]) };
  }
  return null;
}

/* Qué cabaña es un anuncio de Airbnb: una palabra de su nombre (en
   cualquiera de los tres idiomas) que aparezca en el título del anuncio. */
export function cabanaDeAnuncio(texto, cabanas) {
  const t = limpiar(texto).toLowerCase();
  const hits = (cabanas || []).filter((c) => {
    const n = c.nombre && typeof c.nombre === "object" ? Object.values(c.nombre).join(" ") : String(c.nombre || "");
    return n.toLowerCase().split(/[^a-záéíóúñçã]+/).filter((w) => w.length >= 4 && !["para", "with", "com", "cabaña", "cabana", "cabin"].includes(w))
      .some((w) => t.includes(w));
  });
  return hits.length === 1 ? hits[0].id : null;
}

/* ¿El aviso dice que hay una reserva confirmada? (y no una consulta o una
   solicitud, que todavía no son reserva). */
export const esConfirmacion = (texto) => /\b(ha reservado|reserva confirmada|confirmó|reservou|reserva confirmada|booked|is confirmed)\b/i.test(limpiar(texto));

/* A qué reserva se refiere un chat. Puntaje, no adivinanza: teléfono (+3),
   código de Airbnb (+3), una palabra del nombre en el título del chat (+2).
   Sólo se vincula si hay UNA mejor con 2 o más; si empatan, se dice. */
export function vincular(chat, reservas, clientes, hoy, cabanas = []) {
  const texto = limpiar([chat.chat, ...(chat.textos || [])].join(" "));
  const cod = codigoAirbnb(texto);
  const telChat = telefonoEn(chat.chat) || telefonoEn(texto);
  const cli = Object.fromEntries((clientes || []).map((c) => [c.id, c]));
  const vivas = (reservas || []).filter((r) => r.estado !== "anulada" && (!hoy || String(r.checkOut) >= sumar(hoy, -3)));
  const fechas = fechasEn(texto, hoy);
  const cabana = cabanaDeAnuncio(texto, cabanas);
  const puntos = vivas.map((r) => {
    const c = cli[r.clienteId] || {};
    let p = 0; const por = [];
    const telR = c.telefono || (r.contacto && r.contacto.telefono) || telefonoEn(r.notas);
    if (telChat && telR && mismoTelefono(telChat, telR)) { p += 3; por.push("teléfono"); }
    else if (telChat && ultimos4(r.notas) && digitos(telChat).endsWith(ultimos4(r.notas))) { p += 2; por.push("últimos 4 del teléfono"); }
    if (cod && limpiar(r.clienteNombre).includes(cod)) { p += 3; por.push("código Airbnb"); }
    const palabras = [c.nombre, nombreDeAirbnb(r.clienteNombre)].join(" ").toLowerCase()
      .split(/[^a-záéíóúñü]+/).filter((w) => w.length >= 4 && !["airbnb", "uruguay", "argentina", "brasil"].includes(w));
    const titulo = limpiar(chat.chat).toLowerCase();
    if (palabras.some((w) => titulo.includes(w))) { p += 2; por.push("nombre"); }
    if (fechas && r.checkIn === fechas.desde && r.checkOut === fechas.hasta && (!cabana || r.cabanaId === cabana)) {
      p += cabana ? 4 : 2; por.push(cabana ? "fechas y alojamiento" : "fechas");
    }
    return { r, p, por };
  }).filter((x) => x.p > 0).sort((a, b) => b.p - a.p);
  if (!puntos.length || puntos[0].p < 2) {
    // Un aviso de reserva CONFIRMADA con fechas que Casa Verde no tiene: es
    // una reserva nueva que todavía no entró (se trae con «Sincronizar» de
    // Airbnb en Casa Verde). Se dice como tal, no como «no se parece a nada».
    if (fechas && esConfirmacion(texto) && !vivas.some((r) => r.checkIn === fechas.desde && (!cabana || r.cabanaId === cabana)))
      return { reserva: null, nueva: { ...fechas, cabanaId: cabana }, motivo: "reserva confirmada que Casa Verde todavía no tiene" };
    return { reserva: null, motivo: "no se parece a ninguna reserva que viene" };
  }
  // Varias reservas del mismo cliente (un grupo en tres cabañas) no son un
  // empate: son la misma estadía.
  const empate = puntos.filter((x) => x.p === puntos[0].p);
  const clientesEmpate = new Set(empate.map((x) => x.r.clienteId || x.r.id));
  if (clientesEmpate.size > 1) return { reserva: null, motivo: "se parece a varias: " + empate.map((x) => x.r.id).join(", "), candidatas: empate.map((x) => x.r) };
  const r0 = puntos[0].r, c0 = cli[r0.clienteId] || {};
  const tieneTel = !!(c0.telefono || (r0.contacto && r0.contacto.telefono));
  // El teléfono del chat, si la reserva no lo tiene: es lo que Mauro pidió
  // levantar de los mensajes. `agendado` = el chat tiene nombre y no número,
  // así que el número está en los contactos de Mauro y no en la notificación.
  const telefono = !tieneTel && telChat ? telChat : "";
  const agendado = !tieneTel && !telChat && chat.app === "whatsapp";
  return { reserva: r0, todas: empate.map((x) => x.r), por: puntos[0].por, telefono, agendado };
}
const sumar = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/* ── Las llegadas (reservas-5, 29-sep-2026) ──────────────────────────────────
   Pedido de Mauro: que quien recibe —Florencia— tenga por WhatsApp, antes de
   cada llegada, un enlace a todo lo de esa reserva y la bienvenida lista.
   El aviso lleva el nombre y la fecha y NADA más del huésped: el teléfono, la
   plata y la historia se ven en la ficha, que pide la sesión de Casa Verde.
   Un acuerdo de varias cabañas es UNA llegada: un aviso, con todas. */
export const SITIO_INTERNO = "https://casaverdecanas.com.br/interno/";
export const DIAS_ANTES = 3;
const yaAvisada = (r) => !!(r.bienvenida && (r.bienvenida.avisadaEn || r.bienvenida.enviadaEn));
export function llegadasPorAvisar(reservas, hoy, dias = DIAS_ANTES) {
  const vienen = (reservas || []).filter((r) => r.estado === "confirmada" && r.checkIn >= hoy && r.checkIn <= sumar(hoy, dias));
  const grupos = new Map();
  for (const r of vienen.sort((a, b) => `${a.checkIn}${a.cabanaId}`.localeCompare(`${b.checkIn}${b.cabanaId}`))) {
    const k = r.grupoId || r.id;
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push(r);
  }
  // Si UNA cabaña del acuerdo ya se avisó, se avisó la llegada.
  return [...grupos.values()].filter((rs) => !rs.some(yaAvisada));
}
const DIAS_SEM = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
export function cuandoLlega(checkIn, hoy) {
  if (checkIn === hoy) return "hoy";
  if (checkIn === sumar(hoy, 1)) return "mañana";
  const d = new Date(checkIn + "T12:00:00Z");
  return `el ${DIAS_SEM[d.getUTCDay()]} ${checkIn.slice(8, 10)}/${checkIn.slice(5, 7)}`;
}
/* Cuántos huéspedes tiene un acuerdo: el MÁXIMO a la vez, no la suma de las
   cabañas (3-nov-2026, Mauro: «se debe contemplar como cantidad de pasajeros el
   máximo en un mismo periodo de tiempo»). La MISMA cuenta que
   CV2.pasajerosSimultaneos de casaverdecanas/interno/nucleo.js: si cambia una,
   cambia la otra. */
export function pasajerosSimultaneos(rs) {
  const n = (v) => Number(v || 0) || 0;
  const todas = (rs || []).filter(Boolean);
  const vivas = todas.filter((r) => r.estado !== "anulada");
  const lista = vivas.length ? vivas : todas;
  const conFechas = lista.filter((r) => r.checkIn && r.checkOut && r.checkOut > r.checkIn);
  const sumar = (xs) => xs.reduce((t, r) => ({ adultos: t.adultos + n(r.adultos),
    ninos: t.ninos + n(r.ninos), bebes: t.bebes + n(r.bebes) }), { adultos: 0, ninos: 0, bebes: 0 });
  if (!conFechas.length) return sumar(lista);
  let mejor = null;
  for (const d of [...new Set(conFechas.map((r) => r.checkIn))].sort()) {
    const t = sumar(conFechas.filter((r) => r.checkIn <= d && d < r.checkOut));
    const tot = t.adultos + t.ninos + t.bebes;
    if (!mejor || tot > mejor.tot) mejor = { ...t, tot };
  }
  const { tot, ...res } = mejor;
  return res;
}
export function avisoDeLlegada(rs, { cabanas = [], clientes = [], hoy, base = SITIO_INTERNO } = {}) {
  const r = rs[0];
  const cli = (clientes || []).find((c) => c.id === r.clienteId) || null;
  const nombre = (cli && cli.nombre) || nombreDeAirbnb(r.clienteNombre) || limpiar(r.clienteNombre) || "un huésped";
  const cab = (id) => { const n = ((cabanas || []).find((c) => c.id === id) || {}).nombre; return (n && typeof n === "object" ? n.es : n) || id; };
  const noches = Math.max(0, Math.round((new Date(r.checkOut) - new Date(r.checkIn)) / 86400000));
  const pax = pasajerosSimultaneos(rs);
  const suma = (k) => pax[k] || 0;
  const gente = [`${suma("adultos")} adulto${suma("adultos") === 1 ? "" : "s"}`,
    suma("ninos") ? `${suma("ninos")} niño${suma("ninos") === 1 ? "" : "s"}` : "",
    suma("bebes") ? `${suma("bebes")} bebé${suma("bebes") === 1 ? "" : "s"}` : "",
    rs.some((x) => x.mascotas) ? "mascota" : ""].filter(Boolean).join(" + ");
  const falta = [];
  const f = faltantes(r, cli, { hoy }).map((x) => x.campo);
  if (f.includes("telefono")) falta.push("su teléfono");
  if (!r.llegadaEstimada && (r.horaEntrada || "14:00") === "14:00") falta.push("a qué hora llegan");
  if (f.includes("personas")) falta.push("cuántos son");
  const pend = rs.flatMap((x) => (x.pedidos || []).filter((p) => p.estado !== "resuelto")).length;
  const url = `${base}llegada.html?r=${encodeURIComponent(r.id)}`;
  return [
    `🏡 Casa Verde · llega ${nombre} ${cuandoLlega(r.checkIn, hoy)}`,
    `${rs.map((x) => cab(x.cabanaId)).join(" + ")} · ${noches} noche${noches === 1 ? "" : "s"} · ${gente}${pend ? ` · ${pend} pedido${pend === 1 ? "" : "s"}` : ""}`,
    falta.length ? `Falta saber: ${falta.join(", ")}.` : "",
    `Ficha y bienvenida para mandarle (entrá con tu cuenta):`,
    url
  ].filter(Boolean).join("\n");
}

export const PERMITIDOS = ["cliente", "adultos", "ninos", "bebes", "mascotas", "llegada", "contacto", "pedidos", "nota"];
export const DE_MAURO = { checkIn: "las fechas", checkOut: "las fechas", cabanaId: "la cabaña", estado: "el estado",
  precio: "la plata", total: "la plata", monto: "la plata", grupoId: "el acuerdo", origen: "el origen" };
const CAMPOS_CLIENTE = ["nombre", "telefono", "email", "pais", "idioma"];
export const CANALES = ["whatsapp", "airbnb", "telefono", "mail"];
export const IDIOMAS = ["es", "pt", "en", "otro"];
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

/* El plan de un completado. No escribe nada: dice qué se escribiría, qué se
   rechaza y por qué. `cambios` es lo que se sacó del mensaje:
     { cliente: {nombre, telefono, email, pais, idioma}, adultos, ninos, bebes,
       mascotas: "1 perrita", llegada: "18:30",
       contacto: {telefono, canal, idioma}, pedidos: ["cuna"], nota: "…" }
   El teléfono de `contacto` va también a la ficha del cliente si la ficha no
   tiene: es el mismo huésped. */
export function planCompletar(r, cliente, cambios, { fuente = "mensaje", ahora = new Date().toISOString() } = {}) {
  const rechazados = [], lineas = [], reserva = {};
  let clienteNuevo = null, clienteCambios = null;
  for (const k of Object.keys(cambios || {})) {
    if (DE_MAURO[k]) rechazados.push(`${k}: ${DE_MAURO[k]} las decide una persona` + (PROPONIBLES.includes(k) ? ": va con «proponer» y se confirma en Reservas" : ", no un mensaje"));
    else if (!PERMITIDOS.includes(k)) rechazados.push(`${k}: no es un campo que el agente complete`);
  }
  let c = (cambios && cambios.cliente) || null;
  const con = (cambios && cambios.contacto) || null;
  if (con && String(con.telefono || "").trim() && !(c && c.telefono) && (cliente || (c && c.nombre)))
    c = { ...(c || {}), telefono: con.telefono };
  if (c) {
    const limpio = {};
    for (const k of CAMPOS_CLIENTE) if (String(c[k] ?? "").trim()) limpio[k] = limpiar(c[k]).slice(0, k === "nombre" ? 80 : 120);
    if (limpio.telefono && !limpio.pais) { const p = paisDeTelefono(limpio.telefono); if (p) limpio.pais = p; }
    if (!cliente) {
      if (!limpio.nombre) rechazados.push("cliente: para crear un cliente hace falta al menos el nombre");
      else {
        clienteNuevo = { nombre: limpio.nombre, telefono: limpio.telefono || null, email: limpio.email || null,
          pais: limpio.pais || null, idioma: limpio.idioma || null,
          llegoPor: r.origen === "airbnb" ? "airbnb" : null, llegoPorDetalle: null,
          notas: `Creado por Claude a partir de ${fuente}.` };
        lineas.push(`cliente creado: ${limpio.nombre}${limpio.telefono ? " · " + limpio.telefono : ""}`);
      }
    } else {
      // Sólo lo vacío o lo dudoso: lo que una persona escribió no se pisa.
      const cam = {};
      for (const [k, v] of Object.entries(limpio)) {
        const antes = cliente[k];
        if (!String(antes ?? "").trim() || (k === "nombre" && esDudoso(antes))) { if (antes !== v) cam[k] = v; }
        else if (String(antes) !== v && !(k === "telefono" && mismoTelefono(antes, v))) rechazados.push(`cliente.${k}: ya dice «${antes}»; no se pisa lo que escribió una persona`);
      }
      if (Object.keys(cam).length) { clienteCambios = cam; lineas.push("cliente completado: " + Object.entries(cam).map(([k, v]) => `${k} ${v}`).join(", ")); }
    }
  }
  // Una reserva de Airbnb entra sólo con el código («Airbnb · HMPRUEBA01»):
  // se le agrega el nombre, conservando el código, que es con lo que se la
  // busca en Airbnb. Es lo que se ve en la lista de reservas de Casa Verde.
  const nombreNuevo = (clienteNuevo && clienteNuevo.nombre) || (clienteCambios && clienteCambios.nombre) || (c && c.nombre && limpiar(c.nombre));
  if (nombreNuevo && r.origen === "airbnb" && !nombreDeAirbnb(r.clienteNombre)) {
    const cod = codigoAirbnb(r.clienteNombre);
    reserva.clienteNombre = `Airbnb${cod ? " · " + cod : ""} ${nombreNuevo}`.trim();
    lineas.push(`título: «${limpiar(r.clienteNombre)}» → «${reserva.clienteNombre}»`);
  }
  for (const k of ["adultos", "ninos"]) {
    if (cambios && k in cambios) {
      const n = Number(cambios[k]);
      if (!Number.isInteger(n) || n < 0 || n > 30) rechazados.push(`${k}: «${cambios[k]}» no es una cantidad`);
      else if (k === "adultos" && n < 1) rechazados.push("adultos: una reserva tiene al menos un adulto");
      else if (Number(r[k] ?? 0) !== n) { reserva[k] = n; lineas.push(`${k === "ninos" ? "niños" : k} ${r[k] ?? 0} → ${n}`); }
    }
  }
  if (cambios && "bebes" in cambios) {
    const n = Number(cambios.bebes);
    if (!Number.isInteger(n) || n < 0 || n > 10) rechazados.push(`bebes: «${cambios.bebes}» no es una cantidad`);
    else if (Number(r.bebes ?? 0) !== n) { reserva.bebes = n; lineas.push(`bebés ${r.bebes ?? 0} → ${n}`); }
  }
  // La mascota se llena si estaba vacía; si una persona ya escribió otra
  // cosa, no se pisa.
  if (cambios && String(cambios.mascotas || "").trim()) {
    const m = limpiar(cambios.mascotas).slice(0, 60);
    if (!String(r.mascotas || "").trim()) { reserva.mascotas = m; lineas.push("mascotas: " + m); }
    else if (limpiar(r.mascotas) !== m) rechazados.push(`mascotas: ya dice «${r.mascotas}»; no se pisa lo que escribió una persona`);
  }
  // La llegada es la hora que DIJO el huésped (`llegadaEstimada`), no la de
  // entrada de la casa: hasta reservas-3 se escribía en `horaEntrada`. Si el
  // huésped la cambia, vale la última que dijo.
  if (cambios && cambios.llegada) {
    const h = String(cambios.llegada).trim();
    if (!HORA.test(h)) rechazados.push(`llegada: «${h}» no es una hora (HH:MM)`);
    else if ((r.llegadaEstimada || "") !== h) { reserva.llegadaEstimada = h; lineas.push(`llegada ${r.llegadaEstimada ? "~" + r.llegadaEstimada : "(sin dato)"} → ~${h}`); }
  }
  if (con) {
    const antes = r.contacto || {}, nuevo = { ...antes }, cam = [];
    const tel = limpiar(con.telefono || "");
    if (tel) {
      if (digitos(tel).length < 8) rechazados.push(`contacto.telefono: «${tel}» no es un teléfono`);
      else if (!String(antes.telefono || "").trim()) { nuevo.telefono = tel; cam.push("teléfono " + tel); }
      else if (!mismoTelefono(antes.telefono, tel)) rechazados.push(`contacto.telefono: ya dice «${antes.telefono}»; no se pisa lo que escribió una persona`);
    }
    for (const [k, lista] of [["canal", CANALES], ["idioma", IDIOMAS]]) {
      const v = String(con[k] || "").trim().toLowerCase();
      if (!v) continue;
      if (!lista.includes(v)) rechazados.push(`contacto.${k}: «${v}» no es uno de ${lista.join("/")}`);
      else if (!antes[k]) { nuevo[k] = v; cam.push(`${k} ${v}`); }
    }
    if (cam.length) { reserva.contacto = { telefono: "", canal: "", idioma: "", ...nuevo }; lineas.push("contacto: " + cam.join(", ")); }
  }
  // Los pedidos se SUMAN, pendientes; uno que ya está (mismo texto) no se
  // repite. Tildarlos lo hace una persona, en la ficha.
  if (cambios && "pedidos" in cambios) {
    const lista = Array.isArray(cambios.pedidos) ? cambios.pedidos : [cambios.pedidos];
    const ya = new Set((r.pedidos || []).map((p) => limpiar(p.texto).toLowerCase()));
    const nuevos = [];
    for (const x of lista) {
      const t = limpiar(typeof x === "string" ? x : x && x.texto).slice(0, 200);
      if (!t || ya.has(t.toLowerCase())) continue;
      ya.add(t.toLowerCase());
      nuevos.push({ texto: t, estado: "pendiente", fuente: String(fuente).toLowerCase(), fecha: ahora.slice(0, 10) });
    }
    if (nuevos.length) { reserva.pedidos = [...(r.pedidos || []), ...nuevos]; lineas.push("pedidos: " + nuevos.map((p) => p.texto).join(" · ")); }
  }
  if (cambios && String(cambios.nota || "").trim()) {
    const n = limpiar(cambios.nota).slice(0, 400);
    const sello = `[Claude · ${fuente} · ${ahora.slice(8, 10)}/${ahora.slice(5, 7)}]`;
    if (!String(r.notas || "").includes(n)) { reserva.notas = (String(r.notas || "").trim() + `\n${sello} ${n}`).trim(); lineas.push("nota: " + n); }
  }
  return { reserva, clienteNuevo, clienteCambios, lineas, rechazados, vacio: !lineas.length };
}

/* ── Lo que toca la red ────────────────────────────────────────────────────── */
const AQUI = path.dirname(fileURLToPath(import.meta.url));

async function base() {
  const F = await import(path.join(AQUI, "firestore.mjs"));
  const cfg = F.PROYECTOS.casaverde;
  const sesion = await F.entrar(cfg);
  return { F, cfg, sesion };
}
const hoyISO = () => new Date().toISOString().slice(0, 10);

async function estado() {
  const { F, cfg, sesion } = await base();
  const [rs, cs, gs] = await Promise.all(["reservas", "clientes", "grupos"].map((c) => F.listar(cfg, sesion, c)));
  const cli = Object.fromEntries(cs.map((c) => [c.id, c])), gr = Object.fromEntries(gs.map((g) => [g.id, g]));
  const hoy = hoyISO();
  const vienen = rs.filter((r) => r.estado !== "anulada" && r.checkOut >= hoy).sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  console.log(`\n  ${vienen.length} reservas que vienen\n`);
  for (const r of vienen) {
    const f = faltantes(r, cli[r.clienteId], { grupo: gr[r.grupoId], hoy });
    console.log(`  ${r.checkIn} → ${r.checkOut}  ${r.cabanaId}  ${limpiar(r.clienteNombre)}  [${r.origen}]  ${r.id}`);
    for (const x of f) console.log(`      · ${x.texto}`);
  }
}

function mensajesDeBodega(dir, dias) {
  const d = path.join(dir, "mensajes");
  if (!fs.existsSync(d)) return [];
  const desde = new Date(Date.now() - dias * 86400000).toISOString().slice(0, 10);
  return fs.readdirSync(d).filter((f) => f.endsWith(".json") && f.slice(0, 10) >= desde)
    .flatMap((f) => { try { return JSON.parse(fs.readFileSync(path.join(d, f), "utf8")); } catch { return []; } })
    // Sólo Airbnb (reservas-7, 30-sep-2026): WhatsApp dejó de leerse a pedido
    // de Mauro, y lo que haya quedado de antes en la bodega tampoco se usa.
    .filter((m) => m && m.app === "airbnb");
}

async function vincularCli(dir, dias) {
  const msgs = mensajesDeBodega(dir, dias);
  const porChat = {};
  for (const m of msgs) {
    const k = `${m.app}|${m.chat}`;
    (porChat[k] = porChat[k] || { app: m.app, chat: m.chat, textos: [] }).textos.push(...[m.texto, ...(m.lineas || [])].filter(Boolean));
  }
  const chats = Object.values(porChat);
  if (!chats.length) { console.log("\n  No hay mensajes capturados en esos días. Desde el 6-oct los lee la Pizarra (pizarra-9): si el latido está al día, simplemente no llegó ninguno.\n"); return; }
  const { F, cfg, sesion } = await base();
  const [rs, cs, cabs] = await Promise.all(["reservas", "clientes", "cabanas"].map((c) => F.listar(cfg, sesion, c)));
  for (const c of chats) {
    const v = vincular(c, rs, cs, hoyISO(), cabs);
    console.log(`\n  [${c.app}] ${c.chat}`);
    console.log(v.reserva ? `      → reserva ${v.reserva.id} (${limpiar(v.reserva.clienteNombre)}, ${v.reserva.checkIn}) por ${v.por.join(" y ")}${v.todas.length > 1 ? ` · y ${v.todas.length - 1} más del mismo grupo` : ""}`
                          : v.nueva ? `      ⚠ ${v.motivo}: ${v.nueva.desde} → ${v.nueva.hasta}${v.nueva.cabanaId ? " en " + v.nueva.cabanaId : ""}. En Casa Verde: Reservas → «Airbnb» → «Sincronizar ahora».`
                          : `      → ninguna: ${v.motivo}`);
    if (v.telefono) console.log(`      📞 el chat trae un teléfono y la reserva no tiene: completar con {"contacto":{"telefono":"${v.telefono}","canal":"${c.app}"}}`);
    else if (v.agendado) console.log("      📞 la reserva no tiene teléfono y el chat es de un contacto agendado: recordarle a Mauro que lo guarde en la reserva");
    for (const t of [...new Set(c.textos)].slice(-6)) console.log(`        «${limpiar(t).slice(0, 160)}»`);
  }
  console.log("");
}

/* ── REVISAR (reservas-9) ──────────────────────────────────────────────────
   Lo mismo que hace RCore.sincronizarLimpiezas de Casa Verde, en seco: qué
   habría que escribir para que lo derivado diga lo mismo que la reserva. */
const sumarDiasIso = (iso, n) => { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const nombreCabana = (cabanas, id) => { const n = ((cabanas || []).find((c) => c.id === id) || {}).nombre; return (n && typeof n === "object" ? (n.es ?? n.pt ?? n.en) : n) || id; };

export function revisarDerivados({ reservas = [], disponibilidad = [], actividades = [], cabanas = [] }, hoy) {
  const arreglos = [];
  const disp = Object.fromEntries(disponibilidad.map((d) => [d.id, d]));
  const act = Object.fromEntries(actividades.map((a) => [a.id, a]));
  const porId = Object.fromEntries(reservas.map((r) => [r.id, r]));
  const fechas = (r) => typeof r.checkIn === "string" && typeof r.checkOut === "string";
  for (const r of reservas) {
    if (!fechas(r) || r.checkOut < hoy) continue;
    const quien = `${limpiar(r.clienteNombre)} (${r.checkIn}→${r.checkOut}, ${r.cabanaId})`;
    const d = disp[r.id];
    if (r.estado === "confirmada") {
      // `origen` (18-oct): el calendario que lee Airbnb no le devuelve lo suyo.
      const espejo = { cabanaId: r.cabanaId, desde: r.checkIn, hasta: r.checkOut, origen: r.origen === "airbnb" ? "airbnb" : "directa" };
      if (!d) arreglos.push({ que: "crear", col: "disponibilidad", id: r.id, datos: espejo, por: `${quien}: el sitio público no la muestra ocupada` });
      else if (d.cabanaId !== r.cabanaId || d.desde !== r.checkIn || d.hasta !== r.checkOut)
        arreglos.push({ que: "corregir", col: "disponibilidad", id: r.id, datos: espejo,
          por: `${quien}: el sitio público la muestra ${d.desde}→${d.hasta} en ${d.cabanaId}` });
      else if (d.origen !== espejo.origen)
        arreglos.push({ que: "corregir", col: "disponibilidad", id: r.id, datos: espejo,
          por: `${quien}: el espejo no dice de dónde vino (${espejo.origen}), y el calendario de Airbnb lo necesita` });
      if (r.checkIn >= hoy) {
        const cab = nombreCabana(cabanas, r.cabanaId);
        const debe = { titulo: "Limpieza " + cab + " · entrada " + r.checkIn, cabanaId: r.cabanaId, reservaId: r.id,
          fechaInicio: sumarDiasIso(r.checkIn, -1), fechaVencimiento: r.checkIn };
        const a = act["limp-" + r.id];
        if (!a) arreglos.push({ que: "crear", col: "actividades", id: "limp-" + r.id, datos: debe, por: `${quien}: no tiene limpieza de entrada` });
        else if (!a.hecho && Object.keys(debe).some((k) => a[k] !== debe[k]))
          arreglos.push({ que: "corregir", col: "actividades", id: "limp-" + r.id, datos: debe, por: `${quien}: la limpieza dice «${a.titulo}» (vence ${a.fechaVencimiento})` });
      }
    } else if (d) {
      arreglos.push({ que: "borrar", col: "disponibilidad", id: r.id, por: `${quien}: está «${r.estado}» y el sitio público la muestra ocupada` });
    }
    if (r.estado === "anulada") {
      const a = act["limp-" + r.id];
      if (a && !a.hecho) arreglos.push({ que: "borrar", col: "actividades", id: a.id, por: `${quien}: está anulada y su limpieza sigue pendiente` });
    }
  }
  for (const d of disponibilidad) {
    if (!porId[d.id] && String(d.hasta || "") >= hoy) arreglos.push({ que: "borrar", col: "disponibilidad", id: d.id, por: `el sitio público muestra ocupado ${d.desde}→${d.hasta} en ${d.cabanaId} y no hay reserva` });
  }
  return arreglos;
}

/* Escribe lo que `revisarDerivados` dijo que falta (espejo público y limpieza), con la misma forma que reservas-core.js. */
async function aplicarArreglos(F, cfg, sesion, l, reservas, cabanas) {
  const marca = { $timestamp: new Date().toISOString() };
  for (const x of l) {
    if (x.que === "borrar") await F.borrar(cfg, sesion, x.col, x.id);
    else if (x.col === "disponibilidad") await F.escribir(cfg, sesion, x.col, x.id, { ...x.datos, actualizadoEn: marca });
    else if (x.que === "corregir") await F.fusionar(cfg, sesion, x.col, x.id, { ...x.datos, actualizadoEn: marca });
    else {
      const r = reservas.find((y) => y.id === x.datos.reservaId);
      const t = Number(((cabanas.find((c) => c.id === r.cabanaId) || {}).tarifas || {}).limpieza) || 0;
      await F.escribir(cfg, sesion, x.col, x.id, { ...x.datos, detalle: ("Preparar para " + (r.clienteNombre || "")).trim(), fase: "entrada", monto: t,
        parentId: "proj-limpiezas", tipo: "normal", alcance: "equipo", competencias: [], recurrenciaDias: 0, esCompra: false, proveedor: null,
        hecho: false, estado: "pendiente", sesionActualId: null, ultimoCierreEn: null, orden: 0,
        creadoEn: marca, actualizadoEn: marca, creadoPor: sesion.uid || "agente", creadoNombre: "Claude (agente)" });
    }
  }
}

async function revisarCli(arreglar) {
  const { F, cfg, sesion } = await base();
  const [reservas, disponibilidad, actividades, cabanas, cs, gs] = await Promise.all(
    ["reservas", "disponibilidad", "actividades", "cabanas", "clientes", "grupos"].map((c) => F.listar(cfg, sesion, c)));
  const hoy = hoyISO();
  const l = revisarDerivados({ reservas, disponibilidad, actividades, cabanas }, hoy);
  console.log(`\n  ${reservas.length} reservas · ${disponibilidad.length} en el espejo público · ${actividades.filter((a) => a.id.startsWith("limp-")).length} limpiezas`);
  if (!l.length) console.log("  ✔ lo que depende de cada reserva coincide con ella");
  for (const x of l) console.log(`  ${arreglar ? "✓" : "⚠"} ${x.que} ${x.col}/${x.id} — ${x.por}`);
  if (arreglar) {
    await aplicarArreglos(F, cfg, sesion, l, reservas, cabanas);
    if (l.length) console.log(`\n  ${l.length} arreglados (cada uno con su copia en _historial).`);
  } else if (l.length) console.log(`\n  Con --arreglar se escriben.`);
  // La IDA hacia Airbnb (reservas-10): lo que dejó la última sincronización
  // de Casa Verde en airbnb_estado/. OJO (18-oct): Airbnb CIERRA las fechas que
  // importa pero no siempre las vuelve a publicar en su .ics —las de Dante y
  // otra huésped estaban tachadas en la app y no figuraban—, así que esto es un dato,
  // no una alarma.
  try {
    const ida = await F.listar(cfg, sesion, "airbnb_estado");
    if (!ida.length) console.log("\n  ⚠ Airbnb: todavía no se comprobó si bloquea nuestras reservas directas (tocá «Airbnb» en Reservas para que se compruebe).");
    for (const x of ida) console.log(`  ${(x.faltan || []).length ? "ℹ" : "✔"} Airbnb, ${x.id}: ${x.bloqueadas} de ${x.directas} reservas directas figuran en el .ics de Airbnb` +
      ((x.faltan || []).length ? ` — faltan ${(x.faltan || []).map((f) => f.checkIn + "→" + f.checkOut + (f.noches ? ` (noches ${f.noches.map((n) => n.slice(5)).join(" ")})` : "")).join(", ")}` : "") + (x.bloqueosAirbnb !== undefined ? ` · el .ics de Airbnb trae ${x.bloqueosAirbnb} bloqueos de ${x.eventosAirbnb} eventos` : "") + ` (revisado ${String(x.revisadoEn || "").slice(0, 10)})`);
  } catch (e) { console.log("\n  ⚠ Airbnb: no se pudo leer airbnb_estado (" + e.message + "): faltan publicar las reglas de Casa Verde."); }
  // Y lo que le falta a cada reserva que viene, como en «estado».
  const cli = Object.fromEntries(cs.map((c) => [c.id, c])), gr = Object.fromEntries(gs.map((g) => [g.id, g]));
  const vienen = reservas.filter((r) => r.estado !== "anulada" && r.checkOut >= hoy);
  const conFalta = vienen.map((r) => ({ r, f: faltantes(r, cli[r.clienteId], { grupo: gr[r.grupoId], hoy }) })).filter((x) => x.f.length);
  console.log(`\n  ${vienen.length} reservas que vienen; a ${conFalta.length} les falta algo (lo completa la ronda con lo que digan los mensajes y los mails).\n`);
}

/* ── PROPONER (reservas-8) ────────────────────────────────────────────────── */
export const PROPONIBLES = ["checkIn", "checkOut", "cabanaId", "estado", "adultos", "ninos", "bebes", "mascotas", "llegadaEstimada", "total"];
/* `total` (18-oct, Mauro: «que la ronda proponga el importe del mail») es el
   del ACUERDO (grupos/{grupoId}.total), no de la reserva: lo que GANA Casa
   Verde según el mail de Airbnb («GANAS»). Es plata, así que nunca se escribe
   solo, ni para llenar un cero: siempre se propone y lo confirma una persona. */
const DIA = /^\d{4}-\d{2}-\d{2}$/;

/* El documento de `cambios_reserva/` para una reserva, o por qué no. Sólo lo
   que CAMBIA algo que ya estaba: lo igual se descarta, y llenar un vacío es
   `completar`. El id sale de la reserva y de lo propuesto, así que proponer
   dos veces lo mismo es un solo documento. */
export function planPropuesta(r, cambios, { fuente = "Airbnb", motivo = "", ahora = new Date().toISOString(), otras = [] } = {}) {
  const rechazados = [], propuesta = {};
  for (const [k, v0] of Object.entries(cambios || {})) {
    const v = typeof v0 === "string" ? v0.trim() : v0;
    if (!PROPONIBLES.includes(k)) { rechazados.push(`${k}: no es algo que se proponga (la plata y el acuerdo son de una persona)`); continue; }
    if ((k === "checkIn" || k === "checkOut") && !(typeof v === "string" && DIA.test(v))) { rechazados.push(`${k}: «${v}» no es una fecha AAAA-MM-DD`); continue; }
    if (k === "estado" && v !== "anulada") { rechazados.push(`estado: sólo se propone «anulada» (Airbnb canceló)`); continue; }
    if (["adultos", "ninos", "bebes"].includes(k) && !(Number.isInteger(v) && v >= 0 && v <= 30)) { rechazados.push(`${k}: «${v}» no es una cantidad`); continue; }
    if (k === "llegadaEstimada" && !HORA.test(String(v))) { rechazados.push(`llegadaEstimada: «${v}» no es una hora (HH:MM)`); continue; }
    if (k === "total") {
      const n = Number(v);
      if (!(n > 0 && n < 1e7)) { rechazados.push(`total: «${v}» no es un importe`); continue; }
      if (Number(r.total || 0) === Math.round(n * 100) / 100) continue;
      propuesta.total = { antes: Number(r.total || 0), despues: Math.round(n * 100) / 100 };
      continue;
    }
    if (r[k] === undefined || r[k] === null || r[k] === "") { rechazados.push(`${k}: la reserva no lo tiene: eso es completar, no proponer`); continue; }
    if (String(r[k]) === String(v)) continue;
    propuesta[k] = { antes: r[k], despues: v };
  }
  if (!Object.keys(propuesta).length) return { rechazados, vacio: true };
  const ci = propuesta.checkIn ? propuesta.checkIn.despues : r.checkIn;
  const co = propuesta.checkOut ? propuesta.checkOut.despues : r.checkOut;
  if (!(ci < co)) return { rechazados: [...rechazados, `fechas: la salida (${co}) tiene que ser después de la entrada (${ci})`], vacio: true };
  const cab = propuesta.cabanaId ? propuesta.cabanaId.despues : r.cabanaId;
  const choca = (otras || []).filter((o) => o.id !== r.id && o.cabanaId === cab && o.estado === "confirmada" && o.checkIn < co && o.checkOut > ci).map((o) => o.id);
  const firma = r.id + "|" + Object.keys(propuesta).sort().map((k) => k + "=" + propuesta[k].despues).join("|");
  const id = "rc-" + crypto.createHash("sha256").update(firma).digest("hex").slice(0, 16);
  return {
    id, rechazados, vacio: false, choca,
    doc: { reservaId: r.id, clienteNombre: limpiar(r.clienteNombre), cabanaId: r.cabanaId, checkIn: r.checkIn,
      cambios: propuesta, fuente: String(fuente).slice(0, 200), motivo: String(motivo).slice(0, 500),
      ...(choca.length ? { choca } : {}), estado: "pendiente", creadoEn: { $timestamp: ahora } },
  };
}

async function proponerCli(id, archivo, seco) {
  const { fuente = "Airbnb", motivo = "", ...cambios } = JSON.parse(fs.readFileSync(archivo, "utf8"));
  const { F, cfg, sesion } = await base();
  const r = await F.leerUno(cfg, sesion, "reservas", id);
  if (!r) throw new Error(`no hay una reserva «${id}»`);
  const otras = await F.listar(cfg, sesion, "reservas");
  // El importe vive en el acuerdo.
  const g = r.grupoId ? await F.leerUno(cfg, sesion, "grupos", r.grupoId) : null;
  if ("total" in cambios && !g) throw new Error("esa reserva no tiene acuerdo: el importe no tiene dónde ir");
  const p = planPropuesta({ ...r, id, total: g ? g.total : undefined }, cambios, { fuente, motivo, otras });
  console.log(`\n  ${limpiar(r.clienteNombre)} · ${r.checkIn} · ${r.cabanaId}`);
  for (const [k, v] of Object.entries((p.doc && p.doc.cambios) || {})) console.log(`    ⚠ ${k}: ${v.antes} → ${v.despues}`);
  for (const l of p.rechazados) console.log("    ✗ " + l);
  if (p.choca && p.choca.length) console.log(`    ⚠ se superpone con ${p.choca.join(", ")}`);
  if (p.vacio) { console.log("    (nada que proponer)\n"); return; }
  if (seco) { console.log("\n  --seco: no se escribió nada.\n"); return; }
  const c = await F.crearNuevo(cfg, sesion, "cambios_reserva", p.id, p.doc);
  if (!c.ok) throw new Error(c.motivo);
  console.log(`\n  ${c.nuevo ? "✓ propuesto" : "ya estaba propuesto"}: cambios_reserva/${p.id} — se confirma en Casa Verde → Reservas.\n`);
}

async function propuestasCli() {
  const { F, cfg, sesion } = await base();
  const l = (await F.listar(cfg, sesion, "cambios_reserva")).filter((c) => c.estado === "pendiente");
  if (!l.length) { console.log("\n  Ningún cambio de reserva espera confirmación.\n"); return; }
  for (const c of l) console.log(`  ${c.id} · ${c.clienteNombre} · ` + Object.entries(c.cambios || {}).map(([k, v]) => `${k} ${v.antes}→${v.despues}`).join(", "));
  console.log(`\n  ${l.length} esperan que alguien los confirme en Casa Verde → Reservas.\n`);
}

/* ── AIRBNB, EN CADA CORRIDA (reservas-12, 30-nov-2026) ─────────────────────
   La copia, del lado de la ronda, de `RCore.sincronizarAirbnb` de Casa Verde
   (interno/reservas-core.js): si cambia cómo se lee el .ics o cómo nace una
   reserva de Airbnb allá, cambia acá en la misma tanda. Dos diferencias, a
   propósito: lo que CAMBIA una reserva (fechas, cancelación) acá se PROPONE
   (reservas-8) en vez de aplicarse, y los ids de lo que se crea salen del UID
   del evento, así que correr dos veces no duplica. Y una que NO se crea: si el
   evento se pisa con una reserva confirmada de la misma cabaña que no tiene
   UID (alguien la cargó a mano), se avisa en vez de duplicarla. */
const desplegarIcs = (t) => String(t || "").replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "");
export function leerICS(texto) {
  const eventos = []; let ev = null;
  for (const linea of desplegarIcs(texto).split("\n")) {
    if (linea.startsWith("BEGIN:VEVENT")) { ev = {}; continue; }
    if (linea.startsWith("END:VEVENT")) { if (ev) eventos.push(ev); ev = null; continue; }
    if (!ev) continue;
    const i = linea.indexOf(":"); if (i < 0) continue;
    const clave = linea.slice(0, i).split(";")[0].toUpperCase(), valor = linea.slice(i + 1);
    if (clave === "UID") ev.uid = valor.trim();
    else if (clave === "SUMMARY") ev.summary = valor;
    else if (clave === "DESCRIPTION") ev.description = valor;
    else if (clave === "DTSTART") ev.desde = valor.slice(0, 8).replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3");
    else if (clave === "DTEND") ev.hasta = valor.slice(0, 8).replace(/(\d{4})(\d{2})(\d{2})/, "$1-$2-$3");
  }
  return eventos.filter((e) => e.uid && /^\d{4}-\d{2}-\d{2}$/.test(e.desde || ""));
}
const esBloqueo = (e) => /not available|no disponible|n[ãa]o dispon[íi]vel/i.test(e.summary || "");
const codigoDeEvento = (e) => { const d = String(e.description || ""); return (d.match(/\/details\/\s*([A-Z0-9]{6,14})/) || d.match(/\b(HM[A-Z0-9]{6,12})\b/) || [])[1] || ""; };
export const idDeEvento = (uid) => crypto.createHash("sha256").update(String(uid)).digest("hex").slice(0, 16);

/* Qué hacer con el .ics de UNA cabaña. Puro: lo prueba el banco. */
export function planAirbnb(cabanaId, eventos, reservas, hoy) {
  const desde30 = sumarDiasIso(hoy, -30);
  const plan = { cabanaId, crear: [], fechas: [], anular: [], pisadas: [], ida: null };
  const reservasEv = eventos.filter((e) => !esBloqueo(e) && e.hasta && e.desde >= desde30);
  const vistos = new Set();
  for (const e of reservasEv) {
    vistos.add(e.uid);
    const ex = reservas.find((r) => r.icalUid === e.uid);
    if (!ex) {
      const pisa = reservas.find((r) => r.cabanaId === cabanaId && r.estado === "confirmada" && !r.icalUid && r.checkIn < e.hasta && r.checkOut > e.desde);
      if (pisa) { plan.pisadas.push({ evento: { desde: e.desde, hasta: e.hasta, codigo: codigoDeEvento(e) }, reserva: pisa.id }); continue; }
      plan.crear.push({ uid: e.uid, checkIn: e.desde, checkOut: e.hasta, codigo: codigoDeEvento(e), notas: String(e.description || "").slice(0, 200) });
    } else if (ex.estado === "confirmada" && (ex.checkIn !== e.desde || ex.checkOut !== e.hasta)) {
      plan.fechas.push({ reserva: ex, checkIn: e.desde, checkOut: e.hasta });
    }
  }
  for (const r of reservas) if (r.origen === "airbnb" && r.cabanaId === cabanaId && r.estado === "confirmada" && r.icalUid && !vistos.has(r.icalUid) && r.checkIn >= hoy) plan.anular.push(r);
  // La IDA: cada noche de nuestras reservas DIRECTAS, ¿está cerrada en Airbnb?
  const bloqueadas = new Set();
  for (const b of eventos.filter((e) => esBloqueo(e) && e.hasta)) for (let d = b.desde; d < b.hasta; d = sumarDiasIso(d, 1)) bloqueadas.add(d);
  const directas = reservas.filter((r) => r.cabanaId === cabanaId && r.estado === "confirmada" && r.origen !== "airbnb" && typeof r.checkIn === "string" && typeof r.checkOut === "string" && r.checkOut > hoy);
  const faltan = [];
  for (const r of directas) {
    const sin = [];
    for (let d = r.checkIn < hoy ? hoy : r.checkIn; d < r.checkOut; d = sumarDiasIso(d, 1)) if (!bloqueadas.has(d)) sin.push(d);
    if (sin.length) faltan.push({ id: r.id, checkIn: r.checkIn, checkOut: r.checkOut, noches: sin.slice(0, 31) });
  }
  plan.ida = { directas: directas.length, bloqueadas: directas.length - faltan.length, faltan, eventosAirbnb: eventos.length, bloqueosAirbnb: eventos.filter(esBloqueo).length };
  return plan;
}

/* Las dos piezas de una reserva de Airbnb nueva: su acuerdo (en cero: Airbnb no dice el precio en el calendario) y la reserva. */
export function docsNuevaAirbnb(n, cabanaId, ahora, uidAgente = "agente") {
  const id = "ab-" + idDeEvento(n.uid), gid = "g-ab-" + idDeEvento(n.uid);
  const marca = { $timestamp: ahora };
  const nombre = "Airbnb" + (n.codigo ? " · " + n.codigo : "");
  return {
    id, gid,
    grupo: { total: 0, moneda: "BRL", nota: "Importada de Airbnb por la ronda · falta el precio", clienteId: null, clienteNombre: nombre,
      creadoEn: marca, creadoPor: uidAgente, creadoNombre: "Sync Airbnb (ronda)" },
    reserva: { grupoId: gid, clienteNombre: nombre, clienteId: null, cabanaId, checkIn: n.checkIn, checkOut: n.checkOut,
      horaEntrada: "14:00", horaSalida: "10:00", adultos: 2, ninos: 0, estado: "confirmada", origen: "airbnb", icalUid: n.uid,
      notas: n.notas, historial: [{ fecha: marca, autorUid: uidAgente, autorNombre: "Sync Airbnb (ronda)", cambio: "importada desde Airbnb" }],
      creadoEn: marca, creadoPor: uidAgente, creadoNombre: "Sync Airbnb (ronda)" },
  };
}

const AIRBNB_ICAL = "https://serene-scone-76bd4e.netlify.app/.netlify/functions/airbnb-ical?u=";
async function airbnbCli(seco) {
  const { F, cfg, sesion } = await base();
  const dir = await F.icsAirbnbParaSincronizar(cfg, sesion);
  if (!dir.ok) throw new Error("no se pudieron leer las direcciones de Airbnb: " + dir.motivo);
  const [cabanas, reservas] = await Promise.all(["cabanas", "reservas"].map((c) => F.listar(cfg, sesion, c)));
  const hoy = hoyISO(), ahora = new Date().toISOString();
  const activas = cabanas.filter((c) => c.activa !== false).sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
  const total = { creadas: 0, propuestas: 0, errores: 0 };
  const creadas = [];
  console.log("");
  for (const c of activas) {
    const nombre = nombreCabana(cabanas, c.id);
    const u = dir.ics[c.id];
    if (!u) { console.log(`  ✖ ${c.id} ${nombre}: sin dirección de Airbnb (se carga en Reservas → Airbnb)`); continue; }
    let eventos;
    try {
      const r = await fetch(AIRBNB_ICAL + encodeURIComponent(u));
      const d = await r.json().catch(() => null);
      if (!d || d.ok !== true) throw new Error((d && d.motivo) || `el servidor contestó ${r.status}`);
      eventos = leerICS(d.ics);
    } catch (e) { total.errores++; console.log(`  ⚠ ${c.id} ${nombre}: no se pudo leer el calendario de Airbnb (${e.message})`); continue; }
    const p = planAirbnb(c.id, eventos, reservas, hoy);
    console.log(`  ${c.id} ${nombre}: ${eventos.length} eventos en Airbnb · ${p.crear.length} nuevas · ${p.fechas.length} con otras fechas · ${p.anular.length} ya no están`);
    for (const n of p.crear) {
      const x = docsNuevaAirbnb(n, c.id, ahora, sesion.uid);
      console.log(`     ＋ ${n.checkIn} → ${n.checkOut}  ${n.codigo || "(sin código)"}  ${seco ? "(seco)" : ""}`);
      if (seco) continue;
      const g = await F.crearNuevo(cfg, sesion, "grupos", x.gid, x.grupo); if (!g.ok) throw new Error(g.motivo);
      const r = await F.crearNuevo(cfg, sesion, "reservas", x.id, x.reserva); if (!r.ok) throw new Error(r.motivo);
      if (r.nuevo) { total.creadas++; creadas.push({ id: x.id, ...x.reserva }); }
    }
    for (const s of p.pisadas) console.log(`     ⚠ ${s.evento.desde} → ${s.evento.hasta} ${s.evento.codigo}: se pisa con la reserva ${s.reserva} (cargada a mano, sin UID de Airbnb). No se crea: mirala en Reservas.`);
    const propuestas = [
      ...p.fechas.map((f) => ({ r: f.reserva, cambios: { checkIn: f.checkIn, checkOut: f.checkOut }, motivo: `Airbnb muestra la reserva ${f.checkIn} → ${f.checkOut}` })),
      ...p.anular.map((r) => ({ r, cambios: { estado: "anulada" }, motivo: "la reserva ya no figura en el calendario de Airbnb: probablemente se canceló" })),
    ];
    for (const q of propuestas) {
      const pl = planPropuesta(q.r, q.cambios, { fuente: "calendario de Airbnb (ronda)", motivo: q.motivo, ahora, otras: reservas });
      if (pl.vacio) continue;
      console.log(`     ⚠ propuesta: ${limpiar(q.r.clienteNombre)} · ` + Object.entries(pl.doc.cambios).map(([k, v]) => `${k} ${v.antes}→${v.despues}`).join(", ") + (seco ? " (seco)" : ""));
      if (seco) continue;
      const cr = await F.crearNuevo(cfg, sesion, "cambios_reserva", pl.id, pl.doc);
      if (!cr.ok) throw new Error(cr.motivo);
      if (cr.nuevo) total.propuestas++;
    }
    const ida = p.ida;
    console.log(`     ida: ${ida.bloqueadas} de ${ida.directas} reservas directas cerradas en Airbnb` + (ida.faltan.length ? ` — faltan ${ida.faltan.map((f) => f.checkIn + "→" + f.checkOut).join(", ")}` : ""));
    if (!seco) await F.escribir(cfg, sesion, "airbnb_estado", c.id, { ...ida, revisadoEn: { $timestamp: ahora }, revisadoPor: "Claude (ronda)" });
  }
  // Lo que depende de las nuevas: el espejo público y la limpieza de entrada, como en `revisar --arreglar`.
  if (creadas.length) {
    const [disponibilidad, actividades] = await Promise.all(["disponibilidad", "actividades"].map((c) => F.listar(cfg, sesion, c)));
    const ids = new Set(creadas.map((r) => r.id));
    const l = revisarDerivados({ reservas: creadas, disponibilidad, actividades, cabanas }, hoy).filter((x) => ids.has(x.id) || ids.has(String(x.id).replace(/^limp-/, "")));
    await aplicarArreglos(F, cfg, sesion, l, creadas, cabanas);
    console.log(`\n  espejo público y limpiezas: ${l.length} escritos`);
  }
  console.log(`\n  ${seco ? "--seco: no se escribió nada." : `${total.creadas} reservas nuevas de Airbnb · ${total.propuestas} propuestas nuevas para confirmar en Reservas`}${total.errores ? ` · ${total.errores} calendarios sin leer` : ""}\n`);
  if (total.errores) process.exitCode = 2;
}

async function completarCli(id, archivo, seco) {
  const pedido = JSON.parse(fs.readFileSync(archivo, "utf8"));
  const { fuente = "mensaje", ...cambios } = pedido;
  const { F, cfg, sesion } = await base();
  const r = await F.leerUno(cfg, sesion, "reservas", id);
  if (!r) throw new Error(`no hay una reserva «${id}»`);
  const cliente = r.clienteId ? await F.leerUno(cfg, sesion, "clientes", r.clienteId) : null;
  const ahora = new Date().toISOString();
  const plan = planCompletar(r, cliente, cambios, { fuente, ahora });
  console.log(`\n  ${limpiar(r.clienteNombre)} · ${r.checkIn} · ${r.cabanaId}`);
  for (const l of plan.lineas) console.log("    ✓ " + l);
  for (const l of plan.rechazados) console.log("    ✗ " + l);
  if (plan.vacio) { console.log("    (nada que completar)\n"); return; }
  if (seco) { console.log("\n  --seco: no se escribió nada.\n"); return; }

  const marca = { $timestamp: ahora };
  const quien = { autorNombre: "Claude (agente)", autorUid: sesion.uid || "agente" };
  let clienteId = r.clienteId;
  if (plan.clienteNuevo) {
    clienteId = "cl" + Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
    await F.escribir(cfg, sesion, "clientes", clienteId, { ...plan.clienteNuevo, creadoEn: marca, actualizadoEn: marca,
      creadoPor: quien.autorUid, creadoNombre: quien.autorNombre });
    // El acuerdo (grupo) también lleva el cliente: la pantalla de reservas lo
    // toma de ahí para las estadías de varias cabañas.
    if (r.grupoId) {
      const g = await F.leerUno(cfg, sesion, "grupos", r.grupoId);
      // El acuerdo lleva el mismo título que la reserva: si lo tenía igual,
      // cambia con ella.
      const cambioG = {};
      if (g && !g.clienteId) cambioG.clienteId = clienteId;
      if (g && plan.reserva.clienteNombre && g.clienteNombre === r.clienteNombre) cambioG.clienteNombre = plan.reserva.clienteNombre;
      if (Object.keys(cambioG).length) await F.fusionar(cfg, sesion, "grupos", r.grupoId, { ...cambioG, actualizadoEn: marca });
    }
  } else if (plan.clienteCambios) {
    await F.fusionar(cfg, sesion, "clientes", clienteId, { ...plan.clienteCambios, actualizadoEn: marca });
  }
  // El renglón del historial de la reserva se AGREGA crudo: las fechas de los
  // anteriores siguen siendo fechas.
  const crudo = await F.leerCrudo(cfg, sesion, "reservas", id);
  const anteriores = (crudo.historial && crudo.historial.arrayValue && crudo.historial.arrayValue.values) || [];
  const renglon = F.aFirestore({ ...quien, fecha: marca, cambio: `desde ${fuente}: ${plan.lineas.join(" · ")}`.slice(0, 500) });
  await F.fusionar(cfg, sesion, "reservas", id, { ...plan.reserva, ...(plan.clienteNuevo ? { clienteId } : {}),
    historial: { $crudo: { arrayValue: { values: [...anteriores, renglon] } } }, actualizadoEn: marca });
  console.log(`\n  Escrito. Se deshace con: node herramientas/firestore.mjs casaverde historial 5  →  deshacer <id>\n`);
}

/* Con `--enviar --a <nombre>` (avisos-1, 30-sep-2026) el aviso sale directo
   por el CallMeBot de quien recibe, con los límites de herramientas/avisos.mjs
   y protocolos/PROTOCOLO-AVISOS.md. Si no puede salir —no lo encendió, llegó
   al tope, CallMeBot lo rechazó— queda como borrador, igual que antes: una
   llegada no se queda sin aviso porque falló el camino corto. */
export const textoParaEnviar = (texto) => String(texto).replace(/^🏡 Casa Verde · l/, "L");

async function llegadasCli(dias, dir, enviarA) {
  const { F, cfg, sesion } = await base();
  const [rs, cs, cabs] = await Promise.all(["reservas", "clientes", "cabanas"].map((c) => F.listar(cfg, sesion, c)));
  const hoy = hoyISO();
  const lista = llegadasPorAvisar(rs, hoy, dias);
  if (!lista.length) { console.log(`\n  No hay llegadas sin avisar en los próximos ${dias} días.\n`); return; }
  const avisos = lista.map((g) => ({ rs: g, texto: avisoDeLlegada(g, { cabanas: cabs, clientes: cs, hoy }) }));
  for (const a of avisos) console.log("\n" + a.texto.split("\n").map((l) => "  " + l).join("\n"));
  if (!dir) { console.log("\n  (sin --bodega: no se dejó nada ni se marcó nada)\n"); return; }
  if (enviarA === true) throw new Error("--enviar necesita --a <nombre>: a quién le llega el aviso");
  const archivo = path.join(dir, "borradores.json");
  let bs = [];
  try { bs = JSON.parse(fs.readFileSync(archivo, "utf8")); } catch { bs = []; }
  if (!Array.isArray(bs)) bs = [];
  let enviados = 0, borradores = 0;
  for (const a of avisos) {
    let r = null;
    if (enviarA) {
      const { avisar } = await import("./avisos.mjs");
      r = await avisar({ base: "casaverde", a: enviarA, tema: "llegada", texto: textoParaEnviar(a.texto),
                         bodega: dir, conexion: { F, cfg, sesion } });
      console.log(`  ${r.ok ? "✓ mandado a" : "✖ no salió para"} ${r.a || enviarA}${r.ok ? "" : ": " + r.detalle}`);
    }
    const marca = { ...(a.rs[0].bienvenida || {}), avisadaEn: hoy };
    if (r && r.ok) { enviados++; marca.avisadaA = r.a; marca.avisadaPor = "whatsapp"; }
    else {
      // Hasta que haya camino directo al WhatsApp de quien recibe, el aviso va
      // como borrador a la pantalla del teléfono de Mauro, que lo reenvía.
      const idB = "llegada-" + a.rs[0].id;
      if (!bs.some((b) => b && b.id === idB)) { borradores++; bs.push({ id: idB, para: `${(r && r.a) || "Florencia"} (aviso de llegada)`, canal: "whatsapp",
        contexto: "Reenviáselo: el enlace abre la ficha de llegada con su cuenta." + (r ? ` (No salió solo: ${r.detalle})` : ""),
        texto: a.texto, numero: "", creado: hoy }); }
    }
    for (const x of a.rs) await F.fusionar(cfg, sesion, "reservas", x.id, { bienvenida: { ...(x.bienvenida || {}), ...marca } });
  }
  fs.writeFileSync(archivo, JSON.stringify(bs, null, 2) + "\n");
  console.log(`\n  ${avisos.length} llegada(s) marcadas como avisadas: ${enviados} por WhatsApp, ${borradores} como borrador en ${archivo}.`
    + `\n  Falta commit y push de la bodega.\n`);
}

/* Las capturas que todavía no se leyeron, del registro de la bodega. */
export function capturasSinLeer(dir) {
  const raiz = path.join(dir, "capturas");
  if (!fs.existsSync(raiz)) return [];
  let leidas = [];
  try { leidas = JSON.parse(fs.readFileSync(path.join(raiz, "leidas.json"), "utf8")); } catch { leidas = []; }
  const ya = new Set(leidas);
  return fs.readdirSync(raiz, { recursive: true }).map(String)
    .filter((f) => /\.(jpe?g|png|webp)$/i.test(f) && !ya.has(f)).sort().map((f) => path.join(raiz, f));
}
function marcarLeida(dir, archivo) {
  const raiz = path.join(dir, "capturas");
  const reg = path.join(raiz, "leidas.json");
  let leidas = [];
  try { leidas = JSON.parse(fs.readFileSync(reg, "utf8")); } catch { leidas = []; }
  const rel = path.relative(raiz, path.resolve(archivo));
  if (rel.startsWith("..")) throw new Error("esa captura no está en la bodega");
  if (!leidas.includes(rel)) leidas.push(rel);
  fs.writeFileSync(reg, JSON.stringify(leidas, null, 1));
  console.log(`  anotada como leída: ${rel}  (falta commit y push de la bodega)`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [cmd, ...args] = process.argv.slice(2);
  const opt = (n, def) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : def; };
  const run = cmd === "estado" ? estado()
    : cmd === "vincular" ? vincularCli(opt("--bodega", path.join(AQUI, "..", "..", "bodega")), Number(opt("--dias", 2)))
    : cmd === "completar" && args[0] && args[1] ? completarCli(args[0], args[1], args.includes("--seco"))
    : cmd === "proponer" && args[0] && args[1] ? proponerCli(args[0], args[1], args.includes("--seco"))
    : cmd === "propuestas" ? propuestasCli()
    : cmd === "revisar" ? revisarCli(args.includes("--arreglar"))
    : cmd === "airbnb" ? airbnbCli(args.includes("--seco"))
    : cmd === "llegadas" ? llegadasCli(Number(opt("--dias", DIAS_ANTES)), opt("--bodega"),
        args.includes("--enviar") ? (opt("--a") || true) : null)
    : cmd === "capturas" ? (async () => {
        const dir = opt("--bodega", path.join(AQUI, "..", "..", "bodega"));
        if (opt("--leida")) return marcarLeida(dir, opt("--leida"));
        const l = capturasSinLeer(dir);
        console.log(l.length ? `\n  ${l.length} captura(s) de Airbnb sin leer:\n` + l.map((f) => "    " + f).join("\n") + "\n" : "\n  No hay capturas de Airbnb sin leer.\n");
      })()
    : Promise.reject(new Error("uso: estado | airbnb [--seco] | vincular --bodega <dir> [--dias N] | completar <reservaId> <archivo.json> [--seco] | proponer <reservaId> <archivo.json> [--seco] | propuestas | llegadas [--dias N] [--bodega <dir>] [--enviar --a <nombre>] | capturas --bodega <dir> [--leida <archivo>]"));
  run.catch((e) => { console.error("\n✖ " + e.message + "\n"); process.exit(1); });
}
