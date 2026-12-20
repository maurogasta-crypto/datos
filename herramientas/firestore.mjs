// ─────────────────────────────────────────────────────────────────────────────
// firestore.mjs — Leer y escribir Firestore desde una sesión de Claude Code.
//
//   node herramientas/firestore.mjs <proyecto> <comando> [argumentos]
//
// Sin dependencias: usa la API REST de Firebase con `fetch`, que ya viene en
// node. Es la misma decisión que el resto del ecosistema — un banco de pruebas
// que corre con `node` a secas (PROTOCOLO-DESARROLLO § 11.7).
//
// ── POR QUÉ EXISTE ───────────────────────────────────────────────────────────
// Hasta el 2026-09-11 un agente no tocaba ninguna base: generaba un JSON, Mauro
// lo pegaba en el panel y lo aplicaba. Eso mantenía a salvo lo sensible, pero
// costaba un toque suyo por tanda y era la fricción que él pidió sacar (§ 0).
//
// Decisión de Mauro, 2026-09-11: el agente accede directo, con UNA restricción
// que él eligió mantener — **no maneja información de autenticación**. Las
// contraseñas las escribe él, en el panel, y el agente ni siquiera las lee.
//
// ── CÓMO SE SOSTIENE ESO ─────────────────────────────────────────────────────
// No con buena voluntad de este archivo: con las **reglas de Firestore**. El
// usuario del agente es un usuario común de Authentication, así que todo lo que
// hace pasa por las reglas publicadas en la consola. Lo sellado se le niega,
// de lectura y de escritura. Si este archivo tuviera un error y pidiera una
// clave, la base contestaría que no.
//
// El guardia de abajo es un cinturón de seguridad, no la cerradura.
//
// ── LAS CUATRO BASES ─────────────────────────────────────────────────────────
// Desde el 2026-09-11 hay cuatro proyectos, no uno: el panel y las tres bases
// de los sitios. El objetivo de Mauro es poder pedirle a un chat que revise si
// lo que está publicado en la base y lo que dice el código del sitio siguen
// contando la misma historia. Harmonía no aparece acá porque no tiene base:
// todo su estado vive en el `localStorage` del teléfono.
//
// El paso a paso para dar de alta al agente en una base nueva está en
// `herramientas/ACCESO-A-LAS-BASES.md`.
// ─────────────────────────────────────────────────────────────────────────────

import fs from "node:fs";
import path from "node:path";

/* El usuario del agente es UNO SOLO para las cuatro bases: el mismo mail y la
   misma contraseña, dados de alta a mano en cada proyecto de Authentication.

   Por eso alcanza con UN par de variables de entorno, y la herramienta acepta
   cualquiera de los nombres con los que ese par pudo haber quedado escrito.
   Preguntado por Mauro el 2026-09-11, y tenía razón: si el usuario es uno,
   pedirle que cargue el mismo valor dos veces es trabajo inventado.

   El orden es de lo más específico a lo más general:
     1. el par propio del proyecto   — para separar una base el día que haga falta
     2. FB_AGENTE_*                  — el nombre bueno, el que describe lo que es
     3. FB_PANEL_*                   — el primero que existió, cuando la única
                                       base era el panel. Sigue andando a
                                       propósito: nadie tiene que migrar nada. */
const MAIL_COMPARTIDO = "FB_AGENTE_MAIL";
const CLAVE_COMPARTIDA = "FB_AGENTE_CLAVE";
const MAIL_HEREDADO = "FB_PANEL_MAIL";
const CLAVE_HEREDADA = "FB_PANEL_CLAVE";

/* Los identificadores de abajo son PÚBLICOS POR DISEÑO: identifican el proyecto
   ante la API web y no dan un solo permiso — eso lo hacen las reglas. Están acá
   a la vista para que nadie los confunda con credenciales, y salieron de leer
   el código de cada sitio, no de una consola. Ver PROTOCOLO-SECRETOS.md,
   «Identificadores públicos por diseño».

   Lo que NO está acá, y nunca va a estar, es el mail y la contraseña del
   usuario del agente: viven en las variables de entorno del entorno de Claude
   Code, cargadas por Mauro en la web.

   `selladas` es lo que el agente no toca. Puede ser una colección entera
   («claves») o un documento suelto («config/integraciones»), porque a veces lo
   sensible es un documento adentro de una colección que sí sirve leer. */
