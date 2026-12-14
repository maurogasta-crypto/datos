// pruebas/herramientas/radar.mjs — Banco de herramientas/radar.mjs (el radar semanal de espacios para familias).
//   node pruebas/herramientas/radar.mjs
// Sin red: se prueban las funciones puras que deciden qué se anota. Lo que no se afloja es lo que el radar NO hace:
// no repite, no anota fuera del radio, no copia un teléfono ni un mail, no inventa coordenadas, no pasa de 8 por corrida.
import assert from "node:assert/strict";
import fs from "node:fs";
import { validar, planear, repetido, paraDe, idDe, toca, km, urlClave, slug, llevaContacto, GRUPO, ORIGEN, RADIO_KM, MAXIMO_POR_CORRIDA, MUNICIPIOS } from "../../herramientas/radar.mjs";

let pasadas = 0, fallidas = 0;
const prueba = (n, f) => { try { f(); pasadas++; console.log("  ✓ " + n); } catch (e) { fallidas++; console.log("  ✗ " + n + "\n      " + e.message); } };
const H = (extra = {}) => ({ titulo: "Ecovila de ejemplo", lugar: "Antônio Carlos, SC", municipio: "Antônio Carlos",
  detalle: "Aldea agroecológica que recibe familias con niños en vivencias de fin de semana.",
  texto: "Qué es: una aldea de ejemplo. Qué hacen: huerta y bioconstrucción. Cómo se participa: vivencias abiertas con reserva previa.",
  enlaces: [{ t: "Sitio", url: "https://ejemplo.org/ecovila" }], ...extra });
const PARA = ["u1", "u2"];
const EXIST = [{ id: "x-viejo", clase: "deseo", datos: { titulo: "Instituto Çarakura", para: PARA, grupo: "otro", orden: 1, enlaces: [{ url: "https://www.carakura.org/" }] } }];

