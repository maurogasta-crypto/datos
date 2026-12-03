# PLAN — cada idioma en cada país, para los tres sitios con buscador

> **Estado: PENDIENTE (3-dic-2026).** Mauro pidió dejarlo documentado: hoy no hay cupo de sesión para hacerlo. Nada de esto está hecho salvo lo que dice
> «Dónde estamos». Cada tanda de abajo está **dimensionada para entrar sola en una sesión** y deja el sitio andando si se corta a la mitad.
> Público a propósito: ni mails, ni UID, ni teléfonos. Los pendientes del panel son `paseo:IDIOMAS`, `casaverde:IDIOMAS` y `casayourte:IDIOMAS`.

## 1. Qué quiere decir «registrar un idioma en un país» (lo que Google usa de verdad)

No hay una ventanilla donde se inscriba «francés en Bélgica». Lo que existe, y lo que hay que tener bien en cada versión:

1. **Una dirección propia por versión.** Un texto que cambia con un botón de JavaScript o con `navigator.language` **no es una versión**: el rastreador de Google no manda
   idioma y ve una sola. Cada idioma necesita su URL (`/pt/…`, `/fr/…`, o `?lang=` sólo mientras la página lleve su canonical propio escrito en el HTML, no puesto por JS).
2. **`hreflang` recíproco**: cada versión nombra a todas las demás **y a sí misma** (`es`, `es-UY`, `pt-BR`, `fr-BE`, …) más un `x-default`. Va en el `<head>` y/o en el
   `sitemap.xml` con `xhtml:link` (basta uno de los dos; el sitemap es más fácil de mantener). Si una versión no responde a la otra, Google descarta el par.
3. **Canonical hacia sí misma** en cada versión (nunca todas hacia la portada), `<html lang>` correcto, `og:locale` y `og:locale:alternate`.
4. **El texto traducido ya en el HTML** (o en un diccionario que el HTML pide con el idioma fijo), no armado después de adivinar el idioma del visitante.
5. **Nunca redirigir por IP o por idioma del navegador**: Google rastrea desde fuera y vería sólo una. Se ofrece el enlace al otro idioma; no se fuerza.
6. **Search Console**: una propiedad por sitio alcanza. La herramienta de «segmentación internacional» (país de destino) se retiró en 2022: **no hay nada que registrar por país ahí**.
   Lo que sí: enviar el sitemap con las direcciones nuevas, **Inspeccionar la URL → Solicitar indexación** de cada una, y mirar **Rendimiento → Países** y la solapa «Páginas» de cada idioma.
7. **Google Business Profile**: una ficha por lugar físico o por negocio con área de servicio, en el país donde está (lo carga una persona con la cuenta de Mauro; **no se automatiza**).
8. **Bing Webmaster Tools** (opcional, importa la propiedad de Search Console): Bing no usa `hreflang`, lee `lang` y el contenido.
9. **Traducciones**: las revisa una persona antes de publicar (una página mal traducida en francés para Bélgica hace más daño que no tenerla).

## 2. Dónde estamos (hechos comprobados el 3-dic-2026)

| Sitio | Idiomas hoy | Cómo se elige el idioma | `hreflang` | Páginas por oferta/alojamiento |
|---|---|---|---|---|
| **Paseo** (`paseoprimerodemayo.com`, Uruguay) | sólo español | no hay | no hay (no hace falta con un idioma, pero conviene `es-UY` + `x-default`) | 4 por tipo de espacio (paseo 736d61c), español |
| **Casa Verde** (`casaverdecanas.com.br`, Brasil) | es, pt, en (diccionario `T`) | **por JavaScript**: `navigator.language`, o `?lang=` | **ninguno**; `<html lang="es">`, título y descripción en español, `og:locale es_AR` + alternate `pt_BR` | 4 por alojamiento (casaverdecanas bb2a1d5), **sólo español**; la descripción de la cabaña 4 está vacía en pt y en |
| **CasaYourte** (`casayourte.com`, Uruguay/Argentina/Brasil/Francia/Bélgica) | es, fr, en, pt | `?lang=xx` (una dirección por idioma) | **sí**: por idioma y por país (es-UY, es-AR, fr-FR, fr-BE, pt-BR) en `<head>` y sitemap; el canonical lo pone JS por idioma | 4 por oferta (casayourte d0b93c0), **sólo español** |

**Riesgo a comprobar en Casa Verde antes de tocar nada**: el rastreador no manda idioma, así que `navigator.language` vale `en-US` y la portada se dibuja en **inglés** con título y
descripción en español. Se verifica con *Search Console → Inspeccionar URL → Ver página rastreada → HTML/Captura*. Si es así, hoy Google puede estar indexando la versión en inglés
bajo metas en español: es el primer arreglo (CV1).

## 3. Plan por sitio

