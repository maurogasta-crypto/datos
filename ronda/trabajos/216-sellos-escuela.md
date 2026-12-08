# Escuela · Sellos de tiempo de las evidencias — trabajo de la ronda

> Nuevo el 8-dic-2026 (Mauro: «una validación irrefutable de la temporalidad de un archivo al momento de guardarlo… que los documentos que se guarden como
> prueba del avance de los niños tengan este sello»; «armalo con los dos métodos»). Corre antes del cierre, después de `215-fichas-pedidas`.

| | |
|---|---|
| **App** | roli (la escuela; el 🔒 se ve en padres → Informe) |
| **Cuándo** | sólo la corrida de la mañana (un sello por día; lo que ya se selló no se vuelve a sellar) |
| **Qué lee** | los registros nuevos de `trabajos`, `fotos` y `evaluaciones` de la base de la escuela y los sellos de los últimos días |
| **Qué puede dejar** | un documento `sellos/<id>` por corrida con registros nuevos (la lista de huellas sellada por una autoridad RFC 3161 y por OpenTimestamps), el anclaje en Bitcoin de los sellos pendientes, y su copia sin contenido en `bodega/escuela/sellos/` |
| **Nivel** | Ejecutar (no cambia ningún dato de nadie: sólo agrega pruebas) |

## Criterio

Desde el repo `roli` (con `FB_ROLI_*` o `FB_PANEL_*` en el entorno):
  node herramientas/sellar.mjs completar --aplicar --bodega ../bodega
  node herramientas/sellar.mjs --aplicar --bodega ../bodega
El primero baja el anclaje en Bitcoin de lo sellado en corridas anteriores (tarda unas horas: lo de hoy se completa mañana); el segundo sella lo nuevo.
Si dice «nada nuevo para sellar», no hay nada que hacer. Si una de las dos autoridades RFC 3161 o un calendario no responde, la herramienta sigue con el otro
y lo dice (⚠): va en el resumen. Si NINGÚN método responde, no guarda nada y lo nuevo se sella en la corrida siguiente (el margen de 3 días lo agarra): va en el resumen.
Si la base dice que no (PERMISSION_DENIED), faltan publicar las reglas v10 de la escuela (`firestore.rules` del repo `roli`): va en el resumen para Mauro.
Después, en la bodega: `git add escuela/sellos && git commit` y empujar, como el resto de lo que deja la ronda.
Lo que sale de la casa es SÓLO la huella de la lista (32 bytes): nunca el contenido ni un nombre. **No se exporta con `--con-registros` a ningún lado salvo que Mauro
lo pida** (lleva lo que escribieron los chicos). Cupo: unas decenas de lecturas y una o dos escrituras por corrida.
