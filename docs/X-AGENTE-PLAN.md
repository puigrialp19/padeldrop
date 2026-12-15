# Agente de crecimiento en X para RALLYBOX — plan para aprobar

Fecha: 15/12/2026. Todavía no hay nada programado ni publicado. Este documento es la propuesta.

---

## 0. Versión «0 €» (pedida el 15/12/2026)

**No hay forma 100 % gratis de que el programa publique solo en X.**
- La API de X ya no tiene plan gratuito: todo es pago por uso.
- Los créditos gratis (20 $, más hasta 50 $ si activas la recarga automática) solo llegan **después de una primera compra con tarjeta** y caducan a los 3 meses.

**Propuesta a 0 €: la IA prepara todo y tú pulsas «Publicar».**

| Pieza | Cómo funciona gratis |
|---|---|
| Textos con IA | Con la IA gratuita de Cloudflare que ya usa el asistente de la web (`CF_ACCOUNT_ID`/`CF_AI_TOKEN`, con su tope diario). Opcional: una tarea semanal de Claude Code, con tu suscripción actual, que escriba posts mejores y busque noticias y torneos con fuente. |
| Calendario | El mismo del plan: apruebas, editas o descartas en el panel. |
| Publicar | A la hora programada te llega un aviso al móvil (los avisos push del panel ya existen). Al tocarlo se abre X con el texto ya escrito y tú pulsas «Publicar». Son unos 10 segundos por post. |
| Respuestas | Pegas en el panel la mención que has visto en X. La IA redacta la respuesta y un botón abre X para responder con el texto ya escrito. |
| Descubrir cuentas | Enlaces a búsquedas de X preparadas por categoría, que abres tú. Pegas los perfiles que te interesen y la IA los clasifica. Sin leer X desde el programa. |
| Dashboard | Posts publicados, clics y ventas que llegan de X con `?ref=x` (la tabla de campañas ya existe) y los seguidores, que apuntas una vez por semana. |

- **Coste:** 0 €.
- **Riesgo de suspensión:** ninguno, porque publicas tú.
- **Lo que pierdes:** que todo pase sin ti (unos 1–2 minutos al día) y las estadísticas automáticas de cada post.
- **Paso intermedio para más adelante:** activar solo la publicación automática por API cuesta ~1,5 $/mes (90 posts sin enlace). La primera compra de créditos trae 20 $ gratis, que cubren de sobra los primeros 3 meses.

### Estado (15/12/2026): versión 0 € programada y probada en local, sin commit

- **Panel → «Agente de X»**, con 5 pestañas:
  - **Calendario:** preparar 7 días, aprobar, abrir en X con el texto escrito, marcar como publicado y apuntar las métricas.
  - **Respuestas:** pegas la mención y se abre X para responder.
  - **Cuentas:** búsquedas preparadas, pegar perfiles, clasificación y marcar «ya la sigo».
  - **Resultados:** seguidores, visitas y ventas con `?ref=x`, qué categorías y horas funcionan, y el registro del agente.
  - **Ajustes:** avisos, preparar la semana sola, posts al día, horas, pesos, voz e importar posts.
- **Código:**
  - `server/services/x-agent.js`
  - `server/routes/x.js`
  - `admin/js/views/x.js`
  - En `assistant.js`, la llamada a la IA ahora es reutilizable (`cfChat`); el chat de la web funciona igual.
- **Protecciones:**
  - Un post de noticias o torneos no se puede aprobar sin fuente.
  - Se bloquean los precios que no existen y los descuentos.
  - Avisa si un texto habla de patrocinios, si menciona cuentas o si se parece a otro post.
  - Cada post tiene como máximo 280 caracteres.
  - El agente deja siempre 4.000 neuronas del cupo diario de IA para el chat de la web.
- **Posts más trabajados (15/12/2026):**
  - Formatos: post, lista, hilo (partes separadas por `---`, con «Copiar parte N») y pregunta, más una idea de foto o vídeo para cada post.
  - La IA recibe una guía de estilo (gancho en la primera línea, detalles concretos, remate), 4 ejemplos del nivel buscado, la época del año en Lleida y el día de publicación.
  - Banco propio reescrito: 31 posts en `server/services/x-bank.js`.
  - Importar sin fecha: cada post ocupa el siguiente hueco libre. Los posts de la semana escritos por Claude con noticias reales están en `docs/x-posts/AAAA-MM-DD.json`.
