// ─────────────────────────────────────────────────────────────────────────────
// pruebas/herramientas/reservas.mjs — Banco del completado de reservas.
//
//   node pruebas/herramientas/reservas.mjs
//
// Sin red. Lo que importa probar acá no es que complete, es que NO complete
// lo que no le toca: un mensaje de un huésped que pide cambiar las fechas,
// anular o bajar el precio tiene que rebotar, con el motivo dicho.
// ─────────────────────────────────────────────────────────────────────────────

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { revisarDerivados, planPropuesta, PROPONIBLES, limpiar, digitos, telefonoEn, mismoTelefono, paisDeTelefono, codigoAirbnb, nombreDeAirbnb,
         faltantes, vincular, planCompletar, PERMITIDOS, DE_MAURO, fechasEn, cabanaDeAnuncio, esConfirmacion, ultimos4, capturasSinLeer,
         llegadasPorAvisar, avisoDeLlegada, cuandoLlega, pasajerosSimultaneos, leerICS, planAirbnb, docsNuevaAirbnb, idDeEvento } from "../../herramientas/reservas.mjs";

let pasadas = 0, fallidas = 0;
const prueba = (n, f) => { try { f(); pasadas++; console.log("  ✓ " + n); }
  catch (e) { fallidas++; console.log("  ✗ " + n + "\n      " + e.message); } };
const titulo = (t) => console.log("\n" + t);

// Datos con la forma de la base real (las marcas invisibles incluidas).
const AIRBNB = { id: "a1", origen: "airbnb", estado: "confirmada", cabanaId: "c2", checkIn: "2027-01-03", checkOut: "2027-01-12",
  clienteId: null, clienteNombre: "Airbnb · HMPRUEBA02 Amalia Ejemplo", notas: "‪+54 342 999-0000‬", adultos: 5, ninos: 0, horaEntrada: "14:00" };
const DIRECTA = { id: "d1", origen: "directa", estado: "confirmada", cabanaId: "c3", checkIn: "2026-12-20", checkOut: "2026-12-28",
  clienteId: "cD", clienteNombre: "Dante Ezequiel Prueba", notas: "Hay 2 niños en esta reserva", adultos: 4, ninos: 0, horaEntrada: "14:00" };
const CLI_D = { id: "cD", nombre: "Dante Ezequiel Prueba", telefono: "+54 9 3547 99-1234", pais: "Argentina" };

titulo("Los teléfonos y los códigos");
prueba("las marcas invisibles de Airbnb/WhatsApp no rompen nada", () => {
  assert.equal(limpiar("‪+54 342‬"), "+54 342");
  assert.equal(digitos("⁦+55 (32) 99999-4723⁩"), "553299999472" + "3");
});
prueba("un teléfono se encuentra dentro de un texto, y un número corto no es un teléfono", () => {
  assert.equal(telefonoEn("llamame al ‪+54 351 999-8459‬ gracias"), "+54 351 999-8459");
  assert.equal(telefonoEn("somos 4 adultos y 2 niños"), "");
  assert.equal(telefonoEn("099 123 456"), "099 123 456");
});
prueba("el mismo teléfono con y sin el 9 o el código de país es el mismo", () => {
  assert.ok(mismoTelefono("+54 9 342 999-0000", "3429990000"));
  assert.ok(!mismoTelefono("+54 342 999-0000", "+54 342 516-9999"));
  assert.ok(!mismoTelefono("1234", "1234"));
});
prueba("el país sale del prefijo, y sin + no se adivina", () => {
  assert.equal(paisDeTelefono("+598 99 123 456"), "Uruguay");
  assert.equal(paisDeTelefono("+54 342 999-0000"), "Argentina");
  assert.equal(paisDeTelefono("+55 32 99999-4723"), "Brasil");
  assert.equal(paisDeTelefono("342 516 5677"), "");
});
prueba("el código de Airbnb y el nombre que dejó el sincronizador", () => {
  assert.equal(codigoAirbnb("tu reserva HMPRUEBA02 está confirmada"), "HMPRUEBA02");
  assert.equal(nombreDeAirbnb("Airbnb · HMPRUEBA02 Amalia Ejemplo"), "Amalia Ejemplo");
  assert.equal(nombreDeAirbnb("Airbnb · HMPRUEBA03"), "");
});

titulo("Lo que le falta a una reserva");
prueba("una de Airbnb recién importada: sin cliente, nombre dudoso, teléfono sólo en las notas", () => {
  const f = faltantes(AIRBNB, null, { hoy: "2026-12-20" }).map((x) => x.campo);
  assert.deepEqual(f.slice(0, 3), ["cliente", "nombre", "telefono"]);
  assert.ok(f.includes("llegada"));
});
prueba("las notas dicen «2 niños» y la reserva 0: se avisa con los dos números", () => {
  const f = faltantes(DIRECTA, CLI_D, { hoy: "2026-12-01" });
  assert.ok(f.some((x) => x.campo === "ninos" && /2 niños/.test(x.texto) && /dice 0/.test(x.texto)));
});
prueba("la hora de llegada se pide sólo cuando faltan tres semanas o menos", () => {
  assert.ok(!faltantes(DIRECTA, CLI_D, { hoy: "2026-10-01" }).some((x) => x.campo === "llegada"));
  assert.ok(faltantes(DIRECTA, CLI_D, { hoy: "2026-12-05" }).some((x) => x.campo === "llegada"));
  assert.ok(!faltantes({ ...DIRECTA, horaEntrada: "18:00" }, CLI_D, { hoy: "2026-12-05" }).some((x) => x.campo === "llegada"));
});
prueba("un nombre con «?» es dudoso aunque tenga cliente", () => {
  assert.ok(faltantes({ ...DIRECTA, clienteNombre: "Alberto? Uruguay" }, { nombre: "Alberto? Uruguay", telefono: "1" }, {}).some((x) => x.campo === "nombre"));
});
prueba("un acuerdo en cero avisa que falta el precio", () => {
  assert.ok(faltantes(DIRECTA, CLI_D, { grupo: { total: 0 } }).some((x) => x.campo === "precio"));
});