const PROYECTOS = {
  panel: {
    projectId: "datos-830f8",
    apiKey: "AIzaSyAxWOM9ZEHt6CXh8Nf1qU6FvL2uh1wFbug",
    mail: "FB_PANEL_MAIL",
    clave: "FB_PANEL_CLAVE",
    /* `reservas` NO está acá a propósito, y no es un olvido. `colecciones` es
       lo que se lleva el respaldo, y una reserva es un candado efímero: al
       restaurar un respaldo viejo se resucitarían bloqueos de chats que
       murieron hace semanas, y nadie sabría a quién preguntarle. Lo que hay
       que poder restaurar es el estado y el reglamento; el semáforo se
       reconstruye solo en noventa minutos. */
    colecciones: ["lineas", "proyectos", "pendientes", "protocolos", "tandas", "fichas",
                  // v6 (panel:U2): los invitados. Las fichas las escribe sólo
                  // Mauro; el agente las LEE para el cupo y para saber quién pide.
                  "personas", "solicitudes",
                  // v9: las invitaciones de colaboradores (herramientas/invitados.mjs).
                  "invitaciones",
                  // v8: los álbumes públicos de un proyecto (General Flores).
                  "albumes"],
    /* `claves` es la bóveda, desde el día uno y para siempre: es lo que ABRE
       algo — contraseñas, códigos de recuperación, segundos factores.

       `fichas` estuvo sellada del 2026-09-11 al 2026-09-13 y volvió al equipo
       con las reglas v4. No es que se aflojara: cambió el criterio. La v3
       sellaba «la colección donde una credencial PUEDE aparecer», que suena
       prudente y es inaplicable —con eso cualquier colección termina sellada—
       y en nueve días dejó las fichas sin que nadie las mantuviera. La v4
       sella por PROPÓSITO: si abre algo va en `claves`, si no va en `fichas`.
       Esa pregunta se contesta sin pensar, y es lo único que de verdad evita
       que una contraseña caiga en el lugar equivocado. */
    selladas: ["claves"]
  },

  remate: {
    projectId: "remate-acbc9",
    apiKey: "AIzaSyB2ZT8nLzhcejyqdOA1Ipuwaipm3KTAaRU",
    mail: "FB_REMATE_MAIL",
    clave: "FB_REMATE_CLAVE",
    /* `reportes` entra el 2026-09-13, con las reglas v0.9 publicadas: es donde
       un administrador de remate deja una falla vista desde donde la vio. El
       agente la LEE y no la escribe —lo dice el CLAUDE.md del proyecto y lo
       aplica la regla—, y para saber qué reporte ya trajo se mira el campo
       `origen` del pendiente que creó en el panel. */
    colecciones: ["config", "categorias", "productos", "pedidos", "ventas",
                  "metodosPago", "lucesRegistro", "usuarios", "reportes",
                  // v1.1 (8-oct-2026): quien compró sin llave (venta directa).
                  "compradores"],
    /* `llaves`: el código ES la credencial del comprador — lo dice la regla.
       `documentos`: datos de terceros, que por decisión del proyecto no salen
       ni al catálogo público.
       `avisos_contacto` (30-sep-2026): la clave de CallMeBot de cada persona.
       Se LEE de a una y sólo para mandarle un aviso: ver `contactoAviso`. */
    selladas: ["llaves", "documentos", "avisos_contacto"],
    avisos: "avisos_contacto"
  },

  casayourte: {
    projectId: "casayourte-mauro",
    apiKey: "AIzaSyDDD_xvpC4I_ec2OZymyDqVsm1K0ISTr4Q",
    mail: "FB_CASAYOURTE_MAIL",
    clave: "FB_CASAYOURTE_CLAVE",
    /* `reportes` entra el 2026-09-15 con el circuito de reportar una falla,
       molde de remate. El agente la LEE y no la escribe —lo dice el CLAUDE.md
       del proyecto y lo aplica la regla—, y para saber qué reporte ya trajo se
       mira el campo `origen` del pendiente que creó en el panel. */
    /* `consultas` (27-oct-2026): las consultas de clientes y su conversación.
       El agente las lee y las crea o completa (con copia en `_historial`) para
       preparar las respuestas; llevan el contacto de una persona: no se
       copian enteras a un chat. */
    /* `presupuestos`, `proveedores` y `presupuesto_pedidos` (3-nov-2026): pedir
       precio de materiales y comparar (presupuestos.html). El agente los lee y
       los crea o completa, con copia en `_historial`; borrar es de una persona. */
    /* `entregas` (17-nov-2026): el link de la propuesta para un cliente
       (propuesta.html?p=<token>; el token es el id y es la llave). El agente
       lo lee y lo crea o actualiza (Mauro: «incluye el agente»); CREAR uno
       pide la autorización de Mauro citada (`conAutorizacion`), porque sale
       hacia un cliente. Borrar, nunca. */
    /* `carpetas` (13-dic-2026): la carpeta del CLIENTE de un proyecto (acuerdos, documentos compartidos y
       pagos), que el cliente abre con su cuenta en cliente.html. El agente la lee y la crea o completa, con
       copia en `_historial`; CREAR una pide la autorización de Mauro (`conAutorizacion`): sale hacia un
       cliente. Lleva los mails de quien la abre: no se copia entera a un chat. */
    /* `codigo` (20-dic-2026, REGLAS.txt v16): el código del cálculo (calculo-geo, calculo-3d, pieza3d, octogono),
       que dejó el repo público. La fuente vive en el repo PRIVADO casayourtePrivado y su herramienta
       `subir-codigo.mjs` lo escribe acá (con copia en `_historial`, nunca borra) y en las copias
       `carpetas/<id>/codigo` y `entregas/<token>/codigo` (crearlas ahí pide `--autorizado`, como la carpeta). */
    colecciones: ["sitio", "albums", "usuarios", "reportes", "consultas",
                  "presupuestos", "proveedores", "presupuesto_pedidos", "entregas", "carpetas", "codigo", "_historial"],
    /* `calculos`: datos de clientes y medidas de obra, y detrás costos,
       márgenes y tarifas — lo que el CLAUDE.md del proyecto prohíbe publicar.
       `invitaciones`: mails de gente que todavía no entró.
       `avisos_contacto` (30-sep-2026): la clave de CallMeBot de cada persona.
       Se LEE de a una y sólo para mandarle un aviso: ver `contactoAviso`. */
    selladas: ["calculos", "invitaciones", "avisos_contacto"],
    avisos: "avisos_contacto",
    /* 7-nov-2026: `invitaciones` sigue sellada (ni listar ni leer), pero el
       agente CREA una de colaborador por `invitarEnSitio`, con la autorización
       de Mauro escrita adentro. La regla lo deja sólo así (REGLAS.txt). */
    invita: { coleccion: "invitaciones", permisos: ["albumes", "contenido", "taller", "publicar", "calculo", "consultas", "presupuestos"] },
    /* 13-dic-2026: `calculos` sigue sellada (ni listar ni leer), pero el agente CREA un proyecto por
       `crearEnSellada` (Mauro: «Lo creas vos quiere decir vos claude»), con la autorización escrita adentro
       y `creadoPor: "Claude"`. La regla (REGLAS.txt v15) deja sólo eso: crear, con estos campos. */
    creaEnSellada: { calculos: ["nombre", "cliente", "lugar", "notas", "datos", "forma", "creadoISO", "actualizadoISO"] },
    /* Desde el 19-oct-2026 el agente escribe también `sitio/publicado`
       (Mauro: «quiero que desde el chat puedas modificar el sitio público»),
       así que cada cambio deja antes su copia en `_historial`, como en Casa
       Verde. La regla (REGLAS.txt de CasaYourte) deja crear ahí y nada más. */
    historial: true,
    /* Los álbumes y sus fotos los EDITA libremente; CREAR o BORRAR uno pide
       la autorización de Mauro (19-oct-2026: «quiero que puedas crear y
       eliminar bajo mi autorización»). La regla no puede leer el chat, así
       que lo frena esta herramienta: sin `--autorizado "<lo que dijo>"` no
       crea ni borra, y lo que dijo queda en la entrada del historial. */
    conAutorizacion: ["albums", "entregas", "carpetas"],
    /* Las capturas y los audios de una consulta (consultas-2, 27-oct-2026,
       Mauro: «sacar fotos de las conversaciones de WhatsApp… copiar también
       los audios»): `adjuntar consultas <id> <archivo>` los guarda como bytes
       en `consultas/<id>/adjuntos/`. La regla deja al agente sólo crearlos.
       Desde presupuestos-2 (3-nov-2026) también los catálogos y capturas de
       cada pedido a un proveedor: `adjuntar presupuesto_pedidos <id> <imagen>`
       (la regla de ahí acepta sólo imágenes). */
    adjuntos: ["consultas", "presupuesto_pedidos"]
  },

  hilux: {
    projectId: "hilux-1b6f1",
    /* Pública por diseño, igual que las otras cuatro: identifica al proyecto
       ante la API y NO da permisos — eso lo hacen las reglas. La pasó Mauro
       el 2026-09-19 desde la consola. */
    apiKey: "AIzaSyBlig453HlCWZhgYs0j1k5ftY7DCVJvopI",
    mail: "FB_HILUX_MAIL",
    clave: "FB_HILUX_CLAVE",
    /* El primero del ecosistema donde el que escribe `reportes` es una
       APLICACIÓN ANDROID y no una página web. Cambia una cosa importante: la
       credencial no puede vivir en el código, porque el APK se descarga sin
       cuenta desde un repositorio público. La teclea Mauro en el teléfono.

       `reportes`: un documento por viaje, subido al terminarlo. El agente lo
       LEE y no lo escribe —un reporte es lo que midió el teléfono y no se
       toca—, y lo que el agente concluye va en `analisis`, que sí escribe.
       Es la primera base del ecosistema donde el agente escribe algo, y la
       separación en dos colecciones es lo que lo hace seguro: si un análisis
       sale mal, se rehace sin tocar el dato medido. */
    colecciones: ["reportes", "recorridos", "analisis"],
    /* **Y por eso `reportes` de acá NO es lo mismo que en los otros tres.**
       En remate, CasaYourte y Casa Verde un documento de `reportes` es una
       PERSONA diciendo que algo se rompió, y la ronda lo levanta para que se
       le escriba un pendiente. Acá es un VIAJE que subió el teléfono solo: no
       trae `gravedad`, ni `queEsperaba`, ni nada que reportar.

       Hasta el 2026-09-21 la ronda no distinguía —tomaba todas las bases
       menos el panel— y cada viaje aparecía como «reporte nuevo» con el
       título en blanco y un `?`. Dos por día, para siempre, pidiendo un
       pendiente que no tenía qué decir.

       Se declara acá, al lado de la colección, y no en una lista aparte en
       `ronda.mjs`: el que agregue una base nueva está mirando justo esto. Y
       se declara en POSITIVO —qué guarda— y no como una negación: el primer
       intento decía `reportesSonFallas: false` y con eso la ronda dejaba de
       entrar a esta base, así que si se caía no lo decía nadie. Lo corrigió
       Mauro el mismo día. Sin esta línea, `reportes` se asume fallas, que es
       lo que vale para los tres sitios. */
    reportesSon: "viajes",
    /* **`recorridos` entró el 2026-09-21 y da vuelta lo que decía acá.**
       Hasta esa fecha este comentario decía «el recorrido no sale del
       teléfono por ningún canal», que era cierto y era la regla de fondo del
       proyecto. Mauro la cambió a propósito —«por más que haya puntos o
       coordenadas»— porque en esta etapa quiere poder cruzar TODOS los datos
       desde el chat, y sin el recorrido la mitad de las preguntas no se
       pueden contestar: el relieve del camino, cuándo el motor hace fuerza,
       cuándo frena.

       Un documento por viaje, con los puntos en columnas paralelas y en
       deltas —unos 22 bytes por punto, 117 KiB para un viaje de 70 km— más
       la ficha del viaje al lado. El formato está en
       `sitd-hilux/lib/features/nube/recorrido.dart`, con las escalas
       adentro de cada documento para que uno viejo se siga leyendo.

       El agente lo LEE y no lo escribe, igual que `reportes`. Lo escribe el
       teléfono cuando Mauro toca el botón: no sube solo, y eso es a
       propósito. */
    /* Ninguna. Acá no hay credenciales ni datos de terceros. El recorrido SÍ
       está, desde el 2026-09-21 y por pedido explícito de Mauro — ver arriba.
       Si algún día se quiere volver a sellar, se agrega "recorridos" acá Y se
       le saca el `allow read` al agente en `firestore.rules` del proyecto: el
       archivo da el mensaje claro, la regla da la garantía. */
    selladas: []
  },

  tiempos: {
    projectId: "tiempos-71d42",
    /* La app de tiempos de Mauro y Florencia (29-sep-2026, línea L-tiempos).
       Pública por diseño, como las otras. */
    apiKey: "AIzaSyAjf8dxZMljfPDRcbyrUIkP0p_y0lNoCyI",
    mail: "FB_TIEMPOS_MAIL",
    clave: "FB_TIEMPOS_CLAVE",
    /* El agente lee lo común y las horas, y ESCRIBE `miembros/` al aprobar
       una solicitud: es lo único que escribe. Las tareas personales se las
       niega la regla (no hay cómo sellarlas por colección: es por campo). */
    /* `tareas`: el agente sólo puede leer las COMUNES, y listar la colección
       entera la regla lo rechaza (no puede probar que no hay una personal
       adentro). Desde el 9-nov-2026 se piden con una consulta filtrada
       (`filtradas`, abajo): entran al respaldo las comunes; las personales
       siguen siendo de su dueño y no salen. */
    /* v3 de las reglas (app-3, 29-sep-2026): lo cotidiano (`dias`), con quién
       están los chicos (`familia`, `turnos`) y sus actividades (`eventos`).
       Todo eso lo ven los dos y el agente. La agenda de cada uno (`agendas`)
       NO se baja: es de su dueño. Desde la v11 el agente la lee y la cambia
       de a una, sólo si su dueño lo encendió (ver `deAUno`, abajo). */
    /* v4 (app-4): los acuerdos de tiempo, la plata, lo que propone el agente
       y sus observaciones. La plata el agente la LEE; lo que quiere agregar
       lo escribe en `propuestas` y una persona lo aprueba desde la app. */
    /* v25 (16-nov-2026, plan «Timón» etapa 4): `items`, la forma única hacia
       la que migran los tipos (hoy sólo `tarea`), en espacios `familia` y
       `p-<uid>`. Como `tareas`: el agente lee y respalda SÓLO lo de familia
       (consulta filtrada); lo personal es de su dueño y no sale. */
    /* v28 (6-dic-2026): `comentarios`, lo que Mauro y Florencia (y el agente)
       comentan en cada ficha de una exploración. Lo leen los tres: entra al
       respaldo. */
    filtradas: { tareas: ["alcance", "comun"], items: ["espacio", "familia"] },
    colecciones: ["miembros", "solicitudes", "sesiones", "familia", "turnos", "eventos", "dias",
                  "bloques", "marcas", "movimientos", "recurrentes", "propuestas", "auditoria",
                  "reportes", "_historial", "alertas", "deseos", "extractos", "mensajes", "tareas", "items", "comentarios"],
    /* v14 (10-oct-2026, tiempos:V12): `extractos`, lo que dice cada banco
       línea por línea. El agente las carga (`extractos.mjs`) y las clasifica
       mientras están pendientes; registrarlas es de una persona. */
    /* v9 (app-13, 5-oct-2026): `alertas` (recordatorios y alarmas de cada
       uno, que la ronda manda por WhatsApp) y `deseos` (la lista de deseos,
       que Claude coordina con el otro). Las dos las lee el agente. */
    /* Desde app-5 (29-sep-2026) `tiempos` SÍ tiene reportes: el globo 💡 de
       la app escribe sugerencias y fallas en `reportes/`, con la forma de los
       sitios (`tipo` pedido/falla). Hasta entonces se vigilaban las
       `sesiones`, sólo para saber que la base estaba viva; ahora se cruza
       como cualquier sitio y cada uno entra como pendiente del panel. */
    /* `enlace_llave` (v22, 28-oct-2026, pizarra-75): el código que firma lo que
       se mandan las Pizarras cerca. Lo leen sólo los teléfonos de la familia;
       la regla se lo niega al agente y esto da el mensaje claro. */
    /* `hoy` (v25, 16-nov-2026): el documento materializado del widget
       (regla 3 de ARQUITECTURA.md). Resume TODOS los espacios de una
       persona, también los personales: lo escribe y lo lee sólo su dueño,
       y la regla se lo niega al agente, como a `agendas`. */
    selladas: ["agendas", "enlace_llave", "hoy"],
    /* v11 de las reglas (8-oct-2026, Mauro: «quiero que la IA pueda
       organizar mi agenda editando los contenidos»). `agendas` SIGUE sellada
       como colección —listarla trae la de los dos, y eso no se hace nunca—,
       pero UNA agenda se lee y se cambia por su id: la regla deja hacerlo
       sólo si su dueño encendió «Claude organiza mi agenda» (`agente: true`).
       Lo usa `herramientas/agenda.mjs`. */
    deAUno: ["agendas"],
    /* Lo PRIVADO no deja su copia en `_historial`, que leen los dos: la
       agenda de Mauro (y sus alertas) copiada ahí la vería Florencia. Va a
       `agendas/{dueño}/copias`, que lee sólo el dueño. Cada función dice de
       quién es el documento; si no se sabe, no se cambia nada. */
    privadas: {
      agendas: (partes, id) => (partes.length === 1 ? id : null),
      alertas: (partes, id, antes, pedido) => (antes.uid && antes.uid.stringValue) || pedido.uid || null
    },
    /* v23 (28-oct-2026, el gestor de la charla, `charla.mjs limpiar`): borrar
       un audio, un archivo o una llamada NO deja copia en `_historial`. Pesan
       hasta 1 MiB (no entran en la copia) y son temporales por diseño (la
       Pizarra los borra a los 7 o 30 días); el MENSAJE que los nombra sí deja
       la suya. El agente sólo los borra: la regla no le deja crearlos. */
    efimeras: ["audios", "archivos", "llamadas"],
    historial: true
  },

  casaverde: {
    projectId: "casaverde-20",
    apiKey: "AIzaSyDG12FsMYyGVzkodq07N1SSWQfMcTJ-3yM",
    mail: "FB_CASAVERDE_MAIL",
    clave: "FB_CASAVERDE_CLAVE",
    /* `reportes` entra el 2026-09-15 con el circuito de reportar una falla.
       El agente la LEE y no la escribe, igual que en los otros dos sitios. */
    colecciones: ["cabanas", "espacios_comunes", "disponibilidad", "actividades",
                  "grupos", "recuerdos", "usuarios", "reportes",
                  "reservas", "chequeos", "clientes", "huespedes", "comunicaciones",
                  "pagos", "movimientos", "liquidaciones", "cierres", "honorarios",
                  // 18-oct-2026: los pedidos de alquiler de Facebook
                  // (herramientas/facebook.mjs). Los escribe el agente.
                  "pedidos_alquiler", "cambios_reserva",
                  // 9-nov-2026 (revisión de arquitectura): faltaban en el
                  // respaldo diario. `sesiones` son las horas registradas de
                  // donde salen los honorarios (203 al 9-nov): si se perdían,
                  // no había copia. Las demás, chicas pero propias del sitio.
                  "sesiones", "estado_usuario", "airbnb_estado", "pedidos_busqueda",
                  "comunicaciones_lecturas", "recuerdos_contactos",
                  // 30-nov-2026: los informes de ingresos de Airbnb, con el PDF adentro (informes-airbnb.html).
                  "informes_airbnb", "tarifas",
                  // 30-nov-2026: el control del MEI de Esteban (mei.html): los depósitos y los valores estimados del año. El agente LEE, no escribe.
                  "mei", "mei_depositos",
                  // 7-dic-2026: las reservas del parrillero (la-casa-3). Públicas y sin nombres.
                  "parrillero",
                  "_historial"],
    /* Hasta el 29-sep-2026 eran tres familias selladas: credenciales, el
       libro del negocio y la gente. Ese día Mauro abrió las dos últimas
       —«para poder ayudar a gestionar, y planificar»— y quedó sellado sólo
       lo que ABRE algo:
       · `claves_recuerdos` — la clave del QR del huésped;
       · `config/integraciones` — claves de terceros; `config/airbnb` — las
         direcciones .ics, que llevan su propia clave. La REGLA cierra
         `config` entero salvo `config/fiscal`; acá se nombran los dos que
         abren algo, para que el mensaje diga por qué;
       · `avisos_contacto` — la clave de CallMeBot de cada persona.
       Lo que se abrió son datos de personas (LGPD): se leen para trabajar,
       no se copian enteros a un chat. */
    /* 7-dic-2026 (Mauro: «que Claude pueda ordenar también las claves del QR»): `claves_recuerdos` sale de
       `selladas`; la regla [HUESPEDES] de Casa Verde se la abre al agente (leer y escribir, con copia en
       `_historial`). Una clave abre sólo escribir un recuerdo moderado o reservar el parrillero. NO entra a
       `colecciones` a propósito: las claves no se depositan en la bodega (git no olvida); tampoco
       `parrillero_claves`, que guarda la clave de cada reserva del parrillero. */
    selladas: [
      "config/integraciones", "config/airbnb", "avisos_contacto"
    ],
    /* `avisos_contacto` sigue sellada para LISTAR, leer por la línea de
       comandos y escribir. Desde el 30-sep-2026 hay UNA puerta: el agente
       trae el contacto de UNA persona, por su uid, para mandarle un aviso por
       WhatsApp (`contactoAviso`, pedido de Mauro). La regla le da `get` y
       nada más. */
    avisos: "avisos_contacto",
    /* Desde el 29-sep-2026 el agente ESCRIBE acá (pedido de Mauro: «gestionar
       y editar todo»), con historial de cada cambio. Los `cierres` no: son
       el registro de los balances y la regla los hace inmutables para todos. */
    historial: true,
    soloLectura: ["cierres"],
    /* Desde el 30-nov-2026 hay UNA puerta a `config/airbnb`
       (que sigue en `selladas` para leer, listar y escribir por la línea de
       comandos): los calendarios .ics de Airbnb de cada cabaña. Ver `calendariosAirbnb`
       y `ponerCalendario`. La regla le da `get` y crear/editar, y nada más. */
    calendarios: "config/airbnb",
    /* Desde el 19-oct-2026 (pizarra-42): TODAS las notificaciones del teléfono
       de captura, para que la ronda las clasifique (`notificaciones.mjs`). Sin
       copia en `_historial` al marcarlas o borrarlas, y fuera de `colecciones`
       a propósito: no se respaldan en la bodega, que es git y no olvida. */
    efimeras: ["notificaciones"]
  },

  /* paseo (31-oct-2026, Mauro: «un nuevo repositorio para gestionar lo del
     paseo primero de mayo… la parte pública de los locales para alquiler»).
     La base es el proyecto «Pruebas» de Firebase: el sitio lee y el admin
     escribe `albumes/general-flores`. El usuario del agente entró el mismo
     día, con la contraseña compartida. Desde las reglas v1 (publicadas el
     mismo día) escriben Mauro y el agente, y cada cambio del agente deja
     antes su copia en `_historial` (crear, nunca editar ni borrar). Listar
     `albumes` lo deja la v2. No guarda fallas: lo que se vigila son sus
     álbumes, que no se cruzan con los pendientes. */
  /* harmonia = BandoMaps (7-nov-2026, Mauro: «utilicemos esta base para
     generar todos los respaldos del sitio… una estructura que tenga mayor
     solidez y funcionalidades de administración»). La clave del panel sigue
     siendo `harmonia`; la base es tocatoca-621a5 y el código vive en
     masotromauro-ai/tocatoca. UNA base para el sitio estable y el de
     desarrollo (BASE.md de tocatoca). El agente lee todo; escribe sólo lo de
     la migración (invitaciones, clases, progreso, historico) con copia previa. */
  harmonia: {
    projectId: "tocatoca-621a5",
    apiKey: "AIzaSyDdBEPqcKk9815MS2CdOlaFHmJcEup2UFU",
    mail: "FB_TOCATOCA_MAIL",
    clave: "FB_TOCATOCA_CLAVE",
    colecciones: ["usuarios", "invitaciones", "config", "clases", "progreso", "historico", "ingresos", "reportes", "canciones", "contenido", "habilitaciones"],
    coleccionVigilada: "reportes",
    selladas: [],
    historial: true
  },

  paseo: {
    projectId: "pruebas-db555",
    apiKey: "AIzaSyAyrHTkm8k2iv_14eQKKCrFyOrgD9mwgHo",
    mail: "FB_PASEO_MAIL",
    clave: "FB_PASEO_CLAVE",
    colecciones: ["albumes"],
    coleccionVigilada: "albumes",
    reportesSon: "álbumes",
    selladas: [],
    historial: true
  },

  /* roli (14-nov-2026, Mauro: «cree la base de datos para mirar todas las
     informaciones sensibles que se muestran sobre el desarrollo de Roli… un
     logueo común con mail y contraseña»). Proyecto `roli-467a4`; el sitio vive
     en `maurogasta-crypto/roli` (index.html, firestore.rules). El agente lee
     todo y crea lo mismo que una persona con ficha; la ficha `usuarios/` la
     escribe sólo Mauro. Nada de acá abre algo (como en harmonia: las fichas sólo
     dicen rol y nombre), así que no hay colecciones selladas; las reglas v2
     dejan leer `usuarios` al agente y el archivo dice lo mismo. */
  roli: {
    projectId: "roli-467a4",
    apiKey: "AIzaSyBJHfPcCoYZkm7As--nMxeVieqFEKduAMk",
    mail: "FB_ROLI_MAIL",
    clave: "FB_ROLI_CLAVE",
    colecciones: ["calibraciones", "partidas", "notas", "pedidosFichas"],
    coleccionVigilada: "calibraciones",
    reportesSon: "calibraciones",
    selladas: [],
    historial: true
  },

  /* casapuntos (1-dic-2026, Mauro: «el repositorio datos en mi ecosistema de
     apps», «tiene que agregar a datos y al panel»). Proyecto `casapuntos-743e8`;
     el sitio vive en `maurogasta-crypto/casapuntos` (index.html, firestore.rules).
     Es el tablero de puntos de los chicos: tareas del hogar, puntos y el canje
     de un premio que confirma un adulto. `hogar/config` (chicos, actividades), `hogar/pin` (sólo la huella del código de cuatro dígitos),
     `movimientos/` (el registro de cada tarea, premio y pedido: se crea y se lee, nunca
     se edita) y `usuarios/` con la ficha de la cuenta de la casa (una sola sesión para todos), que
     escribe sólo Mauro. El agente lee todo y puede cambiar `hogar/config`; no escribe
     movimientos: los puntos son de la casa. Nada de acá abre algo (el PIN de canje
     es una comodidad entre adultos, no una credencial), así que no hay selladas. */
  casapuntos: {
    projectId: "casapuntos-743e8",
    apiKey: "AIzaSyD7N5xyOLqGQfT_UP-oJDWI5wUUusUjZNI",
    mail: "FB_CASAPUNTOS_MAIL",
    clave: "FB_CASAPUNTOS_CLAVE",
    colecciones: ["hogar", "movimientos", "usuarios", "tele", "actividades", "agenda"],
    reportesSon: "puntos",
    selladas: [],
    historial: false
  }
};

