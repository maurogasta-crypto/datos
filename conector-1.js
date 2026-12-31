/* ═══════════════════════════════════════════════════════════
   conector-1.js — EL CONTRATO DEL PANEL CON TIMÓN. Sello: conector-1.1 (31-dic-2026: lo último de cada chat, `chat.ultimo`; sin señal no es «sin sesión»)

   Mauro, 26-dic-2026: «quisiera tener un resumen accesible de lo último que
   estamos teniendo pendiente en cada desarrollo como las pestañas de panel
   integradas en Timón, pero para los chats con Claude, y que traiga
   directamente a cada chat lo que le corresponde cuando se haga una
   observación en cualquiera de las apps, siempre pudiendo cargar imágenes».

   Por acá, y sólo por acá, Timón lee y escribe en el panel (la misma regla que
   el conector de la escuela y el de Casa de Puntos):
   · QUIÉN ENTRA: cada persona con SU cuenta del panel. El dueño ve todo; quien
     tiene ficha en `personas/`, sus proyectos. Las reglas (v11) no cambian: el
     dueño responde en el pendiente; una persona invitada COMENTA y manda
     observaciones, que es lo que las reglas le dejan.
   · LA CUENTA se hace una vez, en `resumen` (pura: sin DOM ni red).
   · EL SDK lo pone quien llama (`cargar({ sdk })`), en una app con nombre
     propio («panel») para no pisar la sesión de Timón.
   · Lo que está en OFRECE no se saca ni cambia de forma mientras exista este
     archivo; un cambio incompatible es un conector-2.js al lado.
   No lee ni ofrece la bóveda (`claves/`).

   Cupo: al abrir trae los pendientes abiertos (~100) y los proyectos (~17), y
   después sólo lo que cambia (caché del aparato). Con 10 aperturas al día de 3
   personas son ~3 500 lecturas, contra 50 000 gratis.
   ═══════════════════════════════════════════════════════════ */

import { firebaseConfig } from "./firebase-init.js";

export const VERSION = "conector-1.1";
export const OFRECE = Object.freeze({
  base: Object.freeze(["estado", "entrar", "registrar", "olvide", "salir", "escuchar", "responder", "comentar", "observar", "limites"])
});
export const LIMITES = Object.freeze({ imagenes: 3, titulo: 120, texto: 1500, respuesta: 3000 });
export const NUBE = Object.freeze({ cloud: "dnwfu8ffn", preset: "preset-comprobantes" });   // la de P.CLOUDINARY (nucleo.js); el banco las compara
const ABIERTOS = ["abierto", "pendiente", "respondida", "en curso", "curso"];

