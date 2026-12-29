/* ═══════════════════════════════════════════════════════════
   hilux-guia.js — la guía y el manual de la Hilux: buscar y traer.
   Sello: hilux-guia-3 (29-dic-2026)

   Mauro: «organizar la apk y el sitio para albergar todas estas
   sistematizaciones y tener la bibliografía accesible de forma privada».

   ACÁ NO HAY NADA DEL MANUAL: este sitio es público y el manual es de
   Toyota. Esto baja las fichas (`analisis/guia-*`) y las páginas
   (`manual/*`) de la base de la camioneta (`hilux-1b6f1`), que sólo
   contesta a la cuenta de Mauro. La configuración sale de
   `proyectos/hilux` del panel, no de este archivo.

   La búsqueda es LA MISMA cuenta que la app (`lib/features/guia/guia.dart`
   de sitd-hilux) y que `manual.py` del privado: si cambia una, cambian las
   tres; `manual.py` busca sobre el original y éstas dos, también sobre lo
   traducido. Banco: `node pruebas/hilux-guia.mjs`.
   ═══════════════════════════════════════════════════════════ */
export const VERSION = "hilux-guia-3";

/** Los de antes de que la base los trajera (`clases`): [id, nombre, ícono, modo]. */
export const CLASES = [
  ["sintoma", "Síntomas", "sintoma", "diagnostico"], ["codigo", "Códigos de falla", "codigo", "diagnostico"],
  ["paso", "Paso a paso", "paso", "consulta"], ["valor", "Valores normales", "valor", "consulta"],
  ["dato", "Datos que da la ECU", "dato", "consulta"], ["terminal", "Patas de la ECU", "terminal", "consulta"],
  ["prueba", "Pruebas que mueven algo", "prueba", "consulta"],
];
/** Las tres puertas de la portada, igual que en la app; lo que no está acá se consulta. */
export const MODOS = [
  ["diagnostico", "🩺", "¿Qué le pasa?", "Un síntoma o un código, y qué mirar en orden."],
  ["servicio", "🔧", "Servicio", "Qué toca, con qué y cómo."],
  ["cambio", "🛠️", "Modificar algo", "Lo que ya tiene, lo que querés hacerle y qué más se mueve."],
];

export const llano = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[–−]/g, "-");

/** Si `w` está en `t` al principio de una palabra: «riel» no encuentra «material». */
export function empieza(t, w) {
  if (!w) return false;
  for (let i = t.indexOf(w); i >= 0; i = t.indexOf(w, i + 1)) if (i === 0 || !/[a-z0-9]/.test(t[i - 1])) return true;
  return false;
}