titulo("A qué reserva se refiere un chat");
const RS = [AIRBNB, DIRECTA, { ...DIRECTA, id: "d2", cabanaId: "c2" }, { ...AIRBNB, id: "vieja", checkOut: "2026-01-01" }];
prueba("por el teléfono del título del chat (WhatsApp sin agendar)", () => {
  const v = vincular({ chat: "+54 9 342 999-0000", textos: ["hola, llegamos a las 19"] }, RS, [CLI_D], "2026-12-01");
  assert.equal(v.reserva.id, "a1"); assert.ok(v.por.includes("teléfono"));
});
prueba("por el nombre (una notificación de Airbnb con el nombre del huésped)", () => {
  const v = vincular({ chat: "Amalia", textos: ["¿hay toallas?"] }, RS, [CLI_D], "2026-12-01");
  assert.equal(v.reserva.id, "a1");
});
prueba("las dos cabañas del mismo cliente son UNA estadía, no un empate", () => {
  const v = vincular({ chat: "Dante Prueba", textos: [] }, RS, [CLI_D], "2026-12-01");
  assert.equal(v.reserva.clienteId, "cD"); assert.equal(v.todas.length, 2);
});
prueba("un chat que no se parece a nada no se vincula, y lo dice", () => {
  const v = vincular({ chat: "Mamá", textos: ["¿venís el domingo?"] }, RS, [CLI_D], "2026-12-01");
  assert.equal(v.reserva, null); assert.ok(v.motivo);
});
prueba("una reserva que ya terminó hace días no se toma, y una anulada tampoco", () => {
  const v = vincular({ chat: "Amalia", textos: [] }, [{ ...AIRBNB, checkOut: "2026-11-01" }, { ...AIRBNB, id: "x", estado: "anulada" }], [], "2026-12-01");
  assert.equal(v.reserva, null);
});

titulo("Los avisos de Airbnb: fechas y alojamiento, no teléfono (el caso del 29-sep)");
const CABS = [{ id: "c1", nombre: { es: "Cabaña con vista al bosque" } }, { id: "c2", nombre: { es: "Loft con terraza", pt: "Loft com terraço" } },
              { id: "c3", nombre: { es: "Departamento para familias" } }];
prueba("las fechas, en los tres formatos que manda Airbnb", () => {
  assert.deepEqual(fechasEn("para el periodo del 20 de noviembre de 2026 al 22 de noviembre de 2026 (2 noches)", "2026-09-29"), { desde: "2026-11-20", hasta: "2026-11-22" });
  assert.deepEqual(fechasEn("20–22 nov • Loft en Canasvieiras", "2026-09-29"), { desde: "2026-11-20", hasta: "2026-11-22" });
  assert.deepEqual(fechasEn("el día 20–22 nov 2026", "2026-09-29"), { desde: "2026-11-20", hasta: "2026-11-22" });
  assert.deepEqual(fechasEn("30 dic – 3 ene", "2026-09-29"), { desde: "2026-12-30", hasta: "2027-01-03" });
  assert.equal(fechasEn("Nueva consulta", "2026-09-29"), null);
});
prueba("sin año, el próximo en que caen: en noviembre, «5–8 feb» es el año que viene", () => {
  assert.deepEqual(fechasEn("5–8 feb", "2026-11-10"), { desde: "2027-02-05", hasta: "2027-02-08" });
});
prueba("el anuncio de Airbnb se reconoce por una palabra del nombre de la cabaña", () => {
  assert.equal(cabanaDeAnuncio("Loft en Canasvieiras cerquita de la playa", CABS), "c2");
  assert.equal(cabanaDeAnuncio("Casa linda en la playa", CABS), null);
});
prueba("una consulta o una solicitud no son una reserva; «ha reservado» sí", () => {
  assert.ok(esConfirmacion("Nadia Ejemplo ha reservado «Loft…»"));
  assert.ok(!esConfirmacion("A Nadia Ejemplo le gustaría reservar tu espacio"));
  assert.ok(!esConfirmacion("Nueva consulta para una reserva"));
});
prueba("una reserva confirmada que Casa Verde no tiene se avisa como NUEVA, con fechas y cabaña", () => {
  const v = vincular({ chat: "Nueva reserva confirmada", textos: ["Nadia Ejemplo ha reservado «Loft en Canasvieiras cerquita de la playa» para el periodo del 20 de noviembre de 2026 al 22 de noviembre de 2026 (2 noches)."] },
    RS, [CLI_D], "2026-09-29", CABS);
  assert.equal(v.reserva, null);
  assert.deepEqual(v.nueva, { desde: "2026-11-20", hasta: "2026-11-22", cabanaId: "c2" });
});
prueba("y cuando ya entró, el mismo aviso se vincula por fechas y alojamiento", () => {
  const NAT = { id: "n1", origen: "airbnb", estado: "confirmada", cabanaId: "c2", checkIn: "2026-11-20", checkOut: "2026-11-22", clienteId: null, clienteNombre: "Airbnb · HMABCDEF12" };
  const v = vincular({ chat: "20–22 nov • Loft en Canasvieiras cerquita de la playa: Nadia Ejemplo", textos: ["¿A qué hora es el check-in?"] }, [...RS, NAT], [CLI_D], "2026-09-29", CABS);
  assert.equal(v.reserva.id, "n1"); assert.ok(v.por.includes("fechas y alojamiento"));
  // La misma fecha en OTRA cabaña no es ésta.
  assert.equal(vincular({ chat: "20–22 nov • Loft", textos: [] }, [{ ...NAT, cabanaId: "c1" }], [], "2026-09-29", CABS).reserva, null);
});