- **El plan aprende:** con 3 o más posts medidos en al menos 3 categorías, el reparto de la semana se ajusta solo.

---

## 1. Qué hace el perfil de referencia (@martokar888)

Lo he mirado solo con la vista pública, sin iniciar sesión (la pestaña «Respuestas» pide iniciar sesión, así que no la he visto).

- **Nicho muy claro.** «IA | Negocios online | Finanzas», con la promesa «sin humo» en la bio. Cuenta verificada, 2.147 posts, 981 seguidores y 1.604 seguidos.
- **Mucho volumen.** 5 posts en unas 6 horas: varios al día.
- **Formatos que se repiten:**
  1. **Lista útil fijada**, por ejemplo «9 cursos gratis para aprender IA, ordenados por nivel». Es contenido para guardar.
  2. **Cita de una noticia con opinión propia.** Cita el post de una cuenta grande (Anthropic, una cuenta de noticias) y añade su opinión en 2–3 frases.
  3. **Opinión sobre la noticia del día**, en una sola línea fuerte: «Me parece lo mínimo. Lo que me preocupa es…».
  4. **Humor personal corto**: «Me he pasado 25 minutos afinando el prompt para un correo que se contestaba con "perfecto, gracias"».
- **Tono.** Primera persona, frases cortas, una idea por post, casi sin hashtags ni enlaces.
- **Seguidores.** Sigue a más cuentas de las que le siguen, lo que sugiere que sigue cuentas a mano para darse a conocer.

**Qué copiamos para RALLYBOX:** un nicho claro (pádel en Lleida y pelotas siempre nuevas), mezcla de formatos, voz con opinión y humor, sin enlaces en cada post, y un post útil fijado.
**Qué NO copiamos:** citar noticias en piloto automático. Las reglas de X prohíben publicar de forma automática sobre temas en tendencia, así que las noticias siempre pasan por tu aprobación.

**Estado actual de @rallyboxpadel:** 5 posts, 0 seguidores y 24 seguidos. Hay dos cosas que conviene arreglar a mano ya:
- El enlace de la bio apunta a `padel-drop.onrender.com`. Debería ser `rallybox.es`.
- La bio dice «directamente en tu puerta», pero el modelo actual es recogida en club.
- Además, uno de los posts lleva el hashtag `#PadelDrop`, la marca antigua.

---

## 2. API oficial de X: precios, límites y reglas (comprobado hoy en docs.x.com y help.x.com)

### Precio: pago por uso, sin cuota mensual
Compras créditos por adelantado y cada llamada descuenta su coste. En la consola de desarrollador puedes fijar un **tope de gasto mensual**. Los planes antiguos Basic y Pro ya no aceptan altas nuevas.

| Acción | Coste |
|---|---|
| Publicar un post | 0,015 $ |
| **Publicar un post con enlace** | **0,20 $** (13 veces más caro) |
| Responder cuando te han mencionado o citado («summoned») | 0,010 $ |
| Leer tus menciones, tus posts o tus seguidores (lecturas propias) | 0,001 $ por elemento |
| Leer posts de otros (búsqueda) | 0,005 $ por post |
| Leer perfiles de otros | 0,010 $ por perfil |

- Si lees el mismo elemento varias veces en un día, solo se cobra una vez.
- Hay **20 $ de crédito gratis** al guardar la tarjeta y hacer la primera compra.
- Para que las lecturas propias se cobren al precio bajo, la app de desarrollador tiene que crearla **la propia cuenta @rallyboxpadel**.

### Límites técnicos (muy por encima de lo que vamos a usar)
- Publicar: 100 cada 15 min por usuario.
- Leer menciones: 300 cada 15 min.
- Búsqueda reciente (últimos 7 días): 300–450 cada 15 min, con un máximo de 100 resultados por llamada.

