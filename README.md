# panel de datos

> **⚠ Desde el 20-dic-2026 este repo es sólo la COPIA PUBLICADA del sitio.** La fuente (sitio, herramientas, ronda, protocolos) es
> `maurogasta-crypto/datos-taller`, PRIVADO: se trabaja ahí (en `/home/user/datos2`) y el sitio se publica acá con
> `node herramientas/publicar-sitio.mjs copiar`. **No se edita este repo a mano.** Lo que todavía está acá además del sitio
> (herramientas, protocolos, documentación) quedó viejo y se saca en la etapa 2.

Tablero personal de Mauro: **qué está pendiente en cada proyecto, quién lo tiene
que hacer y cómo fue cambiando**, más un lugar para los datos sensibles que no
pueden estar en ningún repositorio ni en ningún chat.

| | |
|---|---|
| Panel | https://maurogasta-crypto.github.io/datos/ |
| Repositorio | `maurogasta-crypto/datos` — **público a propósito** |
| Despliegue | GitHub Pages con *Source: GitHub Actions* — ver abajo |
| Base de datos | Firebase **`datos-830f8`** (Firestore + Authentication) |
| Reglas | [`reglas.txt`](reglas.txt) — la **plantilla** (**v4**); el panel le pone los UID y la autoridad es la consola |
| Reglamento | [`protocolos/`](protocolos/) — el de los cuatro proyectos, acá desde el 2026-09-12 |

## ⚠ Dos repositorios se llaman `datos`. No son el mismo

Es la trampa más fácil de este ecosistema y conviene tenerla clara **antes** de
subir nada:

| Repositorio | Qué es | Visibilidad | Qué va adentro |
|---|---|---|---|
| **`maurogasta-crypto/datos`** — *éste* | el panel **y el reglamento**: HTML, CSS, JavaScript, `protocolos/` y `herramientas/` | **público** | un cascarón y reglas de trabajo. Cero datos |
| ~~`casaverdecanas-blip/datos`~~ | lo que no podía ser público | privado | **vaciado el 2026-09-13, borrado por Mauro el 2026-09-14.** Lo que tenía está en `fichas/` del panel (la titularidad), en `tandas/` (las rondas viejas) y acá (los bancos, la auditoría, `plantillas/`) |

**Esto cambió el 2026-09-12**, y vale saber qué cambió y qué no. Los protocolos
se mudaron acá: tenerlos en un repositorio privado de otro dueño costaba, en cada
sesión nueva, acordarse de agregarlo — y una regla que sólo llega si alguien se
acordó de algo no es una regla. Antes de traerlos se auditó el repo privado
entero: tres archivos traían titularidad de cuentas o los UID del agente, y eso
se reemplazó por un puntero a las fichas del panel. **El 2026-09-13 se terminó la mudanza y
el privado se borró** — lo que quedaba viajó a `fichas/`, a `tandas/` y a este
repositorio, archivo por archivo y verificando que no viniera un mail, un UID ni
una credencial.

Lo que **no** cambió: **acá no entra un solo dato.** Ni fichas, ni
titularidades, ni contactos, ni números, ni partes. Este repositorio lo lee
cualquiera, y los `.md` se sirven en texto plano por Pages. La diferencia es que
ahora «dato» y «regla» son cosas distintas: la regla es pública, el dato no.

### Y una rama también se lee (2026-09-14)

**`main` no era el único lugar donde mirar, y eso costó descubrirlo.** Los
`secretos/<proyecto>.md` del viejo repo privado —con la titularidad de las
consolas adentro— nunca entraron a `main`: la auditoría del 12-sep los dejó
afuera a propósito. Pero **seguían publicados en una rama de este repositorio**,
que es público, y una rama se abre desde la web de GitHub con un clic.

De ahí salió el **§ 2.1 quater** del `PROTOCOLO-GENERAL.md`: una rama vieja no
es neutral, y antes de borrarla va un censo que contesta tres preguntas —¿está
en `main`?, ¿está en el panel?, ¿queda algo sin lugar?—. El censo del 14-sep dio
que **no quedaba nada sin lugar**: la titularidad estaba en las cinco fichas, los
177 pendientes de los partes en `pendientes/`, las once rondas en `tandas/`, la
clave de Cloudinary sin rotar en `general:cloudinary-filtrada`, el patrón de la
lista blanca en la regla `general:puente-tercero`, y el código de la plantilla de
gestos acá, idéntico, en `gestos/`.

Lo que se aprende y vale más que el caso: **borrar un archivo de `main` no lo
borra del repositorio.** Mientras exista una rama que lo tenga, sigue servido.

## Por qué este repositorio es público

**Porque el que sea privado no protegería nada, y hacerlo privado sí rompería el
panel.** Conviene entender esto antes de tocar nada:

- GitHub Pages **no sirve un sitio privado**. En una cuenta gratis, Pages ni
  siquiera funciona desde un repositorio privado; con GitHub Pro funciona pero
  **el sitio publicado es público igual**. El control de acceso en Pages existe
  sólo en GitHub Enterprise Cloud.
- Y aunque se pudiera: lo que hay en este repositorio es un **cascarón**. HTML,
  CSS y JavaScript. **No hay un solo dato adentro.**

**Lo que protege los datos son las reglas de Firestore y Authentication**, no
dónde vive el archivo. Es exactamente el mismo modelo de los otros tres sitios
del ecosistema. Que alguien lea este código no le sirve de nada: sin tu
contraseña, Firestore le contesta `permission-denied` a todo.

> La configuración de Firebase que está en `firebase-init.js` **no es un
> secreto**: identifica el proyecto ante la API web y no da un solo permiso.
> Está a la vista a propósito, para que nadie la confunda con una credencial y
> la "proteja" rompiendo el panel. Ver
> [`protocolos/PROTOCOLO-SECRETOS.md`](protocolos/PROTOCOLO-SECRETOS.md).

## Las dos zonas, que nunca se mezclan

Es la idea de fondo de todo el panel:

| | Quién lo escribe | ¿Pasa por el chat? | Dónde |
|---|---|---|---|
| **El estado, el reglamento y las fichas** | Claude, directo | **sí**, y está bien: no es sensible | `proyectos/`, `pendientes/`, `tandas/`, `protocolos/`, `fichas/` |
| **La bóveda** — lo que abre algo | **sólo Mauro**, en el panel | **nunca** | `claves/` |

**Y la regla entera es una pregunta: ¿abre algo?**

| Si… | Va a | La administra |
|---|---|---|
| **abre algo** — contraseña, código de recuperación, segundo factor | `claves/` | **sólo Mauro**. Sellada, y esa línea no se negocia |
| **no abre nada** — de quién es una cuenta, a qué mail llega la recuperación, qué servicio usa un proyecto | `fichas/` | **Claude** |

Eso es lo que cambió el 2026-09-13 con las reglas **v4**, y es el cambio más
importante del modelo desde que existe.

**Esto cambió el 2026-09-11, y conviene saber exactamente cuánto.**

Hasta esa mañana Claude no tenía credenciales de `datos-830f8`: generaba un
JSON, Mauro lo pegaba y lo aplicaba. Eso costaba un toque suyo por tanda, y era
la fricción que pidió sacar. Ahora el agente escribe la primera fila directo.

Lo que **no** cambió es la segunda fila, y ahí está todo lo que importa: la
bóveda le está negada, de lectura y de escritura, por las reglas publicadas —
no por la buena voluntad de ningún archivo. Entra con un usuario común de
Authentication, así que todo lo que hace pasa por las mismas reglas que
cualquiera.

**Y `fichas/` entró a la bóveda esa misma tarde.** La v2 de las reglas se la
había dado al agente, confiando en que ahí no fueran contraseñas. La primera
verificación del acceso encontró adentro de una ficha un usuario y una
contraseña reales de un servicio. Las reglas hicieron exactamente lo que decían
hacer; el dato estaba en el lugar equivocado. **El sello es por lugar, no por
contenido:** ninguna regla puede adivinar que un campo llamado `valor` es una
clave, así que la colección donde una credencial *puede* aparecer es una bóveda,
se llame como se llame.

Se escribió entonces: *«se pierde que el agente mantenga las fichas solo; se
gana que no quede ninguna colección abierta donde una contraseña pueda caer por
descuido. Vale la pena.»*

### Y a los nueve días se vio que no valía la pena

El 2026-09-13 Mauro lo planteó así: **no encontraba claridad sobre qué poner en
una ficha.** Y tenía razón — no la había. El criterio de la v3 era *«la colección
donde una credencial **puede** aparecer»*, o sea definido **por el riesgo**. Suena
prudente y es inaplicable: con ese criterio cualquier colección termina sellada,
porque en cualquiera *puede* caer una contraseña.

Lo que no se había previsto es lo que de verdad se perdía. No era una comodidad
del agente: era **el mantenimiento**. Nueve días sin que nadie mantuviera las
fichas, que es justo para lo que existían.

La **v4** las devuelve al equipo y cambia el criterio al único que se puede
aplicar sin pensar: **¿abre algo?** El sello sigue siendo por **lugar** —eso de la
v3 era correcto y se conserva—, pero ahora el lugar tiene una pregunta que lo
decide.

> **Y el orden no se saltea.** Publicar la v4 con la contraseña del 2026-09-11
> todavía adentro de una ficha significa que un agente la leyó, y obliga a
> rotarla. Primero se mueve a `claves/` (pendiente `panel:R4`), después se
> publica. Hasta `panel-41` «La puerta» lo avisaba al lado de su botón de
> copiar; ese botón ya no está (las reglas se copian en Sitio → Panel).

### En qué estamos: las líneas de trabajo

**Es lo primero de la pantalla, desde `panel-22`**, y nace del 2026-09-14: ese
día se descubrió que había dos chats trabajando en paralelo sobre el mismo
ecosistema sin enterarse uno del otro. Una sesión empujó a `main`, la otra abrió
una rama, y la rama quedó con archivos que `main` ya no tenía.

No se arregla con más disciplina: **cada chat arranca sin memoria del anterior**,
y lo único que los dos ven es este panel.

Una **línea de trabajo** es el *porqué* que agrupa varios pendientes, y el lugar
donde dos chats se ponen de acuerdo antes de tocar código. Un pendiente contesta
«¿qué hay que hacer?»; una línea contesta la pregunta anterior: **«¿en qué
estamos, por qué, y quién lo está haciendo ahora mismo?»**.

| | |
|---|---|
| **Qué se busca** | el título |
| **Por qué** | el motivo, no el plan. Es lo que otro chat lee para no volver a discutirlo |
| **Cuándo termina** | sin esto, una línea no se cierra nunca |
| **Quién la tiene** | un chat la *toma* antes de tocar código y la *suelta* al cerrar |
| **La bitácora** | qué se decidió y por qué. **Ahí es donde dos chats que dijeron cosas distintas quedan uno al lado del otro** |

**Los dos ámbitos, que son la mitad del pedido.** Una línea de `sitio` es trabajo
de un proyecto; una `global` toca el panel, el reglamento o la conexión entre
sitios. La misma colección guarda las dos y la misma pantalla las muestra: el
selector de app filtra a lo de ese sitio, **y lo global se ve siempre**, porque
una decisión de ecosistema tomada mientras se mira un sitio es exactamente la
que se pierde de vista. Cada sitio, además, muestra las suyas en su pestaña.

**Los choques se derivan, no se escriben.** Dos líneas tomadas por dueños
distintos sobre el mismo proyecto, o una tomada hace más de dos días sin soltar.
Aparecen en «Lo primero», **arriba de las reglas sin publicar**: es la única cosa
de esa lista que está *perdiendo trabajo mientras se lee*. Un aviso que alguien
tiene que acordarse de crear no aparece el día que hace falta.

El reglamento completo —qué hace una sesión al abrir, antes de tocar código y al
cerrar— está en `protocolos/PROTOCOLO-GENERAL.md` § 2.1 quinquies.

### El tablero: en qué app, qué primero, y qué traba qué

Arriba de todo, **al lado de «Panel» en la barra**, se elige el sitio —o
**Ecosistema completo**—, y desde `panel-32` (2-oct-2026) **manda sobre todas
las pestañas**: Pendientes, Sitio, Tandas, Reglas (las del sitio y las
generales) y Fichas. Se recuerda en el teléfono: quien abre el panel casi
siempre viene a seguir con lo de ayer. Hasta `panel-31` eran cuatro maneras de
elegir lo mismo —el selector de Pendientes, las pestañas de «Sitios», el
desplegable de Reglas, y ninguna en Fichas—; lo pidió Mauro así: «arriba dice
panel, a su lado elijo el sitio, y en la pestaña de abajo me muevo en toda la
información de ese sitio».

