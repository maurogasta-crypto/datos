/* ═══════════════════════════════════════════════════════════
   alta.js — «CREAR MI CUENTA», para todo el ecosistema.
   Sello: alta-1

   Mauro, 24-dic-2026: «para que dé de alta al usuario con su clave agregar un
   pequeño botón en todas las que no esté, con usuario y contraseña». Cada app
   tiene su propia base, así que una cuenta de una no existe en la otra. Hasta
   hoy, en Casa de Puntos no había dónde crearla y en otras había que copiar un
   código a mano: la persona quedaba a mitad de camino sin saberlo.

   Qué hace `registrar`: crea la cuenta con el mail y la contraseña que la
   persona escribió y deja un PEDIDO en `solicitudes/{uid}` de ESA base. **Crear
   la cuenta no da permiso**: un administrador lo aprueba (la ficha), y las
   reglas son las que lo garantizan, no este archivo. Si el mail ya tenía cuenta
   y la contraseña es la suya, entra con ella y deja el pedido si le falta la
   ficha; si es otra, lo dice y NO manda nada (se elige con «Olvidé la
   contraseña»).

   No toca Firebase por su cuenta: cada app le pasa SU contacto con el SDK (`K`),
   y así no baja un segundo SDK. La contraseña no se guarda ni se registra.

   Se pide diferido, al tocar el botón, y con catch:
       const A = await import("https://maurogasta-crypto.github.io/datos/alta.js");
   **Cuidado al cambiarlo: cambia en todas las apps a la vez.** Banco:
   `node pruebas/alta.mjs`. Protocolo: PROTOCOLO-INTERFAZ § 17.
   ═══════════════════════════════════════════════════════════ */

export const VERSION = "alta-1";
export const MINIMO = 6;   // lo que pide Firebase

/** El pedido, tal como lo exigen las reglas de todas las bases (ni un campo más). */
export const docSolicitud = (nombre, mail, ahora) => ({ nombre: String(nombre || "").trim().slice(0, 60), mail, creadoEn: ahora });

/** Lo que falta escribir, dicho para la persona; "" si está todo. */
export function falta({ nombre, mail, clave }) {
  if (!String(nombre || "").trim()) return "Escribí tu nombre.";
  if (!/^\S+@\S+\.\S+$/.test(String(mail || "").trim())) return "Escribí tu mail.";
  if (String(clave || "").length < MINIMO) return `Elegí una contraseña de al menos ${MINIMO} letras o números.`;
  return "";
}

/* K = { auth, db, createUserWithEmailAndPassword, signInWithEmailAndPassword, doc, getDoc, setDoc, serverTimestamp }.
   Devuelve { estado, uid }:
     "entra"      ya tenía la ficha activa: está adentro
     "pedido"     la cuenta quedó y el pedido también
     "sin-pedido" la cuenta quedó, pero la base no dejó guardar el pedido (faltan publicar las reglas): se aprueba con el código `uid`
     "apagada"    tiene ficha, pero un administrador la desactivó
     "otra-clave" ese mail ya tiene cuenta con otra contraseña
   Cualquier otra cosa (sin señal, mail mal escrito) TIRA el error de Firebase, para que la app lo explique con errores.js. */
export async function registrar(K, { mail, clave, nombre }) {
  mail = String(mail || "").trim();
  let cred;
  try { cred = await K.createUserWithEmailAndPassword(K.auth, mail, clave); }
  catch (e) {
    if (!e || e.code !== "auth/email-already-in-use") throw e;
    try { cred = await K.signInWithEmailAndPassword(K.auth, mail, clave); }
    catch (e2) {
      if (/invalid-credential|wrong-password|invalid-login/.test((e2 && e2.code) || "")) return { estado: "otra-clave", uid: "" };
      throw e2;
    }
  }
  const { uid } = cred.user;
  const ficha = await K.getDoc(K.doc(K.db, "usuarios", uid)).catch(() => null);
  if (ficha && ficha.exists()) return { estado: ficha.data().activo === false ? "apagada" : "entra", uid };
  return { estado: await pedir(K, cred.user, nombre), uid };
}

/** Deja el pedido de una cuenta que ya entró y no tiene ficha. Pedir dos veces es lo mismo que una. */
export async function pedir(K, user, nombre) {
  const ref = K.doc(K.db, "solicitudes", user.uid);
  try {
    const s = await K.getDoc(ref);
    if (s.exists()) return "pedido";
    // el mail se copia de la cuenta, no de lo tipeado: es lo que comparan las reglas
    await K.setDoc(ref, docSolicitud(nombre || user.email, user.email, K.serverTimestamp()));
    return "pedido";
  } catch { return "sin-pedido"; }
}

export const TEXTOS = {
  entra: "Esa cuenta ya tenía permiso. Entrando…",
  pedido: "Listo: tu cuenta quedó creada. Falta que un administrador le dé permiso; después entrás con este mismo mail y contraseña.",
  "sin-pedido": "Tu cuenta quedó creada, pero el pedido no se pudo guardar. Pasale este código a un administrador:",
  apagada: "Esa cuenta existe, pero está desactivada. Hablá con un administrador.",
  "otra-clave": "Ese mail ya tiene cuenta acá, con otra contraseña. Tocá «Olvidé la contraseña» y elegí una nueva.",
};
export const decir = (r) => TEXTOS[r.estado] + (r.estado === "sin-pedido" ? " " + r.uid : "");