prueba("la distancia es en línea recta y Canasvieiras queda en cero", () => {
  assert.ok(km(ORIGEN, ORIGEN) < 0.01);
  const armacao = km(ORIGEN, { lat: -27.75, lng: -48.5 });
  assert.ok(armacao > 33 && armacao < 42, "Armação ≈ 38 km: " + armacao);
  assert.equal(RADIO_KM, 50);
});
prueba("todos los municipios de la lista caen dentro del radio (si no, la lista miente)", () => {
  for (const [n, p] of Object.entries(MUNICIPIOS)) assert.ok(km(ORIGEN, p) <= RADIO_KM, `${n}: ${Math.round(km(ORIGEN, p))} km`);
});
prueba("un hallazgo por municipio conocido entra SIN coordenadas y lo dice", () => {
  const r = validar(H(), { para: PARA, orden: 2 });
  assert.ok(r.ok, r.motivo);
  assert.equal(r.doc.datos.coords, undefined);
  assert.match(r.doc.datos.distancia, /centro del municipio/);
  assert.equal(r.doc.datos.grupo, GRUPO); assert.equal(r.doc.estado, "pendiente"); assert.equal(r.doc.clase, "deseo");
  assert.deepEqual(r.doc.datos.para, PARA); assert.equal(r.doc.fuente, "claude");
});
prueba("con coordenadas exactas se guardan y la distancia no dice «centro del municipio»", () => {
  const r = validar(H({ municipio: undefined, coords: { lat: -27.45, lng: -48.47 }, titulo: "Chácara cerca" }), { para: PARA });
  assert.ok(r.ok, r.motivo); assert.deepEqual(r.doc.datos.coords, { lat: -27.45, lng: -48.47 });
  assert.doesNotMatch(r.doc.datos.distancia, /municipio/);
});
prueba("fuera del radio, no entra (Rancho Queimado, Lages, Joinville)", () => {
  for (const coords of [{ lat: -27.67, lng: -49.02 }, { lat: -27.81, lng: -50.33 }, { lat: -26.30, lng: -48.85 }]) {
    const r = validar(H({ municipio: undefined, coords }), { para: PARA });
    assert.equal(r.ok, false); assert.match(r.motivo, /fuera del radio/);
  }
});
prueba("sin saber dónde queda no entra, y un municipio que no está en la lista tampoco se adivina", () => {
  assert.match(validar(H({ municipio: undefined }), {}).motivo, /no se sabe dónde queda/);
  assert.match(validar(H({ municipio: "Atlantis" }), {}).motivo, /no se sabe dónde queda/);
  assert.match(validar(H({ municipio: "Florianópolis" }), {}).motivo, /no se sabe dónde queda/, "Florianópolis es larga: pide coordenadas");
});
prueba("sin fuente https no entra (un http o un texto suelto no es fuente)", () => {
  assert.match(validar(H({ enlaces: [] }), {}).motivo, /fuente/);
  assert.match(validar(H({ enlaces: [{ t: "x", url: "http://ejemplo.org" }] }), {}).motivo, /fuente/);
  assert.match(validar(H({ enlaces: [{ t: "x", url: "javascript:alert(1)" }] }), {}).motivo, /fuente/);
});
prueba("un teléfono o un mail en el texto lo frenan: se anotan lugares, no personas", () => {
  assert.ok(llevaContacto("escribí a hola@ejemplo.org") && llevaContacto("llamá al +55 48 99999-1234") && llevaContacto("(48) 3334-9067"));
  assert.ok(!llevaContacto("desde 2016, grupos de 10 familias, 4768 Rodovia"));
  assert.match(validar(H({ texto: H().texto + " Contacto: hola@ejemplo.org" }), {}).motivo, /teléfono o un mail/);
  assert.match(validar(H({ detalle: "Llamá al +55 48 99999-1234 para visitar el lugar." }), {}).motivo, /teléfono o un mail/);
});
prueba("faltan título, lugar, detalle o texto: no entra", () => {
  assert.match(validar(H({ titulo: "" }), {}).motivo, /título/);
  assert.match(validar(H({ lugar: "" }), {}).motivo, /lugar/);
  assert.match(validar(H({ detalle: "corto" }), {}).motivo, /detalle/);
  assert.match(validar(H({ texto: "corto" }), {}).motivo, /texto/);
});
prueba("los topes de la pantalla se respetan (título 120, detalle 400, texto 2000, enlaces 8, imágenes 6)", () => {
  const r = validar(H({ titulo: "T".repeat(300), detalle: "d".repeat(900), texto: "t".repeat(5000),
    enlaces: Array.from({ length: 12 }, (_, i) => ({ t: "e".repeat(200), url: "https://ejemplo.org/" + i })),
    imagenes: Array.from({ length: 9 }, (_, i) => "https://ejemplo.org/i" + i + ".jpg") }), { para: PARA });
  assert.ok(r.ok); const d = r.doc.datos;
  assert.equal(d.titulo.length, 120); assert.equal(d.detalle.length, 400); assert.equal(d.texto.length, 2000);
  assert.equal(d.enlaces.length, 8); assert.equal(d.enlaces[0].t.length, 80); assert.equal(d.imagenes.length, 6);
});
prueba("las imágenes que no son https se descartan y un tipoLugar raro no pasa", () => {
  const d = validar(H({ imagenes: ["http://ejemplo.org/a.jpg", "https://ejemplo.org/b.jpg"], tipoLugar: "casa" }), {}).doc.datos;
  assert.deepEqual(d.imagenes, ["https://ejemplo.org/b.jpg"]); assert.equal(d.tipoLugar, undefined);
  assert.equal(validar(H({ tipoLugar: "escuela" }), {}).doc.datos.tipoLugar, "escuela");
});
prueba("no repite: por id, por título (con otros acentos) o por enlace (con o sin www, barra y consulta)", () => {
  assert.match(repetido(H({ titulo: "Instituto Carakura" }), EXIST), /ya está como/);
  assert.match(repetido(H({ titulo: "Otro nombre", enlaces: [{ url: "https://carakura.org?utm=1" }] }), EXIST), /su enlace ya está/);
  assert.match(repetido(H({ titulo: "Otro nombre", enlaces: [{ url: "https://WWW.carakura.org/#x" }] }), EXIST), /su enlace ya está/);
  assert.match(repetido(H({ titulo: "Ecovila de ejemplo" }), [{ id: idDe("Ecovila de ejemplo"), clase: "deseo", datos: {} }]), /ya existe/);
  assert.equal(repetido(H(), EXIST), null);
  assert.equal(urlClave("https://www.Ejemplo.org/a/?x=1#y"), "ejemplo.org/a");
});
prueba("sólo mira las propuestas «deseo» (una de plata con el mismo título no cuenta)", () => {
  assert.equal(repetido(H({ titulo: "Instituto Çarakura" }), [{ id: "g1", clase: "gasto", datos: { titulo: "Instituto Çarakura" } }]), null);
});
prueba("el id es estable, sin acentos y con el prefijo del radar", () => {
  assert.equal(idDe("Céu do Patriarca — Vargem Grande"), "x-radar-ceu-do-patriarca-vargem-grande");
  assert.equal(idDe("¿¿??"), "x-radar-lugar");
  assert.equal(slug("Ñandú"), "nandu");
});
prueba("«para» sale de la lista más repetida de las fichas ya hechas (y vacío si no hay)", () => {
  const ex = [{ clase: "deseo", datos: { para: ["a", "b"] } }, { clase: "deseo", datos: { para: ["b", "a"] } }, { clase: "deseo", datos: { para: ["z"] } }, { clase: "gasto", datos: { para: ["q"] } }];
  assert.deepEqual(paraDe(ex), ["a", "b"]); assert.deepEqual(paraDe([]), []);
});
prueba("un lote: entran los buenos con su orden, los repetidos dentro del lote cuentan y se explica cada rechazo", () => {
  const lote = [H({ titulo: "Uno" , enlaces: [{ url: "https://a.org/uno" }] }), H({ titulo: "Uno otra vez", enlaces: [{ url: "https://a.org/uno" }] }),
    H({ titulo: "Dos", enlaces: [{ url: "https://a.org/dos" }], municipio: "Tijucas" }),
    H({ titulo: "Lejos", municipio: undefined, coords: { lat: -27.67, lng: -49.02 } }), H({ titulo: "Sin fuente", enlaces: [] })];
  const r = planear(lote, EXIST);
  assert.deepEqual(r.entran.map((e) => e.id), ["x-radar-uno", "x-radar-dos"]);
  assert.deepEqual(r.entran.map((e) => e.doc.datos.orden), [1, 2]);
  assert.deepEqual(r.entran[0].doc.datos.para, PARA);
  assert.equal(r.repetidos.length, 1); assert.equal(r.rechazados.length, 2);
});
prueba("el orden sigue al de las fichas del radar que ya existen", () => {
  const ex = [...EXIST, { id: "x-radar-a", clase: "deseo", datos: { titulo: "A", grupo: GRUPO, orden: 5, enlaces: [] } }];
  assert.equal(planear([H()], ex).entran[0].doc.datos.orden, 6);
});
prueba("como mucho 8 por corrida: el resto queda para la próxima, dicho", () => {
  const lote = Array.from({ length: 12 }, (_, i) => H({ titulo: "Lugar " + i, enlaces: [{ url: "https://a.org/" + i }] }));
  const r = planear(lote, EXIST);
  assert.equal(r.entran.length, MAXIMO_POR_CORRIDA); assert.equal(r.sobran.length, 4); assert.equal(MAXIMO_POR_CORRIDA, 8);
});
prueba("lo que no es una lista no rompe nada", () => {
  for (const x of [null, undefined, {}, "x", 7]) { const r = planear(x, EXIST); assert.equal(r.entran.length, 0); }
  assert.equal(planear([null, 3, "x"], EXIST).entran.length, 0);
});
prueba("una vez por semana: sin marca toca; a los 6 días no; a los 7 sí (con una hora de margen)", () => {
  const ahora = new Date("2026-12-21T09:00:00Z");
  assert.equal(toca(null, ahora), true); assert.equal(toca({}, ahora), true); assert.equal(toca({ ultimaISO: "basura" }, ahora), true);
  assert.equal(toca({ ultimaISO: "2026-12-15T09:00:00Z" }, ahora), false);
  assert.equal(toca({ ultimaISO: "2026-12-14T09:30:00Z" }, ahora), true, "7 días menos media hora: la ronda de hoy se corrió un poco antes");
  assert.equal(toca({ ultimaISO: "2026-12-14T08:00:00Z" }, ahora), true);
});
prueba("la herramienta sólo CREA propuestas: no borra, no cambia estado y no toca otra colección que `propuestas` y `familia/radar-familias`", () => {
  const src = fs.readFileSync(new URL("../../herramientas/radar.mjs", import.meta.url), "utf8");
  assert.ok(!/FS\.borrar|FS\.fusionar|FS\.copiar/.test(src));
  const escrituras = [...src.matchAll(/FS\.escribir\(([^)]*)\)/g)].map((m) => m[1]);
  assert.equal(escrituras.length, 2);
  assert.ok(escrituras.some((e) => /"propuestas"/.test(e)) && escrituras.some((e) => /DOC_MARCA/.test(e)));
  assert.ok(!/estado: "aprobada"|decididoPor/.test(src));
});
prueba("sin --aplicar no escribe (la escritura está detrás de la bandera)", () => {
  const src = fs.readFileSync(new URL("../../herramientas/radar.mjs", import.meta.url), "utf8");
  assert.match(src, /if \(!aplicar\) console\.log\("  \(nada escrito: falta --aplicar\)"\);\s*\n\s*else \{/);
});
prueba("la forma de la ficha es la que acepta `deseoDePropuesta` de Timón (si está al lado)", () => {
  const p = new URL("../../../tiempos/nucleo.js", import.meta.url);
  if (!fs.existsSync(p)) return;
  const n = fs.readFileSync(p, "utf8");
  for (const campo of ["titulo", "lugar", "distancia", "detalle", "texto", "enlaces", "imagenes", "paraQuien", "grupo", "grupoNombre", "grupoIntro", "orden", "tipoLugar", "coords", "requisitos"])
    assert.ok(n.includes(campo), "nucleo.js no conoce «" + campo + "»");
  assert.ok(/esGrupoValido = \(g\) => typeof g === "string" && \/\^\[a-z0-9-\]\{3,60\}\$\//.test(n));
  assert.match(GRUPO, /^[a-z0-9-]{3,60}$/);
  const d = validar(H(), { para: PARA }).doc.datos;
  assert.ok(d.titulo.length <= 120 && d.detalle.length <= 400 && d.texto.length <= 2000);
});

console.log(`\n${pasadas} pasadas, ${fallidas} fallidas`);
process.exit(fallidas ? 1 : 0);