**Los invitados** (`panel-35`, reglas **v6**, 6-oct-2026, `panel:U2`). Pedido
de Mauro: que Mariano vea Harmonía en el panel, pida con captura y vea sus
claves («las claves sólo las ve»). Es una **página aparte**, `invitado.html`:
el panel lee todo y para alguien que no es Mauro la base dice que no.

- **Entrar**: el invitado abre el link (en «Puerta» → «Copiar el link para
  invitados»), crea su cuenta y pide acceso. Quien tiene ficha y abre el panel
  va solo a su página.
- **Aprobar**: en «Puerta» → «Personas invitadas», elegís los proyectos y
  «Aprobar». La ficha (`personas/{uid}`) la escribe **sólo Mauro**: ni el
  invitado ni el agente se dan permisos.
- **Qué ve y hace**: sus proyectos (resumen, pasos, alertas, pendientes con su
  plan e historia, lo último subido al repositorio si es público), manda
  pedidos con texto y captura (se sube al mandar), comenta, y **ve** —nunca
  edita ni lista— las claves `acceso-<proyecto>-…` / `app-<proyecto>`.
- **El cupo**: 12 pedidos resueltos por día para todos los invitados,
  repartidos entre los 6 sitios en desarrollo (2 por sitio). Se cuenta en
  pedidos, no en tokens: el plan de Claude no informa tokens por pedido. Lo
  aplica el agente al resolver (TRASPASO § 4 bis); la página lo muestra.
- **Probado** en el banco (bloque 44) y las reglas contra el emulador de
  Firestore: 35 casos, entre ellos que el agente sigue sin ver la bóveda.

**Arriba de todo, el esquema** (`panel-34`, 3-oct-2026): con un sitio elegido,
su plan en pocos renglones —un resumen, los pasos con quién y el riesgo, y las
alertas de coherencia—, y cada paso se abre para ver sus pendientes. Con
«Ecosistema completo», un renglón por sitio y las alertas que cruzan sitios. Lo
reescribe la ronda cada día (`proyectos/<id>.esquema`); es la respuesta a «se
pierden los hilos». Los pendientes siguen abajo, para cuando se quiere ampliar.

**Cada pendiente muestra su plan y su riesgo** (`panel-33`): la ronda organiza
lo que contestaste o pediste, deja un plan, y si el riesgo es bajo lo ejecuta
sola. Uno de riesgo alto muestra **«Aprobar el plan»** en la misma tarjeta:
tocarlo lo pasa a Claude y lo hace la próxima ronda.

**Lo primero de Pendientes es un cuadro para mandar un pedido** (`panel-32`):
se escribe, se toca «Mandar el pedido», y queda como pendiente del sitio
elegido arriba —o de todo el ecosistema—, con `tipo: "pedido"` y `quien:
"claude"`, igual que el formulario de `panel-31`, que sigue en «Más opciones»
para elegir varios sitios o la prioridad. **Desde `panel-36` ese formulario
lleva una foto o captura** (`panel:U1`): cámara o archivos, se achica y se sube
a Cloudinary al cargar —con `P.subirCaptura` del núcleo, la misma que usa la
página de invitados— y queda en `imagen` del pendiente, que la ficha muestra.
Y las casillas de «¿Qué sitios toca?» ya no se estiran a un cuadrado blanco
cuando el nombre parte en dos renglones (`estilos-14`).

Debajo, la lista **no es una lista**: son dos bloques.

| | |
|---|---|
| **Te toca a vos** | lo que no puede avanzar sin Mauro |
| **Lo hago yo** | lo que espera a un agente |

Están separados a propósito, y no como un cartelito adentro de cada tarjeta:
son dos trabajos distintos y se leen en momentos distintos.

**La urgencia.** Tres niveles —*primero*, *después*, *cuando se pueda*— y no
cinco: con cinco nadie usa los del medio y todo termina siendo «alta». La
propone Claude al escribir el pendiente; Mauro la corrige acá si no coincide con
lo que le urge.
Dentro de cada bloque manda la urgencia, no el nombre.

**Las trabas.** Un pendiente puede declarar `esperaA: ["otro:id"]`. De ahí sale
todo lo demás **solo**:

- la que espera se muestra apagada y va al final: no se puede empezar;
- la que traba dice a cuántas traba;
- arriba de la lista aparece un aviso con cuántas cosas se destrabarían;
- cuando la que trababa se marca hecha, **la traba desaparece sola**. Es
  derivada, no un dato que alguien tenga que acordarse de borrar.

Se declara en una sola dirección a propósito. Escribir las dos puntas es
garantizar que un día una quede sin la otra.

### La fila de preguntas, desde `panel-18`

El filtro **«Preguntas»** ya no muestra una lista: muestra **una fila**. Una
pregunta a la vez, una caja de texto, un botón.

**Por qué cambió, con el diagnóstico de Mauro:** *«la dinámica de respuesta en su
ideal es buena pero en la práctica no funciona muy bien»*. Y era verdad. Para
contestar **una** pregunta había que abrir el panel, tocar el filtro, tocar la
tarjeta, buscar la pregunta entre los campos, escribir, y tener delante **tres
selectores** —prioridad, estado, quién— que no son su trabajo. Seis toques y tres
decisiones ajenas, por pregunta. Con cinco esperando, eso no se hace nunca.

**El orden lo definió él:**

- las **sin responder primero**, por relevancia — la prioridad que puso Claude;
- **una respondida pasa al FINAL de la fila**, no desaparece: deja lugar a la
  siguiente y se puede volver a ella sin buscarla;
- **siempre** filtrada por el selector de sitio de arriba.

**Y contestar es pasarle la pelota a Claude.** Al guardar, el pendiente queda en
`quien: "claude"` solo. Antes eso había que tildarlo a mano en un selector, y por
eso quedaban pendientes respondidos que seguían figurando como «te espera a vos».

Dos detalles que evitan ensuciar la historia: si el texto no cambió **no se
escribe nada** —escribir lo mismo sumaría una línea falsa a lo único que no se
puede reconstruir— y al responder **no se avanza el índice**, porque la pregunta
se va sola al final de la fila y la posición actual ya es la siguiente.

### El panel es el canal, y desde `panel-16` es el canal entero

Es el motivo de existir de todo esto. Ahora funciona así:

1. **Yo escribo en la base.** Qué está pendiente, y **preguntas**: lo que
   necesito que confirmes, aceptes, valides o decidas.
2. **Vos contestás acá, a tu ritmo.** Tocás un pendiente, lo abrís, escribís la
   respuesta, marcás en qué estado quedó y de quién depende ahora. Podés dejarlo
   a medias y volver mañana.
3. **Yo lo leo de la base** al empezar la ronda siguiente.

Lo que esto compra: **que nada quede olvidado por avanzar.** Mientras se
desarrolla un punto, los anteriores no se hunden en el historial de una
conversación — quedan acá, contados, con su pregunta a la vista.

El chat sigue abierto para lo que se resuelva al vuelo. Son dos caminos, no uno
que reemplaza al otro.

> **La solapa «Parte» se retiró en `panel-16`.** Era el paso 3 de la versión
> vieja: un JSON que yo generaba, que vos pegabas y aplicabas después de
> revisarlo. Existía porque hasta el 2026-09-11 un agente no tenía credenciales
> de `datos-830f8` — y desde que las tiene, era un rodeo de dos pasos para
> llegar a un lugar donde ya estaba parado. Se fue entera: la entrada por
> archivo, la revisión, el aplicar por lotes y la exportación.
>
> **Lo único que se perdió con ella es la exportación**, que era la única forma
> de sacar un respaldo desde el teléfono. Hoy el respaldo lo hace el agente con
> `node herramientas/firestore.mjs panel bajar`, que vive acá. Si algún
> día hace falta un botón para bajarlo sin agente, se agrega — pero como un
> volcado de la base, no como el formato de intercambio que era.

**El apretón de manos.** Cada pendiente lleva una marca `tocado`: se enciende
cuando vos guardás algo y **se apaga sola** cuando yo vuelvo a escribir ese
pendiente, o sea cuando ya lo vi. Sirve para lo mismo que antes: que no haya que
comparar a ojo qué tocaste desde la última vez.

> **Y acá hay un grado menos de garantía que antes, que conviene decir en voz
> alta.** Hasta `panel-15`, si mi parte no mencionaba tu respuesta, el panel la
> preservaba: era un mecanismo. Hoy escribo con `escribir()` de
> `herramientas/firestore.mjs`, que **reemplaza el documento entero** — de ahí
> sale que `tocado` se apague solo, y de ahí sale también que tu respuesta se
> pierda si no la leí antes de escribir. O sea que lo que la protege ya no es un
> mecanismo sino **la disciplina de leer antes de escribir**. El banco lo prueba
> en las dos direcciones (grupo 13), justamente para que no se olvide.

### Lo primero: qué depende de vos, y en qué orden

Arriba del tablero, desde `panel-16`. El panel ya sabía todas estas cosas y las
tenía repartidas en tres pantallas, así que para saber qué hacer primero había
que recorrerlas y sumar de cabeza. Ahora están juntas y cada una lleva a su
lugar de un toque.

**El orden no es estético, y conviene que no se toque:**

1. **Las reglas sin publicar.** Primero porque son lo único de la lista que deja
   una base abierta mientras espera, y porque nadie más que vos puede hacerlas:
   publicar reglas es entrar a la consola de Firebase con tu cuenta.
2. **Una pregunta que se puede ampliar** (`invitado-24`, 7-dic-2026, Mauro: «una explicación que se pueda ampliar,
   más en profundidad cada pregunta y las consecuencias que tiene en el desarrollo»): además de `amplia`
   («Por qué, en más detalle»), una consulta puede traer `profundiza` (texto; los párrafos se separan con una línea en
   blanco) y `consecuencias` (`[{t, efecto, recomendada?}]`: `t` es el texto EXACTO de la opción y `efecto` lo que cambia
   en el desarrollo si se la elige). Se ven plegadas en «En profundidad y qué cambia en el desarrollo»; la opción
   que el invitado eligió se marca con ✔. Sin esos campos no se dibuja nada. Lo escribe la ronda con lenguaje llano, y
   **tiene que decir la verdad de lo que está hecho** (se corrige si el código cambia).
3. **Lo que frena y lo de más adelante** (`panel-55` e `invitado-23`, 17-nov-2026, Mauro: «resaltar las
   preguntas necesarias para continuar avanzando; las accesorias, del futuro desarrollo, en una pestaña de
   guía para el desarrollo»): un pendiente o una consulta con `plano: "guia"` no cuenta como pregunta ni en
   «Lo primero»; va al filtro «🧭 Guía» del panel, y en el de invitados a la pestaña «Guía para el
   desarrollo», junto con lo ya contestado (en una línea, plegado). «Lo hago yo» queda plegado.
2. **«Para decidir»** (`panel-54`, 16-nov-2026, plan «Timón», etapa 7b): las
   tres decisiones de arriba de la cola, acá mismo. Si la `pregunta` del
   pendiente trae `opciones` (`[{t, r}]`, la misma forma que las consultas de
   invitados; la recomendada con `r: true` dice «· sugerida», como en el
   prototipo que aprobó Mauro), **un toque contesta**: escribe la `respuesta`,
   pasa el pendiente a Claude y lo anota en la historia. «Otra respuesta…»
   abre el pendiente para escribirla con sus palabras. Contestar una hace
   subir a la siguiente: nunca una pared de preguntas. Cuando exista «Hoy» en
   Timón (etapa 5), este bloque se muda allá.
3. **Las preguntas sin responder.** Después porque cada una tiene a un agente
   parado esperando.
3. **Los pendientes que te esperan.** Últimos porque no bloquean a nadie más, y
   porque ya tienen su propia urgencia adentro.

Las trabas no entran ahí: tienen su propio aviso, arriba de la lista, y no
dependen del filtro. Repetirlas sería ruido.

Cuando no hay nada, lo dice. Un bloque vacío deja la duda de si no hay nada o si
no cargó.

### Las tandas: cómo fue cambiando