const ex = (m) => { console.error("\n✖ " + m + "\n"); process.exit(1); };
/* Lo mismo que `ex` pero devolviendo el control a quien llamó. `ex` mata el
   proceso y por eso NO se puede atrapar: ver el comentario de `entrarCrudo`. */
const lanzar = (m) => { throw new Error(m); };

/* ── El guardia ──────────────────────────────────────────────────────────────
   Cinturón de seguridad, no cerradura: la cerradura son las reglas. Existe
   para que un error de tipeo falle acá, con un mensaje claro, en vez de irse
   a la red y volver con un 403 que hay que interpretar.

   Dos formas de alcanzar una ruta, y las dos hacen falta:
     · el sello es el principio de la ruta — «claves» sella `claves/x/sub/y`;
     · el sello vive ADENTRO de lo que se está por listar — «config/integraciones»
       sella el listado de `config`, porque listar la colección devolvería ese
       documento igual. Un documento suelto de `config` (config/sitio) pasa. */
function guardia(cfg, coleccion, id) {
  const partes = String(coleccion || "").split("/").filter(Boolean);
  if (id) partes.push(String(id));
  for (const sello of cfg.selladas) {
    const s = sello.split("/").filter(Boolean);
    /* `deAUno`: un documento por su id, y lo que cuelga de él, sí; la
       colección entera no. La garantía de que ese documento se puede tocar
       la da la regla (en tiempos, que su dueño lo haya permitido). */
    if ((cfg.deAUno || []).includes(sello) && s.length === 1 && partes[0] === s[0] && partes.length >= 2) continue;
    const esPrefijo = s.every((x, i) => partes[i] === x);
    const estaAdentro = !id && partes.every((x, i) => s[i] === x);
    if (esPrefijo || estaAdentro) {
      ex(`«${sello}» está sellada y el agente no la toca.\n`
       + `  Ahí viven credenciales o datos de personas. Lo decidió Mauro el\n`
       + `  2026-09-11 y lo aplican las reglas de Firestore, no este archivo.\n`
       + `  Si hace falta un dato de ahí, se le pregunta a él.`);
    }
  }
}

