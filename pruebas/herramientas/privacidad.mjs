// Banco de herramientas/privacidad.mjs (privacidad-1): lo que tiene que avisar y lo que no.
import assert from "node:assert/strict";
import { revisarTexto } from "../../herramientas/privacidad.mjs";
let ok = 0, mal = 0;
const prueba = (n, f) => { try { f(); ok++; console.log("  ✓ " + n); } catch (e) { mal++; console.log("  ✗ " + n + "\n      " + e.message); } };
const tipos = (t, n) => revisarTexto(t, n).map((a) => a.tipo);
prueba("un mail personal avisa; el contacto público del negocio y los de ejemplo no", () => {
  assert.deepEqual(tipos("escribile a alguien.real@gmail.com"), ["mail"]);
  assert.deepEqual(tipos("casayourte@gmail.com · info@casayourte.com · ana@x.com · a@ejemplo.invalido"), []);
});
prueba("un teléfono que parece real avisa; los de prueba (9999, 0000, 1234) no", () => {
  assert.deepEqual(tipos("llamá al +55 48 98765-4321"), ["teléfono"]);
  assert.deepEqual(tipos("llamá al +54 342 516-5677"), ["teléfono"]);
  assert.deepEqual(tipos("+55 48 9999-0000 · 099 000 111 · +598 99 123 456"), []);
});
prueba("el contacto público de cada negocio no avisa", () => { assert.deepEqual(tipos("WhatsApp +598 99 696 333"), []); });
prueba("un uid de 28 caracteres al lado de un mail o un nombre avisa", () => {
  assert.deepEqual(tipos("- Fulana — `QwErTyUiOpAsDfGhJkLzXcVbNm12`"), ["uid"]);
});
prueba("los nombres se pasan de afuera y se buscan como palabra entera", () => {
  assert.deepEqual(tipos("la reserva de Zoraida", ["Zoraida"]), ["nombre"]);
  assert.deepEqual(tipos("Zoraidas", ["Zoraida"]), []);
});
console.log(`\n  ${ok} pasadas, ${mal} fallidas`); process.exit(mal ? 1 : 0);