### 3.1 Paseo — el más corto (un mercado, un idioma)
Mercado: Uruguay (Montevideo, General Flores). Un solo idioma real: **es-UY**. **No se traduce** salvo que Mauro decida lo contrario (ver preguntas).
- **P1 · `hreflang` mínimo** (1 sesión corta, 6 archivos): `<link rel="alternate" hreflang="es-UY">` + `x-default` apuntando a sí misma en la portada y las 4 páginas por espacio, `og:locale es_UY`; el banco `pruebas.mjs` lo comprueba. *Listo cuando*: las 5 páginas lo declaran y el sitemap sigue igual.
- **P2 · Google Business Profile** (lo hace Mauro): ficha del Paseo en Maps con la dirección real y el enlace a la portada; una publicación por tipo de espacio con la URL de su página.
- **P3 · sólo si Mauro quiere extranjeros/inversores**: portada y 4 páginas en **en** (`/en/…`), con `hreflang` entre sí; ~10 archivos. Decisión de Mauro; no entra sin su «sí».

### 3.2 Casa Verde — el que más gana (turistas de Brasil, Argentina, Uruguay y de afuera)
Mercados: **Brasil** (pt-BR, el dominio es `.com.br`), **Argentina y Uruguay** (es-AR, es-UY; hoy es lo que más posiciona) y **turistas en inglés** (en). Cada tanda deja el sitio andando:
- **CV1 · Medir y arreglar lo que ve el rastreador** (1 sesión corta, 2 archivos): la inspección de arriba; fijar el idioma de la portada por **`<html lang>` / `data-lang`** (si no hay `?lang=`, el idioma es el del HTML, **no** el del navegador), de modo que el rastreador vea español como dice su título. *Listo cuando*: la captura rastreada coincide con el título.
- **CV2 · Una versión por idioma de la portada** (1 sesión, ~6 archivos): `pt/index.html` y `en/index.html` (copias de la portada con el idioma fijo y su `<head>` propio: título, descripción, canonical, `og:locale`, JSON-LD con `inLanguage`); la raíz sigue en español para **no perder la posición ganada** (el título de la raíz «no se toca sin motivo»). `hreflang` recíproco: `es`, `es-AR`, `es-UY`, `pt-BR`, `en`, `x-default` = raíz. Los enlaces «PT / ES / EN» del encabezado pasan a **enlaces reales** a esas direcciones. *Decide Mauro*: si la raíz debe pasar a ser pt-BR (el dominio es brasileño) o seguir en es.
- **CV3 · Los cuatro alojamientos en pt y en** (2 sesiones, 8 páginas + `alojamiento.js` con idioma fijo por `<body data-lang>`): `pt/aluguel-cabana-vista-mata.html`, `pt/aluguel-loft-terraco.html`, `pt/aluguel-apartamento-familias.html`, `pt/aluguel-studio-tiny-house.html` y sus equivalentes `en/…`. **Antes**: cargar la descripción de la cabaña 4 en pt y en (hoy está vacía; se carga en el editor visual o se traduce y revisa). El WhatsApp pregunta en el idioma de la página. *Listo cuando*: `paginas.mjs` (extendido) comprueba títulos únicos, `hreflang` recíproco y que no haya precios escritos.
- **CV4 · Sitemap y enlaces** (1 sesión corta): `sitemap.xml` con `xhtml:link` para las 12 portadas/alojamientos nuevos (3 idiomas × 4 + 3 portadas), `robots.txt` sin cambios, pie de la portada con enlaces a las tres versiones.
- **CV5 · Registro** (lo hace Mauro): propiedad de Search Console de `casaverdecanas.com.br` (pendiente de Locaweb: registro TXT), enviar el sitemap, inspeccionar y pedir indexación de cada URL nueva; **ficha de Google Business** de Casa Verde en Canasvieiras (clave para «aluguel temporada Canasvieiras»); en Airbnb y Booking, el enlace al sitio en la descripción.

### 3.3 CasaYourte — el más armado (4 idiomas, 5 países)
Mercados: **Uruguay, Argentina** (es), **Brasil** (pt-BR), **Francia, Bélgica** (fr-FR, fr-BE), y **en** como idioma general. La portada ya cumple casi todo; falta lo de las ofertas y asegurarse de que el canonical por JS no confunda a Google.
- **Y1 · Las cuatro ofertas en fr, en y pt** (2 sesiones, 12 páginas): `fr/yourte-habitable.html`, `fr/plans-yourte-autoconstruction.html`, `fr/toiles-sur-mesure-yourtes.html`, `fr/montage-et-formation-yourtes.html`; `en/habitable-yurt.html`, `en/yurt-self-build-plans.html`, `en/custom-yurt-covers.html`, `en/yurt-assembly-and-training.html`; `pt/yurt-habitavel.html`, `pt/plantas-yurt-autoconstrucao.html`, `pt/lonas-sob-medida-yurts.html`, `pt/montagem-e-formacao-yurts.html`. Mismo molde que las de español (`ofertas.css`, sin JavaScript, sin precios), con `hreflang` recíproco por idioma y por país (como el de la portada). Los textos se apoyan en lo ya traducido en el catálogo de la portada (`idiomas.js`); **los traduce Claude y los revisa Mauro** antes de publicar (francés para Bélgica incluido). Se extiende `pruebas-ofertas.mjs`.
- **Y2 · Sitemap, `robots.txt`, `nav.mapa`** (1 sesión corta): las 12 direcciones nuevas con sus 5 alternas por país; el pie de la portada enlaza la oferta **en el idioma que se muestra**.
- **Y3 · ¿Hace falta mover `?lang=` a direcciones propias?** (1 sesión de medición): en *Search Console → Páginas* mirar si `?lang=fr|en|pt` están indexadas como versiones propias o como «Alternativa con etiqueta canónica adecuada / duplicada». **Sólo si no lo están**, pasar a `fr/index.html`, `en/index.html`, `pt/index.html` (portada con idioma fijo, como CV2) y dejar `?lang=` redirigiendo con un `<link rel="canonical">` escrito en el HTML. Si ya funcionan, **no se toca** (la posición ganada vale más que la prolijidad).
- **Y4 · Registro** (lo hace Mauro): ya hay Search Console. Pedir indexación de las URL nuevas; **Google Business Profile** de Uruguay como negocio con área de servicio (Uruguay, Argentina, Brasil) — **no se crea ficha en Francia ni Bélgica** (no hay presencia física); para Europa sirven los directorios y asociaciones de yourtes y los enlaces de quienes ya construyeron (los álbumes son el mejor activo).