/* ── Entrar ──────────────────────────────────────────────────────────────────
   Con mail y contraseña, como cualquier persona. NO con una cuenta de servicio:
   una cuenta de servicio saltea TODAS las reglas, y entonces la bóveda dejaría
   de estar sellada. Es la diferencia entre una puerta cerrada y no tener
   puerta. Ver la conversación del 2026-09-11 y remate/CLAUDE.md.

   Primero se mira la variable propia del proyecto; si no está, la compartida.
   El orden es ése para que un proyecto se pueda separar el día que lo necesite
   sin tocar a los otros tres. */
function credenciales(cfg) {
  return {
    mail: process.env[cfg.mail] || process.env[MAIL_COMPARTIDO] || process.env[MAIL_HEREDADO],
    clave: process.env[cfg.clave] || process.env[CLAVE_COMPARTIDA] || process.env[CLAVE_HEREDADA]
  };
}

/* `entrarCrudo` LANZA; `entrar` corta el proceso; `entrarSuave` informa.
   Los tres hacen el mismo login y existen por separado desde el 2026-09-20,
   por una falla concreta: `entrar` terminaba en `ex()`, que hace
   `process.exit(1)`, y eso **no se puede atrapar con un try/catch**. La ronda
   tenía uno alrededor de su login por base, escrito justamente para que una
   base caída saliera en FUENTES y no volteara la corrida — y no servía para
   nada, porque el proceso moría antes del catch.

   No era teórico: el 2026-09-19 entró `hilux` a `PROYECTOS`, que es un cambio
   correcto, y el usuario del agente todavía no estaba dado de alta en esa base.
   La ronda diaria dejó de correr ENTERA, sin imprimir una línea del panel,
   durante los días que nadie la miró. Una base sin dar de alta tiene que ser un
   renglón en FUENTES, no el fin de la corrida.

   Para la línea de comandos, morir con un mensaje claro sigue siendo lo
   correcto: ahí no hay nada más que hacer. Por eso `entrar` no cambia. */
async function entrarCrudo(cfg) {
  const { mail, clave } = credenciales(cfg);
  if (!mail || !clave) {
    lanzar(`faltan las credenciales del agente para este proyecto.\n`
     + `  Sirve CUALQUIERA de estos pares, y con uno alcanza para las cuatro bases:\n`
     + `    ${MAIL_COMPARTIDO} y ${CLAVE_COMPARTIDA}   (el nombre bueno)\n`
     + `    ${MAIL_HEREDADO} y ${CLAVE_HEREDADA}   (el primero que hubo, sigue andando)\n`
     + `    ${cfg.mail} y ${cfg.clave}   (sólo si algún día hay que separar esta base)\n`
     + `  Las carga Mauro en la configuración del entorno de Claude Code, en la web.\n`
     + `  Ningún chat pide ese valor ni lo escribe en ningún lado.`);
  }
  const r = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${cfg.apiKey}`,
    { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: mail, password: clave, returnSecureToken: true }) });
  const j = await r.json();
  if (!r.ok) {
    /* El mensaje de Firebase se repite tal cual PERO nunca el valor enviado. */
    const m = (j.error && j.error.message) || r.status;
    if (String(m).includes("INVALID_LOGIN_CREDENTIALS") || String(m).includes("EMAIL_NOT_FOUND")) {
      lanzar(`no se pudo entrar a «${cfg.projectId}»: ${m}\n`
       + `  El usuario del agente se da de alta EN CADA proyecto de Firebase, a mano.\n`
       + `  Que ande en una base no quiere decir que exista en esta.\n`
       + `  El paso a paso: herramientas/ACCESO-A-LAS-BASES.md`);
    }
    lanzar(`no se pudo entrar a «${cfg.projectId}»: ${m}`);
  }
  return { token: j.idToken, uid: j.localId, mail: j.email };
}

/* La de siempre, para la línea de comandos: mismo mensaje, mismo corte. */
async function entrar(cfg) {
  try {
    return await entrarCrudo(cfg);
  } catch (e) {
    ex(e && e.message ? e.message : String(e));
  }
}

/* La que usa la ronda: nunca corta, siempre contesta. El mismo par
   `{ ok, motivo }` que ya devuelve `listarSuave` allá, para que una base que
   no deja entrar y una colección que no deja listar se informen igual. */
async function entrarSuave(cfg) {
  try {
    return { ok: true, motivo: "", sesion: await entrarCrudo(cfg) };
  } catch (e) {
    return { ok: false, motivo: e && e.message ? e.message : String(e), sesion: null };
  }
}

/* ── Traducir entre JSON común y el formato de Firestore ─────────────────────
   Firestore REST no acepta JSON a secas: cada valor va etiquetado con su tipo.
   Estas dos funciones son la única parte fea del archivo y están juntas a
   propósito, para que se lean como un par. */
/* Dos formas especiales, para escribir SIN cambiarle el tipo a lo que ya está
   (29-sep-2026, para completar reservas de Casa Verde):
   · { $timestamp: "2026-09-29T12:00:00Z" } → una fecha de Firestore, no un
     texto. El historial de una reserva guarda fechas, y la pantalla de Casa
     Verde las lee con `.toDate()`: un texto ahí la rompe.
   · { $crudo: <valor de Firestore> } → se manda tal cual. Es lo que deja
     AGREGAR un renglón a una lista sin reescribir los anteriores: se leen
     crudos (`leerCrudo`) y se devuelven crudos, con sus tipos intactos. */
/* Lo que se puede adjuntar y cómo se nombra: la MISMA forma y el MISMO techo
   que exigen la regla de `adjuntos` y `consultas.html` de CasaYourte. */
export const MAXIMO_ADJUNTO = 900000;
const MIMES = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp",
  ogg: "audio/ogg", opus: "audio/ogg", oga: "audio/ogg", m4a: "audio/mp4", mp4: "audio/mp4",
  aac: "audio/aac", mp3: "audio/mpeg", wav: "audio/wav", amr: "audio/amr" };
export function adjuntoDe(archivo, datos) {
  const nombre = String(archivo).split(/[\\/]/).pop().slice(0, 120);
  const mime = MIMES[(nombre.split(".").pop() || "").toLowerCase()];
  if (!mime) ex(`«${nombre}»: sólo imágenes (jpg, png, webp) y audios (ogg, opus, m4a, mp3, aac, wav, amr).`);
  if (datos.length > MAXIMO_ADJUNTO) ex(`«${nombre}» pesa ${Math.round(datos.length / 1024)} KB: el techo es ${Math.round(MAXIMO_ADJUNTO / 1024)} KB. Achicalo antes.`);
  return { tipo: mime.startsWith("image/") ? "imagen" : "audio", mime, nombre, datos: new Uint8Array(datos) };
}

function aFirestore(v) {
  if (v && typeof v === "object" && !Array.isArray(v)) {
    const k = Object.keys(v);
    if (k.length === 1 && k[0] === "$timestamp") return { timestampValue: new Date(v.$timestamp).toISOString() };
    if (k.length === 1 && k[0] === "$crudo") return v.$crudo;
  }
  if (v === null || v === undefined) return { nullValue: null };
  // Bytes (27-oct-2026, `adjuntar`): un Buffer va como `bytesValue`, en base64.
  if (v instanceof Uint8Array) return { bytesValue: Buffer.from(v).toString("base64") };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number")
    return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(aFirestore) } };
  if (typeof v === "object") return { mapValue: { fields: campos(v) } };
  return { stringValue: String(v) };
}
const campos = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, aFirestore(v)]));

function deFirestore(v) {
  if (!v || typeof v !== "object") return null;
  if ("nullValue" in v) return null;
  if ("booleanValue" in v) return v.booleanValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("bytesValue" in v) return v.bytesValue;   // base64, como viene (los audios del handy de Tiempos)
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(deFirestore);
  if ("mapValue" in v) return objeto(v.mapValue.fields || {});
  return v.stringValue ?? null;
}
const objeto = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, deFirestore(v)]));

/* ── Hablar con Firestore ────────────────────────────────────────────────────*/
const RAIZ = (p) => `https://firestore.googleapis.com/v1/projects/${p}/databases/(default)/documents`;

async function pedir(cfg, sesion, ruta, opciones = {}) {
  const r = await fetch(RAIZ(cfg.projectId) + ruta, {
    ...opciones,
    headers: { "Content-Type": "application/json",
               Authorization: "Bearer " + sesion.token, ...(opciones.headers || {}) }
  });
  if (r.status === 404 && (opciones.method || "GET") === "GET") return null;
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const m = (j.error && j.error.message) || r.status;
    if (r.status === 403 && opciones.suave) throw Object.assign(new Error("las reglas dijeron que no: " + m), { suave: true });
    // Suave también para lo demás (9-oct-2026, el buzón de avisos): quien pide
    // suave decide qué hacer con el error, en vez de que se corte el proceso.
    if (opciones.suave) throw Object.assign(new Error(`Firestore contestó ${r.status}: ${m}`), { suave: true, codigo: r.status });
    if (r.status === 403) {
      ex(`las reglas dijeron que no: ${m}\n`
       + `  No es un problema de este archivo. O la colección está sellada, o el\n`
       + `  usuario del agente todavía no está en las reglas publicadas de\n`
       + `  «${cfg.projectId}». Ver herramientas/ACCESO-A-LAS-BASES.md`);
    }
    ex(`Firestore contestó ${r.status}: ${m}`);
  }
  return j;
}

/* Lista una colección entera, paginando. Sin `orderBy`: se ordena en memoria,
   que es lo que hace el panel y evita pedir un índice por veinte documentos. */
/* Una colección que la regla no deja LISTAR entera, pero sí consultar con un
   filtro que la regla puede probar (9-nov-2026, revisión de arquitectura): las
   `tareas` de Tiempos, de las que el agente lee sólo las comunes. Se declara en
   `filtradas` del proyecto: { coleccion: [campo, valor] }. Sin esto, las tareas
   —el corazón de Timón— no tenían respaldo. */
