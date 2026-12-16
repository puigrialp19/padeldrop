# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Dos públicos principales, con el mismo peso:

- **Jugadores de pádel amateurs**, sobre todo de los clubs de la zona de Lleida (Guissona, Tàrrega, Golmés, Agramunt, Balaguer). Juegan de forma habitual y quieren bolas y grips nuevos sin tener que acordarse de comprarlos.
- **Clubs de pádel** que se apuntan como punto de recogida: ponen una lista de inscripción en el club y reciben las cajas de sus jugadores el día 1 de cada mes.

Usuario interno: el equipo de RALLYBOX, que gestiona pedidos, clientes, clubs, campañas y rentabilidad desde el panel privado (`admin/`).

## Product Purpose

RALLYBOX es una suscripción mensual de pelotas de pádel HEAD y grips. El jugador elige un pack y una frecuencia (cada 1, 2 o 3 meses), y la caja le llega sola: a domicilio, a una oficina de Correos o, gratis, a su club. Sin permanencia.

Éxito: más jugadores suscritos y más clubs con lista activa. En cada club, la lista se llena y las cajas se recogen el día 1.

## Positioning

Lo que una tienda (Decathlon, Amazon) no puede copiar de forma honesta:

1. **Recogida gratis en tu club.** La caja te espera en el club el día 1 de cada mes, sin gastos de envío.
2. **Precio de lista del club.** Apuntarse en la lista física del club cuesta 1 € menos por caja que la web.
3. **Te olvidas de comprar.** Es una suscripción: llega sola cada 1, 2 o 3 meses, y se puede pausar o dar de baja cuando quieras.

## Operating Context

- El jugador descubre RALLYBOX en su club (lista de inscripción, código QR, vídeos que comparte el coordinador en el grupo de WhatsApp de los jugadores) o en Instagram (reels con consejos y curiosidades del pádel profesional). Luego entra en la web, normalmente desde el móvil.
- El pago es con Stripe (Payment Links y Checkout). El cliente gestiona la suscripción desde «Mi cuenta» y el portal de Stripe.
- Los clubs tienen su página propia (`/clubes/<clave>`, `clubes.html`, `rallybox-en-mi-club.html`) y un código que identifica el origen de cada suscripción, sin descuento.
- Seguimiento propio sin cookies de terceros: `?ref=` en los enlaces y eventos en `/api/event`.

## Capabilities and Constraints

- **Packs**: START (1 bote + 2 grips), PLAYER (2 botes + 3 grips), PRO (3 botes + 3 grips). La única fuente de precios es `config/pricing.json`, con IVA incluido. Nunca escribir precios a mano en el diseño ni en el texto.
- **Envío**: domicilio, oficina de Correos o club, este último gratis. La lista del club aplica 1 € de descuento por caja.
- **Clubs colaboradores**: la lista está en `public/js/config.js` (`pickupClubs`, `clubs`) y `server/services/clubs.js`.
- **Stack actual**: Node/Express y web estática en `public/` (JS propio, GSAP para movimiento). El panel admin usa Tailwind y es una PWA. Base de datos PGlite en local y Postgres en producción. Despliegue en Render con cada push a `main`.
- **Sin cookies publicitarias ni píxeles**: hoy no hace falta banner de cookies. Añadir un píxel obligaría a poner banner y a cambiar la política.
- **Legal**: derecho de desistimiento de 14 días, baja tan fácil como el alta (Ley 10/2025) y casilla de aceptación de condiciones en el pago.
- Marca de las bolas: siempre **HEAD**.

## Brand Commitments

- **Nombre**: RALLYBOX.
- **Logo y colores actuales**: el logo de RALLYBOX y el verde lima sobre negro se mantienen en cualquier rediseño.
- **Idiomas**: castellano y català. Toda la web debe funcionar en los dos.
- **Tono**: cercano y directo. Se habla de tú, como un compañero de pista, sin jerga de marketing.
- **Veracidad**: no se atribuye a jugadores profesionales el uso de RALLYBOX ni su apoyo, y no se inventan cifras, testimonios ni reseñas.

## Evidence on Hand

- Precios y contenido de los packs: `config/pricing.json`.
- Logos de los clubs: `public/assets/img/` (por ejemplo, `interpadel-logo.jpg` y `siopadel-logo.svg`).
- Logo de RALLYBOX: `public/assets/img/logo-rallybox.png`.
- Vídeos y reels propios, fuera del repo: `Documents/RALLYBOX-video/`.
- **No hay** testimonios, reseñas, cifras de clientes ni menciones en prensa. No inventarlos.

## Product Principles

1. **El club es el canal.** El diseño tiene que servir igual al jugador que se suscribe y al club que lo recomienda.
2. **Cero fricción y cero letra pequeña.** Precio con IVA visible, sin permanencia y baja fácil, dicho claramente.
3. **Local y de verdad.** Se habla de los clubs y las pistas reales de la zona, no de una marca genérica.
4. **Precios desde una sola fuente.** Cualquier cifra sale de `config/pricing.json`.
