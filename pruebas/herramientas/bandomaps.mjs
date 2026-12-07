// Banco de herramientas/bandomaps.mjs — sin red ni npm:  node pruebas/herramientas/bandomaps.mjs
import assert from "node:assert/strict";
import { leerLista, documentoInvitacion } from "../../herramientas/bandomaps.mjs";
let pasadas = 0, fallidas = 0;
const prueba = (n, f) => { try { f(); pasadas++; console.log("  ✓ " + n); } catch (e) { fallidas++; console.log("  ✗ " + n + "\n      " + e.message); } };
prueba("lee mail y usuario viejo, en cualquier separador", () => {
  const r = leerLista("A@X.com, ana1\nb@x.com;beto\nc@x.com\td", "alumno");
  assert.deepEqual(r.ok.map((x) => [x.mail, x.usuario]), [["a@x.com", "ana1"], ["b@x.com", "beto"], ["c@x.com", "d"]]);
});
prueba("dice por qué no sirve cada renglón (repetido, malo, ya existe)", () => {
  const r = leerLista("a@x.com\na@x.com\nmal\nya@x.com", "alumno", new Set(["ya@x.com"]));
  assert.equal(r.ok.length, 1); assert.equal(r.mal.length, 3);
});
prueba("ignora renglones vacíos y comentarios", () => assert.equal(leerLista("\n# lista\na@x.com\n", "alumno").ok.length, 1));
prueba("NUNCA invita administradores", () => assert.throws(() => documentoInvitacion({ rol: "admin" }, "x")));
prueba("la invitación lleva rol, quién, cuándo y lo que autorizó Mauro", () => {
  const d = documentoInvitacion({ rol: "alumno", usuario: "ana1", docente: "d1" }, "cargá la lista", 5);
  assert.deepEqual(d, { rol: "alumno", por: "Claude (agente)", creado: 5, autorizado: "cargá la lista", usuario: "ana1", docente: "d1" });
});
console.log(`\n${pasadas} pasadas, ${fallidas} fallidas`); process.exit(fallidas ? 1 : 0);