function cuerpoFiltrado(coleccion, [campo, valor]) {
  return { structuredQuery: { from: [{ collectionId: coleccion }],
    where: { fieldFilter: { field: { fieldPath: campo }, op: "EQUAL", value: { stringValue: String(valor) } } } } };
}
const filtroDe = (cfg, coleccion) => (cfg.filtradas || {})[coleccion] || null;

async function listar(cfg, sesion, coleccion, suave = false, campos = null) {
  guardia(cfg, coleccion);
  const filtro = filtroDe(cfg, coleccion);
  if (filtro) {
    const j = await pedir(cfg, sesion, ":runQuery", { method: "POST", suave, body: JSON.stringify(cuerpoFiltrado(coleccion, filtro)) });
    return (Array.isArray(j) ? j : []).filter((x) => x.document).map((x) => ({ id: x.document.name.split("/").pop(), ...objeto(x.document.fields || {}) }));
  }
  const salida = [];
  let token = "";
  // `campos`: sólo esos (una máscara), para saber QUÉ hay sin bajar los bytes de un audio (charla-5).
  const mascara = campos ? campos.map((c) => "&mask.fieldPaths=" + encodeURIComponent(c)).join("") : "";
  do {
    const q = "?pageSize=300" + mascara + (token ? "&pageToken=" + encodeURIComponent(token) : "");
    const j = await pedir(cfg, sesion, "/" + coleccion + q, { suave });
    for (const d of (j && j.documents) || []) {
      salida.push({ id: d.name.split("/").pop(), ...objeto(d.fields || {}) });
    }
    token = (j && j.nextPageToken) || "";
  } while (token);
  return salida;
}

/* El documento CRUDO, con los tipos de Firestore: para agregarle a una
   lista sin tocar lo que ya tiene (ver `$crudo` en aFirestore). */
const leerCrudo = async (cfg, sesion, coleccion, id) => {
  guardia(cfg, coleccion, id);
  const d = await pedir(cfg, sesion, `/${coleccion}/${encodeURIComponent(id)}`);
  return d ? (d.fields || {}) : null;
};

const leerUno = async (cfg, sesion, coleccion, id, suave = false) => {
  guardia(cfg, coleccion, id);
  const d = await pedir(cfg, sesion, `/${coleccion}/${encodeURIComponent(id)}`, { suave });
  return d ? { id, ...objeto(d.fields || {}) } : null;
};

/* ── El contacto de WhatsApp de UNA persona (30-sep-2026) ────────────────────
   La única puerta a `avisos_contacto`, que sigue en `selladas`: listarla,
   leerla por la línea de comandos o escribirla siguen frenando en el guardia.

   Pedido de Mauro, 29 y 30-sep-2026: que el agente pueda escribirle por
   CallMeBot a cualquier persona registrada del ecosistema cuando en una ronda
   aparezca algo que le concierna. La clave de CallMeBot de una persona sólo
   sirve para mandarle mensajes A ESE MISMO NÚMERO, así que leerla no le abre
   al agente nada que no sea eso.

   Tres cosas que no se aflojan, y por qué:
   · de a UNA, por uid: la regla da `get` y no `list`, así que no hay forma de
     bajarse la colección entera ni por error;
   · NUNCA se imprime: esto devuelve el contacto a quien llama
     (`herramientas/avisos.mjs`), que lo manda a la función de Netlify y lo
     olvida. No va a un archivo, ni a un respaldo, ni a un chat;
   · NUNCA corta el proceso: una base donde la regla todavía no se publicó
     tiene que ser un renglón («las reglas dijeron que no»), no el fin de la
     ronda — la misma lección que `entrarSuave`.

   Devuelve { ok, motivo, contacto } con contacto = { telefono, apikey,
   agente, nombre } o null si la persona no cargó nada. */
async function contactoAviso(cfg, sesion, uid) {
  if (!cfg.avisos) return { ok: false, motivo: `${cfg.projectId} no tiene avisos por WhatsApp`, contacto: null };
  if (!uid || /[/]/.test(String(uid))) return { ok: false, motivo: "uid inválido", contacto: null };
  try {
    const r = await fetch(RAIZ(cfg.projectId) + `/${cfg.avisos}/${encodeURIComponent(uid)}`,
      { headers: { Authorization: "Bearer " + sesion.token } });
    if (r.status === 404) return { ok: true, motivo: "", contacto: null };
    if (r.status === 403) return { ok: false, motivo: "las reglas dijeron que no (¿se publicaron las de avisos?)", contacto: null };
    if (!r.ok) return { ok: false, motivo: `Firestore contestó ${r.status}`, contacto: null };
    const d = objeto(((await r.json()) || {}).fields || {});
    return { ok: true, motivo: "", contacto: {
      telefono: String(d.telefono || ""), apikey: String(d.apikey || ""),
      agente: d.agente === true, nombre: String(d.nombre || "") } };
  } catch (e) {
    return { ok: false, motivo: "red: " + (e && e.message ? e.message : String(e)), contacto: null };
  }
}

/* ── Los calendarios .ics de Airbnb (30-nov-2026) ────────────────────────────
   La puerta a `config/airbnb`, que sigue en `selladas`: leerla, listarla o
   escribirla por la línea de comandos siguen frenando en el guardia.

   Pedido de Mauro, 30-nov-2026: «haz la modificación en la base para modificar
   y ordenar el calendario» (la Tiny no tenía calendario de Airbnb y el agente no
   podía ni ver cuáles cabañas lo tienen). Es el mismo molde que
   `contactoAviso`: una puerta angosta en vez de abrir la colección.

   Lo que no se afloja, y por qué:
   · NUNCA se imprime una dirección: el .ics de Airbnb lleva su propia clave
     (`?s=…`) y el código de cada reserva. Esto devuelve sólo si hay una, de qué
     sitio es y cuántos caracteres tiene; nada que se pueda copiar;
   · sólo direcciones .ics de Airbnb, por https: sin ese filtro, la función
     `airbnb-ical` del servidor sería un proxy abierto;
   · cada cambio deja ANTES su copia en `_historial` (sin copia no hay cambio);
   · sólo se toca UNA cabaña por vez y la cabaña tiene que existir.
   La dirección la trae quien llama (de una variable de entorno, no de la línea
   de comandos, para que no quede en el historial del intérprete). Lo mejor
   sigue siendo cargarla desde el botón Airbnb del panel. */
const ICS_ID = /^[A-Za-z0-9_-]{1,40}$/;
const esIcsAirbnb = (u) => {
  try {
    const x = new URL(String(u));
    return x.protocol === "https:" && /^(www\.)?airbnb\.(com(\.[a-z]{2})?|[a-z]{2,3})$/i.test(x.hostname) && /\.ics$/i.test(x.pathname);
  } catch { return false; }
};
const sinClave = (u) => {
  try { const x = new URL(String(u)); return { sitio: x.hostname, largo: String(u).length }; }
  catch { return { sitio: "?", largo: String(u || "").length }; }
};
const ICAL_PROPIO = "https://serene-scone-76bd4e.netlify.app/.netlify/functions/ical-cabana?c=";

async function leerIcsAirbnb(cfg, sesion) {
  const r = await fetch(RAIZ(cfg.projectId) + "/config/airbnb", { headers: { Authorization: "Bearer " + sesion.token } });
  if (r.status === 404) return { ok: true, motivo: "", ics: {}, resto: {} };
  if (r.status === 403) return { ok: false, motivo: "las reglas dijeron que no (¿se publicó la regla de config/airbnb?)", ics: {}, resto: {} };
  if (!r.ok) return { ok: false, motivo: `Firestore contestó ${r.status}`, ics: {}, resto: {} };
  const d = objeto(((await r.json()) || {}).fields || {});
  const { ics, ...resto } = d;
  return { ok: true, motivo: "", ics: (ics && typeof ics === "object") ? ics : {}, resto };
}

/* Para OTRA herramienta (reservas.mjs airbnb, 30-nov-2026: «haz la sincronización de los
   calendarios en cada corrida automática»): las direcciones, para pedirlas y olvidarlas. Igual
   que `contactoAviso`: no se imprimen, no van a un archivo ni a un respaldo ni a un chat. */
async function icsAirbnbParaSincronizar(cfg, sesion) {
  if (!cfg.calendarios) return { ok: false, motivo: `${cfg.projectId} no tiene calendarios de Airbnb`, ics: {} };
  const lec = await leerIcsAirbnb(cfg, sesion);
  const ics = Object.fromEntries(Object.entries(lec.ics).filter(([, u]) => esIcsAirbnb(u)));
  return { ok: lec.ok, motivo: lec.motivo, ics };
}

/* El estado de cada cabaña, SIN direcciones: { id, nombre, tiene, sitio, largo,
   propio, directas, bloqueadas, faltan, revisadoEn }. Nunca corta el proceso. */
async function calendariosAirbnb(cfg, sesion) {
  if (!cfg.calendarios) return { ok: false, motivo: `${cfg.projectId} no tiene calendarios de Airbnb`, cabanas: [] };
  const lec = await leerIcsAirbnb(cfg, sesion);
  const cabs = (await listar(cfg, sesion, "cabanas")).filter((c) => c.activa !== false)
    .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));
  const out = [];
  for (const c of cabs) {
    const u = lec.ics[c.id];
    const est = await leerUno(cfg, sesion, "airbnb_estado", c.id, true).catch(() => null);
    out.push({ id: c.id, nombre: (c.nombre && (c.nombre.es || c.nombre.pt || c.nombre.en)) || c.id,
      tiene: lec.ok ? !!u : null, ...(u ? sinClave(u) : {}), propio: ICAL_PROPIO + c.id,
      ...(est ? { directas: est.directas, bloqueadas: est.bloqueadas, faltan: (est.faltan || []).length, revisadoEn: est.revisadoEn } : {}) });
  }
  return { ok: lec.ok, motivo: lec.motivo, cabanas: out };
}

/* Pone (o saca, con url = null) la dirección de UNA cabaña. Antes, la copia. */
async function ponerCalendario(cfg, sesion, cabanaId, url) {
  if (!cfg.calendarios) ex(`${cfg.projectId} no tiene calendarios de Airbnb`);
  if (!ICS_ID.test(String(cabanaId || ""))) ex("la cabaña tiene que ser un id como c1 o c4");
  if (url != null && !esIcsAirbnb(url))
    ex("eso no es una dirección .ics de Airbnb (https, sitio airbnb.*, termina en .ics). No se cambió nada.");
  const cab = await leerUno(cfg, sesion, "cabanas", cabanaId, true).catch(() => null);
  if (!cab) ex(`no existe la cabaña «${cabanaId}». No se cambió nada.`);
  const lec = await leerIcsAirbnb(cfg, sesion);
  if (!lec.ok) ex(lec.motivo);
  const nuevo = { ...lec.resto, ics: { ...lec.ics, [cabanaId]: url == null ? null : String(url) } };
  const hid = await anotar(cfg, sesion, url == null ? "calendario-quitar" : "calendario-poner", "config", "airbnb", { ics: { [cabanaId]: url == null ? null : "(dirección oculta)" } });
  await pedir(cfg, sesion, "/config/airbnb", { method: "PATCH", body: JSON.stringify({ fields: campos(nuevo) }) });
  return { cabanaId, puesto: url != null, historial: hid, ...(url != null ? sinClave(url) : {}) };
}

