#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════
//  herramientas/privacidad.mjs — la búsqueda de datos personales en los
//  repositorios PÚBLICOS (protocolos/PROTOCOLO-PRIVACIDAD.md).
//  Sello: privacidad-1 (20-dic-2026, Mauro: «haremos una búsqueda para cuidar
//  la privacidad y estableceremos un protocolo de privacidad en todos los
//  desarrollos»).
//
//  Uso:  node herramientas/privacidad.mjs <carpeta del repo> [<otra> …]
//        (sin argumentos: las carpetas hermanas de `datos` que conoce)
//
//  Lee lo que git tiene en seguimiento (git grep: lo de HEAD más lo
//  modificado), no el historial. Avisa, no corrige: cada aviso lo mira una
//  persona. Sale con código 1 si hay avisos, para usarlo antes de empujar.
//
//  Lo que se permite está en PERMITIDO: los contactos PÚBLICOS de los
//  negocios, los dominios de ejemplo y los números de prueba con 9999/0000.
//  Lo que se busca:
//    · mails que no son de un negocio ni de ejemplo;
//    · teléfonos que no son de prueba ni el contacto público;
//    · UIDs de Firebase Auth (28 caracteres) al lado de un nombre o un mail;
//    · los nombres de clientes que se le pasen en PRIV_NOMBRES (separados por
//      coma, en una variable de entorno: la lista NO se escribe en el repo).
// ═══════════════════════════════════════════════════════════════
import { execFileSync } from "node:child_process";
import path from "node:path";
import fs from "node:fs";

const PERMITIDO = {
  // Contactos públicos de los negocios (están en sus sitios a propósito).
  mails: /^(casayourte@gmail\.com|casaverdecanas@gmail\.com|info@casayourte\.com)$/i,
  telefonos: /^(\+?598 ?99 ?696 ?333|\+?5548991181246)$/,
  // Dominios que nunca son de una persona.
  dominios: /@(example\.(com|org|net)|ejemplo\.(com|org|invalido|invalid)|[a-z]\.(com|co|uy)|x\.com|bodega\.invalid|anthropic\.com|users\.noreply\.github\.com|noreply\.github\.com|github\.com|group\.calendar\.google\.com|system\.gserviceaccount\.com|[a-z0-9-]+\.iam\.gserviceaccount\.com|airbnb\.com|types|mail\.com|email\.com|[a-z0-9-]+\.firebaseapp\.com)$/i,
};

const RE_MAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/g;
const RE_TEL = /(?:\+?54 ?9? ?\d{2,4} ?\d{2,4}[ -]?\d{4}|\+?55 ?\(?\d{2}\)? ?9?\d{4}-?\d{4}|\+?598 ?9\d ?\d{3} ?\d{3}|\b09\d ?\d{3} ?\d{3}\b|\+33 ?\d( ?\d{2}){4})/g;
const RE_UID = /\b[A-Za-z0-9]{28}\b/g;

function esTelDePrueba(t) {
  const d = t.replace(/\D/g, "");
  return /999|000|1234|612345678/.test(d) || PERMITIDO.telefonos.test(t.trim());
}

export function revisarTexto(texto, nombres = []) {
  const avisos = [];
  texto.split("\n").forEach((linea, i) => {
    for (const m of linea.match(RE_MAIL) || []) {
      if (PERMITIDO.mails.test(m) || PERMITIDO.dominios.test(m)) continue;
      avisos.push({ linea: i + 1, tipo: "mail", dato: m });
    }
    const esConfig = /messagingSenderId|appId|measurementId/.test(linea);
    for (const m of esConfig ? [] : (linea.match(RE_TEL) || [])) {
      if (esTelDePrueba(m)) continue;
      avisos.push({ linea: i + 1, tipo: "teléfono", dato: m });
    }
    if (/@|—|uid/i.test(linea)) for (const m of linea.match(RE_UID) || []) {
      if (/^[a-z]+$/i.test(m) || /^[0-9]+$/.test(m) || /^AbCdEf/.test(m)) continue;
      avisos.push({ linea: i + 1, tipo: "uid", dato: m.slice(0, 6) + "…" });
    }
    for (const n of nombres) if (n && new RegExp("\\b" + n + "\\b", "i").test(linea)) avisos.push({ linea: i + 1, tipo: "nombre", dato: n });
  });
  return avisos;
}

function archivos(dir) {
  const out = execFileSync("git", ["-C", dir, "ls-files"], { encoding: "utf8" });
  return out.split("\n").filter((f) => f && !/\.(png|jpe?g|webp|gif|ico|pdf|zip|woff2?|ttf|min\.js|lock)$/i.test(f));
}

if (import.meta.url === "file://" + process.argv[1]) {
  const base = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", "..");
  const dirs = process.argv.slice(2).length ? process.argv.slice(2)
    : ["casaverdecanas", "casayourte", "datos", "pizarra", "remate", "tiempos"].map((d) => path.join(base, d)).filter((d) => fs.existsSync(d));
  const nombres = (process.env.PRIV_NOMBRES || "").split(",").map((s) => s.trim()).filter(Boolean);
  let total = 0;
  for (const dir of dirs) {
    let n = 0;
    for (const f of archivos(dir)) {
      if (/pruebas\/herramientas\/privacidad\.mjs$|herramientas\/privacidad\.mjs$/.test(f)) continue;
      let t; try { t = fs.readFileSync(path.join(dir, f), "utf8"); } catch { continue; }
      for (const a of revisarTexto(t, nombres)) { console.log(`${path.basename(dir)}/${f}:${a.linea}  ${a.tipo}  ${a.dato}`); n++; }
    }
    console.log(`▸ ${path.basename(dir)}: ${n} aviso(s)`);
    total += n;
  }
  process.exit(total ? 1 : 0);
}