Desde `panel-17`. El panel se describe desde el día uno como «qué está
pendiente, quién lo tiene que hacer **y cómo fue cambiando**». Las dos primeras
tenían pantalla; la tercera no — por eso `tandas/` estaba declarada en las
reglas y vacía desde que se creó.

Es una solapa de **lectura**, y a propósito: es el registro de lo que hizo un
agente. Si se pudiera editar dejaría de ser un registro para pasar a ser otra
lista que mantener. Lo escribe quien hizo el trabajo, con la herramienta, en la
misma tanda.

Cada tanda lleva `fecha`, `titulo`, `proyectos` (puede tocar varios), `entrega`,
`porQue` y opcionalmente los `sellos` que subieron. Desde `panel-43` puede
traer además `pasos` —`[{grupo, titulo, como, para, pendiente}]`—, que se
muestran numerados y agrupados («En el garage», «En ruta»): es la lista de
pruebas que una tanda le deja a Mauro (pedido del 25-oct-2026 para la Hilux).
Lo que él contesta va al pendiente de cada paso, no a la tanda. Sigue al selector de app
como todo lo demás, y se ordena de la más nueva a la más vieja: lo que se quiere
ver al abrir es qué pasó último.

### Las reglas

Los protocolos vivían sólo en `casaverdecanas-blip/datos` —privado, y de otro
dueño de GitHub—, que se lee desde una computadora. Acá se trabaja desde el teléfono, así que en la práctica no se
leían — y **una regla que nadie lee no es una regla**. Ahora están en la solapa
«Reglas», y se pueden tocar.

Cada regla tiene un **ámbito**, que **sale del catálogo de proyectos**: un
proyecto nuevo trae su ámbito solo, sin tocar código. La distinción es el punto:

- **Para todos** — vale en los cinco proyectos.
- **Un sitio** — sólo ahí, porque usa otras herramientas o puede otras cosas.
  Netlify existe en Casa Verde y no en los otros; sólo `remate` separa monedas.

Y una **vigencia**: vigente, propuesta o retirada. Una regla que dejó de
aplicarse se marca retirada en vez de borrarse: así queda por qué existió.

**La auditoría.** Arriba de la solapa hay una caja con la fecha de la última.
Es el momento de mirar si una mejora que salió en un sitio se aplicó en los
otros que hacen lo mismo — **una herramienta que sirve en uno y no se llevó a
los demás es trabajo hecho dos veces**. Lo que salga de la auditoría entra como
pendientes, igual que todo.

Las reglas las escribo yo en la base, como los pendientes, y vos las corregís
acá. Cada una que tocás queda marcada con `tocado`, así sé cuáles revisar sin
compararlas a ojo.

### El parte entra y sale

La solapa «El parte» tiene las dos direcciones, y las dos son del estado de los
proyectos — **nunca de las fichas**:

- **Entra** por «Elegir un archivo»: se elige el `.json` que te pasé y el panel
  lo lee y lo revisa solo, sin pegar nada. El textarea sigue estando para cuando
  ya lo tenés en el portapapeles.
- **Sale** por «Ver el estado» o «Bajar el archivo»: el contenido de la base en
  el mismo formato en que entra. Para respaldarlo, para mirarlo, y sobre todo
  **para dárselo a un chat nuevo** — es lo único que evita que cada conversación
  arranque adivinando en qué quedó cada proyecto.

La vuelta es sin pérdida: meter de nuevo lo que salió tiene que contestar «no
hay nada nuevo», y eso está probado.

Que el estado se pueda sacar y las fichas no, no es una inconsistencia: son las
dos zonas. El estado ya viaja por el chat porque no es sensible; las fichas no
viajan a ningún lado.

## La puerta

La primera vez, y en este orden:

1. **Crear tu usuario** en Firebase → proyecto `datos-830f8` → Authentication →
   Users → Add user, con tu mail y una contraseña. Es el único usuario que va a
   existir.
2. **Entrar al panel** con ese mail. Todavía no vas a poder leer ni escribir
   nada, y está bien.
3. **Solapa «La puerta»**: ahí está tu UID. El texto de las reglas **con los
   dos UID ya adentro** se copia en **Sitio → Panel**, con los mismos botones
   que los demás sitios; desde `panel-42` la Puerta no tiene una segunda copia
   (Mauro: «no debería aparecer en dos lugares diferentes») y lleva ahí con
   «Ir a las reglas del panel».
4. **Publicarlas**: Firebase → Firestore Database → Reglas → seleccionar todo,
   pegar, **Publicar**. Completo, nunca un pedazo: las reglas se suman.
5. **Probar que están vivas**: el botón «Probar» de esa misma solapa intenta
   leer una colección que las reglas no declaran. **Tiene que decir
   "denegado"** — esa negativa es lo único que demuestra que lo publicado es tu
   texto y no lo que Firebase dejó al crear la base.

> **No guardes nada sensible antes del paso 5.** Si la base quedó en modo de
> prueba, está abierta a cualquiera que sepa el `projectId` hasta que la cierres.

## Por qué hay un workflow, si acá no había ninguno

`.github/workflows/pages.yml` publica el sitio. Es el único, no usa ningún
secreto —el token lo da GitHub para esa corrida— y **existe por una razón
concreta, no por costumbre**:

**La compilación vieja de Pages —la de «Deploy from a branch»— no corre para
los push de una app de GitHub**, y todos los push de un agente son de esa clase.
El sitio se quedó sirviendo la tanda 1 mientras el repositorio ya iba por la
cuarta: cinco commits en `main` y ni una publicación. Parecía caché del
teléfono, y no lo era.

Un workflow propio sí corre: comprobado el 2026-09-09, dos publicaciones
seguidas disparadas por push de la app. Así que **cada tanda se publica sola**.
El `workflow_dispatch` está igual, para pedirla a mano cuando haga falta —por
ejemplo después de cambiar un ajuste de Pages, que no es un push.

**Requiere que Pages esté en `Settings → Pages → Source: GitHub Actions`.** Con
la opción vieja («Deploy from a branch») este archivo no hace nada y el problema
vuelve.

## Los archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | el panel entero: tablero, sitios, las reglas, fichas, la puerta |
| `nucleo.js` | el núcleo: la puerta, avisos, errores con causa, fechas locales |
| `ojos.js` | el ojo 👁 de las contraseñas, la ÚNICA copia del ecosistema: los otros cuatro sitios lo piden de acá (`general:C7`) |
| `errores.js` | las causas de los errores en castellano, la ÚNICA tabla: la piden los cinco sitios, que le suman sólo las suyas (`general:C7`) |
| `callmebot.js` | leer si CallMeBot aceptó un WhatsApp, la ÚNICA copia: la piden Casa Verde, CasaYourte, remate y `herramientas/avisos.mjs` (`general:C7`) |
| `firebase-init.js` | **el único contacto con el SDK de Firebase**, que baja diferido: ver «El SDK no viene puesto» |
| `estilos.css` | el sistema de diseño; los respiros son variables, no números |
| `reglas.txt` | **la plantilla de las reglas de Firestore**, con marcadores en vez de UID. La lee el panel |
| `reglas-sonda.js` | **la SONDA de las reglas** (sonda-1, 8-dic-2026): cada archivo de reglas lleva un sello (versión + huella) y la base contesta si lo tiene publicado y si el agente entra; el panel lo pregunta en «Publicadas» (y «Comprobar ahora») y la ronda con `herramientas/sonda-reglas.mjs comprobar --anotar` |
| `pruebas-reglas.mjs` | el banco de pruebas de «La puerta»: `node pruebas-reglas.mjs`, sin npm |
| `protocolos/` | **el reglamento del ecosistema**, desde el 2026-09-12: los `PROTOCOLO-*`, `ARQUITECTURA.md` (las reglas y las etapas de Timón), **`INTEGRACION.md`** (18-nov: cada colección de cada base, su clase, adónde va, cómo se accede y cómo se ve en Timón) y `ESTADO-*` |
| `herramientas/` | `firestore.mjs`, con lo que una sesión de Claude lee y escribe las cuatro bases, y cómo darle de alta en una nueva; y `ronda.mjs`, que junta el panel y los reportes de los sitios para abrir una tanda |
| `RUTINA-AUTOMATICA.md` | **el proceso de las rutinas de control**: la ronda que corre sola (una vez por día, tres en temporada), qué puede tocar y qué no, los límites de cuota medidos, cómo avisa y cómo se aprueba desde el teléfono, y cómo se arma la próxima. Con una suscripción Pro no cuesta nada aparte |
| `sw.js` | el service worker: hace que se instale y abra sin señal |
| `manifest.json` | nombre, colores e iconos de la app instalada |
| `icono-192.png` · `icono-512.png` · `apple-touch-icon.png` | el icono del tablero |
| `.github/workflows/pages.yml` | publica el sitio; el único workflow, sin secretos |
| `CONTEXTO.md` | **para una sesión nueva sin conocimiento del ecosistema**: qué es el panel, el ecosistema, las dos zonas, el mapa de archivos, las herramientas, el ritual de arranque, la ronda, las reglas con su porqué, cómo se verifica y despliega, el estado y un glosario |
| `guias/` | procedimientos en PDF para leer en el teléfono, enlazados desde los avisos de la Pizarra. Desde el 19-oct-2026: `instagram-casayourte.pdf` e `instagram-casaverde.pdf`. Desde el 20-oct, `pedidos-de-facebook.md`: cómo funciona y cómo se usa la lectura de los grupos de Facebook en el 13C. **Sin datos ni claves**: el repositorio es público |

## Exportar para Gemini (`gemini.html`, desde el 29-oct-2026)

Mauro: «poder tener un diálogo con otra IA para auditar el desarrollo… a
partir de esas intervenciones se escribirían solicitudes para que el
desarrollo siga siendo centralizado en Claude». El 🤖 de la barra abre
`gemini.html`, que arma en el navegador un `.txt` para subir al chat de
Gemini:

- **🗺 Mapa del ecosistema** (~700 KB, ~200 mil tokens): los `CLAUDE.md` de
  cada repositorio de `proyectos/` (`sitio.repo`), `protocolos/` y
  `TRASPASO.md` de este repo, y el estado del panel —proyectos, líneas,
  pendientes abiertos y las 20 tandas más nuevas—. Va siempre.
- **📦 Un repo en bruto**: todo el texto de un repositorio, sin binarios,
  dependencias ni `respaldos/`. El ecosistema entero (~8,7 MB, ~2,5 M de
  tokens) no entra en la ventana de Gemini, y un archivo cortado es peor que
  uno chico: la IA opina sobre lo que no vio.

El código se baja de GitHub (repos públicos, último commit; la API sin cuenta
deja 60 pedidos por hora y el mapa usa unos 10); el estado del panel, con la
sesión de Mauro. **Nunca se leen `claves/` ni `fichas/`**, la bodega no está
en `proyectos/`, y del estado se tapan mails, teléfonos y UIDs; de lo que
habla de reservas o clientes sale sólo el título (`DE_PERSONAS`), porque
nombra huéspedes. Un invitado no entra. La lógica pura vive en `exportar.js`
y la prueba `node pruebas/exportar.mjs`.

**La vuelta**: lo que propone Gemini se carga en «Pedido» con la casilla «🤖
Es una propuesta de Gemini» (`origen: "gemini"`). La ronda lo marca en
ORGANIZAR y lo EVALÚA contra las reglas y el código antes de planearlo: es
una propuesta, no una orden.

## Los proyectos (`obra.html`, desde el 15-oct-2026)

Mauro: «la interfaz en panel para ver todos los detalles de lo que se va
acordando dentro del proyecto de General Flores… los links a los artefactos y
documentos con su respaldo… padrones, planos, fotos, facturas, servicios,
gastos, trabajos… balances de cuentas a pagar e ingresos; clara y simple como
panel de acceso».

- **Una página aparte**, con UN botón en la barra del panel, «📁 Proyectos»
  (desde `panel-39`: el acceso directo a General Flores lo duplicaba; con un
  solo proyecto la página abre directo en él). En
  pantalla se llaman **proyectos** desde `obra-2` (Mauro: «llamemos le
  proyectos. No obras»); por dentro siguen siendo `clase: "obra"`. Arriba,
  una grilla de accesos —Alquiler, Trabajos realizados, Presupuestos, Saldos
  pendientes, Plata, Facturas y servicios, Documentos y planos, Fotos, Notas,
  Datos— con cuántas cosas tiene cada uno; tocar uno filtra la lista.
