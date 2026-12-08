# Reglas vivas — trabajo de la ronda

> sonda-1, 8-dic-2026, Mauro: «que avise cuál es la versión que está publicada… para no tener dudas, o evitar que alguien olvide tocar el botón de "Ya las publiqué"».

| | |
|---|---|
| **App** | panel |
| **Cuándo** | sólo la corrida de la mañana (el panel además pregunta en vivo al abrir cada sitio) |
| **Qué lee** | cada base con `acceso.base` y `acceso.reglasUrl`: el archivo de reglas del repositorio y dos `get` a `_reglas/…` (un documento que no existe) |
| **Qué puede dejar** | `proyectos/<id>.acceso.vivo` del panel (`node herramientas/sonda-reglas.mjs comprobar --anotar`) |
| **Nivel** | Completar |

## Criterio

Corré `node herramientas/sonda-reglas.mjs comprobar --anotar`. Por cada base:
· «✖ falta publicar»: si no hay un pendiente abierto que pida publicarlas, creá uno (`accion: "publicar-reglas"`, `quien: "mauro"`) que diga qué versión está y cuál falta.
· «✖ EL AGENTE NO ENTRA»: es un BLOQUEO y se dice primero en el resumen (lo más probable: se pegó la plantilla con los marcadores; la solución es «Copiar para publicar» del panel, que la arma con los UID).
· «OJO: el archivo cambió después de sellarlo»: alguien cambió reglas sin `sonda-reglas.mjs sellar`; pendiente para el chat de ese repo.
· «sin sonda en el archivo»: la base todavía no la tiene; no es un error (se sabe sólo por «Ya las publiqué»). Se agrega la próxima vez que se toquen sus reglas.