titulo("Lo que trae el importador de Airbnb (el caso de Nadia Ejemplo)");
const NATI = { id: "n1", origen: "airbnb", estado: "confirmada", cabanaId: "c2", checkIn: "2026-11-20", checkOut: "2026-11-22",
  clienteId: null, clienteNombre: "Airbnb · HMPRUEBA01", adultos: 2, ninos: 0, horaEntrada: "14:00",
  notas: "Reservation URL: https://www.airbnb.com/hosting/reservations/details/HMPRUEBA01\\nPhone Number (Last 4 Digits): 2041",
  historial: [{ autorNombre: "Sync Airbnb", cambio: "importada desde Airbnb" }] };
prueba("los últimos 4 dígitos del teléfono salen de las notas del calendario", () => {
  assert.equal(ultimos4(NATI.notas), "2041");
  assert.equal(ultimos4("sin nada"), "");
});
prueba("los 2 adultos del importador se marcan como no confirmados; si alguien los tocó, no", () => {
  assert.ok(faltantes(NATI, null, {}).some((x) => x.campo === "personas"));
  assert.ok(!faltantes({ ...NATI, historial: [...NATI.historial, { autorNombre: "Florencia", cambio: "adultos 2 → 2" }] }, null, {}).some((x) => x.campo === "personas"));
  assert.ok(!faltantes({ ...NATI, adultos: 4 }, null, {}).some((x) => x.campo === "personas"));
});
prueba("al darle cliente a una de Airbnb, el título suma el nombre y CONSERVA el código", () => {
  const p = planCompletar(NATI, null, { cliente: { nombre: "Nadia Ejemplo" } });
  assert.equal(p.reserva.clienteNombre, "Airbnb · HMPRUEBA01 Nadia Ejemplo");
  // Si ya tiene nombre, no se toca.
  assert.equal(planCompletar({ ...NATI, clienteNombre: "Airbnb · HMPRUEBA01 Nati" }, null, { cliente: { nombre: "Nadia Ejemplo" } }).reserva.clienteNombre, undefined);
});
prueba("un teléfono que termina en esos 4 dígitos apunta a esa reserva", () => {
  const v = vincular({ chat: "+55 48 99999-2041", textos: ["oi, chegamos às 16h"] }, [NATI], [], "2026-10-01", []);
  assert.equal(v.reserva.id, "n1"); assert.ok(v.por.includes("últimos 4 del teléfono"));
});

titulo("Las capturas de Airbnb");
prueba("se listan las que no se leyeron; lo anotado en leidas.json no vuelve", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "cap-"));
  fs.mkdirSync(path.join(d, "capturas", "2026-09-29"), { recursive: true });
  fs.writeFileSync(path.join(d, "capturas", "2026-09-29", "a_com.airbnb.android.jpg"), "x");
  fs.writeFileSync(path.join(d, "capturas", "2026-09-29", "b_com.airbnb.android.jpg"), "x");
  fs.writeFileSync(path.join(d, "capturas", "leidas.json"), JSON.stringify([path.join("2026-09-29", "a_com.airbnb.android.jpg")]));
  assert.deepEqual(capturasSinLeer(d).map((f) => path.basename(f)), ["b_com.airbnb.android.jpg"]);
  assert.deepEqual(capturasSinLeer(path.join(d, "no-existe")), []);
});