- **Dos niveles desde `obra-3`**: al abrir un inmueble, primero **los
  alquileres** del local (`obra.unidades.<id>`: nombre, arrendatario, estado),
  cada uno una tarjeta que abre su ficha (`?o=<obra>&u=<unidad>`), y debajo
  **lo general del local**. Una cosa o un dato es de un alquiler si lleva
  `unidad`. La plata del local suma todo, alquileres incluidos.
- **Un invitado también ve proyectos** (`obra-5`, `invitado-4`, `panel-40`): en
  «Puerta → Quién entra al panel» las casillas van en dos grupos, Aplicaciones
  y Proyectos. Un proyecto marcado aparece en su página con «Abrir el
  proyecto», y en `obra.html` lo ve **sin poder cambiarlo** (la regla v6 sólo
  le deja leer los suyos, de a uno). Quien pide acceso se avisa arriba de
  Pendientes y en la pestaña («Puerta · 1»).
- **Y lo EDITA si Mauro le marca «✎ puede editar»** (`obra-6`, `panel-41`,
  **reglas v7**): la ficha del invitado lleva `edita` con los proyectos que
  puede cambiar; la regla le deja tocar SÓLO el campo `obra` (y
  `actualizadoEn`) de un proyecto con `clase: "obra"` que esté en esa lista.
  Probado contra el emulador (`pruebas/panel/reglas-emulador.mjs`).
- **La página del invitado se instala como app** (`invitado-5`): trae el
  manifiesto y el service worker del panel, y ofrece «Instalar» (o explica
  cómo, en iPhone y desde el menú del navegador).
- **Un COLABORADOR entra por invitación, y la invitación la escribe Claude con
  la autorización de Mauro** (`invitado-6`, **reglas v9**, 7-nov-2026, Mauro:
  «un registro de usuarios con contraseña que gestionás tú con mi autorización
  para cada uno de los sitios, guardándose en mi base de datos»). El agente deja
  `invitaciones/<mail>` con los proyectos que abre
  (`node herramientas/invitados.mjs invitar <mail> --proyectos a,b
  --autorizado "<lo que dijo Mauro>"`; sin `--autorizado` no invita, y el panel
  no se comparte). La persona entra a `invitado.html`, crea su cuenta con ese
  mail, confirma la dirección (el aviso de Spam está en la pantalla) y su ficha
  `personas/<uid>` **se crea sola** con esos proyectos y `claves: false`: la
  regla exige el mail confirmado, la invitación y exactamente sus proyectos.
  **La bóveda del proyecto la abre sólo Mauro** (`claves: true` en «Puerta»);
  una ficha de antes, sin el campo, la sigue viendo como siempre.
  `invitados.mjs participantes` escribe en cada proyecto quiénes participan
  (`proyectos/<id>.participantes`: nombre y rol, nunca el mail). Probado en el
  emulador: `pruebas/panel/reglas-emulador.mjs` (47) y
  `reglas-emulador-v9.mjs` (23); la herramienta, `node
  pruebas/herramientas/invitados.mjs` (9). **Hay que publicar las reglas v9.**
- **La página de cada sitio va de lo general a lo particular** (`invitado-6`,
  Mauro: «comenzar por lo más amplio, breve y conciso… y poder navegar hacia la
  complejidad»). A la vista: el nombre, la línea del flujo
  (`proyectos/<id>.estructura.linea`), el primer renglón del esquema y quién
  participa. Todo lo demás plegado: la estructura por partes
  (`estructura.partes`), las líneas de trabajo —cada paso del esquema se abre en
  sus pendientes—, hacer un pedido, lo último que se subió y las claves. Sin
  `estructura`, la página sirve igual.
- **Y se explica para quien no programa, y se pregunta desde ahí mismo**
  (`invitado-7`, 7-nov-2026, Mauro: «pensando que la persona sea una persona
  sin conocimiento de programación… y si sigue buscando más información puede
  hacer preguntas sin tener que salir de allí»). Tres niveles por parte: QUÉ
  ES (`partes[].que`, a la vista al abrir), CÓMO FUNCIONA (`partes[].explica`,
  en palabras simples) y MÁS TÉCNICO (`partes[].detalle`, plegado); arriba,
  «Cómo funciona, para empezar» (`estructura.intro`); al pie, las palabras
  técnicas explicadas (`glosario.js`, igual para todos). «❓ Preguntar» —en el
  proyecto o en cada parte— guarda un pedido cuyo título empieza con «❓» (la
  regla de pedidos no cambió) y despierta a Claude, que contesta como
  comentario, abajo de la pregunta (TRASPASO § 4 bis, e). Sin sesión no se ve
  nada; con sesión y sin invitación, sólo «pedir acceso».
- **La estética «hoja»** (`hoja.css`, `hoja-1`, `invitado-11`, 8-nov-2026,
  Mauro: «quiero que la forma y la estética de este artefacto se reproduzca
  en la parte que compartimos del panel… lo mismo para todo el panel»): la
  de la página del plan de BandoMaps. Letras Libre Baskerville (títulos) y
  Source Sans 3 (texto), tarjetas de borde redondeado, rótulos en mayúsculas
  separadas, el estado como chip (listo · en curso · pendiente) y el avance
  con la raya de acento. Claro u oscuro según el teléfono. Va DESPUÉS de
  `estilos.css` (y del estilo propio de cada página) y pisa sus tokens, así
  una pantalla cambia entera sin tocar su HTML. Desde `hoja-2`
  la cargan todas las pantallas del panel: `index.html`, `gemini.html`,
  `obra.html`, `placa.html` e `invitado.html`, y en el tablero también los
  rótulos chicos, las pestañas de abajo y los chips de prioridad. En la página del
  invitado, arriba van quiénes participan, el nombre, la primera línea del
  resumen y el mapa; después «Cómo va» (cada paso, una tarjeta con su
  estado) y «Para entender y participar» (lo demás, plegado).
- **El MAPA del proyecto, de lo general a lo particular** (`invitado-10`,
  `esquema-2`, 7-nov-2026, Mauro: «una visualización simplificada global… y al
  hacer clic… ampliar conceptualmente esa parte… en base a lo que está
  desarrollado y lo que se busca»). `proyectos/<id>.estructura.mapa` =
  `{objetivo, quienes, areas: [{id, titulo, que, estado, conecta, explica,
  detalle, fuentes, hijos: [{id, titulo, que, estado, a, explica, fuentes}]}]}`.
  Arriba, el objetivo en un círculo; colgadas de él, las áreas. Tocar un área
  acerca la vista y el dibujo pasa a ser el de esa área por dentro (sus partes
  encadenadas), con el camino para volver, su explicación y las áreas con las
  que se conecta (que llevan a ellas). `estado`: `anda`, `desarrollo` o `idea`;
  lo que no anda va más chico, punteado y apagado, y lo suelto al final
  (Mauro: «menos resaltado… un poco más pequeño»). `fuentes` dice de qué
  archivos y colecciones sale cada cosa: el mapa se arma leyendo el código del
  sitio, no de memoria. Con `mapa`, reemplaza al esquema de `nodos`. Hoy lo
  tienen remateTaller (8 áreas, 32 partes) y BandoMaps (8 áreas, 31 partes, de
  tocatoca); los demás, cuando se arme el suyo.
  Banco: `node pruebas/esquema.mjs` (16 casos).
- **Una pestaña por proyecto, y el esquema como un dibujo de globos que se
  amplía** (`invitado-9`, `esquema.js`, 7-nov-2026, Mauro: «cuando son varios
  tienen que tener una pestaña por proyecto… más como una imagen con globitos…
  y al hacer clic en cada sección se tiene que hacer como una ampliación»).
  Con más de un proyecto, arriba van las pestañas (la elegida se recuerda en el
  teléfono). El esquema sale de `estructura.nodos` —`{id, titulo, sub, forma:
  caja|base|pregunta, a: [ids], parte}`— o, si no hay, de `estructura.linea`;
  lo dibuja `esquema.js` en SVG propio (sin Mermaid: ~1 MB de un CDN para cinco
  cajas), por niveles. Tocar un globo anima la vista hasta él y sus vecinos y
  abre abajo su explicación (la de su `parte`), con «Preguntar sobre esto» y
  «Ver el esquema entero». Sin animación si el teléfono pide menos movimiento.
  Banco: `node pruebas/esquema.mjs`.
- **«👁 Ver como» abre la página del invitado tal como la ve esa persona**
  (`invitado-8`, `panel-50`, 7-nov-2026): `invitado.html?como=<uid>` (desde
  Puerta) o `?como=mail:<mail>` (alguien invitado que todavía no se registró).
  Anda SÓLO con la sesión de Mauro, porque nadie más puede leer la ficha o la
  invitación de otro; con otra cuenta el parámetro no hace nada (probado en el
  emulador). En la vista no se manda nada ni se abre una clave.
- **En Puerta, cada ficha tiene su NOMBRE editable y la edición viene por
  defecto** (`panel-49`, 7-nov-2026): el nombre es el que ven los demás en
  «Participan» y se guarda con «Guardar»; «✎ puede editar» viene marcado para
  alguien nuevo y se tilda solo al tildar un proyecto (se puede sacar). Vale
  sólo para proyectos de inmuebles: de una aplicación el panel no tiene nada
  que editar; su edición se da en los usuarios de cada sitio.
- **Todo lo cargado se corrige** (`obra-7`): «✎ Editar» en cada cosa abre la
  misma ficha con lo que tenía; guardar la reemplaza entera (lo que se vació se
  borra) y conserva cuándo se creó, la foto, el respaldo y si estaba pagada. La
  dirección y la descripción del local tienen su ✎.
- **Un trabajo lleva sus JORNALES** (`obra-8`): día, quién, cuánto, detalle y
  si ya se pagó, uno por renglón, con el resumen por persona. Con jornales el
  monto del trabajo es la suma (se calcula, no se guarda); lo no pagado va a
  «Por pagar», con un «Pagado» que salda los suyos. El primer jornal de un
  trabajo que ya tenía monto lo deja como «lo de antes», pagado, y el total
  no cambia.
- **Un gasto se carga con la foto de la factura** (`obra-4`, `nucleo-9`), como
  en Tiempos: «📷 Gasto con foto» abre la ficha con la foto primero; la IA
  (`P.leerFactura`, la `claude-proxy` del Netlify de Casa Verde) completa lo
  vacío —título, monto, moneda, fecha, rubro, detalle con los renglones— y
  guarda RUT, número y medio en `factura`. Se revisa y se guarda; la imagen
  se sube al guardar. Si la IA no anda, se carga a mano.
- **Alquiler** (en la ficha de cada uno): el contrato (sus definiciones), los
  acuerdos, los cobros y los «Datos del arrendamiento».
- **Rubro** (materiales, jornales, servicios, honorarios, otros) en trabajos,
  presupuestos, saldos pendientes, gastos y facturas: lo pendiente y lo
  presupuestado se suman por rubro y moneda. **Un presupuesto es una
  referencia**: no entra a la plata. Un solo «＋ Agregar» para todo: qué es, título, fecha, monto y
  moneda si corresponde, vencimiento si es una cuenta a pagar, detalle, enlace y
  foto (se sube al guardar).
- **La plata del proyecto**: entró, salió y pendiente, por moneda y sin convertir,
  con la lista de lo que vence y un «Pagado».
- **Dónde vive**: en `proyectos/<id>` con `clase: "obra"`, todo adentro del campo
  `obra` (`datos` e `items`, como mapas, con merge). La regla de `proyectos/` ya
  deja a Mauro y al agente: **sin colección ni regla nueva**.
- **El respaldo NO va a este repositorio, que es público.** Va a la bodega
  privada, `obras/<id>/`: la ficha entera y cada archivo, y el respaldo queda
  anotado en cada cosa (`respaldo`). Los documentos de claude.ai los exporta la
  sesión que los escribe.
- **El álbum de General Flores se MUDÓ al sitio del paseo** (`obra-11`,
  `album-2`, 31-oct-2026, Mauro: «sí, queda como el único», paseo:A2):
  `maurogasta-crypto/paseo`, con su base (`pruebas-db555`) y su cuenta de
  Cloudinary. En la vista del local, «🖼 Álbum web» lleva allá
  (`ALBUM_AFUERA` de `obra.html`), y un enlace viejo `album.html?a=general-flores`
  redirige. Las cuatro secciones de acá pasaron como partes del paseo (sin
  fotos: no había). Lo de abajo sigue valiendo para un proyecto que no esté en
  esa lista.
