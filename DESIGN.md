---
name: RALLYBOX
description: Suscripción de pelotas HEAD y grips de pádel, con recogida en tu club.
colors:
  ink: "#0a0a0a"
  ink-raised: "#121312"
  ink-control: "#1b1c1a"
  paper: "#f2f2ec"
  graphite: "#2a2b28"
  white: "#ffffff"
  lime: "#c6ff00"
  lime-ink: "#5c7a00"
  lime-soft: "rgba(198,255,0,.14)"
  muted: "#575852"
  muted-on-ink: "#a6a7a1"
  line: "#dcddd5"
  line-on-ink: "#262725"
typography:
  display:
    fontFamily: "Barlow Condensed, Arial Narrow, Impact, sans-serif"
    fontSize: "clamp(46px, 7.4vw, 112px)"
    fontWeight: 800
    lineHeight: 0.88
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Barlow Condensed, Arial Narrow, Impact, sans-serif"
    fontSize: "clamp(44px, 7vw, 96px)"
    fontWeight: 800
    lineHeight: 0.92
    letterSpacing: "-0.005em"
  title:
    fontFamily: "Barlow Condensed, Arial Narrow, Impact, sans-serif"
    fontSize: "clamp(24px, 2.4vw, 30px)"
    fontWeight: 800
    lineHeight: 1
  lead:
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "clamp(17px, 1.5vw, 20px)"
    fontWeight: 400
    lineHeight: 1.55
  body:
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "13px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.16em"
  button:
    fontFamily: "Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "0.04em"
rounded:
  field: "14px"
  tile: "20px"
  card: "22px"
  card-lg: "32px"
  pill: "999px"
spacing:
  gutter: "clamp(20px, 4vw, 40px)"
  section: "clamp(80px, 11vw, 150px)"
  wrap: "1240px"
  header: "72px"
components:
  button-primary:
    backgroundColor: "{colors.lime}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: "8px 10px 8px 26px"
    height: "54px"
  button-dark:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.lime}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: "8px 10px 8px 26px"
    height: "54px"
  plan-card:
    backgroundColor: "{colors.ink-raised}"
    textColor: "{colors.white}"
    rounded: "{rounded.card-lg}"
    padding: "34px 30px 30px"
  plan-card-featured:
    backgroundColor: "{colors.lime}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card-lg}"
    padding: "34px 30px 30px"
  option-tile:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.tile}"
    padding: "16px"
  option-tile-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.tile}"
    padding: "16px"
  input-field:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "14px 16px"
    height: "54px"
  segmented:
    backgroundColor: "{colors.ink-control}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    padding: "5px"
---

## RALLYBOX 2.0 · Dirección «Campaña» (vigente desde 12-2026)

Esta sección manda sobre lo que se contradiga más abajo. Los estilos están en `public/css/rb2.css`, que se carga después de `rb.css`.

- **Idea:** una marca deportiva, no una plantilla.
  - La base es blanca y papel.
  - El negro profundo se reserva para los momentos de campaña: el inicio, los clubes, el cierre y el pie.
  - El lima solo aparece donde hay que actuar (comprar), en el pack recomendado y en el subrayado de los títulos.
- **Forma:**
  - Esquinas casi rectas: 4 px en los botones, 6–10 px en los bloques.
  - Botones rectangulares en mayúsculas, con un chip de flecha cuadrado.
  - Filetes finos en lugar de tarjetas. Las comparativas y las listas van en tabla o con regla, nunca en una rejilla de tarjetas con icono.
- **Imagen:**
  - Composiciones propias dibujadas en SVG: la pelota de campaña del inicio, la lista de recepción y la servilleta del origen.
  - Nunca se presentan como fotos del producto, de los clubes ni de los socios.
  - Cuando haya fotos reales, sustituyen a esas figuras en el mismo hueco.
- **Inicio de campaña:** titular enorme a la izquierda, la pelota grande cortada por la derecha, un panel negro con el texto y los botones, y una barra inferior con los datos clave (precio, permanencia, recogida, pago).
- **Packs:** escaparate blanco con tres columnas unidas por filetes. El recomendado va en negro con acento lima (no todo el bloque en lima). Debajo, una comparativa plegable.
- **Voz:** frases cortas, de jugador a jugador. Ningún dato que no esté en la configuración. Sin «revolucionamos», «siguiente nivel» ni «solución definitiva».


# Design System: RALLYBOX

## Overview

**Creative North Star: "La pista de noche"**

RALLYBOX se ve como una pista de pádel cubierta, de noche y con los focos encendidos: un negro profundo de fondo, el lima de una bola nueva que destaca por encima de todo y las líneas de la pista (red, cuadros de saque, cristal) como dibujo de fondo. Es enérgica y deportiva, pero ordenada. Cada pantalla tiene una cosa que brilla, y casi siempre es el precio o el botón para suscribirse.

Los titulares son grandes, en mayúsculas condensadas, como los números de un marcador. El texto que se lee va en Inter, tranquilo y legible. Las secciones alternan negro de pista, papel claro y, en momentos puntuales, una banda entera en lima. Todo se ve sin JavaScript: el movimiento es un extra que se activa con la clase `.js` y respeta la opción de «reducir movimiento».