titulo("Completar: lo que sí y lo que NO");
prueba("de un mensaje de Airbnb: crea el cliente con el país del prefijo, y la llegada", () => {
  const p = planCompletar(AIRBNB, null, { cliente: { nombre: "Amalia Ejemplo", telefono: "‪+54 342 999-0000‬" }, llegada: "19:30" }, { fuente: "Airbnb", ahora: "2026-12-20T10:00:00Z" });
  assert.equal(p.clienteNuevo.nombre, "Amalia Ejemplo");
  assert.equal(p.clienteNuevo.telefono, "+54 342 999-0000");
  assert.equal(p.clienteNuevo.pais, "Argentina");
  assert.equal(p.clienteNuevo.llegoPor, "airbnb");
  assert.equal(p.reserva.llegadaEstimada, "19:30");
  assert.equal(p.reserva.horaEntrada, undefined, "la hora de entrada es la de la casa, no la del huésped");
  assert.deepEqual(p.rechazados, []);
});
prueba("«cambiame al martes», «anulá» y «haceme precio» REBOTAN, con el motivo", () => {
  const p = planCompletar(AIRBNB, null, { checkIn: "2027-01-05", estado: "anulada", precio: 100, cabanaId: "c1" });
  assert.equal(p.rechazados.length, 4);
  assert.ok(p.rechazados.every((r) => /las decide una persona/.test(r)));
  assert.equal(p.vacio, true);
  assert.deepEqual(Object.keys(p.reserva), []);
});
prueba("un campo inventado tampoco pasa", () => {
  const p = planCompletar(DIRECTA, CLI_D, { descuento: 10 });
  assert.ok(/no es un campo/.test(p.rechazados[0]));
});
prueba("lo que escribió una persona en el cliente no se pisa; lo vacío o dudoso sí se completa", () => {
  const p = planCompletar(DIRECTA, CLI_D, { cliente: { nombre: "Dante P.", email: "d@x.com", telefono: "3547991234" } });
  assert.deepEqual(p.clienteCambios, { email: "d@x.com" });
  assert.ok(p.rechazados.some((r) => /cliente\.nombre: ya dice/.test(r)));
  assert.ok(!p.rechazados.some((r) => /telefono/.test(r)), "el mismo teléfono escrito distinto no es un conflicto");
  const q = planCompletar(DIRECTA, { nombre: "Alberto? Uruguay" }, { cliente: { nombre: "Alberto Ejemplo" } });
  assert.deepEqual(q.clienteCambios, { nombre: "Alberto Ejemplo" });
});
prueba("niños y adultos: enteros razonables; una hora tiene que ser una hora", () => {
  const p = planCompletar(DIRECTA, CLI_D, { ninos: 2, adultos: 0, llegada: "a la tarde" });
  assert.equal(p.reserva.ninos, 2);
  assert.ok(p.rechazados.some((r) => /adultos/.test(r)));
  assert.ok(p.rechazados.some((r) => /llegada/.test(r)));
  assert.equal(planCompletar(DIRECTA, CLI_D, { ninos: "dos" }).rechazados.length, 1);
});
prueba("la nota se AGREGA con sello, y la misma nota dos veces no se repite", () => {
  const p = planCompletar(DIRECTA, CLI_D, { nota: "llevan una perrita" }, { fuente: "WhatsApp", ahora: "2026-12-10T10:00:00Z" });
  assert.ok(p.reserva.notas.startsWith("Hay 2 niños en esta reserva\n[Claude · WhatsApp · 10/12] llevan una perrita"));
  assert.equal(planCompletar({ ...DIRECTA, notas: p.reserva.notas }, CLI_D, { nota: "llevan una perrita" }).vacio, true);
});
prueba("lo que ya estaba igual no cuenta como cambio", () => {
  assert.equal(planCompletar({ ...DIRECTA, llegadaEstimada: "14:00" }, CLI_D, { adultos: 4, ninos: 0, llegada: "14:00" }).vacio, true);
});
prueba("la lista de lo permitido y lo de Mauro no se pisan", () => {
  for (const k of PERMITIDOS) assert.ok(!(k in DE_MAURO), k);
  for (const k of ["checkIn", "checkOut", "cabanaId", "estado", "precio"]) assert.ok(k in DE_MAURO, k);
});