- **El ÁLBUM WEB del local** (`obra-9`, `album.html`, reglas v8, 25-oct-2026,
  Mauro: «un álbum web simple que se divida en todo el edificio, primer piso
  showroom y depósito, segundo piso oficinas y depósito, tercer piso oficina y
  depósito… Y videos»). En la vista del local, «🖼 Álbum web» lo crea con
  cuatro secciones —desde `obra-10` con los nombres de pisos del 25-oct:
  todo el edificio, planta baja (la de entrada), primer piso y segundo piso
  (el último)— que se renombran y se suman, carga fotos y videos por sección
  a Cloudinary (misma cuenta y preset sin firma que los sitios; las fotos se
  achican a 2000 px en el teléfono, los videos van tal cual hasta 100 MB) y da
  el enlace: `album.html?a=<id del proyecto>`. **Lo ve quien tenga el enlace,
  sin cuenta**: vive en `albumes/<id>`, aparte de `proyectos/`, y la regla deja
  `get` a cualquiera —nunca listar— y escribir sólo a Mauro y al agente; un
  invitado no ve el editor. `album.html` lee por REST sin SDK, dibuja sólo
  direcciones de nuestra cuenta de Cloudinary, lleva `noindex` y no está en el
  SHELL. «✕» saca una foto del álbum y el archivo queda en Cloudinary (no hay
  `api_secret`). **Hay que publicar las reglas v8**; hasta entonces el editor
  dice que la base no deja.

## Roli, el robot (`roli.html`, desde el 10-nov-2026)

**La base privada de Roli (14-nov-2026, Mauro: «la base de datos para mirar todas
las informaciones sensibles que se muestran sobre el desarrollo de Roli… logueo
común con mail y contraseña»).** Proyecto Firebase `roli-467a4`, sitio en
`maurogasta-crypto/roli` (`index.html`, `firestore.rules`, `registro.js`), con la
misma estructura que el paseo: SDK diferido sólo en `firebase-init.js`, ficha
`usuarios/{uid}` que escribe sólo Mauro, y `calibraciones`, `partidas` y `notas`
que crea quien tiene ficha activa. En `herramientas/firestore.mjs` es el proyecto
`roli`, sin colecciones selladas: el agente entra con el mismo usuario que en las otras bases (`FB_AGENTE_*`/`FB_PANEL_*`; `FB_ROLI_*` sólo si hubiera que separarlo). **Reglas v2 publicadas por Mauro el 14-nov-2026 y verificadas**: el agente lee `calibraciones`, `partidas`, `jugadores` y `notas`, y una colección inventada le dice que no.

Las actividades por niveles para Yacko y Kala y la lista de lo que conviene
comprarle al robot (Mauro: «actividades que contemplen el cuello, el sensor
ultrasónico delantero y trasero y los movimientos», y «una sección con lo que
recomendamos comprar»). Se llega desde la ficha de Roli (`sitio.guias` de
`proyectos/roli`: «🤖 Actividades de Roli» y «🛒 Qué comprar para Roli»).

- **«▶ Empezar una ronda» se mudó al sitio de Roli** (14-nov-2026): `jugar.html` de `maurogasta-crypto/roli`, con login, porque lo que se carga al jugar —nombres y edades de quienes juegan, las partidas y lo que se mide— va a la base privada `roli-467a4` y no al navegador. Acá `roli-ronda.html` sólo redirige. Los juegos, los roles, la preparación del adulto (`PREPARACION`, `preparacionDe`) y las cuentas siguen siendo de `roli.js`, que `jugar.html` trae al abrir (una sola copia).
- **El contenido vive en `roli.js`**: 12 actividades en seis niveles (la 12.ª, «Que Roli vaya derecho», calibra con `calibrar` y `desvio`, `roli-js-5`), cada paso
  con lo que se teclea y lo que tendría que pasar, y 10 compras con precio
  aproximado, prioridad y advertencia. Las palabras salen de `ayuda()` de
  `firmware/roli_programa.ino` (`maurogasta-crypto/roli`): si el firmware cambia
  una palabra, cambia `NIVEL_DE` y las actividades en la misma tanda.
  Banco: `node pruebas/roli.mjs` (17 casos; falla si una actividad usa una
  palabra que no existe en su nivel).
- **«🎮 Jugar hoy»** (`roli-js-4`, 14-nov-2026, Mauro: «las dinámicas de juegos deben ser
  colaborativas y no competitivas: un jugador controla un aspecto de Roli y otro indica
  los movimientos; uno inicia las órdenes en la consola y el otro prepara el terreno», y
  «agregá los juegos, el primero está bien»): `DINAMICAS` en `roli.js`, con un selector
  arriba. Cuatro juegos: **La misión de Roli** (guiar, dos manos —Acelerador y Dirección—,
  programa a ciegas), **El baile de Roli** (movimiento, luces y voz entre personas
  distintas), **El laberinto del equipo** (con la voz, con tiempos y con un programa de
  salida) y **El mensajero** (tres casas, en orden, y la vuelta). Cada ronda reparte ROLES
  que se necesitan entre sí (Operador, el único que teclea; Navegante; Constructor del
  terreno; Coreógrafo; Director de luces y voz; Escenógrafo; Redactor de mensajes), y rotan
  solos de a uno por ronda según los nombres que pone el equipo (los nombres sirven para
  todos los juegos). **No hay puntos por persona ni podio**: el equipo junta ⭐ (menos
  intentos, más estrellas; nunca resta) y busca una meta común; el banco falla si reaparece
  algo de competencia. «Las medidas de hoy» se copian para pasárselas a Mauro (sirven para
  calibrar `GIRO_MS_POR_GRADO`, que sigue sin calibrar). Las rondas usan los niveles 1 a 4;
  lo que necesita los ojos es un bonus marcado. Cada juego se recuerda por separado en ese
  navegador. Un juego nuevo es un objeto más en `DINAMICAS`. Banco: 17 casos.
- **Sin cuenta ni Firebase, a propósito**: la abren los chicos desde la laptop.
  Lo tildado se recuerda en ese navegador (`localStorage`), no en el panel.
- Los niveles 5 y 6 avisan que los ojos y el cuello se están terminando de
  ajustar (los sensores no están cerrados en el robot, traspaso del 9-nov).
- No está en el `SHELL` de `sw.js`: se pide por red, como `placa.html`.

## Intervenir una sección (`intervenir.js`, `paquete.js`, `semaforo.js`; panel-53, 10-nov-2026)

Un invitado baja de su proyecto el paquete de UNA sección (guía, ficha, **los archivos
COMPLETOS como están en el repositorio** —los muy grandes, por piezas—, la guía de
integración, qué tiene que ir publicado con el cambio y un mapa del sitio) para
llevarlo a su chat, y trae la respuesta de vuelta: los archivos completos que cambió
y el registro de tanda (`paquete-4`, 14-nov: Mauro, «cuerpos completos… para poder
hacer una intervención y entregar los archivos que haya modificado»). Se elige el modo
al bajar: *completos* (lo recomendado; pasado de 70.000 caracteres un archivo va por
piezas), *todo completo* o *sólo piezas*. Es el camino genérico: cada sitio lo activa con un `secciones.json` en su
repositorio. Armado por otro chat de Claude con Mauro; lo implementó la ronda
desde el zip `subir-al-repositorio-panel-53.zip` (14-nov). El registro y el
procedimiento completos: `guias/panel-53-registro-y-procedimiento.md`.

- `secciones.json` (el del panel: `repo` `maurogasta-crypto/datos`), `MAPA.md`
  (`node herramientas/secciones.mjs mapa` lo actualiza) y el banco
  `node pruebas/paquete.mjs` (161 comprobaciones).
- **El semáforo de edición** vive en `ediciones/{proyecto}__{sección}` con su
  regla (**reglas v10**: hay que publicarlas). Es un aviso de «estoy editando
  esto» que nace con la hora del servidor y vence a las 48 h; no protege datos.
- `invitado.html` lo monta diferido y con catch: si no baja o el sitio no tiene
  `secciones.json`, la página queda como estaba. Convive con el paquete por áreas
  de `chat.js` (`areas.json`, BandoMaps).
- También trae el interruptor `pendientes` de cada persona (casilla en Puerta):
  `persona.pendientes !== false` muestra «Otros pendientes».

## La placa de la Hilux (`placa.html`, desde el 4-nov-2026)

La guía para armar la placa de la Hilux, paso a paso: medir, comprar, armar y
probar. Se llega desde la ficha de SITD-Hilux en «Sitios» («🔧 Armar la
placa»). Lo pidió Mauro: «una pantalla dedicada para el proceso de
construcción… con diseño y guía paso a paso… primero conseguir materiales y
después proceso de fabricación, accesible desde el panel».

- **El contenido vive en `placa.js`**, no en la página: los pasos, las piezas
  con su precio de referencia, qué sección espera a cuál (`ESPERA`), lo que
  sigue (`siguiente`), el costo y la relación VPA/VPA2 que se calcula con las
  medidas. La página sólo dibuja. Banco: `node pruebas/placa.mjs` (15 casos).
- **Lo marcado va a `proyectos/hilux.placa`** (`marcas`, `notas`, `medidas`,
  `compras`), campo por campo con `updateDoc`: sin colección ni regla nueva, y
  la ronda lo lee para saber en qué paso está. La guía se lee sin cuenta.
- **Primero la caja BÁSICA** (`placa-6`, Mauro: «el proyecto más básico
  posible… sin intervención»): encontrar los cables con el tester (cada uno con
  qué buscar en foros y en el diagrama de Toyota), la lista de compras precisa
  (qué buscar en la tienda y en qué fijarse, y dónde se compró y a cuánto),
  armar en la mesa, instalar sin alterar nada y empezar a aprender. Desde
  `placa-8` («menor complejidad posible») no se suelda nada adentro de la caja:
  ESP32 en placa de borneras, módulo de optoacopladores armado y cargador USB
  en el encendedor; GPS y acelerómetro, opcionales (`opcional`). Sólo lee
  freno, tacómetro y velocidad del tablero, con su GPS y su acelerómetro; el
  pedal y el crucero quedan abajo, «más adelante» (`etapa: "b"`).
- **El orden no se negocia, y lo garantiza el código:** el crucero (etapa B)
  no se abre sin la caja de sensores armada (etapa A) y las medidas; y las
  pruebas en la camioneta no se abren sin los pasos de seguridad (relés en
  reposo, watchdog, cortes por cable). El banco lo comprueba.
- **El enlace sale de `sitio.guias`** de `proyectos/<id>` (`panel-46`):
  `[{url, texto}]`: direcciones de este mismo sitio (`./algo.html`, con `?` o `#`),
  en la misma pestaña, o desde `panel-57` páginas del sitio del proyecto
  (`https://…`, p. ej. las apps instalables de la Escuela), que abren aparte.
  Genérico: otra guía de otro proyecto es un dato, no código.
- El porqué de cada decisión de diseño está en `CRUCERO.md` de
  `maurogasta-crypto/sitd-hilux`; **si cambia allá, cambia `placa.js`** en la
  misma tanda.

## Los sellos de versión

Cada archivo con lógica lleva su número, **visible arriba del panel**. Ante
cualquier rareza, lo primero que se mira es qué versión está sirviendo el
teléfono.

| Archivo | Constante | Valor |
|---|---|---|
| `nucleo.js` | `P.VERSION` | `nucleo-13` |
| `ojos.js` | `VERSION` | `ojos-1` |
| `callmebot.js` | `VERSION` | `callmebot-1` |
| `errores.js` | `VERSION` | `errores-1` |
| `index.html` | `P.PANEL` | `panel-59` |
| `invitado.html` | `P.PANEL` | `invitado-24` |
| `intervenir.js` | pedido con `?v=` | `intervenir-5` |
| `paquete.js` · `semaforo.js` | — | `paquete-4` |
| `chat.js` | `SELLO` | `chat-7` |
| `esquema.js` | `VERSION` | `esquema-2` |
| `hoja.css` | comentario | `hoja-2` |
| `glosario.js` | `VERSION` | `glosario-2` |
| `obra.html` | `P.PANEL` | `obra-12` |
| `gemini.html` | `P.PANEL` | `gemini-2` |
| `exportar.js` | `VERSION` | `exportar-1` |
| `album.html` | `SELLO` | `album-2` |
| `estilos.css` | (en el comentario) | `estilos-15` |
| `firebase-init.js` | (en el comentario) | `init-6` |
| `placa.html` | `P.PANEL` | `placa-8` |
| `roli.html` | sello de la barra | `roli-js-6` |
| `roli-ronda.html` | redirige al sitio de Roli | — |
| `roli.js` | `VERSION` | `roli-js-6` |
| `placa.js` | `VERSION` | `placa-js-10` |
| `sw.js` | `VERSION` | `panel-shell-v75` |

