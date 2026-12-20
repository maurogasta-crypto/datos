# Protocolo de privacidad — todos los desarrollos

**Desde el 20-dic-2026.** Mauro: «la documentación que sí queda pública en los repositorios también puede ser
vulnerable, así que haremos una búsqueda para cuidar la privacidad y estableceremos un protocolo de privacidad en
todos los desarrollos».

`PROTOCOLO-SECRETOS` cuida **lo que abre algo** (claves). Este protocolo cuida **a las personas**: huéspedes,
clientes, proveedores y el propio equipo. Vale para los cinco sitios, la Pizarra, el panel y todo repo nuevo.

## 1. La regla

**En un repositorio público no entra ningún dato que identifique a una persona**, salvo el contacto público que
un negocio publica a propósito. Git es permanente: lo que se sube y después se borra sigue en el historial.

Son públicos: `casaverdecanas`, `casayourte`, `datos`, `pizarra`, `remate`, `tiempos` (y los `.md` de `interno/`
se sirven en texto plano). Privados: `bodega`, `casayourtePrivado`.

| No entra a un repo público | En su lugar |
|---|---|
| Nombre de un huésped, cliente o proveedor (ni el de pila) | su rol: «el cliente», «una huésped», «el proyecto de referencia» |
| Mail personal de cualquiera (también del equipo) | «la casilla de Mauro»; la dirección va en `fichas/` del panel |
| Teléfono de una persona | el contacto público del negocio, o uno de prueba |
| `uid` de Firebase Auth, código de reserva de Airbnb, número de documento, dirección de una persona | un marcador (`TU-UID-ACA`, `HMPRUEBA01`) |
| Montos de una persona o de un negocio (ya regía para el MEI y CasaYourte) | la base, con su regla |
| Capturas, fotos o PDFs con cualquiera de lo de arriba | la base (adjuntos) o la bodega privada |

**Se permite**, porque se publica a propósito: el nombre de Mauro como autor de los sitios, el nombre de pila de
quienes forman el equipo cuando hace falta para entender una regla, y los contactos públicos de cada negocio
(`casayourte@gmail.com`, `info@casayourte.com`, `casaverdecanas@gmail.com`, el WhatsApp de cada sitio). La lista
exacta está en `PERMITIDO` de `herramientas/privacidad.mjs`.

## 2. Datos de prueba

**Los bancos usan datos inventados**, nunca copiados de una reserva, un mail o un chat real:

- nombres: «Ana Ejemplo», «Dante Prueba»; mails en `ejemplo.invalido` o `x.com`;
- teléfonos con `9999`, `000` o `1234` (`+55 48 9999-0000`, `099 000 111`, `+54 342 999-0000`);
- códigos de Airbnb `HMPRUEBA01`…; `uid` de mentira con letras en orden (`QwErTy…`).

Si un caso real enseñó algo, se cuenta el caso con datos inventados y la fecha («el caso del 29-sep»).

## 3. La documentación y los mensajes de commit

- Las citas de Mauro se conservan, pero **el nombre de un cliente se cambia por su rol** entre corchetes
  («igual que el presupuesto de [otra clienta]»).
- Un mensaje de commit no lleva nombres de clientes ni huéspedes.
- **De quién es cada cuenta va en `fichas/`**, nunca en un `.md` público.

## 4. La búsqueda

`node herramientas/privacidad.mjs` (desde `datos`, sin argumentos revisa las seis carpetas públicas) busca mails,
teléfonos y `uid` que no están en la lista de permitidos. Para buscar **nombres reales** se le pasan de afuera,
en una variable que no queda escrita en ningún lado:

```
PRIV_NOMBRES="Nombre1,Nombre2" node herramientas/privacidad.mjs
```

La ronda puede armar esa lista de las bases (clientes, reservas, consultas), cruzarla y mostrar **sólo el archivo**
donde aparece, no el nombre. Sale con código 1 si encuentra algo: se corre **antes de empujar** en cualquier tanda
que toque documentación, bancos o textos. Banco: `pruebas/herramientas/privacidad.mjs`.

Un aviso lo mira una persona: puede ser un dato de ejemplo que hay que sumar a `PERMITIDO`.

## 5. El historial de git

Lo que ya se subió sigue en el historial aunque se corrija el archivo. **Limpiarlo es reescribir la historia**
(`git filter-repo` y empuje forzado de todas las ramas, como se hizo con CasaYourte el 20-dic-2026) y **lo decide
Mauro**, repo por repo. Mientras tanto, lo corregido deja de servirse en el sitio.

## 6. Chats, mails y artefactos

- Un dato de una persona se lee para trabajar y **no se copia entero a un chat** (LGPD, ya regía).
- Si alguien pega una credencial en el chat, se le pide que la cambie; no se repite ni se copia.
- Un artefacto o un mail que sale para un cliente lleva sólo lo suyo.

## 7. Estado de la primera pasada (20-dic-2026)

Corregido y empujado: nombres de clientes en el README y los comentarios de CasaYourte; mails y `uid` de los
administradores en la documentación de Rematetaller; un teléfono real en comentarios de Casa Verde; mails
personales, teléfonos, nombres de huéspedes y códigos de Airbnb en los bancos y la documentación de `datos`.