titulo("Lo que sabemos del huésped (reservas-4)");
prueba("bebés, mascota, llegada y pedidos se completan", () => {
  const p = planCompletar(DIRECTA, CLI_D, { bebes: 1, mascotas: "1 perrita", llegada: "21:00", pedidos: ["cuna", "  cuna "] },
    { fuente: "WhatsApp", ahora: "2026-12-10T10:00:00Z" });
  assert.equal(p.reserva.bebes, 1);
  assert.equal(p.reserva.mascotas, "1 perrita");
  assert.equal(p.reserva.llegadaEstimada, "21:00");
  assert.deepEqual(p.reserva.pedidos, [{ texto: "cuna", estado: "pendiente", fuente: "whatsapp", fecha: "2026-12-10" }]);
  assert.deepEqual(p.rechazados, []);
});
prueba("un pedido que ya está no se repite, y los anteriores se conservan con su estado", () => {
  const r = { ...DIRECTA, pedidos: [{ texto: "Cuna", estado: "resuelto", fuente: "panel", fecha: "2026-12-01" }] };
  assert.equal(planCompletar(r, CLI_D, { pedidos: ["cuna"] }).vacio, true);
  const p = planCompletar(r, CLI_D, { pedidos: "toallas extra" });
  assert.equal(p.reserva.pedidos.length, 2);
  assert.equal(p.reserva.pedidos[0].estado, "resuelto");
});
prueba("la mascota que escribió una persona no se pisa; la llegada nueva del huésped sí", () => {
  const r = { ...DIRECTA, mascotas: "un gato", llegadaEstimada: "18:00" };
  const p = planCompletar(r, CLI_D, { mascotas: "dos perros", llegada: "20:00" });
  assert.ok(p.rechazados.some((x) => /mascotas/.test(x)));
  assert.equal(p.reserva.llegadaEstimada, "20:00");
});
prueba("cantidades y horas raras rebotan", () => {
  const p = planCompletar(DIRECTA, CLI_D, { bebes: -1, llegada: "25:00", contacto: { canal: "telegram", idioma: "klingon", telefono: "123" } });
  assert.equal(p.vacio, true);
  for (const k of ["bebes", "llegada", "contacto.canal", "contacto.idioma", "contacto.telefono"]) assert.ok(p.rechazados.some((x) => x.startsWith(k)), k);
});
prueba("el teléfono del chat va al contacto de la reserva Y a la ficha del cliente que no lo tiene", () => {
  const cli = { id: "cN", nombre: "Nadia Ejemplo" };
  const r = { ...AIRBNB, clienteId: "cN", clienteNombre: "Airbnb · HMPRUEBA01 Nadia Ejemplo" };
  const p = planCompletar(r, cli, { contacto: { telefono: "+55 48 99912-3456", canal: "whatsapp", idioma: "pt" } });
  assert.equal(p.reserva.contacto.telefono, "+55 48 99912-3456");
  assert.equal(p.reserva.contacto.canal, "whatsapp");
  assert.equal(p.reserva.contacto.idioma, "pt");
  assert.equal(p.clienteCambios.telefono, "+55 48 99912-3456");
  assert.equal(p.clienteCambios.pais, "Brasil");
});
prueba("un teléfono de contacto distinto al que ya está no se pisa; el mismo escrito distinto no es conflicto", () => {
  const r = { ...DIRECTA, contacto: { telefono: "+54 9 3547 99-1234", canal: "whatsapp", idioma: "" } };
  assert.ok(planCompletar(r, CLI_D, { contacto: { telefono: "+54 11 5555-0000" } }).rechazados.some((x) => /contacto.telefono/.test(x)));
  const p = planCompletar(r, CLI_D, { contacto: { telefono: "3547991234", idioma: "es" } });
  assert.deepEqual(p.rechazados, []);
  assert.deepEqual(p.reserva.contacto, { telefono: "+54 9 3547 99-1234", canal: "whatsapp", idioma: "es" });
});
prueba("sin teléfono en ningún lado, faltantes pide pedírselo; con el de contacto, no falta", () => {
  const r = { ...AIRBNB, notas: "sin nada" };
  const f = faltantes(r, null, {}).find((x) => x.campo === "telefono");
  assert.ok(f && f.pedir);
  assert.ok(!faltantes({ ...r, contacto: { telefono: "+55 48 99912-3456" } }, null, {}).some((x) => x.campo === "telefono"));
});
prueba("un bebé en las notas se cuenta como bebé, no como niño", () => {
  const r = { ...DIRECTA, notas: "vienen con 1 bebé", ninos: 0 };
  const f = faltantes(r, CLI_D, {}).map((x) => x.campo);
  assert.ok(f.includes("bebes")); assert.ok(!f.includes("ninos"));
  assert.ok(!faltantes({ ...r, bebes: 1 }, CLI_D, {}).some((x) => x.campo === "bebes"));
});
prueba("la llegada ya sabida (en llegadaEstimada) no se vuelve a pedir", () => {
  assert.ok(!faltantes({ ...DIRECTA, llegadaEstimada: "20:00" }, CLI_D, { hoy: "2026-12-05" }).some((x) => x.campo === "llegada"));
});
prueba("vincular devuelve el teléfono del chat sólo si la reserva no lo tiene; si el chat es agendado, lo dice", () => {
  const r = { ...AIRBNB, id: "n1", clienteNombre: "Airbnb · HMPRUEBA01 Nadia Ejemplo", notas: "Phone Number (Last 4 Digits): 3456", checkIn: "2026-11-20", checkOut: "2026-11-22" };
  const v = vincular({ app: "whatsapp", chat: "+55 48 99912-3456", textos: ["Oi, sou a Nadia Ejemplo"] }, [r], [], "2026-10-01");
  assert.equal(v.reserva.id, "n1");
  assert.equal(v.telefono, "+55 48 99912-3456");
  const v2 = vincular({ app: "whatsapp", chat: "Nadia Ejemplo Airbnb", textos: ["Oi"] }, [r], [], "2026-10-01");
  assert.equal(v2.reserva.id, "n1"); assert.equal(v2.telefono, ""); assert.equal(v2.agendado, true);
  const v3 = vincular({ app: "whatsapp", chat: "+55 48 99912-3456", textos: [] }, [{ ...r, contacto: { telefono: "+55 48 99912-3456" } }], [], "2026-10-01");
  assert.equal(v3.telefono, "");
});