> Esta tabla es derivada. Si no coincide con lo que muestra el panel, **manda el
> panel**: la tabla se copia a mano y se desactualiza en silencio.

**El sello también va en la dirección**, y esto no es decorativo: `index.html`
pide `estilos.css?v=estilos-15` y `nucleo.js?v=nucleo-13`. Sin ese número, el
teléfono se queda con el archivo viejo y el sello de arriba miente. **Si subís
un sello, subí el número de la dirección en la misma tanda.**

Y una trampa que ya casi pasa: `index.html` y `nucleo.js` piden
`firebase-init.js` **por la misma dirección, letra por letra**. Si una llevara
`?v=` y la otra no, serían dos módulos distintos para el navegador, con dos
`initializeApp()` — y Firebase falla con «app already exists».

## Al trabajar acá

- **No hay build ni terminal.** HTML/CSS/JS servido tal cual, y se edita desde
  el celular por la web de GitHub. Nada de `npm`.
- **Hay cuatro bancos de pruebas, y desde el 2026-09-13 están acá.** Vivían en el
  repo privado, que se borró.

  | Banco | Qué prueba | Hace falta |
  |---|---|---|
  | `pruebas-reglas.mjs` | que `reglas.txt`, tal como está hoy, produzca reglas correctas — y que `claves` siga siendo de una sola persona | `node` a secas |
  | `pruebas/herramientas/firestore.mjs` | la herramienta de Firestore contra una nube de mentira: que la traducción de tipos no pierda datos, que un documento se pueda ACHICAR, y que lo sellado se frene antes de salir a la red, en las cuatro bases | `node` a secas |
  | `pruebas/herramientas/radar.mjs` | el radar semanal de espacios para familias (50 km de Canasvieiras), 23 casos: que cada hallazgo lleve su fuente https, que caiga dentro del radio (por coordenadas o por el centro de un municipio, y entonces sin coordenadas), que no repita por id, título ni enlace, que no copie un teléfono ni un mail, que no pase de 8 por corrida, que corra una vez por semana y que sólo CREE propuestas | `node` a secas |
  | `pruebas/herramientas/ronda.mjs` | la ronda de apertura, 107 casos: que un reporte ya traído no vuelva, que dos bases con el mismo id no se confundan, que el semáforo no se rompa en rojo ni bloquee al propio chat, y —desde el § 2.1 octies— que QUÉ TOCAR AHORA elija lo mismo en dos sesiones distintas, descarte con el motivo al lado y nunca pase por arriba de la prioridad que puso Mauro | `node` a secas |
  | `pruebas/panel/banco.mjs` | este código, contra un DOM de verdad y un Firestore de mentira | `npm install` una vez, por `jsdom` |

  Y en `pruebas/casayourte/` hay dos que comparan los cuatro proyectos entre sí:
  que las cuatro funciones de escape hagan lo mismo, y los permisos del menú.

  **El único que necesita `npm` es el del panel, y es la única excepción de todo
  el repositorio.** No se publica, el navegador no le pide nada, y `node_modules`
  está ignorado: el sitio sigue sin build. La alternativa era perder doscientas
  comprobaciones al borrar el repo privado.
- **El núcleo es `nucleo.js` y no se duplica.** Si algo hace falta en dos
  pantallas, sube ahí en la misma tanda.
- **Una colección nueva entra con su regla, en la misma tanda.** Rige el cierre
  `if false`: sin bloque propio, queda inaccesible.
- **Las reglas se editan completas, nunca por fragmentos.**
- **Acá no se sube ningún dato.** Ni de ejemplo. Este repositorio es público.
  Ojo con el repositorio homónimo: ver el recuadro del principio.
- Sigue los protocolos de `protocolos/`, en este mismo repositorio.

## Las reglas, y el usuario del agente

Desde el **2026-09-11** hay **dos identidades** en `datos-830f8`:

| | Qué puede |
|---|---|
| **Mauro** | todo, sin excepción |
| **El agente** (Claude Code) | `proyectos/`, `pendientes/`, `tandas/`, `protocolos/` — lectura y escritura. Nada más |

La solapa «La puerta» tiene un campo para pegar el **UID del agente**. Se pega
**una sola vez**: queda guardado en ese teléfono y las reglas salen completas
cada vez que entrás. Si está vacío, salen igual, pero sólo para vos: el lugar
del agente queda con un valor que ningún usuario de Firebase puede tener.

### De dónde sale el texto que se pega (cambió en `panel-15`, y en `panel-21`)

**`reglas.txt` es la plantilla, y es la única copia del texto.** Los dos UID
están puestos como marcadores —`TU-UID-ACA` y `UID-DEL-AGENTE`— porque este
repositorio es público y **un UID real no entra nunca**. El panel baja ese
mismo archivo, le pone los valores adentro y muestra el resultado en la
solapa. Esa versión completa existe en pantalla y en ningún otro lado: ni en un
archivo, ni en un commit, ni en un chat.

**Las plantillas de los otros sitios también llevan marcadores, y cada uno se
pide sólo si está** (`panel-47`, 7-nov-2026). Las reglas de BandoMaps llevan
nada más que `UID-DEL-AGENTE`: sus administradores entran por invitación y no
por su UID. Hasta `panel-46` el botón exigía igual `acceso.uids.mio` y mandaba a
anotarlo en un campo sin pantalla, y Mauro quedó en un bucle.

Hasta `panel-14` las reglas estaban escritas **dos veces**: en `reglas.txt` y,
otra vez a mano, adentro de `index.html`. Dos copias del mismo texto que había
que acordarse de tocar juntas — el error que este ecosistema ya cometió cuatro
veces con los sellos. Ahora si cambiás una línea de `reglas.txt`, cambia sola
la que el panel ofrece copiar.

**Desde `panel-21` esta pantalla no es el único lugar donde se copian.** La
ficha del Panel en «Sitios» arma el mismo texto con el mismo botón que los otros
cuatro proyectos, para que el mecanismo sea uno solo en todos lados. La
sustitución de los dos UID vive en **una función, `armarPlantilla()`**, que usan
las dos pantallas: dos copias de esa sustitución serían dos textos que se pueden
separar, y uno de los dos se publicaría.

Esta solapa sigue existiendo por lo que sólo se hace acá: **pegar el UID del
agente** (se guarda en este teléfono, no en la base) y **probar que las reglas
están vivas**.

**Y desde `panel-23` su botón de copiar recorta igual que el otro**: los dos
salen de `paraPegar()`. Son dos botones porque son dos pantallas, pero copiar
dos textos distintos sería el problema de siempre — el que se publica termina
siendo el que no se probó. El cuadro de arriba sigue mostrando el texto entero a
propósito: ahí sí se lee, y es de donde se copia a mano si el portapapeles
falla.

Dos detalles que hacen que esto no muerda:

- El párrafo de `reglas.txt` que dice «esto es una plantilla, no se pega tal
  cual» está entre dos marcas `--8<--`, y **el panel lo reemplaza** por el que
  corresponde. Pegar en la consola un texto que dice «esto no se pega» es pedir
  que alguien —vos, en seis meses— dude de lo que está viendo. Si borrás las
  marcas no se rompe nada: sale el texto entero.
- Si `reglas.txt` no baja, el panel lo **dice** y apaga el botón de copiar.
  Entregar medias reglas es peor que no entregar ninguna, porque se pegan igual
  y el que pega no se entera.

**Se prueba con `node pruebas-reglas.mjs`** (17 casos, sin npm y sin navegador).
No prueba la mecánica de reemplazar texto, que es trivial: prueba que
`reglas.txt`, **tal como está hoy en el repositorio**, produce reglas correctas
—que no quedan marcadores sueltos, que no se coló un UID real, que la bóveda
sigue siendo de una sola persona— y los casos límite de las marcas. Es la red
que reemplaza a la segunda copia.

**La bóveda son dos colecciones, desde la v3 (11-sep-2026):**

- **`claves/`** — contraseñas, códigos de recuperación, segundos factores:
  cualquier cosa que **abra** algo. Lo fue desde el día uno.
- **`fichas/`** — titularidad de cuentas, contactos, números. Entró después de
  que la primera verificación encontrara una contraseña real adentro de una
  ficha. Ver «Las dos zonas».

Sólo vos, y sólo desde el panel. Son las dos líneas de las reglas que no se
negocian, y el bloque 33 del banco lo verifica en cada corrida — incluido que
ninguna de las dos quede cerca de `equipo()` en el texto.

> **Por qué un usuario común y no una cuenta de servicio.** Una cuenta de
> servicio (Admin SDK) **saltea todas las reglas**: con ella la bóveda dejaría de
> estar sellada, no por una decisión sino porque las reglas ya no se aplicarían.
> El agente entra con un usuario de Authentication como cualquiera, para quedar
> adentro del mismo sistema de permisos que todo lo demás.

La contraseña del agente vive en las variables de entorno del entorno de Claude
Code, cargadas a mano. No está en este repositorio ni en ningún chat.

**Lo mismo está escrito en dos lugares, a propósito.** La herramienta que el
agente usa para hablar con la base —`herramientas/firestore.mjs` del repo
privado `datos`— tiene su propia lista de colecciones selladas, y corta antes
de salir a la red. Ese archivo da el mensaje claro; **estas reglas dan la
garantía**. Si cambia uno, cambia el otro en la misma tanda.

## Los sitios

Una solapa, **«Sitio»**, que muestra el sitio elegido arriba —o, con
«Ecosistema completo», el panorama de todos—. Hasta `panel-31` tenía sus propias
pestañas; desde `panel-32` el sitio se elige en la barra. Nace de un problema concreto: para contestar «¿cómo está casayourte?»
había que abrir cuatro cosas que nunca se miran juntas — la ficha técnica
adentro del tablero, el enlace público de memoria, las reglas en la consola de
Firebase y la explicación en el README de su repositorio.

Cada pestaña tiene, de arriba abajo:

| | Qué muestra |
|---|---|
| **Quién es y dónde se ve** | un resumen de una línea y tres botones: ver el sitio, el repositorio, y el documento que explica cómo funciona |
| **Previsualización** | el sitio real, adentro del panel, detrás de un botón |
| **Con qué está hecha** | la ficha técnica de siempre, sin los botones de fichas |
| **Quién entra a su base** | el proyecto de Firebase, dónde vive el texto de las reglas, si están publicadas —y cuánto cambiaron si no—, **qué colecciones NO lee el agente**, y los tres botones para publicarlas |
| **Qué falta** | los contadores de ese proyecto y los cuatro pendientes más urgentes |

### Publicar las reglas de un sitio, desde el panel

Desde `panel-16`, y emparejado del todo en `panel-21`. Antes el panel decía
«pendiente de publicar» y ahí se terminaba: para publicarlas había que acordarse
de en qué repositorio vive el archivo, abrirlo en GitHub, **seleccionar todo el
texto en un teléfono** —que es lo peor de todo— y recién después ir a la
consola. Cuatro pasos para una tarea que el panel ya sabía que estaba pendiente.

Hoy son **tres botones, iguales en los cinco proyectos y en el que se dé de alta
mañana**:

| Botón | Qué hace |
|---|---|
| **Copiar para publicar** | baja el archivo de reglas de ese proyecto y lo deja en el portapapeles **sin los comentarios**, en un solo toque |
| **Abrir la consola** | lleva a la pantalla de reglas de esa base, lista para pegar |
| **Ya las publiqué** | registra que lo publicado es ese texto. Es el único dato que el panel no puede averiguar solo |

Y aparecen en **dos lugares con el mismo código**: la ficha del sitio, y la
tarjeta de cualquier pendiente que pida publicar reglas — ahí se resuelve sin
salir de la lista, y el tercer botón cierra el pendiente en el mismo acto.