/* ── El historial: ningún cambio del agente sin su copia de antes ────────────
   Pedido de Mauro, 2026-09-29: «quiero que el agente pueda gestionar y editar
   todo, teniendo respaldos de los registros para evitar perder datos en caso
   de un descontrol».

   En las bases con `historial: true`, ANTES de escribir, fusionar o borrar,
   la herramienta guarda en `_historial/` cómo estaba el documento —crudo, con
   sus tipos de Firestore, para que volver atrás devuelva una fecha como fecha
   y no como texto— y recién después hace el cambio. **Si la copia no se puede
   guardar, el cambio no se hace**: un error acá corta antes de tocar nada.

   Las reglas de cada base dejan al agente CREAR en `_historial/` y nada más:
   no lo puede editar ni borrar, ni siquiera él. Un descontrol del agente no
   puede tapar sus propias huellas. Y `deshacer <id>` devuelve el documento a
   como estaba, dejando a su vez su propia entrada. */
const HISTORIAL = "_historial";
const TOPE_HISTORIAL = 900000;             // un documento de Firestore no pasa de 1 MiB

const idHistorial = (d = new Date()) =>
  d.toISOString().replace(/[-:]/g, "").replace("T", "-").replace(/\..*$/, "")
  + "-" + Math.random().toString(36).slice(2, 8);

/* Adónde va la copia: `_historial`, o —si lo que cambia es privado de una
   persona (`privadas` del proyecto)— la carpeta de copias de SU agenda. */
function adondeAnota(cfg, coleccion, id, crudo, cambio) {
  const partes = String(coleccion || "").split("/").filter(Boolean);
  const dueno = (cfg.privadas || {})[partes[0]];
  if (!dueno) return HISTORIAL;
  const uid = dueno(partes, String(id), (crudo && crudo.fields) || {}, cambio || {});
  if (!uid || !/^[A-Za-z0-9_-]+$/.test(String(uid)))
    ex(`no se sabe de quién es ${coleccion}/${id}, y lo privado deja su copia en la agenda\n`
     + `  de su dueño. Sin dónde guardar la copia no se cambia nada.`);
  return `agendas/${uid}/copias`;
}

async function anotar(cfg, sesion, op, coleccion, id, cambio) {
  if (!cfg.historial) return null;
  // Lo EFÍMERO no deja copia (19-oct-2026, `notificaciones` de Casa Verde): son
  // datos de terceros que la ronda descarta, y una copia en `_historial` —que
  // leen los administradores— desharía el descarte.
  if ((cfg.efimeras || []).includes(String(coleccion || "").split("/")[0])) return null;
  const crudo = await pedir(cfg, sesion, `/${coleccion}/${encodeURIComponent(id)}`);
  const antes = crudo ? JSON.stringify(crudo.fields || {}) : null;
  // Los BYTES (un PDF o una foto adentro del documento, 30-nov-2026) no se copian en el pedido: el pedido
  // dice qué se mandó, y un Uint8Array en JSON ocupa doce veces su tamaño (un JPG de 90 KB no entraba).
  // La copia de «antes» sí los lleva, en base64, que es como los guarda Firestore.
  const pedido = cambio == null ? null : JSON.stringify(cambio, (k, v) => (v instanceof Uint8Array ? { $bytes: v.length } : v));
  if ((antes || "").length + (pedido || "").length > TOPE_HISTORIAL)
    ex(`${coleccion}/${id} es demasiado grande para guardar su copia en el historial.\n`
     + `  No se cambió nada. Bajá un respaldo entero con «bajar» y cambialo a mano.`);
  const destino = adondeAnota(cfg, coleccion, id, crudo, cambio);
  const hid = idHistorial();
  await pedir(cfg, sesion, `/${destino}/${hid}?currentDocument.exists=false`, {
    method: "PATCH",
    body: JSON.stringify({ fields: campos({
      coleccion, docId: String(id), op, antes, pedido,
      en: new Date().toISOString(), quien: sesion.mail || "agente",
      // La autorización de Mauro para crear o borrar, cuando la pide la base
      // (`conAutorizacion`): queda al lado de la copia, con sus palabras.
      ...(sesion.autorizado ? { autorizado: sesion.autorizado } : {}) }) }) });
  // Lo que se le pasa a `deshacer`: el id solo si está en `_historial`, la
  // ruta entera si quedó en las copias de una agenda.
  return destino === HISTORIAL ? hid : `${destino}/${hid}`;
}

/* Lo que el agente no escribe aunque pueda leerlo: lo sellado (que no lee),
   lo inmutable por diseño de cada base (`soloLectura`, p. ej. los `cierres`
   de Casa Verde) y el historial mismo, que sólo se escribe por `anotar`. */
function guardiaEscritura(cfg, coleccion, id) {
  guardia(cfg, coleccion, id);
  const partes = String(coleccion || "").split("/").filter(Boolean);
  const raiz = partes[0];
  if (raiz === HISTORIAL || (cfg.privadas && cfg.privadas[raiz] && partes[2] === "copias"))
    ex(`«${HISTORIAL}» y las copias de una agenda no se escriben a mano: son la copia de lo que cambió el agente.`);
  if ((cfg.soloLectura || []).includes(raiz))
    ex(`«${raiz}» es de sólo lectura para el agente en ${cfg.projectId}: es inmutable por diseño.`);
}

/* `escribir` REEMPLAZA el documento entero, como el `setDoc` sin merge del
   panel: si un campo se sacó, tiene que desaparecer de la base. Un documento
   que no se puede achicar no sirve. */
const escribir = async (cfg, sesion, coleccion, id, datos) => {
  guardiaEscritura(cfg, coleccion, id);
  await anotar(cfg, sesion, "escribir", coleccion, id, datos);
  return pedir(cfg, sesion, `/${coleccion}/${encodeURIComponent(id)}`,
    { method: "PATCH", body: JSON.stringify({ fields: campos(datos) }) });
};

/* `copiar` pone un documento ENTERO sobre otro de la misma colección, con sus
   tipos de Firestore tal cual (19-oct-2026, para «Al sitio» de CasaYourte:
   sitio/taller → sitio/publicado, lo mismo que el botón del editor). Copia
   entera y no mezcla: es lo que hace el editor, y la mezcla es lo que hacía
   fallar al borrador de agosto. Si el origen tiene `guardado`/`guardadoPor`,
   se reemplazan por los de ahora y quien copia; `extra` suma campos. La copia
   de cómo estaba el destino queda en el historial antes, como en todo. */
const copiar = async (cfg, sesion, coleccion, desde, hacia, extra = {}) => {
  guardiaEscritura(cfg, coleccion, hacia);
  const origen = await leerCrudo(cfg, sesion, coleccion, desde);
  if (!origen) ex(`${coleccion}/${desde} no existe: no hay nada que copiar.`);
  const campos2 = { ...origen };
  if ("guardado" in campos2 || "guardadoPor" in campos2) {
    campos2.guardado = { timestampValue: new Date().toISOString() };
    campos2.guardadoPor = { stringValue: sesion.mail || "agente" };
  }
  Object.assign(campos2, campos(extra));
  await anotar(cfg, sesion, "copiar", coleccion, hacia, { desde: `${coleccion}/${desde}`, extra });
  await pedir(cfg, sesion, `/${coleccion}/${encodeURIComponent(hacia)}`,
    { method: "PATCH", body: JSON.stringify({ fields: campos2 }) });
  return Object.keys(campos2);
};

/* `fusionar` escribe SÓLO los campos que se le pasan y deja intacto el resto,
   como el `setDoc({merge:true})` del panel. Existe desde el 2026-09-14 por un
   footgun concreto: tomar una línea de trabajo es escribir UN campo, y hacerlo
   con `escribir` borraba el título, el porqué y la bitácora de esa línea. Un
   agente que se equivoca así no se entera hasta que alguien abre el panel.

   La diferencia con `escribir` es el `updateMask`: sin él, Firestore entiende
   que el documento es exactamente lo que le mandaste. */
const fusionar = async (cfg, sesion, coleccion, id, datos) => {
  guardiaEscritura(cfg, coleccion, id);
  await anotar(cfg, sesion, "fusionar", coleccion, id, datos);
  const mascara = Object.keys(datos)
    .map((k) => "updateMask.fieldPaths=" + encodeURIComponent(k)).join("&");
  return pedir(cfg, sesion,
    `/${coleccion}/${encodeURIComponent(id)}?${mascara}`,
    { method: "PATCH", body: JSON.stringify({ fields: campos(datos) }) });
};

/* `fusionarRutas` toca campos ADENTRO de un mapa sin reescribir el mapa
   (8-oct-2026, para la agenda): mover UNA actividad es cambiar
   `actividades.<id>`, y `fusionar({actividades: …})` reemplazaría las demás.
   Cada cambio es [ruta, valor]; con valor `undefined` el campo se BORRA (está
   en la máscara y no en el cuerpo, que es como lo pide Firestore). */