titulo("Las llegadas: el aviso para quien recibe (reservas-5)");
const LL = (o) => ({ id: "x", estado: "confirmada", cabanaId: "c2", checkIn: "2026-10-02", checkOut: "2026-10-04", adultos: 2, ninos: 0, horaEntrada: "14:00", ...o });
prueba("entran las confirmadas de los próximos 3 días que no se avisaron; un acuerdo es UNA llegada", () => {
  const rs = [LL({ id: "a" }), LL({ id: "b", estado: "presupuesto" }), LL({ id: "c", checkIn: "2026-10-05" }),
    LL({ id: "d", bienvenida: { avisadaEn: "2026-09-28" } }), LL({ id: "e", bienvenida: { enviadaEn: "2026-09-28" } }),
    LL({ id: "f", checkIn: "2026-09-28" }), LL({ id: "g1", grupoId: "G", cabanaId: "c1" }), LL({ id: "g2", grupoId: "G", cabanaId: "c3" }),
    LL({ id: "h1", grupoId: "H" }), LL({ id: "h2", grupoId: "H", bienvenida: { avisadaEn: "2026-09-29" } })];
  const l = llegadasPorAvisar(rs, "2026-09-29");
  assert.deepEqual(l.map((g) => g.map((r) => r.id)), [["g1", "g2"], ["a"]]);   // por fecha y cabaña
});
prueba("el aviso lleva nombre, cuándo, cabañas, gente, lo que falta y el enlace — y NO el teléfono", () => {
  const r = LL({ id: "r1", clienteNombre: "Airbnb · HMPRUEBA01 Nadia Ejemplo", clienteId: null, notas: "+55 48 99912-3456", bebes: 1, mascotas: "perro",
    pedidos: [{ texto: "cuna", estado: "pendiente" }, { texto: "x", estado: "resuelto" }] });
  const t = avisoDeLlegada([r], { cabanas: [{ id: "c2", nombre: { es: "Loft con terraza" } }], hoy: "2026-10-01" });
  assert.ok(t.includes("llega Nadia Ejemplo mañana"), t);
  assert.ok(t.includes("Loft con terraza · 2 noches · 2 adultos + 1 bebé + mascota · 1 pedido"), t);
  assert.ok(t.includes("a qué hora llegan"), t);
  assert.ok(t.endsWith("https://casaverdecanas.com.br/interno/llegada.html?r=r1"), t);
  assert.ok(!/\d{4}/.test(t.replace(/https:\S+/, "")), "ningún número largo fuera del enlace");
});
prueba("con teléfono y llegada sabidos, el aviso no pide nada", () => {
  const t = avisoDeLlegada([LL({ clienteId: "cD", clienteNombre: "Dante", llegadaEstimada: "20:00" })], { clientes: [CLI_D], hoy: "2026-09-25" });
  assert.ok(!t.includes("Falta"), t);
  assert.ok(t.includes("llega Dante Ezequiel Prueba el vie 02/10"), t);
});
prueba("cuándo: hoy, mañana, o el día con fecha", () => {
  assert.equal(cuandoLlega("2026-10-02", "2026-10-02"), "hoy");
  assert.equal(cuandoLlega("2026-10-03", "2026-10-02"), "mañana");
  assert.equal(cuandoLlega("2026-10-04", "2026-10-02"), "el dom 04/10");
});

prueba("proponer: un cambio de fechas se propone, con el choque a la vista y un id estable", () => {
  const r = { id: "R1", clienteNombre: "Airbnb · HM2 Nadia Ejemplo", cabanaId: "c2", checkIn: "2026-11-20", checkOut: "2026-11-22", estado: "confirmada", adultos: 2 };
  const otras = [r, { id: "X", cabanaId: "c2", estado: "confirmada", checkIn: "2026-11-28", checkOut: "2026-11-30" },
    { id: "Y", cabanaId: "c2", estado: "anulada", checkIn: "2026-11-27", checkOut: "2026-11-29" }];
  const p = planPropuesta(r, { checkIn: "2026-11-27", checkOut: "2026-11-29", adultos: 2 }, { fuente: "mail", otras, ahora: "2026-10-18T00:00:00Z" });
  assert.equal(p.vacio, false);
  assert.deepEqual(Object.keys(p.doc.cambios).sort(), ["checkIn", "checkOut"]); // lo igual no se propone
  assert.deepEqual(p.doc.cambios.checkIn, { antes: "2026-11-20", despues: "2026-11-27" });
  assert.deepEqual(p.choca, ["X"]);                                              // la anulada no choca
  assert.equal(p.doc.estado, "pendiente");
  assert.equal(planPropuesta(r, { checkOut: "2026-11-29", checkIn: "2026-11-27" }, { otras }).id, p.id); // el mismo pedido, el mismo documento
});

prueba("proponer: la plata no, llenar un vacío no, fechas al revés no, y anular sí", () => {
  const r = { id: "R1", cabanaId: "c2", checkIn: "2026-11-20", checkOut: "2026-11-22", estado: "confirmada", adultos: 2 };
  const a = planPropuesta(r, { precio: 900, mascotas: "1 perro", checkOut: "2026-11-19", estado: "confirmada" });
  assert.equal(a.vacio, true);
  assert.equal(a.rechazados.length, 4);
  assert.ok(a.rechazados.some((x) => x.startsWith("precio:")));
  assert.ok(a.rechazados.some((x) => x.includes("completar")));
  const b = planPropuesta(r, { estado: "anulada" });
  assert.deepEqual(b.doc.cambios.estado, { antes: "confirmada", despues: "anulada" });
  assert.ok(PROPONIBLES.every((k) => !["precio", "monto", "grupoId"].includes(k)));
  assert.equal(planPropuesta(r, { adultos: 2 }).vacio, true);
});