**Queda para decidir:**

1. Los `uid` reales que siguen en las copias de las reglas de `casaverdecanas`, `casayourte` y `remate`.
   `datos` usa marcadores (`reglas.txt`); hacer lo mismo en los otros tres obliga a poner el `uid` a mano al
   publicar.
2. Nombres de pila de huéspedes en la documentación y los bancos de `casaverdecanas` y `pizarra`; la búsqueda
   con `PRIV_NOMBRES` los encuentra.
3. Limpiar el historial de los repos públicos (punto 5).

## 8. Los secretos del negocio (20-dic-2026)

Mauro: «me interesa que tampoco aparezcan los secretos del negocio, como técnicas de cálculo, formas de trabajo
específicas, ideas en desarrollo, etc. que pueden vulnerar el potencial comercial del proyecto».

**En un repo público queda sólo lo que el sitio necesita para andar**, con textos genéricos. Lo demás va a un repo
**privado**:

| Va al privado | Ejemplos |
|---|---|
| La documentación del proyecto | `README` largos con la historia de cada tanda, `HISTORIA.md`, `CONTEXTO.md`, los libros de `interno/`, guías |
| Las técnicas y el código que las calcula | geometría, despieces, tornillería, criterios de presupuesto, prompts de la IA |
| Las formas de trabajo y las ideas en desarrollo | planes, propuestas, estrategias de precios, procesos internos |
| La historia escrita en comentarios | los registros de versiones dentro de `sw.js` y de cada archivo |

Si el código con know-how tiene que correr en el navegador, **se sirve desde la base con sesión** (como
`codigo/` de CasaYourte, que carga `codigo.js`), no desde el repo público. Un comentario en lo público dice **qué
hace** el código, no **cómo se llegó** ni **por qué conviene** al negocio.

Lo que se publica **a propósito** sigue público: los textos del sitio, las páginas de cada oferta y lo que se
liberó con licencia (el doble techo, CC BY-SA 4.0).

**Hecho el 20-dic-2026 en CasaYourte:** `README` (largo), `HISTORIA`, `CONTEXTO` y `GUIA-ANDROID` se mudaron a
`casayourtePrivado/documentacion/`; en el público quedan un `README` corto, `CLAUDE.md` (que apunta allá) y
`REGLAS.txt`; la historia de `sw.js` salió del archivo. El código del cálculo ya estaba en la base.

**Lo que sigue, por orden de valor comercial:**

1. **CasaYourte, el código que todavía está en el sitio:** `calculo.html` (≈180 KB, con criterios de despiece y
   presupuesto), `presupuestos.js`, `carpeta.js`, `propuesta.html` y la hoja `octogono.html` → a `codigo/` de la
   base, como la geometría. Es una mudanza grande: se hace en tandas, con sus bancos.
2. **Casa Verde:** `interno/CASAVERDEDOCUMENTACION.md` (≈520 KB: procesos, tarifas, MEI, obras), `HISTORIA`,
   `CONTEXTO` y los comentarios de historia del código → repo privado. La cuenta de tarifas (`tarifas-core.js`)
   tiene que seguir pública porque el sitio la usa; la estrategia de precios no.
3. **Rematetaller:** `interno/REMATETALLER-DOCUMENTACION.md`, `HISTORIA`, `LUCES.md` y `interno/prompt-libretas.md`
   (el prompt de la IA) → privado.
4. **`datos`, Pizarra y Tiempos:** sus protocolos y planes describen cómo se trabaja; **cuidado** con `datos`: la
   ronda lee `TRASPASO.md`, `ronda/` y `protocolos/` desde este repo, así que mudarlos obliga a que la ronda tenga
   también el privado.
5. **El historial de git** de cada repo público (punto 5): sin limpiarlo, lo mudado se sigue pudiendo leer.

Para los proyectos que no tienen repo privado propio está **`maurogasta-crypto/documentacion`** (privado, creado por
Mauro el 20-dic-2026), con una carpeta por proyecto.

**Hecho el 20-dic-2026 (puntos 2 a 4, salvo `datos`):**
- **Casa Verde** → `documentacion/casaverde/`: `CASAVERDEDOCUMENTACION.md`, `HISTORIA`, `CONTEXTO` y `SW-HISTORIA.md` (la historia
  de `interno/sw.js`, que queda en `cv2-shell-v172` sin ella). `tarifas-core.js` sigue público.
- **Rematetaller** → `documentacion/remate/`: `REMATETALLER-DOCUMENTACION.md`, `HISTORIA`, `LUCES.md`, `REPORTES.md` y
  `prompt-libretas.md`; los textos de `luces.html` y `documentos.html` que los nombraban dicen ahora «documentación privada».
- **Pizarra y Tiempos** → `documentacion/pizarra/` y `documentacion/tiempos/`: el `README` largo (el de Pizarra trae «La firma»
  del APK), `HISTORIA` y `CONTEXTO`; en el público, un `README` corto.
- En cada público, el `CLAUDE.md` apunta al privado y dice que la documentación **no vuelve**. Si cambia el código, la
  documentación del privado sube en la misma tanda.

**Queda:** el punto 1 (código de CasaYourte), `datos` (decisión de Mauro: la ronda lo lee) y el historial de git (punto 5).