const una = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const norm = (s) => una(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const lista = (v) => (Array.isArray(v) ? v : []);
const esImagen = (u) => /^https:\/\/res\.cloudinary\.com\/dnwfu8ffn\/[^\s"'<>]+$/.test(String(u || ""));
/** Los títulos del panel traen el nombre del sitio adelante y emojis: en Timón ya se sabe de cuál es. */
const limpio = (t) => una(t).replace(/^[^\p{L}\p{N}¿¡«"(]+/u, "");
export const abierto = (p) => !!p && ABIERTOS.includes(p.estado || "abierto");
/** Las imágenes de un pendiente: la suya, y las que una observación trae escritas al final del texto (la regla deja un solo campo `imagen`). */
export const imagenesDe = (p) => [...new Set([p.imagen, ...lista(p.imagenes), ...(String(p.porQue || "").match(/https:\/\/res\.cloudinary\.com\/dnwfu8ffn\/[^\s"'<>]+/g) || [])].filter(esImagen))];
export const textoDe = (p) => String(p.porQue || "").replace(/\n*Más imágenes:\n(https:\/\/\S+\n?)+$/, "").trim();

/** ¿La respuesta que falta es de esta persona? `yo` = { uid, nombre, duenio }. */
export function esperaA(p, yo) {
  if (!abierto(p) || !yo) return false;
  const q = p.quien || "";
  if (q === "mauro") { if (!(yo.duenio || norm(yo.nombre).split(" ")[0] === "mauro")) return false; }
  else if (q === "invitado") { if (yo.duenio || p.tipo !== "consulta" || p.plano === "guia" || norm(yo.nombre).split(" ")[0] === "mauro") return false; }
  else return false;
  const ult = lista(p.comentarios).slice(-1)[0];   // quien contestó con un comentario ya hizo su parte, hasta que Claude le vuelva a escribir
  return !(ult && ult.por === yo.uid);
}
/** Lo último que pasó con un pendiente: { fecha, por, texto }. */
export function ultimo(p) {
  const todo = [...lista(p.historia).map((h, i) => ({ fecha: String(h.fecha || "").slice(0, 10), por: h.por || "", texto: h.texto || "", i })),
    ...lista(p.comentarios).map((c, i) => ({ fecha: String(c.fecha || "").slice(0, 10), por: c.nombre || c.por || "", texto: c.texto || "", i: 1000 + i }))].filter((x) => x.texto);
  const u = todo.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.i - b.i).pop();
  return u ? { fecha: u.fecha, por: u.por, texto: una(u.texto) } : { fecha: String(p.creadoEn || "").slice(0, 10), por: "", texto: "" };
}
const PESO = { alta: 0, media: 1, baja: 2 };
function item(p, yo) {
  const u = ultimo(p), mio = esperaA(p, yo);
  return { id: p.id, proyecto: p.proyecto, titulo: limpio(p.titulo) || "Sin título", texto: textoDe(p), pregunta: String(p.pregunta || "").trim(), plan: String(p.plan || "").trim(),
    opciones: mio ? lista(p.opciones).filter((o) => o && o.t).slice(0, 6).map((o) => ({ t: String(o.t).slice(0, 160), r: !!o.r })) : [], respuesta: String(p.respuesta || "").trim(),
    prioridad: p.prioridad || "media", espera: mio, mio: p.autor === yo.uid, fecha: u.fecha, ultimo: u, imagenes: imagenesDe(p), comentarios: lista(p.comentarios).slice(-6).map((c) => ({ nombre: c.nombre || c.por || "", texto: String(c.texto || ""), fecha: String(c.fecha || "").slice(0, 10) })) };
}
/** El último mensaje de un chat (Mauro, 30-dic-2026: «debería mostrar la última parte de cada conversación y el link»). Lo deja el propio chat al cerrar
 *  (`chats.mjs ultimo`) en `proyectos/panel`, un campo por sesión: dos chats que cierran a la vez no se pisan. Timón no puede leer claude.ai. */
export const campoUltimo = (url) => "ultimo_" + ((/session_\w+$/.exec(String(url || "")) || [""])[0]);
export function ultimoDeChat(panel, url) {
  const u = panel && panel[campoUltimo(url)], texto = u && String(u.texto || "").trim();
  return texto ? { texto, falta: String(u.falta || "").trim(), fecha: String(u.fecha || "") } : null;
}
/** Lo que Timón muestra, ya armado: un renglón por desarrollo, con lo que espera a esta persona y lo que tiene Claude, lo más nuevo primero.
 *  st = { proyectos, pendientes, yo }. Un proyecto `dentroDe` otro (Timón Android, dentro de Timón) se suma al suyo. */
export function resumen(st) {
  const yo = st.yo || {}, ps = lista(st.proyectos), por = Object.fromEntries(ps.map((p) => [p.id, p]));
  const casa = (id) => { const p = por[id]; return p && p.dentroDe && por[p.dentroDe] ? p.dentroDe : id; };
  const chats = (por.panel && por.panel.chats) || {};   // qué chat trabaja cada desarrollo: vive en `proyectos/panel`, que sólo lee el dueño (herramientas/chats.mjs lo escribe)
  const orden = (a, b) => (PESO[a.prioridad] ?? 1) - (PESO[b.prioridad] ?? 1) || b.fecha.localeCompare(a.fecha) || a.id.localeCompare(b.id);
  const out = ps.filter((p) => casa(p.id) === p.id && p.clase !== "obra").map((p) => {
    const its = lista(st.pendientes).filter((x) => x.proyecto && casa(x.proyecto) === p.id && abierto(x)).map((x) => item(x, yo));
    const c = chats[p.id], chat = c && /^https:\/\/claude\.ai\/code\/session_\w+$/.test(c.url || "") ? { url: c.url, nombre: c.nombre || "", ultimo: ultimoDeChat(por.panel, c.url) } : null;
    return { id: p.id, nombre: p.nombre || (p.id === "general" ? "Varias aplicaciones" : p.id), orden: Number(p.orden) || 0, chat, esperan: its.filter((i) => i.espera).sort(orden), sigue: its.filter((i) => !i.espera).sort((a, b) => b.fecha.localeCompare(a.fecha) || orden(a, b)),
      fecha: its.reduce((m, i) => (i.fecha > m ? i.fecha : m), "") };
  });
  out.sort((a, b) => (b.esperan.length > 0) - (a.esperan.length > 0) || b.fecha.localeCompare(a.fecha) || a.orden - b.orden);
  return { yo: { nombre: yo.nombre || "", duenio: !!yo.duenio }, proyectos: out, esperan: out.reduce((n, p) => n + p.esperan.length, 0) };
}

/** La próxima clave de una observación en un proyecto: O1, O2… (`O` de observación; `P` son los pedidos del panel e `I` los de invitado.html). */
export const proximaClave = (pend, pid) => "O" + (lista(pend).filter((x) => x.proyecto === pid).map((x) => Number((/^O(\d+)$/.exec(x.clave || "") || [])[1]) || 0).reduce((a, b) => Math.max(a, b), 0) + 1);
/** Una observación, con la forma EXACTA que dejan las reglas v11 a quien no es el dueño (ni un campo más). La primera imagen va en `imagen`; las otras, al final del texto. */
export function docObservacion({ proyecto, texto, imagenes = [], urgente = false, desde = "" }, yo, clave, hoy) {
  const t = String(texto || "").trim(), ims = imagenes.filter(esImagen).slice(0, LIMITES.imagenes), primera = una(t.split("\n")[0]);
  if (!proyecto) throw new Error("falta elegir de qué desarrollo es");
  if (!t) throw new Error("falta escribir qué viste");
  return { proyecto, autor: yo.uid, autorNombre: String(yo.nombre || "").slice(0, 60), tipo: "pedido", estado: "abierto", quien: "claude", prioridad: urgente ? "alta" : "media",
    titulo: primera.length > 90 ? primera.slice(0, 89).trimEnd() + "…" : primera, porQue: t.slice(0, LIMITES.texto) + (ims.length > 1 ? "\n\nMás imágenes:\n" + ims.slice(1).join("\n") : ""), imagen: ims[0] || "",
    origen: "timon:observacion/" + yo.uid, clave, sitios: [proyecto], creadoEn: hoy, historia: [{ fecha: hoy, por: "timon", texto: `${yo.nombre || "Alguien"} lo mandó desde Timón${desde ? " (" + una(desde).slice(0, 60) + ")" : ""}.` }], tocado: true };
}
/** Lo que se escribe al responder. El dueño contesta como en el panel (respuesta, y vuelve a Claude); una persona, con un comentario. */
export const docRespuesta = (p, texto, conToque, hoy) => ({ respuesta: texto, quien: "claude", tocado: true, respondidoEn: hoy,
  historia: lista(p.historia).concat([{ fecha: hoy, por: "mauro", texto: conToque ? `Mauro: respondido con un toque desde Timón — «${texto}»` : "Mauro: respondido desde Timón" }]) });
export const docComentario = (yo, texto, hoy, opcion = "") => ({ por: yo.uid, nombre: yo.nombre || "", texto: opcion ? "Elegí: " + opcion : texto, fecha: hoy, ...(opcion ? { opcion } : {}), de: "timon" });

const hoyISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
/** Se achica en el aparato (1600 px) y recién ahí sube. */
async function subir(archivo) {
  const img = await createImageBitmap(archivo), k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.82)), fd = new FormData();
  fd.append("file", blob, "captura.jpg"); fd.append("upload_preset", NUBE.preset); fd.append("asset_folder", "panel");
  const r = await fetch(`https://api.cloudinary.com/v1_1/${NUBE.cloud}/image/upload`, { method: "POST", body: fd });
  if (!r.ok) throw new Error("no se pudo subir la imagen (" + r.status + ")");
  return (await r.json()).secure_url;
}

export async function cargar({ sdk } = {}) {
  if (!sdk) throw new Error("Falta la dirección del SDK de Firebase: la pone quien llama (Timón).");
  const [a, fs, au] = await Promise.all([import(sdk + "firebase-app.js"), import(sdk + "firebase-firestore.js"), import(sdk + "firebase-auth.js")]);
  let app = a.getApps().find((x) => x.name === "panel"), auth, db;
  if (app) { auth = au.getAuth(app); db = fs.getFirestore(app); }
  else {
    app = a.initializeApp(firebaseConfig, "panel");
    auth = au.initializeAuth(app, { persistence: [au.indexedDBLocalPersistence, au.browserLocalPersistence, au.browserSessionPersistence] });   // sin la ventanita de Google: en Safari se cuelga (init-7)
    try { db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); } catch { db = fs.getFirestore(app); }
  }
  auth.languageCode = "es";
  const st = { proyectos: {}, pendientes: {}, yo: null, ids: [] };
  const quienSoy = async (u) => {
    // El dueño no tiene ficha obligada: se lo conoce porque puede leer un proyecto que no está en la ficha de nadie.
    const cortes = [], leer = (...r) => fs.getDoc(fs.doc(db, ...r)).catch((e) => { if (!/permission-denied/.test((e && e.code) || "")) cortes.push(e); return null; });
    const [f, d] = await Promise.all([leer("personas", u.uid), leer("proyectos", "panel")]);
    const ficha = f && f.exists() ? f.data() : null, duenio = !!(d && d.exists()) && !lista((ficha || {}).proyectos).includes("panel");
    if (!duenio && !(ficha && ficha.activo === true)) { if (cortes.length) throw cortes[0]; return null; }
    return { uid: u.uid, nombre: (ficha && ficha.nombre) || "Mauro", duenio, proyectos: lista((ficha || {}).proyectos).slice(0, 30) };
  };
  const avisar = async (id) => {   // despierta a la consulta en vivo: la base y el id, NUNCA el texto. Si falla, la ronda lo trae igual.
    try { const S = await import("./servidor-1.js"); return await S.avisarClaude({ base: "panel", reporteId: id, token: await auth.currentUser.getIdToken() }); } catch { return false; }
  };
  const pend = (id) => { const p = st.pendientes[id]; if (!p) throw new Error("Eso ya no está."); return p; };
  const comentar = (id, x) => fs.updateDoc(fs.doc(db, "pendientes", id), { comentarios: fs.arrayUnion(x) });
  return {
    limites: LIMITES,
    /** `cb(sesion, extra)`: sesion = { uid, nombre, duenio } o null; extra = { espera: true, mail } si la cuenta existe y falta el permiso, o { sinSenal: true } si no se pudo mirar (no hay que volver a entrar). */
    estado(cb) {
      return au.onAuthStateChanged(auth, async (u) => {
        st.yo = null; let corte = false; if (!u) return cb(null);
        try { st.yo = await quienSoy(u); } catch { st.yo = null; corte = true; }
        if (auth.currentUser !== u) return;
        cb(st.yo ? { uid: st.yo.uid, nombre: st.yo.nombre, duenio: st.yo.duenio } : null, st.yo ? undefined : corte ? { sinSenal: true } : { espera: true, mail: u.email || "" });
      });
    },
    entrar: (mail, clave) => au.signInWithEmailAndPassword(auth, String(mail).trim(), clave).then(() => {}),
    salir: () => au.signOut(auth),
    olvide: (mail) => au.sendPasswordResetEmail(auth, String(mail).trim()),
    /** Crea la cuenta y deja el pedido en `solicitudes/` (Mauro lo aprueba en el panel). Crear la cuenta no da permiso. */
    async registrar(mail, clave, nombre) {
      mail = String(mail || "").trim(); let u;
      try { u = (await au.createUserWithEmailAndPassword(auth, mail, clave)).user; }
      catch (e) {
        if (!e || e.code !== "auth/email-already-in-use") throw e;
        try { u = (await au.signInWithEmailAndPassword(auth, mail, clave)).user; } catch (e2) { if (/invalid-credential|wrong-password|invalid-login/.test((e2 && e2.code) || "")) return { estado: "otra-clave", texto: "" }; throw e2; }
      }
      if (await quienSoy(u)) return { estado: "entra", texto: "Esa cuenta ya tenía permiso." };
      const ref = fs.doc(db, "solicitudes", u.uid), ya = await fs.getDoc(ref).catch(() => null);
      if (!(ya && ya.exists())) await fs.setDoc(ref, { nombre: String(nombre || mail).slice(0, 80), mail: u.email || mail, mensaje: "Desde Timón", creadoEn: hoyISO() });
      return { estado: "pedido", texto: "Tu cuenta quedó creada. Falta que Mauro le dé permiso en el panel." };
    },
    /** Avisa con el resumen armado cada vez que algo cambia. Devuelve con qué dejar de escuchar. */
    escuchar(cb, alFallar = () => {}) {
      const yo = st.yo; if (!yo) { alFallar(new Error("falta entrar")); return () => {}; }
      const bajas = [], faltan = new Set(); let t = null; st.proyectos = {}; st.pendientes = {};
      const armar = () => { if (faltan.size) return; clearTimeout(t); t = setTimeout(() => cb(resumen({ proyectos: Object.values(st.proyectos), pendientes: Object.values(st.pendientes), yo })), 60); };
      const oir = (k, donde, q) => { faltan.add(k); bajas.push(fs.onSnapshot(q, (s) => {
        if (s.docChanges) for (const c of s.docChanges()) { if (c.type === "removed") delete st[donde][c.doc.id]; else st[donde][c.doc.id] = { ...c.doc.data(), id: c.doc.id }; }
        else st[donde][s.id] = { ...s.data(), id: s.id };
        faltan.delete(k); armar();
      }, (e) => { faltan.delete(k); if (k === "p") alFallar(e); else armar(); })); };
      const pendientes = fs.collection(db, "pendientes"), abiertos = fs.where("estado", "in", ABIERTOS);
      if (yo.duenio) { oir("p", "pendientes", fs.query(pendientes, abiertos)); oir("y", "proyectos", fs.collection(db, "proyectos")); }
      else {
        for (const id of yo.proyectos) oir("y" + id, "proyectos", fs.doc(db, "proyectos", id));
        for (let i = 0; i < yo.proyectos.length; i += 6) oir(i ? "p" + i : "p", "pendientes", fs.query(pendientes, fs.where("proyecto", "in", yo.proyectos.slice(i, i + 6)), abiertos));   // 6 × 5 = 30 combinaciones, el tope de Firestore
        if (!yo.proyectos.length) cb(resumen({ proyectos: [], pendientes: [], yo }));
      }
      return () => { clearTimeout(t); bajas.forEach((f) => f()); };
    },
    /** Contestar lo que espera a esta persona: con una opción (`{ opcion }`) o escribiendo (`{ texto }`). */
    async responder(id, { texto = "", opcion = "" } = {}) {
      const p = pend(id), t = String(opcion || texto).trim().slice(0, LIMITES.respuesta); if (!t) throw new Error("falta la respuesta");
      if (st.yo.duenio) await fs.setDoc(fs.doc(db, "pendientes", id), { ...docRespuesta(p, t, !!opcion, hoyISO()), actualizadoEn: fs.serverTimestamp() }, { merge: true });
      else await comentar(id, docComentario(st.yo, t, hoyISO(), opcion ? t : ""));
      avisar(id);
    },
    async comentar(id, texto) { pend(id); const t = String(texto || "").trim().slice(0, LIMITES.respuesta); if (!t) throw new Error("falta el comentario"); await comentar(id, docComentario(st.yo, t, hoyISO())); avisar(id); },
    /** Una observación sobre un desarrollo, con hasta tres imágenes (archivos: se suben ACÁ, al mandar). Devuelve { id }. */
    async observar({ proyecto, texto, archivos = [], urgente = false, desde = "" }) {
      docObservacion({ proyecto, texto }, st.yo, "O0", hoyISO());   // si falta algo, se dice antes de subir nada
      const imagenes = []; for (const f of archivos.slice(0, LIMITES.imagenes)) imagenes.push(typeof f === "string" ? f : await subir(f));   // una dirección ya está subida (`docObservacion` sólo deja las nuestras)
      // La clave se mira contra TODO el proyecto, no sólo lo abierto: una cerrada no se pisa.
      const s = await fs.getDocs(fs.query(fs.collection(db, "pendientes"), fs.where("proyecto", "==", proyecto)));
      const clave = proximaClave(s.docs.map((d) => d.data()), proyecto), id = proyecto + ":" + clave;
      await fs.setDoc(fs.doc(db, "pendientes", id), docObservacion({ proyecto, texto, imagenes, urgente, desde }, st.yo, clave, hoyISO()));
      avisar(id); return { id };
    }
  };
}
