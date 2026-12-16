# RALLYBOX 2.0 · Auditoría previa e inventario

Fecha: 16-12-2026 · Rama de trabajo: `rallybox-2.0`.
Punto de restauración: etiqueta git `backup-pre-rallybox-2.0`, en el commit 3d6d893, que es lo que hay hoy en rallybox.es.
Para volver atrás: `git switch main`; la rama `main` no se toca hasta que se apruebe el rediseño.

## 1. Arquitectura (se conserva tal cual)

| Pieza | Tecnología | Notas |
|---|---|---|
| Servidor | Node ≥ 20 + Express 4 (`server/index.js`) | helmet con una CSP estricta (`script-src 'self'`) y express-rate-limit. |
| Web pública | HTML estático en `public/` + JS sin framework | Usa `rb.css` como sistema visual. El blog usa `styles.css` + `content.css`. |
| Panel | `admin/` (SPA sin framework + Tailwind 4 compilado a `admin/css/admin.css`) | Protegido con `requireAdminPage`, sesión en cookie y contraseñas con bcrypt. |
| Base de datos | PostgreSQL (`postgres`); PGlite en desarrollo | Tablas: users, packs, subscriptions, orders, sessions, audit_log, push_subscriptions, app_settings. |
| Pagos | Stripe Payment Links + webhook firmado (`/api/stripe/webhook`) | Eventos que recibe: checkout.session.completed, customer.subscription.*, invoice.paid. Ante un error responde 500 para que Stripe reintente. |
| Área de cliente | Portal de clientes de Stripe (enlace por correo) | No hay contraseñas propias para los clientes. |
| Precios | `config/pricing.json` es la **única fuente** | `npm run build:content` actualiza los `data-p` de las páginas. `npm run stripe:setup` sincroniza Stripe. |
| Despliegue | Render (`render.yaml`) | Se despliega solo al hacer push a `main`. |

## 2. Rutas públicas

- `/`: portada, que también incluye la cesta (`<dialog>`), «Mi cuenta» y los textos legales en `#/…`.
- `/clubes`, `/clubes/:slug`, `/rallybox-en-mi-club`, `/suscripcion-bolas-padel`, `/blog/` (8 artículos).
- `/robots.txt`, `/sitemap.xml`, `/llms.txt`.
- API pública: `/api/visit`, `/api/event` (recuento anónimo), `/api/chat` (asistente), `/api/club-leads`, `/api/club-proposals`.

## 3. Funcionalidades que funcionan y se conservan

1. Los 3 packs (START 9,90 €, PLAYER 14,90 €, PRO 18,90 €), cada 1, 2 o 3 meses al mismo precio por caja.
2. Tres entregas: domicilio (2,75 €), Correos/CityPaq (2,05 €) y club (0 €). Con la lista del club se paga 1 € menos por caja.
3. Cesta → Payment Link de Stripe (`js/app.js`), con el código de club / `?ref` y el club preseleccionado.
4. Webhook de Stripe → suscripciones y pedidos en la base de datos (`services/stripe-sync.js`).
5. Mi cuenta: portal de Stripe para cancelar, cambiar la tarjeta y ver facturas.
6. El asistente (`chat.js` + `/api/chat`), con WhatsApp dentro.
7. El recomendador de pack y el botón de compartir.
8. El mapa de los clubs de recogida (Google Maps solo se carga si el visitante lo pide).
9. El formulario de clubes (`/api/club-leads`) y la propuesta de los jugadores (`/api/club-proposals`).
10. Panel: dashboard, pedidos, clientes y su ficha, actividad, en directo, chat, leads, rentabilidad, QR, agente de X, notificaciones push y altas manuales.
11. Medición: `dataLayer` (todavía sin GA o GTM instalado) + `/api/event` anónimo, sin cookies.

## 4. Problemas detectados (antes del rediseño)

- **Imagen de marca:** ilustraciones planas de bote, pelota y grip con aire de plantilla; mucho bloque de color; tarjetas redondeadas por todas partes.
- **Portada:** no hay una sección de marca («quién está detrás»), ni una comparativa de packs, ni un bloque de confianza (envío, permanencia, pago y marca de las pelotas juntos). Las FAQ no están agrupadas por tema.
- **/clubes:** sigue teniendo los antetítulos numerados (01–05) que ya se quitaron de la portada; no tiene el campo de correo como obligatorio (correcto: es opcional, se mantiene).
- **Pie:** no enlaza a una página «Sobre nosotros» (no existe) ni a Instagram/X.
- **SEO:** no hay página «Sobre nosotros» ni FAQPage en los datos estructurados de la portada; el sitemap no incluye todo.
- **Datos que faltan** (no se inventan):
  - fotos reales del producto, de los clubs y de los socios;
  - opiniones verificadas;
  - nombres de los socios;
  - el modelo exacto de las pelotas HEAD.

## 5. Lo que NO se toca sin autorización

Lógica de cobro, Payment Links, el webhook y `stripe-sync`, precios y gastos de envío, el descuento de club, la estructura de la base de datos, los textos legales (salvo enlaces), la autenticación del panel y la CSP.