### Reglas de automatización que cambian el diseño
1. **Los posts automáticos están permitidos** si no son spam: nada de duplicados ni de textos casi iguales, y nada de publicar automáticamente sobre tendencias.
2. **Respuestas automáticas: solo si la persona te ha contactado antes.** Vale que te mencione, que responda a un post tuyo o que te escriba por DM. Seguirte no cuenta como permiso. Las reglas son: una sola respuesta automática por interacción, una forma fácil de darse de baja y **prohibido responder a posts encontrados por palabras clave**.
3. **Bots de respuesta con IA: hace falta una aprobación previa, por escrito, de X.** Y las marcas con campañas de respuesta automática también tienen que pedir aprobación. **Conclusión: hasta que X lo apruebe, todas las respuestas que redacte la IA las publicas tú con un clic.** El modo automático quedará programado pero bloqueado.
4. Con acceso normal (no Enterprise), la API **solo deja responder si el autor te ha mencionado o citado**. La técnica ya impide responder a desconocidos.
5. **Prohibido:** dar «me gusta» de forma automática, seguir o dejar de seguir de forma masiva o automática, y automatizar la web de X (scraping o simular navegación). Por eso los seguimientos los haces tú.

---

## 3. Costes al mes (estimación con el volumen pedido)

Supuestos: 3 posts al día, unas 20 menciones o respuestas al día como máximo, búsqueda de cuentas 2 veces por semana y métricas diarias.

| Concepto | Cálculo | $/mes |
|---|---|---|
| X: publicar | 90 posts × 0,015 + 4 con enlace × 0,20 | ~2,2 |
| X: leer menciones | ~1.500 × 0,001 | ~1,5 |
| X: responder | hasta 600 × 0,010 | hasta 6 |
| X: métricas de tus posts y seguidores | ~1.000 × 0,001 | ~1 |
| X: descubrir cuentas | ~8 búsquedas × 100 posts × 0,005 + ~150 perfiles × 0,010 | ~5,5 |
| **Total X** | | **~10–16 $** |
| Claude: redactar posts (Opus 5.5) | 90 × (~4k entrada + ~1,5k salida) | ~4 |
| Claude: borradores de respuesta (Opus 5.5) | hasta 600 × (~3k + ~0,8k) | hasta ~17 |
| Claude: clasificar cuentas (Haiku 5.5) | pocos miles de tokens | <0,5 |
| Claude: buscar en la web noticias y torneos con fuentes | ~60 búsquedas × 0,01 | ~0,6 |
| **Total Claude** | | **~5–22 $** |
| Alojamiento | Mismo servidor de Render (Starter, ya lo pagas) y misma base de datos de Supabase | **0 € extra** |
| **TOTAL** | | **~15–38 $/mes (≈14–35 €)** |

- Si las respuestas las redacta **Sonnet 5.5** en vez de Opus 5.5, cuestan la mitad (~8 $). Con **Haiku 5.5** costarían menos de 1 $, pero escriben peor.
- Propongo usar **Opus 5.5 para los posts** (son pocos y la calidad importa) y dejar que tú elijas el modelo de las respuestas en el panel.
- Al principio habrá muy pocas menciones, así que el gasto real será cercano al mínimo.
- **Topes de seguridad:** el panel tendrá un tope de gasto diario y otro mensual para X y para Claude. Si se alcanza, el agente se para solo y te avisa. Además, el tope de la consola de X te protege aunque el programa fallara.

---

## 4. Arquitectura (reutiliza lo que ya tienes)

Todo vive dentro de la web actual: el mismo servidor Node/Express, la misma base de datos Postgres (Supabase en producción y PGlite en local) y una pestaña nueva **«X»** en el panel `admin/`. No hace falta un servidor nuevo ni ninguna cuota fija nueva.

```
server/x/
  oauth.js       conexión con X por OAuth 2.0 (PKCE); tokens cifrados en la base de datos y renovación automática
  client.js      llamadas a la API de X: anota el coste de cada una, respeta los límites y para si se pasa del tope
  scheduler.js   reloj interno cada minuto; «reclama» cada tarea en la base de datos para no publicar nunca dos veces
  content.js     Claude: plan editorial semanal, borradores y control para no repetir temas
  mentions.js    lee menciones, decide si hay permiso para responder y redacta el borrador
  discovery.js   búsquedas oficiales, clasificación de cuentas por categoría y recomendaciones
  metrics.js     métricas diarias de posts y seguidores
server/routes/x.js         API del panel (solo administradores)
admin/js/views/x.js        pestaña «X»: calendario, aprobaciones, bandeja de respuestas, descubrimiento y estadísticas
```