**Lo que el panel no puede hacer, y conviene tenerlo presente:** leer las reglas
*publicadas*. Firebase no se las muestra al navegador sin credenciales de
administrador. Todo lo que esta pantalla muestra y copia es **el archivo del
repositorio, o sea el que hay que publicar** — nunca lo que está publicado. Es
la pregunta que Mauro hizo dos veces (13 y 14 de septiembre), y la respuesta
estaba en el código y no en la pantalla.

#### De dónde sale el texto

- Se baja de `raw.githubusercontent.com`, que es la única dirección de GitHub
  que sirve el archivo pelado **y** manda `Access-Control-Allow-Origin`. La que
  guarda `proyectos/` es la de mirarlo, y se convierte en el momento. Los
  repositorios son públicos, así que esto no necesita ningún servidor.
- Se baja **al tocar «Copiar»** y, desde `panel-29`, **también al abrir la
  ficha de ESE sitio** — uno solo, unos 12 KiB, y no los cinco al abrir el
  panel, que sería regalar la conexión. Si cambió, se anota y el chip se
  repinta; si no cambió, no se escribe nada; sin señal queda como estaba.

  **Antes de `panel-29` se bajaba sólo al copiar, y el chip mentía.** El
  2026-09-28 un chat agregó a las reglas de SITD-Hilux el bloque de
  `respaldos`, y la ficha siguió diciendo «al día — igual a lo que publicaste
  el 2026-09-22»: comparaba el archivo viejo, que era el último que el panel
  había bajado, contra lo publicado. Mauro borró el historial del navegador
  creyendo que era una caché; el dato vive en la base. Es `hilux:R3` al revés:
  el chip es un registro de la última vez que alguien miró, y se leía como una
  medición.
- **La base del propio panel ya no es una excepción.** Su `reglas.txt` es una
  plantilla con marcadores —ese repositorio es público y no puede guardar un UID
  real—, así que el botón **arma el texto ahí mismo**, con el UID de Mauro y el
  del agente puestos adentro, y lo copia. Hasta `panel-20` mandaba a «La puerta»
  a armarlo, que era un mecanismo distinto en uno de cinco: justo lo que hay que
  recordar. La sustitución vive en **una sola función**, `armarPlantilla()`,
  que usan las dos pantallas.
- Una plantilla de **otra** base se rechaza y no se copia a medias: Firebase le
  da a cada persona un UID distinto en cada proyecto, así que el único que el
  panel conoce —el suyo— no sirve para completarla. Publicar eso dejaría una
  base a la que no entra nadie, y el que pegó no se entera hasta que no puede
  entrar.
- Si el archivo no baja, lo dice con el motivo. Un 404 no es un problema de
  señal: significa que el archivo se movió y hay que corregir `reglasUrl`.
- **Se copia sin los comentarios, desde `panel-23`.** El archivo de Casa Verde
  pesa 40.725 caracteres y el recorte lo deja en 13.031 — un tercio. Los
  comentarios no se pierden: siguen enteros en el archivo del repositorio, que
  es donde se leen. En la consola nadie los lee; se pegan y se aprieta Publicar.

  **El porqué tiene fecha.** El 15 de septiembre de 2026 se publicaron las
  reglas de Casa Verde desde el teléfono y la base quedó denegando todo —el
  panel, el equipo y el sitio público—, incluso `cabanas`, que dice
  `allow read: if true` en el archivo viejo **y** en el nuevo. Las reglas se
  suman: agregar un bloque no puede quitarle permiso a otro, así que lo
  publicado no era ninguno de los dos archivos. La explicación que queda en pie
  es que llegó cortado. El de CasaYourte, de 9.690 caracteres, salió bien el
  mismo día.

  El recorte **lee carácter por carácter y sabe cuándo está adentro de una
  cadena**, porque las reglas tienen `//` adentro de cadenas —
  `.matches('https://res[.]cloudinary[.]com/dnwfu8ffn/.*')` es de Casa Verde — y
  un `replace(/\/\/.*$/gm, "")` la deja en `.matches('https:`. Eso no se nota
  al copiar: se nota cuando la base ya no deja entrar. El bloque 37 del banco lo
  fija con ese renglón puesto a mano, y fija también que los dos marcadores de
  UID de `reglas.txt` sobrevivan — viven adentro de cadenas, y si alguien los
  moviera a un comentario el recorte se los llevaría y las reglas publicadas no
  dejarían entrar a nadie.
- **Lo que va al portapapeles lleva tres renglones de encabezado**, y son los
  únicos comentarios que quedan: de qué sitio son las reglas, que las
  explicaciones están en el repositorio, y **la huella del archivo completo**.
  Esa tercera línea contesta desde la consola la pregunta que el 15 de
  septiembre no se podía contestar desde ningún lado: qué versión es la que está
  publicada.
- **La huella que el panel guarda sigue siendo la del archivo completo**, no la
  del recorte. La pregunta que contesta es «¿es la misma versión del archivo que
  publiqué?», y ésa es sobre el archivo del repositorio. Medir el recorte habría
  cambiado de un día para el otro todas las huellas ya guardadas, y los cinco
  proyectos dirían «falta publicar» sin que nadie hubiera tocado una regla.

#### «Publicadas» dejó de ser una frase tecleada

Hasta `panel-20`, `acceso.estado` era un texto que alguien escribía al revisar.
El **14 de septiembre de 2026** pasó lo que tenía que pasar: Mauro marcó
`casayourte:T1` como hecho en «Pendientes» y la ficha del sitio siguió diciendo
«sin publicar». El mismo hecho, en dos lugares, escrito por dos manos — el
quinto caso de esta familia en el ecosistema, después de los cuatro de los
sellos.

Ahora sale de comparar **dos huellas**, y las dos las escribe el panel:

```
acceso.repo      { huella, lineas, bytes, visto }   ← cada vez que baja el archivo
acceso.publicado { huella, lineas, bytes, fecha }   ← al tocar «Ya las publiqué»
```

- iguales → **al día**;
- distintas → **falta publicar**, y dice *cuánto* cambió: «lo que publicaste el
  13-sep tenía 188 renglones; el archivo de ahora tiene 205»;
- falta alguna → **sin comprobar**, que no es lo mismo que «al día» y se dice
  con esas palabras. Mientras tanto se respeta el `estado` viejo, para que un
  proyecto cargado antes de esta tanda no empiece a mentir.

`acceso.estado` **se sigue escribiendo**, pero ya no se teclea: es la salida de
ese cálculo, guardada, para que lo que lee `ronda.mjs` —o una sesión, o un
chat— sea exactamente lo que se ve en pantalla. Un solo cálculo
(`estadoReglas()`), un solo escritor, y entonces no pueden divergir.

**La huella no es criptográfica y no tiene por qué serlo.** La pregunta que
contesta es «¿es el mismo texto que publiqué?», no «¿me lo falsificaron?». Es
una función pura y síncrona —dos hashes de 32 bits más el largo— en vez de
`crypto.subtle`, que es asíncrono y no existe fuera de un contexto seguro: el
banco de pruebas tiene que poder correrla con `node` a secas.

**Y el texto de las reglas no se copia a esta base.** La autoridad sigue siendo
el archivo de cada repositorio; acá se guarda su huella y dos medidas. Guardar
el contenido sería otra copia del mismo texto, que es el error que este diseño
existe para no cometer.

#### Un pendiente que pide publicar reglas

Se reconoce por dos caminos:

- `accion: "publicar-reglas"` en el pendiente — explícito, y es como se escriben
  de ahora en adelante;
- el **título**, si dice «publicar» y «reglas» (o `.rules`, o `REGLAS.txt`).
  Existe porque los tres que había el 14-sep no tienen el campo, y reescribirlos
  a mano para estrenar esto sería empezar pidiendo justo el trabajo manual que
  se vino a sacar.

En los dos casos el proyecto tiene que tener de dónde bajar las reglas: un botón
que no puede hacer nada es peor que no tener botón.

**La previsualización va detrás de un botón, no puesta.** Cuatro `iframe` son
cuatro sitios enteros bajando en un teléfono cada vez que se abre la pantalla.
Y puede quedar en blanco sin que sea un error del panel: hay servidores que
prohíben que su página se muestre metida adentro de otra. Para eso el botón
«Ver el sitio» sigue estando, y es el camino que siempre funciona. El marco va
con `sandbox` y sin `allow-same-origin`: la página de adentro se muestra, pero
no puede tocar el almacenamiento ni la sesión del panel.

Todo lo que se pinta ahí sale de `proyectos/`, que **no es sensible**: los
campos `sitio` y `acceso` los escribe el agente. Las fichas siguen en su
pantalla y no se mezclan — es la regla de fondo del panel, y esta pantalla no
la toca.

Los campos son **todos opcionales**, y falta cualquiera sin romper nada: un
proyecto recién dado de alta tiene nombre y poco más, y la pantalla tiene que
servir igual desde ese día.

```
sitio  { url, repo, readme, resumen, sinPrevia,
         descarga, descargaTexto, descargaNota }
acceso { base, reglas, reglasUrl, estado, selladas[], nota,
         repo { huella, lineas, bytes, visto },
         publicado { huella, lineas, bytes, fecha } }
empaquetado { como, donde, firma, desde, alias, huella,
              guarda, boveda, nota, guia,
              secretos[ { nombre, que } ] }
```

**`sitio.descarga` entró con `panel-24`, y con `hilux`**, que es el primer
proyecto del ecosistema que no es un sitio: es una aplicación Android que se
instala, y lo que uno viene a buscar en su pestaña es **el archivo**. Un enlace
de texto al lado de otros tres no alcanzaba — hay que encontrarlo parado al
lado de una camioneta. Cuando el campo está, arriba de todo aparece un botón
ancho de 52 px con el texto de `descargaTexto` y, debajo, la aclaración de
`descargaNota` (qué versión es, qué hay que hacer la primera vez). Los otros
enlaces siguen abajo, y `url` pasa a llamarse «Todas las versiones», que es lo
que es.

Es opcional y **genérico**: cualquier proyecto que cargue el campo lo tiene, sin
tocar una línea del panel. Y apaga sola la previsualización — un `iframe` de una
página de descargas de GitHub no le sirve a nadie.

#### Cómo se empaqueta y se firma (`empaquetado`, desde `panel-27`)

**Entró el 2026-09-21, y entró por lo que costó.** Ese día `hilux` se volvió el
primer proyecto del ecosistema con secretos de GitHub Actions y con clave de
firma propia. Dejarlo andando llevó cuatro corridas y tres viajes al teléfono,
y el conocimiento quedó repartido entre un chat, un `.md` de otro repositorio y
la cabeza de nadie. `partitura` va a recorrer el mismo camino.

Lo que faltaba no era más documentación: era que la pestaña del proyecto
conteste sola las cuatro preguntas que uno se hace parado frente a una
aplicación que no se deja actualizar.

| | Campo |
|---|---|
| ¿Cómo llega al teléfono? | `como`, `donde` |
| ¿Con qué está firmada, desde cuándo? | `firma`, `desde`, `alias`, `huella` |
| ¿Qué secretos consume? | `secretos[]` — **el nombre y para qué sirve, nunca el valor** |
| Si se pierde lo irreemplazable, ¿de dónde sale? | `guarda`, `boveda` |

`firma` toma uno de tres valores y **cada uno se muestra con su consecuencia,
no con su nombre técnico**: `propia` («se instala encima, sin perder los
datos»), `depuracion` («Android dice conflicto con un paquete y hay que
desinstalar — lo que BORRA los datos») y `sinfirmar`. Un chip que dijera sólo
«depuración» no le sirve a nadie a las once de la noche al lado de una
camioneta.

**Lo que esta pantalla no muestra nunca es el valor de un secreto**, y lo dice
con todas las letras abajo de la lista, porque la va a abrir alguien que no
leyó ningún protocolo. El panel no lo tiene ni lo puede tener: las contraseñas
de firma van a `claves/`, que es la bóveda, y esa colección la base se la niega
al agente. La **huella** sí se muestra y no es una excepción — viaja adentro de
cada APK firmado, así que cualquiera la lee, y sirve para confirmar sin
compilar que un keystore restaurado desde un respaldo es el mismo de siempre.

**Y el riesgo que la tarjeta nombra no es el robo: es la pérdida.** Nadie está
atacando el odómetro de una camioneta. Lo que de verdad pasa es perder el
keystore, y eso deja la aplicación sin forma de actualizarse nunca más. Por eso
`guarda` pide **dos lugares distintos** y por eso ese renglón está escrito en
negrita en la pantalla.