## 4. Orden recomendado y tamaño

| # | Tanda | Repo | Archivos | Quién decide | Depende de |
|---|---|---|---|---|---|
| 1 | **CV1** medir y fijar el idioma del rastreador | casaverdecanas | 2 | — | nada (es **el más urgente**) |
| 2 | **Y1** ofertas en fr/en/pt | CasaYourte | 12 + banco | Mauro revisa las traducciones | nada |
| 3 | **Y2** sitemap/robots/pie | CasaYourte | 3 | — | Y1 |
| 4 | **CV2** portada en pt y en | casaverdecanas | ~6 | **Mauro**: raíz es o pt-BR | CV1 |
| 5 | **CV3** alojamientos en pt y en | casaverdecanas | ~10 | Mauro: descripción de la cabaña 4 | CV2 |
| 6 | **CV4** sitemap/pie | casaverdecanas | 3 | — | CV3 |
| 7 | **P1** `hreflang` mínimo | paseo | 6 | — | nada |
| 8 | **Y3** medir `?lang=` | CasaYourte | 0–6 | — | semanas de datos tras Y1 |
| 9 | **P3** Paseo en inglés | paseo | ~10 | **Mauro**: ¿sí o no? | P1 |
| — | **CV5 / Y4 / P2** registro y fichas de Google | — | — | **Mauro, a mano** | las URL ya publicadas |

## 5. Lo que decide Mauro (preguntas abiertas)

1. **Casa Verde**: ¿la raíz sigue en español (conserva la posición ganada) o pasa a portugués de Brasil (el dominio es `.com.br`)? Recomendado: **seguir en español** y sumar `/pt/` y `/en/`; se revisa con datos de Rendimiento por país a las 4–6 semanas.
2. **Casa Verde**: la descripción de la cabaña 4 en portugués e inglés (hoy vacía).
3. **Paseo**: ¿vale una versión en inglés o el mercado es sólo uruguayo? Recomendado: **no por ahora**.
4. **Traducciones al francés, inglés y portugués**: las prepara Claude desde los textos del sitio; ¿quién las revisa antes de publicar?

## 6. Cómo se sabe que funcionó

- **Banco** de cada sitio (`paginas.mjs`, `pruebas-ofertas.mjs`, `pruebas.mjs`): `hreflang` recíproco (si A nombra a B, B nombra a A y cada una a sí misma), un `x-default`, canonical a sí misma, títulos y descripciones únicos, sin precios escritos, sitemap y robots coherentes.
- **Search Console**, 2–4 semanas después de pedir indexación: *Páginas* → las direcciones nuevas en «Indexadas»; *Rendimiento → Países* muestra impresiones en Brasil/Francia/Bélgica donde antes no; sin avisos de `hreflang` sin retorno.
- **A mano**: buscar `site:casayourte.com yourte` desde un navegador en francés y `site:casaverdecanas.com.br aluguel` en portugués.

## 7. Cupos de lo gratuito (§ 13 de `PROTOCOLO-DESARROLLO.md`)

Todo es HTML estático en GitHub Pages: **cero lecturas de Firestore agregadas** en Paseo y CasaYourte. En Casa Verde cada página de alojamiento lee 2 documentos (`cabanas/{id}` y `config/sitio`, los mismos que la portada): para 10 personas la diferencia es despreciable frente al cupo de lecturas diarias. Sin Netlify, sin funciones nuevas, sin facturación.

## 8. Qué NO se hace

No se traduce con una máquina sin revisión; no se redirige por IP ni por idioma del navegador; no se cambia el título de la raíz de Casa Verde ni el `canonical` de CasaYourte sin medir antes; no se crea una ficha de Google en un país donde el negocio no existe; no se pide indexación de una página con una traducción sin revisar.