prueba("revisar: la disponibilidad y la limpieza tienen que decir lo mismo que la reserva", () => {
  const hoy = "2026-10-18";
  const reservas = [
    { id: "N", clienteNombre: "Nadia Ejemplo", cabanaId: "c2", checkIn: "2026-11-27", checkOut: "2026-11-29", estado: "confirmada" },
    { id: "A", clienteNombre: "Anulada", cabanaId: "c1", checkIn: "2026-12-01", checkOut: "2026-12-03", estado: "anulada" },
    { id: "V", clienteNombre: "Vieja", cabanaId: "c1", checkIn: "2026-09-01", checkOut: "2026-09-03", estado: "confirmada" },
    { id: "B", clienteNombre: "Bien", cabanaId: "c3", checkIn: "2026-12-10", checkOut: "2026-12-12", estado: "confirmada" },
  ];
  const disponibilidad = [{ id: "N", cabanaId: "c2", desde: "2026-11-20", hasta: "2026-11-22" }, { id: "A", cabanaId: "c1", desde: "2026-12-01", hasta: "2026-12-03" },
    { id: "B", cabanaId: "c3", desde: "2026-12-10", hasta: "2026-12-12", origen: "directa" }, { id: "X", cabanaId: "c1", desde: "2026-12-20", hasta: "2026-12-22" }];
  const actividades = [{ id: "limp-N", titulo: "Limpieza Loft · entrada 2026-11-20", cabanaId: "c2", reservaId: "N", fechaInicio: "2026-11-19", fechaVencimiento: "2026-11-20" },
    { id: "limp-A", hecho: false }, { id: "limp-B", titulo: "Limpieza Casa · entrada 2026-12-10", cabanaId: "c3", reservaId: "B", fechaInicio: "2026-12-09", fechaVencimiento: "2026-12-10" }];
  const cabanas = [{ id: "c2", nombre: { es: "Loft" } }, { id: "c3", nombre: "Casa" }];
  const l = revisarDerivados({ reservas, disponibilidad, actividades, cabanas }, hoy);
  const k = l.map((x) => `${x.que} ${x.col}/${x.id}`).sort();
  assert.deepEqual(k, ["borrar actividades/limp-A", "borrar disponibilidad/A", "borrar disponibilidad/X", "corregir actividades/limp-N", "corregir disponibilidad/N"]);
  const lim = l.find((x) => x.id === "limp-N").datos;
  assert.equal(lim.titulo, "Limpieza Loft · entrada 2026-11-27");
  assert.equal(lim.fechaInicio, "2026-11-26");
  // Una limpieza ya hecha no se toca.
  assert.equal(revisarDerivados({ reservas, disponibilidad, actividades: [{ ...actividades[0], hecho: true }], cabanas }, hoy).some((x) => x.id === "limp-N"), false);
});

prueba("proponer el importe del mail: va al acuerdo, se propone aunque esté en cero, y un importe raro no", () => {
  const r = { id: "R1", cabanaId: "c2", checkIn: "2026-11-27", checkOut: "2026-11-29", estado: "confirmada", total: 0 };
  const p = planPropuesta(r, { total: "637.94" });
  assert.deepEqual(p.doc.cambios.total, { antes: 0, despues: 637.94 });
  assert.equal(planPropuesta({ ...r, total: 637.94 }, { total: 637.94 }).vacio, true);
  assert.equal(planPropuesta(r, { total: -5 }).vacio, true);
  assert.equal(planPropuesta(r, { total: "mucho" }).vacio, true);
});

prueba("revisar: el espejo dice de dónde vino la reserva, para que Airbnb no reciba lo suyo", () => {
  const r = { id: "A1", clienteNombre: "X", cabanaId: "c2", checkIn: "2026-12-01", checkOut: "2026-12-03", estado: "confirmada", origen: "airbnb" };
  const l = revisarDerivados({ reservas: [r], disponibilidad: [{ id: "A1", cabanaId: "c2", desde: "2026-12-01", hasta: "2026-12-03" }],
    actividades: [{ id: "limp-A1", titulo: "Limpieza c2 · entrada 2026-12-01", cabanaId: "c2", reservaId: "A1", fechaInicio: "2026-11-30", fechaVencimiento: "2026-12-01" }] }, "2026-10-18");
  assert.deepEqual(l.map((x) => x.datos && x.datos.origen), ["airbnb"]);
});

prueba("los huéspedes de un acuerdo son el máximo a la vez, no la suma (Dante: 8 + 2, no 14 + 4)", () => {
  const rs = [{ checkIn: "2026-12-20", checkOut: "2026-12-28", adultos: 4 },
    { checkIn: "2026-12-20", checkOut: "2026-12-28", adultos: 4, ninos: 2 },
    { checkIn: "2026-12-28", checkOut: "2026-12-30", adultos: 6, ninos: 2 }];
  assert.deepEqual(pasajerosSimultaneos(rs), { adultos: 8, ninos: 2, bebes: 0 });
  assert.deepEqual(pasajerosSimultaneos([{ checkIn: "2027-01-03", checkOut: "2027-01-09", adultos: 5 },
    { checkIn: "2027-01-09", checkOut: "2027-01-12", adultos: 6, estado: "anulada" }]), { adultos: 5, ninos: 0, bebes: 0 });
  assert.match(avisoDeLlegada(rs, { hoy: "2026-12-19" }), /8 adultos \+ 2 niños/);
});


titulo("Airbnb en cada corrida (reservas-12): la copia de «Sincronizar ahora»");
const ICS = ["BEGIN:VCALENDAR", "BEGIN:VEVENT", "DTEND;VALUE=DATE:20270103", "DTSTART;VALUE=DATE:20261231", "UID:1418fb94e984-aaa@airbnb.com",
  "DESCRIPTION:Reservation URL: https://www.airbnb.com/hosting/reservations/details/HM5H4E4R28\\nPhone Number (Last 4 Digits): 1234", " 5", "SUMMARY:Reserved",
  "END:VEVENT", "BEGIN:VEVENT", "DTEND;VALUE=DATE:20271201", "DTSTART;VALUE=DATE:20270228", "UID:bloq-1@airbnb.com", "SUMMARY:Airbnb (Not available)", "END:VEVENT",
  "END:VCALENDAR"].join("\r\n");