**Tablas nuevas** (se crean solas al arrancar, como las demás):
- `x_account`: la cuenta conectada, con los tokens cifrados.
- `x_posts`: borrador → aprobado → programado → publicado o fallido; guarda categoría, tema, fuentes y métricas.
- `x_mentions` y `x_reply_drafts`: menciones recibidas y respuestas redactadas.
- `x_optouts`: quién ha pedido no recibir respuestas automáticas.
- `x_accounts`: cuentas descubiertas.
- `x_api_calls`: el coste de cada llamada.
- `x_agent_log`: lo que ha hecho el agente.
- `x_settings`: topes, horarios e interruptores.

**Decisiones clave:**
- **Interruptor general apagado por defecto.** Nada se publica hasta que tú lo enciendes. En local no publica nunca, salvo que lo actives a propósito.
- **Aprobación primero.** Al principio, cada post lo apruebas tú. Más adelante podrás activar la publicación automática solo para algunas categorías (por ejemplo consejos y humor), nunca para noticias.
- **Nada inventado.** Las noticias y los torneos salen de una búsqueda web con la fuente guardada; si no hay fuente, no hay post. Los precios se leen de `config/pricing.json`. Hay una regla fija: nunca decir que un jugador o un club usa o recomienda RALLYBOX.
- **Sin enlaces por defecto**, porque cuestan 0,20 $ y X les da menos difusión. El enlace va en la bio, con 1 post con enlace a la semana como mucho.
- **Doble publicación imposible.** Durante un despliegue en Render pueden convivir dos copias del servidor unos segundos. Cada publicación se «reclama» antes en la base de datos, así que solo una de las dos la hace.
- **Claves en variables de entorno de Render, que pones tú:** `X_CLIENT_ID`, `X_CLIENT_SECRET`, `ANTHROPIC_API_KEY` y `X_TOKEN_KEY` (la clave de cifrado). Yo nunca las veo.
- **Dependencia nueva:** solo `@anthropic-ai/sdk`. Para X basta con `fetch`, que ya trae Node.

---

## 5. Fases (cada una se entrega funcionando de verdad)

| Fase | Qué entrega | Qué tienes que hacer tú |
|---|---|---|
| **1. Conexión y publicación** | Botón «Conectar con X» en el panel (OAuth). Escribir un post, programarlo y publicarlo; cola con reintentos; registro de costes; interruptor general. | Crear la app en developer.x.com con la cuenta @rallyboxpadel, comprar créditos (mínimo 5 $; recibes 20 $ gratis), fijar el tope de gasto y poner las 3 variables en Render. |
| **2. Contenido con IA y calendario** | Plan semanal de 1–3 posts al día repartidos en 8 categorías (noticias, opinión, curiosidades, debate, torneos, marca, humor y consejos), con la voz de RALLYBOX. Control de temas repetidos. Calendario donde apruebas, editas o descartas. | Poner `ANTHROPIC_API_KEY` y revisar el texto de la «voz de marca». |
| **3. Menciones y respuestas** | Lectura de menciones cada 10–15 min y borrador de respuesta con IA. Bandeja de aprobación: publicar, editar o ignorar. Lista de bajas (opt-out). El modo automático queda **bloqueado** hasta que X apruebe el bot de IA y tú lo actives. | Si quieres respuestas automáticas, pedir la aprobación a X desde la consola de desarrollador (te dejo el texto preparado). |
| **4. Descubrir cuentas** | Búsquedas oficiales («pádel Lleida», clubs, Premier Padel, marcas…). Cuentas clasificadas en jugadores, clubs, marcas, torneos y creadores, con el motivo y un botón para abrir el perfil. Tú decides a quién seguir. | Seguir a mano, con un máximo sensato de 10–20 al día. |
| **5. Dashboard** | Posts publicados, impresiones e interacciones, crecimiento de seguidores, embudo de respuestas, cuentas descubiertas o seguidas, gasto por día y registro del agente. | — |
| **6. Optimización** | Resultados por categoría, hora y formato (texto, pregunta, lista o imagen). El plan semanal da más peso a lo que funciona y deja un 20 % para probar cosas nuevas. Propone horarios. | Aprobar los cambios que proponga. |

**Commits:** cuando termine cada fase te lo enseño funcionando en local y solo hago commit y push con tu OK.