Es opcional y **genérico**: nada del código nombra a `hilux`. Un sitio estático
no declara `empaquetado` y no le sale ninguna tarjeta vacía; `partitura` la va a
tener el día que se decida con qué se firma, **escribiendo este campo y sin
tocar una línea del panel**.

#### Un sitio nuevo no pide acordarse de nada

Con cargarle `acceso.base` y `acceso.reglasUrl` ya tiene los tres botones, el
chip derivado, el renglón de «Lo primero» y el reconocimiento de sus pendientes
de publicar. **No hay ninguna lista de sitios escrita en el código** de este
camino. El banco lo prueba con un proyecto que tiene sólo esos dos campos.

Lo mismo del otro lado: `herramientas/ronda.mjs` pedía los reportes a una lista
escrita a mano (`["remate", "casayourte", "casaverde"]`) y desde el 14-sep los
pide a **todas las bases que conoce `firestore.mjs` menos el panel**. Era el
último lugar del circuito donde dar de alta un sitio pedía acordarse de tocar un
archivo.

**La vista «Todos»** ordena los proyectos por lo que queda abierto, con una
barra de cuánto está hecho, y marca en rojo los que tienen **reglas sin
publicar**. La pregunta que contesta es «¿por dónde sigo?», y por eso lo
primero de cada fila es el número y no el nombre.

### Cómo entra la app a su base (`panel-29`)

Pedido de Mauro el 2026-09-28: la configuración que se pega en una app para
que entre a su base, **con un botón, como las reglas**. Hasta ese día la armaba
un chat con la clave vacía y había que completarla a mano en cada instalación.

La tarjeta aparece en la ficha de un sitio cuando su documento de `proyectos/`
trae `app: { apiKey, mail }` y `acceso.base`. Nada de acá nombra a `hilux`.

| Dato | Dónde vive | Quién lo escribe |
|---|---|---|
| `proyecto` | `acceso.base` | el agente |
| `apiKey`, `mail` | `app` del proyecto. No abren nada solos: la clave de API es pública por diseño | el agente |
| **la contraseña** | **`claves/app-<id>`** — la bóveda | **sólo Mauro**, desde la misma tarjeta |

**«Copiar la configuración para la app»** lee ESE documento de la bóveda en el
momento de tocar —no la colección, y no al pintar— y deja en el portapapeles
los cuatro campos que lee `Credencial` de la app. **La contraseña no se muestra
nunca en la pantalla**, no pasa por un chat, y el agente no la puede leer: las
reglas le niegan `claves/`. Si todavía no se guardó, el botón **no copia una
configuración a medias** —la app la aceptaría y fallaría recién al subir, con
un mensaje que no dice lo que pasó— y dice dónde guardarla.

**Lo que hay que saber:** copiar la pone en el portapapeles del teléfono, donde
la puede leer el teclado. Es lo mismo que pegándola a mano, y del otro lado dura
poco: la app la usa una vez, guarda el token del login y la borra.

## La ficha técnica de cada app

Al elegir una app en el selector, arriba de los contadores aparece **con qué
está hecha**: repositorio y quién lo administra, enlace público, base de datos,
Netlify si usa, y lo que sea que tenga configurado.

**Son las dos zonas de siempre, y el renglón es el puente entre ellas.**

| | De dónde sale | Quién la escribe |
|---|---|---|
| Lo que se ve de entrada | `proyectos/<id>.tecnica` | lo escribe Claude directo en la base. **No es sensible** |
| Lo que trae el botón «ver» | `fichas/`, filtradas por proyecto | **sólo Mauro**, en la solapa Fichas. **No viaja** |

Un renglón de `tecnica` es `{ clave, valor, nota?, buscar? }`. `buscar` es con
qué se rastrean las fichas de ese proyecto, y existe porque el renglón puede
llamarse «Base de datos» y la ficha «Firebase»; si no está, se busca por
`clave`.

**El botón dice cuántas fichas hay antes de tocarlo**, y se apaga si no hay
ninguna: un botón que a veces no muestra nada enseña a no tocarlo.

> **Lo que no hace, y no es un olvido.** No hay ningún botón que junte las
> fichas en un texto listo para pegar — ni acá ni en la solapa Fichas. Ese
> botón sería el camino por el que lo sensible se filtraría, y sin él el camino
> no existe. Para copiar un valor suelto está el botón de cada campo, que copia
> **uno** y a propósito. El banco de pruebas lo verifica en el bloque 32.

## Las fichas

### Las claves en uso (`panel-32`)

Pedido de Mauro el 2026-10-02: «dejar presentada la vía de acceso actual de cada
clave usada en las apps del ecosistema, con la misma ruta que se usa, para
mostrar la clave que está siendo usada». Cada ficha puede llevar una lista
`accesos`: por clave, **el nombre, el camino** para llegar a ella en su consola
—el mismo que se sigue para cambiarla, como `Netlify › serene-scone-76bd4e ›
Project configuration › Environment variables › GEMINI_API_KEY`— **y quién la
usa**. Las arma el agente desde la tabla de secretos del `CLAUDE.md` de cada
proyecto, en una ficha «Claves en uso · <sitio>».

**El valor no está en la ficha, y no es un descuido: son las dos zonas.** Cada
clave tiene su lugar en la bóveda, `claves/acceso-<sitio>-<nombre>`, y ahí lo
guarda Mauro con «Guardar el valor»; «Ver la clave» lo trae al tocar y
«Ocultar» lo saca de la pantalla. El agente escribe el camino y no puede leer
el valor: las reglas le niegan `claves/`. Y no se puede traer de la consola
misma: Netlify, GitHub y Google no le vuelven a mostrar un secreto a nadie una
vez guardado. Lo que se ve es lo que Mauro guardó; el camino dice dónde está el
que está en uso, para cambiarlo. Una clave **pública por diseño** (la `apiKey`
web de Firebase) se marca `publica` y no ofrece bóveda.

Guardar una ficha es sin `merge`, así que el editor **lleva las claves en uso
adentro**: abrir y guardar una ficha no se las come. El banco lo comprueba.

La segunda zona: titularidad de cuentas, contactos, números. **Se escriben en el
panel y no salen de ahí.** Cada ficha tiene un título, un proyecto, los datos que
le pongas —un renglón por dato— y notas libres.

**Qué va en una ficha, que es la pregunta que en su momento no tenía respuesta
y costó nueve días** con `fichas/` sellada «por las dudas». Mauro lo dijo así:
*no encontraba claridad sobre qué poner en una ficha.* No la había. Ahora sí, y
está escrita adentro del editor para que llegue sin leer esto:

| | |
|---|---|
| **Va** | punteros cortos: de quién es una cuenta, a qué mail llega la recuperación, dónde quedó guardado un archivo, qué UID usa una base |
| **No va** | lo que abre algo — eso es `claves/`, la bóveda, y lo escribís sólo vos |
| **Tampoco va** | la explicación de cómo funciona el proyecto: para eso está su pestaña en «Sitios» |

La regla corta, que es la que sirve parado en la cocina: **si un dato no entra
en un renglón, probablemente no sea un dato — es una explicación.**

**Y desde `panel-28` la pantalla acompaña esa regla.** Hasta ahí el editor eran
dos `input` lado a lado, al 34 % y al 66 %: en un teléfono el valor entraba en
unos doscientos píxeles y **no se podía leer lo que uno mismo había escrito**.
Ahora la clave va arriba y el valor abajo, a lo ancho, en una caja que crece con
su contenido. La lista de fichas hace lo mismo.

> El alto sale de **dos** medidas y la primera no es de adorno: `rows` cuenta los
> renglones del texto, y `scrollHeight` termina de ajustar. Hace falta el primero
> porque el segundo vale 0 hasta que el navegador dibujó el elemento — sin él,
> una ficha con seis renglones adentro se abre con una caja de uno. Lo encontró
> el banco, que corre contra un DOM sin layout: el mismo caso llevado al extremo.

Tres cosas que son decisiones, no huecos:

- **No hay botón de exportar.** No es un olvido. Un control que junte todas las
  fichas en un texto listo para pegar es exactamente el camino por el que esto se
  filtraría; sin ese botón, el camino no existe. Copiar **un** valor suelto sí:
  para eso está el botón de cada renglón.
- **Acá no van contraseñas.** Viven en tu gestor de contraseñas y en ningún
  documento — tampoco en éste. Guardar una acá sería mover un secreto a un lugar
  que no es el suyo.
- **Borrar borra de verdad**, sin papelera y sin copia en ningún lado. Es el
  precio de que esto no viva en un repositorio, y por eso pregunta antes.

La colección `fichas/` ya tenía su regla desde la tanda 1, así que esta tanda no
toca `reglas.txt` ni pide volver a publicar nada en la consola.

## La app instalable

Se instala en el teléfono y abre sin señal.

**Cómo se instala.** Abrí https://maurogasta-crypto.github.io/datos/ en Chrome →
menú de tres puntos → **Instalar aplicación** (o «Añadir a la pantalla de
inicio»). Queda con su icono, sin la barra del navegador.

**Cómo funciona.** `sw.js` guarda el cascarón —`index.html`, `estilos.css`,
`nucleo.js`, los iconos— y **Firestore guarda los datos** con su caché
persistente (`firebase-init.js`). Sin las dos cosas, el panel abriría sin señal
y estaría vacío, que no sirve de nada.

### El SDK no viene puesto

**Lo que el cascarón guarda no alcanza para que el panel funcione**, y hasta el
sello `init-2` eso se veía de la peor manera. `firebase-init.js` empezaba con
tres `import` estáticos desde `gstatic.com`. Un `import` estático es una
dependencia dura: si el CDN no contesta —falta de señal, una red que filtra
dominios, gstatic caído— ese módulo no evalúa; y como `nucleo.js` lo importa,
tampoco evalúa; y como el panel importa el núcleo, tampoco. **La página quedaba
en blanco, sin un solo mensaje** — justo después de que el service worker
hubiera servido perfecto el HTML, el CSS y el JS. La app instalada parecía rota.

Desde `init-3` el SDK entra por `import()` dinámico, dentro de un `try`, cuando
el arranque lo pide. Si no llega, **el panel abre igual y dice qué falta**, con
un botón de Reintentar para cuando vuelva la señal.

Lo que hace que eso no obligara a reescribir el panel entero: `firebase-init.js`
exporta `let`, no `const`. Un `export let` es un **enlace vivo** — quien hizo
`import { doc } from "./firebase-init.js"` ve el valor que la variable tenga al
usarla, no el que tenía al importar. Así `cargarFirebase()` los rellena y los
treinta y pico de lugares que escriben `doc(db, …)` siguen igual.

> **La contra, que hay que saber:** antes de que `cargarFirebase()` resuelva,
> `db`, `auth` y todas las funciones del SDK valen `undefined`. Nada que dependa
> de Firebase puede correr al nivel superior del módulo. Por eso el arranque la
> espera primero, y por eso el banco de pruebas tiene el bloque 30, que corre el
> panel con el SDK caído a propósito.

Salió del hallazgo **A2** de la primera auditoría de protocolos: la regla
`general:cdn-diferido` estaba escrita, era de ámbito general, estaba vigente, y
no se cumplía en ninguno de los cuatro sitios. Este es el primero que la aplica.
Los otros tres siguen pendientes.

### Red primero, caché de respaldo

La estrategia es **red primero, caché de respaldo**: estando en línea siempre se
sirve lo último, y la caché sólo entra cuando la red falló. Con caché primero,
una tanda nueva no llegaría hasta que el teléfono decidiera revalidar — y esto
se toca todos los días. Es la misma estrategia de CasaYourte, traída tal cual.

> **Si cambia un archivo de la lista `SHELL`, sube la `VERSION` de `sw.js`.**
> Si no, el teléfono sirve una mezcla de viejo y nuevo: parece que el despliegue
> no hizo nada y en realidad hizo la mitad.

La lista `SHELL` **no repite los `?v=`** a propósito: sería la tercera copia del
mismo número —el sello, la dirección y la lista—, y ese es el error que este
ecosistema ya cometió cuatro veces. En su lugar, la búsqueda en caché ignora la
parte del `?` (`ignoreSearch`). Eso el panel se lo devuelve a los otros: allá la
lista sí repite los nombres.

## Lo que falta

- **Nada urgente.** La lista original de la tanda 1 está completa.