prueba("lee el .ics de Airbnb: fechas, UID, código y líneas plegadas", () => {
  const ev = leerICS(ICS);
  assert.equal(ev.length, 2);
  assert.deepEqual([ev[0].desde, ev[0].hasta, ev[0].uid], ["2026-12-31", "2027-01-03", "1418fb94e984-aaa@airbnb.com"]);
  assert.match(ev[0].description, /Digits\): 12345$/, "la línea plegada se despliega");
});
prueba("una reserva de Airbnb que Casa Verde no tiene se CREA; el bloqueo no es una reserva", () => {
  const p = planAirbnb("c4", leerICS(ICS), [], "2026-11-30");
  assert.equal(p.crear.length, 1); assert.equal(p.crear[0].codigo, "HM5H4E4R28");
  assert.deepEqual([p.crear[0].checkIn, p.crear[0].checkOut], ["2026-12-31", "2027-01-03"]);
  assert.equal(p.ida.bloqueosAirbnb, 1);
});
prueba("la que ya está (por UID) no se vuelve a crear; si Airbnb movió las fechas, se PROPONE (no se aplica)", () => {
  const ya = { id: "x", cabanaId: "c4", estado: "confirmada", origen: "airbnb", icalUid: "1418fb94e984-aaa@airbnb.com", checkIn: "2026-12-31", checkOut: "2027-01-03" };
  assert.equal(planAirbnb("c4", leerICS(ICS), [ya], "2026-11-30").crear.length, 0);
  const movida = { ...ya, checkOut: "2027-01-02" };
  const p = planAirbnb("c4", leerICS(ICS), [movida], "2026-11-30");
  assert.equal(p.crear.length, 0); assert.equal(p.fechas.length, 1); assert.equal(p.fechas[0].checkOut, "2027-01-03");
});
prueba("la que desapareció de Airbnb se propone anular (sólo si es futura, de Airbnb y confirmada)", () => {
  const vieja = { id: "v", cabanaId: "c4", estado: "confirmada", origen: "airbnb", icalUid: "otra@airbnb.com", checkIn: "2027-02-01", checkOut: "2027-02-05" };
  const pasada = { ...vieja, id: "p", icalUid: "pasada@airbnb.com", checkIn: "2026-11-01", checkOut: "2026-11-05" };
  const directa = { ...vieja, id: "d", origen: "directa", icalUid: undefined };
  const p = planAirbnb("c4", leerICS(ICS), [vieja, pasada, directa], "2026-11-30");
  assert.deepEqual(p.anular.map((r) => r.id), ["v"]);
});
prueba("si se pisa con una reserva cargada a mano (sin UID), NO se duplica: se avisa", () => {
  const mano = { id: "m", cabanaId: "c4", estado: "confirmada", origen: "airbnb", checkIn: "2026-12-30", checkOut: "2027-01-03" };
  const p = planAirbnb("c4", leerICS(ICS), [mano], "2026-11-30");
  assert.equal(p.crear.length, 0); assert.deepEqual(p.pisadas.map((x) => x.reserva), ["m"]);
});
prueba("la IDA: qué noches de las reservas DIRECTAS están cerradas en Airbnb", () => {
  const d1 = { id: "d1", cabanaId: "c4", estado: "confirmada", origen: "directa", checkIn: "2027-03-01", checkOut: "2027-03-04" };
  const d2 = { id: "d2", cabanaId: "c4", estado: "confirmada", origen: "directa", checkIn: "2027-02-20", checkOut: "2027-02-22" };
  const p = planAirbnb("c4", leerICS(ICS), [d1, d2], "2026-11-30");
  assert.equal(p.ida.directas, 2); assert.equal(p.ida.bloqueadas, 1);
  assert.deepEqual(p.ida.faltan.map((f) => [f.id, f.noches.length]), [["d2", 2]]);
});
prueba("lo que se crea tiene la forma de reservas-core.js, ids que salen del UID (correr dos veces no duplica) y el acuerdo en cero", () => {
  const n = planAirbnb("c4", leerICS(ICS), [], "2026-11-30").crear[0];
  const x = docsNuevaAirbnb(n, "c4", "2026-11-30T12:00:00Z", "uid-ag");
  assert.equal(x.id, "ab-" + idDeEvento(n.uid)); assert.equal(docsNuevaAirbnb(n, "c4", "otra", "u").id, x.id);
  assert.equal(x.reserva.grupoId, x.gid); assert.equal(x.grupo.total, 0);
  assert.equal(x.reserva.origen, "airbnb"); assert.equal(x.reserva.icalUid, n.uid); assert.equal(x.reserva.estado, "confirmada");
  assert.equal(x.reserva.clienteNombre, "Airbnb · HM5H4E4R28");
  assert.match(x.reserva.historial[0].autorNombre, /Sync Airbnb/, "así «faltantes» sabe que los 2 adultos los puso el importador");
});

console.log(`\n  ${pasadas} pasadas, ${fallidas} fallidas\n`);
process.exit(fallidas ? 1 : 0);