const rutaCampo = (r) => r.map((x) => /^[A-Za-z_][A-Za-z_0-9]*$/.test(String(x)) ? String(x)
  : "`" + String(x).replace(/[`\\]/g, (m) => "\\" + m) + "`").join(".");
const fusionarRutas = async (cfg, sesion, coleccion, id, cambios) => {
  guardiaEscritura(cfg, coleccion, id);
  if (!cambios.length) return null;
  await anotar(cfg, sesion, "fusionar", coleccion, id,
    Object.fromEntries(cambios.map(([r, v]) => [r.join("."), v === undefined ? "(se borra)" : v])));
  const cuerpo = {};
  for (const [r, v] of cambios) {
    if (v === undefined) continue;
    let o = cuerpo;
    for (const k of r.slice(0, -1)) o = (o[k] && typeof o[k] === "object") ? o[k] : (o[k] = {});
    o[r[r.length - 1]] = v;
  }
  const mascara = cambios.map(([r]) => "updateMask.fieldPaths=" + encodeURIComponent(rutaCampo(r))).join("&");
  return pedir(cfg, sesion, `/${coleccion}/${encodeURIComponent(id)}?${mascara}`,
    { method: "PATCH", body: JSON.stringify({ fields: campos(cuerpo) }) });
};

const borrar = async (cfg, sesion, coleccion, id) => {
  guardiaEscritura(cfg, coleccion, id);
  await anotar(cfg, sesion, "borrar", coleccion, id, null);
  return pedir(cfg, sesion, `/${coleccion}/${encodeURIComponent(id)}`, { method: "DELETE" });
};

/* ── El buzón de avisos (9-oct-2026, tiempos:V10) ─────────────────────────────
   Un aviso de Claude para una persona: `avisos/<id>` de la base de ESA persona,
   que su Pizarra trae y muestra como notificación. Se CREA y nada más
   (`currentDocument.exists=false`): no puede pisar nada, y por eso no deja
   copia en `_historial` —en Tiempos esa copia la leerían los dos, y un aviso es
   de una sola persona—. Si ya existe (mismo id: misma persona, mismo texto,
   mismo día), es el mismo aviso y no se repite. Nunca corta el proceso. */
async function crearAviso(cfg, sesion, id, datos) {
  return crearNuevo(cfg, sesion, "avisos", id, datos);
}

/* Lo mismo para cualquier colección donde el agente sólo AGREGA lo que no
   estaba: crea con `currentDocument.exists=false`, así que no puede pisar
   nada y no deja copia en `_historial` (no hay «antes»). Lo usa también
   `extractos.mjs` (10-oct-2026, tiempos:V12): cientos de líneas de un banco
   no tienen por qué dejar cientos de copias vacías. Si ya existe, es la misma
   línea y no se repite. Nunca corta el proceso. */
async function crearNuevo(cfg, sesion, coleccion, id, datos) {
  guardiaEscritura(cfg, coleccion, id);
  try {
    await pedir(cfg, sesion, `/${coleccion}/${encodeURIComponent(id)}?currentDocument.exists=false`,
      { method: "PATCH", body: JSON.stringify({ fields: campos(datos) }), suave: true });
    return { ok: true, nuevo: true };
  } catch (e) {
    if (e.codigo === 409 || /ALREADY_EXISTS|already exists/i.test(e.message)) return { ok: true, nuevo: false };
    return { ok: false, motivo: e.message };
  }
}

/* ── Invitar a alguien a un SITIO (7-nov-2026) ───────────────────────────────
   La única puerta a `invitaciones` de un sitio, que sigue en `selladas`.
   Mauro: «hacé la invitación a todo lo que le falta Florencia directamente
   tú». Sólo CREA (no pisa una que ya está), siempre de COLABORADOR, con los
   permisos que el sitio ofrece y con `autorizado`: lo que dijo Mauro en el
   chat. La regla del sitio exige exactamente esto; acá se valida antes para
   que un error se lea en castellano y no como un 403. */
function validarInvitacionSitio(cfg, mail, { permisos, autorizado }) {
  if (!cfg.invita) return `${cfg.projectId} no deja invitar al agente`;
  if (!/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(String(mail || ""))) return "el mail no parece una dirección válida";
  if (!String(autorizado || "").trim()) return "falta --autorizado \"<lo que dijo Mauro>\": invitar da acceso, y eso lo decide él";
  const malos = (permisos || []).filter((p) => !cfg.invita.permisos.includes(p));
  if (malos.length) return "permisos que el sitio no tiene: " + malos.join(", ") + " (son: " + cfg.invita.permisos.join(", ") + ")";
  return "";
}

async function invitarEnSitio(cfg, sesion, mail, { permisos = [], nombre = "", autorizado = "" }) {
  mail = String(mail || "").trim().toLowerCase();
  const falta = validarInvitacionSitio(cfg, mail, { permisos, autorizado });
  if (falta) return { ok: false, motivo: falta };
  const datos = { rol: "colaborador", permisos: Object.fromEntries(permisos.map((p) => [p, true])),
    creadoPor: "Claude", autorizado: String(autorizado).slice(0, 300) };
  if (nombre) datos.nombre = String(nombre).slice(0, 80);
  try {
    await pedir(cfg, sesion, `/${cfg.invita.coleccion}/${encodeURIComponent(mail)}?currentDocument.exists=false`,
      { method: "PATCH", body: JSON.stringify({ fields: campos(datos) }), suave: true });
    return { ok: true, nuevo: true };
  } catch (e) {
    if (e.codigo === 409 || /ALREADY_EXISTS|already exists/i.test(e.message)) return { ok: true, nuevo: false };
    if (e.codigo === 403 || /PERMISSION|insufficient/i.test(e.message)) return { ok: false, motivo: "las reglas dijeron que no (¿se publicaron las del 7-nov-2026?), o ya hay una invitación para ese mail" };
    return { ok: false, motivo: e.message };
  }
}

/* ── Crear en una colección SELLADA (13-dic-2026) ────────────────────────────
   La única puerta para escribir en `calculos` de CasaYourte, que sigue en `selladas`
   (Mauro: «Lo creas vos quiere decir vos claude»). Sólo CREA (no pisa ni lee lo que hay),
   con los campos que dice `creaEnSellada`, `creadoPor: "Claude"` y `autorizado`: lo que dijo
   Mauro en el chat. Sin copia en `_historial` porque no hay «antes» (como un aviso); deshacerlo
   es de una persona, que lo archiva o lo borra en Cálculos. */
function validarCreaSellada(cfg, coleccion, id, datos, autorizado) {
  const campos_ = (cfg.creaEnSellada || {})[coleccion];
  if (!campos_) return `${cfg.projectId} no deja crear en «${coleccion}»`;
  if (!/^[A-Za-z0-9_-]{6,60}$/.test(String(id || ""))) return "el id: 6 a 60 letras, números, - o _";
  if (!String(autorizado || "").trim()) return "falta --autorizado \"<lo que dijo Mauro>\"";
  if (!datos || typeof datos !== "object" || Array.isArray(datos)) return "el contenido tiene que ser un objeto";
  const malos = Object.keys(datos).filter((k) => !campos_.includes(k));
  if (malos.length) return "campos que la regla no deja: " + malos.join(", ") + " (son: " + campos_.join(", ") + ")";
  return "";
}
async function crearEnSellada(cfg, sesion, coleccion, id, datos, autorizado) {
  const falta = validarCreaSellada(cfg, coleccion, id, datos, autorizado);
  if (falta) return { ok: false, motivo: falta };
  const cuerpo = { ...datos, creadoPor: "Claude", autorizado: String(autorizado).slice(0, 300) };
  try {
    await pedir(cfg, sesion, `/${coleccion}/${encodeURIComponent(id)}?currentDocument.exists=false`,
      { method: "PATCH", body: JSON.stringify({ fields: campos(cuerpo) }), suave: true });
    return { ok: true };
  } catch (e) {
    if (e.codigo === 409 || /ALREADY_EXISTS|already exists/i.test(e.message)) return { ok: false, motivo: "ya existe uno con ese id: no se pisa" };
    if (e.codigo === 403 || /PERMISSION|insufficient/i.test(e.message)) return { ok: false, motivo: "las reglas dijeron que no (¿se publicó REGLAS.txt v15?)" };
    return { ok: false, motivo: e.message };
  }
}

/* Devuelve un documento a como estaba antes de un cambio del historial. Se
   restaura CRUDO —con los tipos de Firestore— y deja su propia entrada: un
   deshacer también se puede deshacer. */
async function deshacer(cfg, sesion, hid) {
  if (!cfg.historial) ex(`${cfg.projectId} no lleva historial.`);
  // El id solo es de `_historial`; una ruta (agendas/<uid>/copias/<id>) es
  // la copia privada de una agenda.
  const ruta = String(hid).includes("/") ? "/" + String(hid).split("/").map(encodeURIComponent).join("/")
                                         : `/${HISTORIAL}/${encodeURIComponent(hid)}`;
  const h = await pedir(cfg, sesion, ruta);
  if (!h) ex(`no hay una entrada «${hid}» en el historial.`);
  const e = objeto(h.fields || {});
  guardiaEscritura(cfg, e.coleccion, e.docId);
  await anotar(cfg, sesion, "deshacer:" + hid, e.coleccion, e.docId, e.antes ? JSON.parse(e.antes) : null);
  const doc = `/${e.coleccion}/${encodeURIComponent(e.docId)}`;
  if (e.antes == null) await pedir(cfg, sesion, doc, { method: "DELETE" });
  else await pedir(cfg, sesion, doc, { method: "PATCH", body: JSON.stringify({ fields: JSON.parse(e.antes) }) });
  return e;
}

export { cuerpoFiltrado, filtroDe, HISTORIAL, deshacer, crearAviso, crearNuevo, invitarEnSitio, validarInvitacionSitio, crearEnSellada, validarCreaSellada, fusionarRutas, rutaCampo, adondeAnota, contactoAviso, calendariosAirbnb, ponerCalendario, esIcsAirbnb, icsAirbnbParaSincronizar, guardiaEscritura, PROYECTOS, MAIL_COMPARTIDO, CLAVE_COMPARTIDA, MAIL_HEREDADO, CLAVE_HEREDADA, credenciales,
         entrar, entrarSuave, listar, leerUno, leerCrudo, escribir, fusionar, copiar, borrar, guardia, aFirestore, deFirestore };

/* ── La línea de comandos ────────────────────────────────────────────────────*/
if (import.meta.url === `file://${process.argv[1]}`) {
  const [, , proy, cmd, ...args] = process.argv;
  const cfg = PROYECTOS[proy];
  if (!cfg) ex(`proyecto desconocido: «${proy}». Conocidos: ${Object.keys(PROYECTOS).join(", ")}`);

  const sesion = await entrar(cfg);

  if (cmd === "quien") {
    /* Lo primero que hay que correr en una base nueva: imprime el UID del
       agente EN ESE PROYECTO, que es lo que falta para completar las reglas.
       El UID no se comparte entre proyectos aunque el mail sea el mismo. El
       mail sí se muestra —no es un secreto— y la contraseña no aparece por
       ningún lado. */
    console.log("\n  proyecto   : " + proy + "  (" + cfg.projectId + ")");
    console.log("  entró como : " + sesion.mail);
    console.log("  UID        : " + sesion.uid);
    console.log("  selladas   : " + cfg.selladas.join(", "));
    console.log("\n  Ese UID es el que va en las reglas de ESTE proyecto.\n");

  } else if (cmd === "bajar") {
    /* El respaldo. Se corre SIEMPRE antes de escribir: si algo sale mal, esto
       es lo que permite volver. Sin él, un error de un agente no se deshace.
       `respaldos/` está en el .gitignore: sale de la base tal cual, así que
       nunca entra al historial. */
    /* Suave, como `depositar`: una colección nueva cuya regla todavía
       no se publicó (personas/ y solicitudes/ del panel, 6-oct-2026) no puede
       llevarse puesto el respaldo de las demás. Lo que no bajó se DICE, en el
       archivo y en pantalla, y la salida no es cero. */
    const cols = args.length ? args : cfg.colecciones;
    const todo = { proyecto: proy, bajadoEn: new Date().toISOString().slice(0, 10) };
    const faltan = [];
    for (const c of cols) {
      try { todo[c] = await listar(cfg, sesion, c, true); }
      catch (e) { if (!e.suave) throw e; todo[c] = { error: e.message }; faltan.push(c); }
    }
    const destino = path.join("respaldos", `${todo.bajadoEn}-${proy}.json`);
    fs.mkdirSync("respaldos", { recursive: true });
    fs.writeFileSync(destino, JSON.stringify(todo, null, 2));
    console.log(`\n  ${destino}`);
    for (const c of cols) console.log(Array.isArray(todo[c])
      ? `  ${String(todo[c].length).padStart(4)} en ${c}`
      : `     ✖ ${c}: ${todo[c].error} — NO está en el respaldo`);
    console.log("");
    if (faltan.length) process.exitCode = 2;

  } else if (cmd === "leer") {
    const [coleccion, id] = args;
    if (!coleccion) ex("falta la colección");
    console.log(JSON.stringify(id ? await leerUno(cfg, sesion, coleccion, id)
                                  : await listar(cfg, sesion, coleccion), null, 2));

  } else if (cmd === "calendarios") {
    /* La puerta a config/airbnb. Sin direcciones en pantalla, nunca.
         calendarios                          el estado de cada cabaña
         calendarios poner <cabaña> <VARIABLE>   la dirección sale de esa variable de entorno
         calendarios quitar <cabaña>          saca la dirección de esa cabaña */
    const [sub, cab, variable] = args;
    if (!cfg.calendarios) ex(`${proy} no tiene calendarios de Airbnb`);
    if (!sub) {
      const r = await calendariosAirbnb(cfg, sesion);
      if (!r.ok) console.log(`\n  ⚠ no se pudo leer config/airbnb: ${r.motivo}`);
      console.log("");
      for (const c of r.cabanas) {
        console.log(`  ${c.id.padEnd(4)} ${String(c.nombre).slice(0, 34).padEnd(35)} ${c.tiene === null ? "? no se pudo leer" : c.tiene ? `✓ dirección cargada (${c.sitio})` : "✖ SIN dirección de Airbnb"}`);
        if (c.revisadoEn !== undefined) console.log(`       chequeo: ${c.directas} directas, ${c.bloqueadas} bloqueadas en Airbnb, ${c.faltan} sin bloquear (${String(c.revisadoEn).slice(0, 10)})`);
        else console.log("       chequeo: todavía no hay (se sincroniza desde el botón Airbnb de Reservas)");
        console.log(`       para pegar en Airbnb (importar): ${c.propio}`);
      }
      console.log("");
    } else if (sub === "poner") {
      if (!cab || !variable) ex("uso: calendarios poner <cabaña> <NOMBRE_DE_LA_VARIABLE_DE_ENTORNO>");
      const url = process.env[variable];
      if (!url) ex(`la variable ${variable} no existe o está vacía.`);
      const r = await ponerCalendario(cfg, sesion, cab, url);
      console.log(`  ${r.cabanaId}: dirección cargada (${r.sitio}, ${r.largo} caracteres). Copia previa: ${r.historial || "—"}`);
    } else if (sub === "quitar") {
      if (!cab) ex("uso: calendarios quitar <cabaña>");
      const r = await ponerCalendario(cfg, sesion, cab, null);
      console.log(`  ${r.cabanaId}: dirección quitada. Copia previa: ${r.historial || "—"}`);
    } else ex("subcomandos: (nada) | poner <cabaña> <VARIABLE> | quitar <cabaña>");

  } else if (cmd === "crear-sellado") {
    /* crear-sellado <coleccion> <id> <archivo.json> --autorizado "<lo que dijo Mauro>"  (sólo lo de `creaEnSellada`) */
    const iA = args.indexOf("--autorizado"); let aut = "";
    if (iA >= 0) { aut = String(args[iA + 1] || "").trim(); args.splice(iA, 2); }
    const [coleccion, id, archivo] = args;
    if (!coleccion || !id || !archivo) ex("uso: crear-sellado <coleccion> <id> <archivo.json> --autorizado \"…\"");
    const r = await crearEnSellada(cfg, sesion, coleccion, id, JSON.parse(fs.readFileSync(archivo, "utf8")), aut);
    if (!r.ok) ex(r.motivo);
    console.log(`  creado ${coleccion}/${id} (sólo crear: no se lee ni se cambia desde acá)`);

  } else if (cmd === "deshacer") {
    const [hid] = args;
    if (!hid) ex("falta el id de la entrada del historial");
    const e = await deshacer(cfg, sesion, hid);
    console.log(`  ${e.coleccion}/${e.docId} vuelve a como estaba antes de «${e.op}» (${e.en})`);

  } else if (cmd === "copias") {
    /* Las copias de lo que Claude cambió en la agenda de UNA persona (v11):
       viven en esa agenda y no en `_historial`. */
    const [uid, n] = args;
    if (!uid) ex("falta de quién (el uid)");
    const todo = (await listar(cfg, sesion, `agendas/${uid}/copias`)).sort((a, b) => (a.id < b.id ? 1 : -1));
    for (const h of todo.slice(0, Number(n) || 20))
      console.log(`  agendas/${uid}/copias/${h.id}  ${String(h.op).padEnd(9)} ${h.coleccion}/${h.docId}`);

  } else if (cmd === "historial") {
    const todo = (await listar(cfg, sesion, HISTORIAL)).sort((a, b) => (a.id < b.id ? 1 : -1));
    for (const h of todo.slice(0, Number(args[0]) || 20))
      console.log(`  ${h.id}  ${String(h.op).padEnd(9)} ${h.coleccion}/${h.docId}`);

  } else if (cmd === "copiar") {
    /* casayourte copiar sitio taller publicado  ==  «⇄ Al sitio» del editor. */
    const [coleccion, desde, hacia] = args;
    if (!coleccion || !desde || !hacia) ex("faltan la colección, el origen y el destino");
    const extra = (proy === "casayourte" && coleccion === "sitio" && desde === "taller")
      ? { vinoDelTaller: true } : {};
    const c = await copiar(cfg, sesion, coleccion, desde, hacia, extra);
    console.log(`  copiado ${coleccion}/${desde} → ${coleccion}/${hacia} (${c.length} campos)`);

  } else if (cmd === "escribir" || cmd === "fusionar" || cmd === "borrar") {
    const iA = args.indexOf("--autorizado");
    if (iA >= 0) { sesion.autorizado = String(args[iA + 1] || "").trim(); args.splice(iA, 2); }
    const [coleccion, id, archivo] = args;
    if (!coleccion || !id) ex("faltan la colección y el id");
    /* Crear o borrar en lo que pide autorización (`conAutorizacion`): sin la
       frase de Mauro, no. Crear es escribir o fusionar un documento que no
       existe; editar uno que existe no la pide. */
    const raizA = String(coleccion).split("/")[0];
    if ((cfg.conAutorizacion || []).includes(raizA)) {
      const crea = cmd !== "borrar" && !(await leerCrudo(cfg, sesion, coleccion, id));
      if ((cmd === "borrar" || crea) && !sesion.autorizado)
        ex(`${cmd === "borrar" ? "Borrar" : "Crear"} ${coleccion}/${id} pide la autorización de Mauro.\n`
         + `  Con ella: --autorizado "<lo que dijo, y cuándo>". Editar algo que ya existe no la pide.`);
    }
    if (cmd === "borrar") { await borrar(cfg, sesion, coleccion, id); console.log(`  borrado ${coleccion}/${id}`); }
    else {
      if (!archivo) ex("falta el archivo .json con el contenido");
      const datos = JSON.parse(fs.readFileSync(archivo, "utf8"));
      /* `escribir` reemplaza el documento entero y `fusionar` sólo toca los
         campos que nombra. Para cambiar UN campo va `fusionar`, siempre: con
         `escribir` se borra en silencio todo lo que el archivo no traiga. */
      if (cmd === "fusionar") await fusionar(cfg, sesion, coleccion, id, datos);
      else await escribir(cfg, sesion, coleccion, id, datos);
      console.log(`  ${cmd === "fusionar" ? "fusionado" : "escrito"} ${coleccion}/${id}`);
    }

  } else if (cmd === "adjuntar") {
    /* adjuntar <coleccion> <id> <archivo> [--nota "…"] [--en <ISO>]
       Una captura o un audio, PRIVADO, como bytes en la base (nunca a
       Cloudinary, cuyas direcciones son públicas y no se pueden borrar sin el
       secreto). Es un documento NUEVO que no pisa nada: no deja copia en
       `_historial` (no hay «antes»), como un aviso. El agente no los borra. */
    const opc = (n) => { const i = args.indexOf(n); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
    const nota = opc("--nota"), en = opc("--en");
    const [coleccion, id, archivo] = args;
    if (!coleccion || !id || !archivo) ex("faltan la colección, el id y el archivo");
    if (!(cfg.adjuntos || []).includes(coleccion)) ex(`«${coleccion}» no lleva adjuntos en ${proy}.`);
    guardiaEscritura(cfg, coleccion, id);
    if (!(await leerCrudo(cfg, sesion, coleccion, id))) ex(`no existe ${coleccion}/${id}: primero la ficha.`);
    const a = adjuntoDe(archivo, fs.readFileSync(archivo));
    const aid = "a-" + Date.now().toString(36);
    await pedir(cfg, sesion, `/${coleccion}/${encodeURIComponent(id)}/adjuntos/${aid}?currentDocument.exists=false`, {
      method: "PATCH",
      body: JSON.stringify({ fields: campos({ ...a, en: en || new Date().toISOString(), por: "Claude", ...(nota ? { nota } : {}) }) }) });
    console.log(`  adjuntado ${coleccion}/${id}/adjuntos/${aid} (${a.tipo}, ${Math.round(a.datos.length / 1024)} KB)`);

  } else {
    console.log(`
  node herramientas/firestore.mjs <proyecto> <comando>

    quien                          el UID del agente EN ESE PROYECTO — primero esto
    bajar [colecciones...]         respaldo a respaldos/<fecha>-<proyecto>.json
    leer <coleccion> [id]          a la salida estándar, como JSON
    escribir <coleccion> <id> <archivo.json>
    fusionar <coleccion> <id> <archivo.json>
    borrar <coleccion> <id>
    adjuntar <coleccion> <id> <archivo> [--nota "…"] [--en <ISO>]
                                   una captura o un audio, en <coleccion>/<id>/adjuntos/
      [--autorizado "<lo que dijo Mauro>"]   para crear o borrar donde la base lo
                                   pide (casayourte: los álbumes y sus fotos)
    crear-sellado <coleccion> <id> <archivo.json> --autorizado "…"
                                   sólo CREA en una sellada que lo permite
                                   (casayourte: un proyecto de calculos)
    copiar <coleccion> <desde> <hacia>   un documento ENTERO sobre otro, con su
                                   copia previa (casayourte: sitio taller publicado
                                   es «Al sitio»)
    historial [n]                  los últimos cambios del agente (bases con historial)
    deshacer <id-del-historial>    devuelve un documento a como estaba
                                   (o la ruta agendas/<uid>/copias/<id>)
    copias <uid> [n]               lo que Claude cambió en esa agenda (tiempos, v11)

  Proyectos: ${Object.keys(PROYECTOS).join(", ")}
  Alta en una base nueva: herramientas/ACCESO-A-LAS-BASES.md
`);
  }
}