export class Guia {
  constructor({ terminos = {}, tipos = {}, nombres = {}, clases = CLASES, fichas = [], paginas = [], castellano = [] } = {}) {
    this.terminos = Object.entries(terminos).map(([en, es]) => [llano(en), llano(es).split(" ")]);
    this.tipos = tipos; this.nombres = nombres; this.clases = clases?.length ? clases : CLASES;
    this.fichas = fichas.filter((f) => f && f.id && f.titulo && f.tipo);
    const n = (p) => { const [c, h] = p.p.split("-").map(Number); return c * 10000 + h; };
    this.paginas = paginas.filter((p) => p && p.p).sort((a, b) => n(a) - n(b));
    this._f = this.fichas.map((f) => [f, llano([f.titulo, f.codigo, f.original].join(" ")),
      llano([f.patas, f.color, ...(f.texto || []), ...(f.filas || []).flat(), ...(f.causas || []), ...(f.pasos || []), ...(f.avisos || []), ...(f.lleva || []),
        ...(f.herramientas || []), ...(f.medir || []).map((x) => x[0]), ...(f.comprobar || []), ...(f.toca || []).map((x) => x[1]), ...(f.vuelta || []), ...(f.pag || [])].join(" "))]);
    // Lo mismo en castellano de taller: es lo que se muestra. El original queda para citar y para la IA.
    this.es = new Map(castellano.filter((x) => x && x.p).map((x) => [x.p, x]));
    const es = (p) => this.es.get(p.p) || {}, esDe = (p, g) => es(p).g?.[g.c] || "";
    this._p = this.paginas.map((p) => [p, llano([p.p, ...(p.t || []), ...(es(p).t || [])].join(" ")), llano(p.s),
      llano((p.g || []).map((g) => [g.c, g.d, esDe(p, g)].join(" ")).join(" ")), llano(p.x + " " + (es(p).x || "")),
      (p.g || []).map((g) => llano([g.c, this.tipoDe(g), g.d, esDe(p, g)].join(" ")))]);
    this.porId = new Map(this.fichas.map((f) => [f.id, f]));
    this.porPagina = new Map(this.paginas.map((p) => [p.p, p]));
  }
  tipoDe(g) { return this.tipos[g.q] || g.q || "dibujo"; }
  claseDe(f) { return this.clases.find((c) => c[0] === f.tipo) || [f.tipo, f.tipo, "", "consulta"]; }
  /** Los tipos de un modo que tienen alguna ficha. */
  deModo(m) { return this.clases.filter((c) => c[3] === m && this.fichas.some((f) => f.tipo === c[0])); }
  titulos(p) { return this.es.get(p.p)?.t?.length ? this.es.get(p.p).t : p.t || []; }
  /** Las de un tipo, separadas por sistema y en el orden de `nombres` (viene de la base). */
  porSistema(tipo) {
    const l = this.fichas.filter((f) => f.tipo === tipo), m = new Map();
    for (const s of new Set([...Object.keys(this.nombres), ...l.map((f) => f.sistema || "")])) { const x = l.filter((f) => (f.sistema || "") === s); if (x.length) m.set(this.nombres[s] || s, x); }
    return m;
  }
  citan(p) { return this.fichas.filter((f) => (f.pag || []).includes(p)); }
  figurasDe(f) { return (f.pag || []).flatMap((n) => ((this.porPagina.get(n) || {}).g || []).map((g) => ({ g, p: n }))); }
  figura(c) { for (const p of this.paginas) for (const g of p.g || []) if (g.c === c) return { g, p: p.p }; return null; }
  vecina(p, paso) { const [c, h] = p.split("-"); const v = c + "-" + (Number(h) + paso); return this.porPagina.has(v) ? v : null; }
  get sistemas() { const m = new Map(); for (const p of this.paginas) { if (!m.has(p.s)) m.set(p.s, []); m.get(p.s).push(p); } return m; }

  /** Una palabra y las inglesas que el glosario le da. */
  variantes(palabra) {
    let w = llano(palabra);
    if (w.length > 5 && w.endsWith("es")) w = w.slice(0, -2); else if (w.length > 4 && w.endsWith("s")) w = w.slice(0, -1);
    return [w, ...(w.length > 3 ? this.terminos.filter(([, es]) => es.some((x) => x.startsWith(w))).map(([en]) => en) : [])];
  }
  /** Tienen que estar todas las palabras; lo del título pesa más que lo del texto. */
  buscar(que) {
    const q = String(que || "").trim().split(/\s+/).filter(Boolean).map((w) => this.variantes(w));
    const F = [], G = [], P = [];
    if (!q.length) return { fichas: F, figuras: G, paginas: P };
    const vale = (capas) => { let n = 0; for (const f of q) { const c = capas.find(([, t]) => f.some((w) => empieza(t, w))); if (!c) return 0; n += c[0]; } return n; };
    for (const [f, t, r] of this._f) { const n = vale([[9, t], [4, r]]); if (n) F.push([n, f]); }
    for (const [p, t, s, g, x, figs] of this._p) {
      const n = vale([[8, t], [5, s], [3, g], [1, x]]); if (n) P.push([n, p]);
      figs.forEach((d, i) => { const m = vale([[8, d], [4, t], [4, s]]); if (m) G.push([m, { g: p.g[i], p: p.p }]); });
    }
    const orden = (l) => l.sort((a, b) => b[0] - a[0]).map((x) => x[1]); // sort es estable: a igual puntaje, el orden del manual
    return { fichas: orden(F), figuras: orden(G), paginas: orden(P) };
  }
}

