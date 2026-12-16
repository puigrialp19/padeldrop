# Stripe de RALLYBOX (MODO REAL)

Cuenta: acct_1USXZLRq7KJQz9G9 · generado 2026-12-16 con server/scripts/stripe-setup.js

| Pack | Price ID | Enlace de pago |
|---|---|---|
| Pack Básico / RALLYBOX START (9,90 €) | price_1UjH9CRq7KJQz9G9NIVxJEGG | https://buy.stripe.com/dRm6oJfE405E88j7gGeZ228 |
| Pack Intermedio / RALLYBOX PLAYER (14,90 €) | price_1UjH9ERq7KJQz9G97m1zblVG | https://buy.stripe.com/bJe4gB9fGaKibkv30qeZ22b |
| Pack Premium / RALLYBOX PRO (18,90 €) | price_1UjH9GRq7KJQz9G9a1OSGpM2 | https://buy.stripe.com/bJeaEZ3Vm4lU74f44ueZ22e |
| Envío a domicilio (2,75 €) | price_1UXe0TRq7KJQz9G94xaouHkH | (segunda línea de cada enlace a domicilio) |
| Envío a oficina/CityPaq (2,05 €) | price_1UXe0VRq7KJQz9G9dDc3Epln | (segunda línea de cada enlace a oficina) |
| RALLYBOX START · oficina de Correos o CityPaq | price_1UjH9CRq7KJQz9G9NIVxJEGG | https://buy.stripe.com/28EeVf9fG7y63S30SieZ229 |
| RALLYBOX PLAYER · oficina de Correos o CityPaq | price_1UjH9ERq7KJQz9G97m1zblVG | https://buy.stripe.com/fZueVf9fGbOm3S31WmeZ22c |
| RALLYBOX PRO · oficina de Correos o CityPaq | price_1UjH9GRq7KJQz9G9a1OSGpM2 | https://buy.stripe.com/00w8wR8bC9Ge60bfNceZ22f |
| RALLYBOX START · recogida en club (sin envío) | price_1UjH9CRq7KJQz9G9NIVxJEGG | https://buy.stripe.com/5kQ6oJajK9Ge9cn1WmeZ22a |
| RALLYBOX PLAYER · recogida en club (sin envío) | price_1UjH9ERq7KJQz9G97m1zblVG | https://buy.stripe.com/eVq14p4Zq05E1JVfNceZ22d |
| RALLYBOX PRO · recogida en club (sin envío) | price_1UjH9GRq7KJQz9G9a1OSGpM2 | https://buy.stripe.com/cNiaEZgI8dWu4W7eJ8eZ22g |

Cada 2 y 3 meses (mismo precio por caja): todos los enlaces están en public/js/links.js.

- Código de socio: `INTERPADEL-GUISSONA-TARREGA-GOLMES-3` (cupón INTERPADEL10-PACK, 10 % sobre el pack en el primer cobro, sin descontar el envío, solo clientes nuevos)
- Portal de cliente: https://billing.stripe.com/p/login/7sY28t0Ja8Ca88jgRgeZ200
- Webhook: https://www.rallybox.es/api/stripe/webhook (checkout.session.completed, customer.subscription.created, customer.subscription.updated, customer.subscription.deleted, invoice.paid, charge.refunded)

## SQL para Supabase

```sql
UPDATE packs SET stripe_price_id = 'price_1UjH9CRq7KJQz9G9NIVxJEGG', cans = 1, grips = 2, price_cents = 990 WHERE slug = 'start';
UPDATE packs SET stripe_price_id = 'price_1UjH9ERq7KJQz9G97m1zblVG', cans = 2, grips = 3, price_cents = 1490 WHERE slug = 'player';
UPDATE packs SET stripe_price_id = 'price_1UjH9GRq7KJQz9G9a1OSGpM2', cans = 3, grips = 3, price_cents = 1890 WHERE slug = 'pro';
```