Hay dos cosas que se rechazan siempre: **el aspecto de tienda genérica** (plantilla de e-commerce con fondo blanco y banners de oferta) y **los colores de otras marcas** (otros verdes o los colores de HEAD, Bullpadel y demás).

**Key Characteristics:**
- Negro de pista con el lima de bola como único acento.
- Titulares condensados en mayúsculas, con el interlineado muy apretado.
- Las líneas de una pista de pádel como motivo gráfico propio.
- Botones en forma de cápsula, con un círculo de flecha a la derecha.
- Tarjetas muy redondeadas; el plan destacado va en lima y elevado.

## Colors

Un negro casi puro y un solo acento lima muy saturado; los grises tienen un leve tono verdoso para no competir con él.

### Primary
- **Lima de bola** (#c6ff00): el acento de la marca. Botón principal, plan destacado, palabras clave de los titulares, anillo de foco y check de las listas. Sobre negro, o con texto negro encima.
- **Lima de bola oscuro** (#5c7a00): la versión del lima para texto pequeño sobre fondo claro, donde el lima puro no se leería.
- **Halo lima** (rgba(198,255,0,.14)): anillo de foco de los campos de formulario y halos suaves.

### Neutral
- **Negro de pista** (#0a0a0a): fondo de las secciones oscuras, del pie, del botón oscuro y del texto sobre claro.
- **Negro de tarjeta** (#121312): tarjetas de planes sobre el negro de pista.
- **Negro de control** (#1b1c1a): selectores segmentados y controles sobre fondo oscuro.
- **Papel** (#f3f3ee): secciones claras alternas, para dar respiro sin pasar a blanco de tienda.
- **Blanco** (#ffffff): formularios, casillas de opciones y el fondo base de la página.
- **Gris texto** (#5c5d57) y **Gris sobre negro** (#a6a7a1): textos secundarios, sobre claro y sobre oscuro respectivamente.
- **Línea** (#e3e4dd) y **Línea sobre negro** (#262725): bordes y separadores.

### Named Rules
**The One Ball Rule.** Solo hay un color de acento: el lima de bola. No se añaden otros verdes, azules de marca ni colores de terceros.

**The Lime-on-Ink Rule.** El lima va sobre negro, o como fondo con texto negro. Nunca se pone texto lima puro sobre blanco o papel; ahí se usa el lima de bola oscuro.

## Typography

**Display Font:** Barlow Condensed (con Arial Narrow e Impact de reserva). Una letra condensada de gran formato, siempre en peso 800 y mayúsculas, como la de un marcador.
**Body Font:** Inter (con system-ui de reserva). Neutra y muy legible para precios, condiciones y formularios.

### Hierarchy
- **Display** (800, clamp(46px, 7.4vw, 112px), 0.88, -0.01em): titular principal de portada. La primera línea puede crecer hasta 1,62 em y ir en lima.
- **Headline** (800, clamp(44px, 7vw, 96px), 0.92): títulos de sección.
- **Title** (800, clamp(24px, 2.4vw, 30px), 1): títulos de tarjetas y bloques. Los nombres de los planes llegan a clamp(54px, 5.6vw, 76px).
- **Lead** (400, clamp(17px, 1.5vw, 20px), 1.55, ancho máximo de 540 a 600 px): entradilla bajo los titulares.
- **Body** (400, 16px, 1.6): texto corrido.
- **Label** (700, 13px, 0.16em, mayúsculas): etiquetas pequeñas dentro de componentes (nombre del pack, insignias). Nunca como antetítulo encima de un título.

### Named Rules
**The Scoreboard Rule.** Todo lo que se lee de un vistazo (titulares, nombres de packs, precios, números grandes) va en Barlow Condensed 800 y mayúsculas. Lo que se lee con calma va en Inter.

## Layout

- Contenedor centrado de 1240 px como máximo, con márgenes laterales de clamp(20px, 4vw, 40px).
- Secciones muy aireadas, con clamp(80px, 11vw, 150px) arriba y abajo. Se alternan en negro (`.sec-ink`), papel (`.sec-paper`) y lima (`.sec-lime`).
- Cabecera fija de 72 px. El desplazamiento a anclas deja ese hueco.
- Planes en una rejilla de 3 columnas con 20 px de separación; en móvil pasan a una sola columna.
- Puntos de corte observados: 980/900 px (el principal: de escritorio a tableta), 820/760 px, 640/560 px (móvil) y 420 px (móvil pequeño).
- Se respetan las zonas seguras del móvil (`env(safe-area-inset-*)`).

## Elevation & Depth

Hay poca profundidad. Casi todo es plano y se distingue por el tono (negro de pista, negro de tarjeta, negro de control). Las sombras son suaves y largas, nunca duras.

**Shadow Vocabulary**
- **Ambiente bajo** (`0 1px 2px rgba(10,12,8,.04), 0 8px 24px -12px rgba(10,12,8,.12)`): tarjetas y elementos sobre fondo claro.
- **Ambiente alto** (`0 2px 6px rgba(10,12,8,.04), 0 30px 60px -28px rgba(10,12,8,.28)`): paneles y formularios destacados.
- **Brillo lima** (`0 28px 60px -24px rgba(198,255,0,.45)`): solo para el plan destacado.
- **Insignia** (`0 6px 18px rgba(10,10,10,.22)`): insignia «más elegido» sobre el plan destacado.

### Named Rules
**The Floodlight Rule.** El brillo lima se reserva para un solo elemento por pantalla: el plan recomendado. Si todo brilla, nada destaca.

## Shapes

- Formas generosamente redondeadas: tarjetas grandes con 32 px de radio, tarjetas con 22 px, casillas de opción con 20 px y campos de formulario con 14 px.
- Los botones, insignias y selectores segmentados son cápsulas (999 px). Los iconos de flecha y los checks son círculos.
- Bordes finos: 1 px sobre negro y entre 1,5 y 2 px en campos y casillas. Los acordeones de las preguntas frecuentes llevan una línea superior de 2 px, más gráfica.

## Components

### Buttons
Una cápsula enérgica con un círculo de flecha que empuja hacia delante.
- **Primario:** fondo lima de bola, texto negro de pista, Inter 700 de 15 px en mayúsculas, con 54 px de alto mínimo. A la derecha lleva un círculo de 38 px con una flecha, en los colores invertidos.
- **Oscuro (`.btn.dark`):** fondo negro de pista y texto lima, con el círculo de la flecha en lima.
- **Hover:** la flecha hace una pequeña animación de salida y entrada. En el botón oscuro, el fondo pasa a #1d1f1b.
- **Active:** escala a 0.98.
- **Disabled (`aria-disabled`):** opacidad al 42 % y cursor no permitido.
- **Tamaños:** `.sm` mide 44 px de alto con el círculo de 30 px; `.plain` no lleva círculo; `.wide` ocupa todo el ancho.
- **Foco:** contorno lima de 3 px separado 3 px del botón; es igual en toda la web.

### Plan cards (signature)
La tarjeta de cada pack, que funciona como un marcador.
- Fondo negro de tarjeta, borde de línea sobre negro y radio de 32 px.
- Nombre del pack en condensada de hasta 76 px, una caja «kit» con los botes y grips dibujados, y una lista con checks lima.
- Precio en condensada de hasta 68 px, separado por una línea superior, con la nota «IVA incluido».
- **Hover:** sube 6 px.
- **Destacado (`.plan.f`):** fondo lima, texto negro y brillo lima. Va 12 px más arriba (18 px en hover) y lleva una insignia negra con un punto lima.

### Option tiles
Casillas grandes para elegir frecuencia o envío.
- Fondo blanco, borde de línea de 2 px, radio de 20 px y un número grande en condensada de 54 px.
- **Seleccionada:** fondo negro de pista, número en lima y texto secundario en gris sobre negro.

### Inputs
- 54 px de alto, borde de línea de 1,5 px, radio de 14 px, Inter 500 de 16 px y fondo blanco.
- **Foco:** el borde pasa a negro y aparece un halo lima de 4 px.

### Segmented control
Selector de cápsula con 5 px de relleno interior. Sobre negro usa negro de control; sobre claro, papel con borde de línea.

### Navigation
Cabecera de 72 px con el logo a la izquierda (132 × 44 px). Los enlaces llevan un subrayado lima que crece de izquierda a derecha en hover y en la página actual. En móvil, el menú se abre a pantalla completa con enlaces en condensada de hasta 44 px.

## Do's and Don'ts

### Do:
- **Do** usar el lima de bola (#c6ff00) como único acento y reservar su brillo para el plan destacado.
- **Do** escribir titulares, precios y nombres de packs en Barlow Condensed 800 y mayúsculas, y el texto de lectura en Inter.
- **Do** alternar secciones en negro de pista, papel y, en momentos puntuales, lima.
- **Do** usar botones en cápsula de al menos 44 px de alto, con el círculo de flecha en las acciones principales.
- **Do** mantener el foco visible con el contorno lima de 3 px en todo lo que se pueda activar.
- **Do** usar las líneas de la pista de pádel como motivo gráfico propio.

### Don't:
- **Don't** hacer que parezca una tienda genérica: nada de fondos blancos planos con banners de oferta ni rejillas de producto de plantilla.
- **Don't** usar otros verdes ni los colores de otras marcas de pádel (HEAD, Bullpadel…).
- **Don't** poner texto lima puro sobre blanco o papel; en ese caso, usar el lima de bola oscuro (#5c7a00).
- **Don't** poner antetítulos ni números de sección (01, 02…) encima de los títulos, ni cintas de texto en bucle ni rejillas de ventajas genéricas con icono, título y texto: son patrones de plantilla.
- **Don't** usar sombras duras ni con mucho contraste; las elevaciones son suaves y largas.
- **Don't** hacer que el movimiento sea imprescindible: todo tiene que verse sin JavaScript y con «reducir movimiento».