/* ── La base de la camioneta, por REST: es OTRO proyecto de Firebase que el del panel. ── */
const LLAVE = "hilux-guia:sesion";
export class BaseHilux {
  constructor({ proyecto, apiKey, pedir = (...a) => fetch(...a), memoria = globalThis.localStorage, cajon = globalThis.caches }) {
    Object.assign(this, { proyecto, apiKey, pedir, memoria, cajon }); this.token = null; this.hasta = 0;
  }
  get hay() { try { return !!this.memoria.getItem(LLAVE); } catch { return false; } }
  /** Se queda la llave de renovación, nunca la contraseña. */
  async entrar(mail, clave) {
    const r = await this.pedir("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + this.apiKey,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: mail, password: clave, returnSecureToken: true }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(/TOO_MANY/.test(j.error?.message || "") ? "Demasiados intentos. Esperá un rato." : "El mail o la contraseña no son.");
    this.token = j.idToken; this.hasta = Date.now() + 45 * 60e3; this.memoria.setItem(LLAVE, j.refreshToken);
  }
  async salir() { this.token = null; this.memoria.removeItem(LLAVE); await this.cajon?.delete("hilux-guia"); }
  async llave() {
    if (this.token && Date.now() < this.hasta) return this.token;
    const r = await this.pedir("https://securetoken.googleapis.com/v1/token?key=" + this.apiKey,
      { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: this.memoria.getItem(LLAVE) || "" }) });
    if (r.status === 400 || r.status === 401) { this.memoria.removeItem(LLAVE); throw Object.assign(new Error("Hay que volver a entrar."), { entrar: true }); }
    if (!r.ok) throw new Error("La base contestó " + r.status + ".");
    const j = await r.json(); this.token = j.id_token; this.hasta = Date.now() + 45 * 60e3;
    if (j.refresh_token) this.memoria.setItem(LLAVE, j.refresh_token);
    return this.token;
  }
  /** Un documento: `{ json, gz, png }`, lo que traiga. */
  async leer(ruta) {
    const r = await this.pedir(`https://firestore.googleapis.com/v1/projects/${this.proyecto}/databases/(default)/documents/${ruta}`,
      { headers: { Authorization: "Bearer " + await this.llave() } });
    if (r.status === 403) throw Object.assign(new Error("La base no deja leer «" + ruta.split("/")[0] + "»: falta publicar las reglas nuevas de SITD-Hilux (v3)."), { reglas: true });
    if (r.status === 404) throw new Error("Todavía no está en la base.");
    if (!r.ok) throw new Error("La base contestó " + r.status + ".");
    const f = (await r.json()).fields || {}, bytes = (v) => v && Uint8Array.from(atob(v.bytesValue || ""), (c) => c.charCodeAt(0));
    return { json: f.json?.stringValue, gz: bytes(f.gz), png: bytes(f.png) };
  }
  /** Lo que no cambia se guarda en este navegador, con su huella en el nombre. */
  async guardado(ruta, huella, campo) {
    const caja = await this.cajon?.open("hilux-guia").catch(() => null), clave = "https://guia.local/" + ruta + "?" + huella;
    const ya = await caja?.match(clave);
    if (ya) return new Uint8Array(await ya.arrayBuffer());
    const d = (await this.leer(ruta))[campo];
    if (d === undefined) throw new Error("Vino vacío: " + ruta);
    const b = typeof d === "string" ? new TextEncoder().encode(d) : d;
    await caja?.put(clave, new Response(b)).catch(() => {});
    return b;
  }
  /** La guía entera. Sin las páginas (reglas sin publicar) hay fichas igual, y `falla` dice qué falta. */
  async guia() {
    const texto = (b) => new TextDecoder().decode(b), abrir = async (b) => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
    const i = JSON.parse((await this.leer("analisis/guia-indice")).json);
    const fichas = (await Promise.all(i.partes.map((x) => this.guardado("analisis/" + x.id, x.h, "json")))).flatMap((b) => JSON.parse(texto(b)));
    let paginas = [], castellano = [], falla = "", m = i;
    try {
      m = JSON.parse((await this.leer("manual/indice")).json);
      const trozos = async (l) => (await Promise.all((l || []).map(async (x) => JSON.parse(await abrir(await this.guardado("manual/" + x.id, x.h, "gz")))))).flat();
      [paginas, castellano] = await Promise.all([trozos(m.textos), trozos(m.castellano)]);
    } catch (e) { if (e.entrar) throw e; falla = e.message; }
    return { guia: new Guia({ ...m, ...i, fichas, paginas, castellano }), falla };
  }
}
