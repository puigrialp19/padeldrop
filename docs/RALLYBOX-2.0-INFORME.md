# RALLYBOX 2.0 · Informe del rediseño

Rama: `rallybox-2.0`. Nada se ha publicado: `main` y rallybox.es siguen igual que en el commit 3d6d893.
Copia de seguridad: etiqueta `backup-pre-rallybox-2.0`. La auditoría previa está en `docs/RALLYBOX-2.0-AUDITORIA.md`.

## 1. Qué ha cambiado

- **Identidad «Campaña»** (`public/css/rb2.css`, que se carga después de `rb.css`):
  - Base blanca y papel; el negro queda para los momentos de campaña y el lima para comprar.
  - Esquinas casi rectas, botones rectangulares y filetes en lugar de tarjetas.
  - Está documentada en `DESIGN.md`.
- **Imagen sin huecos:** tres composiciones propias en SVG.
  - La pelota de campaña del inicio.
  - La lista de recepción con el bolígrafo, en la sección de clubes. Lleva el aviso «nombres de ejemplo».
  - La servilleta del origen, en la marca y en «Nosotros».
  - Ninguna se presenta como foto del producto, de un club o de los socios.
- **Textos reescritos:** frases cortas y concretas, sin muletillas de IA. Todos los datos salen de la configuración real.

## 2. Páginas rediseñadas

| Página | Cambios |
|---|---|
| `/` | El inicio es ahora de campaña: «Tú juega. Del material nos encargamos nosotros.», con «Descubre los packs» y «Quiero colaborar como club». Le siguen los packs en escaparate con una comparativa plegable, «Así de simple» (3 pasos), «Lo que te ahorras», el recomendador, la sección de clubes nueva, la recogida, los colaboradores, Invita (intacta), la marca, la franja de confianza, las FAQ agrupadas por temas y el cierre «Tu próximo partido empieza aquí.» |
| `/clubes` | Nuevo titular («Tu club ofrece más. RALLYBOX se encarga del resto.»), botón «Quiero colaborar» y una sección nueva de problema y solución. Se quitan los antetítulos numerados. El formulario conserva todos los campos y su conexión. |
| `/nosotros` | **Página nueva:** el origen, cómo trabajamos, dónde estamos y el contacto. Incluye los datos estructurados AboutPage. |
| `/rallybox-en-mi-club` | Cabecera y pie nuevos. |
| Blog y `/suscripcion-bolas-padel` | Enlace a «Sobre nosotros» en su navegación. |
| Panel | Fondo, líneas y esquinas alineados con la web (`tailwind/admin.css`, recompilado). No se ha tocado ninguna función. |

## 3. Funcionalidades conservadas (sin tocar su lógica)

- Packs y precios de `config/pricing.json`.
- La cesta y los Payment Links de Stripe.
- El código de club y `?ref`.
- El webhook y la sincronización de Stripe.
- Mi cuenta (portal de Stripe).
- El asistente con WhatsApp.
- El recomendador y el botón de compartir.
- El mapa con consentimiento.
- Los formularios de clubes y de propuesta de club.
- La medición anónima con `dataLayer` y `/api/event`.
- Los textos legales.
- Todas las vistas del panel.

## 4. Problemas solucionados

- Faltaban una sección de marca, una comparativa de packs y un bloque de confianza.
- Las FAQ no estaban ordenadas por tema. Ahora hay 5 temas y 2 respuestas nuevas, hechas con datos existentes: «¿Cuándo se me cobra?» y «Tengo un club…».
- Las páginas no tenían la misma cabecera ni el mismo pie. Ahora el menú (Packs, Cómo funciona, Clubes, Nosotros, Ayuda) y el pie son comunes.
- El pie no tenía redes ni enlazaba a «Sobre nosotros».
- Quedaban antetítulos numerados en /clubes.

## 5. SEO

- Datos estructurados:
  - FAQPage en la portada, con 13 preguntas generadas desde el propio HTML;
  - `sameAs` con Instagram y X en Organization;
  - AboutPage y BreadcrumbList en /nosotros;
  - los JSON-LD de las tres páginas se han validado.
- `/nosotros` se ha añadido al sitemap y a `llms.txt` (los genera `npm run build:content`).
- Un solo H1 por página, encabezados en orden y enlaces internos nuevos (comparativa, temas de las FAQ, Nosotros).
- No se han añadido imágenes de mapa de bits: las composiciones nuevas son SVG en línea y no pesan como una foto.

## 6. Pruebas realizadas

- Vista en escritorio (1440 × 900) y en móvil (375 × 812) de la portada, /clubes y /nosotros. En móvil no hay desplazamiento horizontal (`scrollWidth` 375).
- La cesta en móvil: se abre con PLAYER y muestra el total de hoy, la renovación, la frecuencia, las entregas y los consentimientos.
- Enlaces internos: comprobados los 26 enlaces de las 6 páginas públicas; ninguno devuelve error. `#mi-cuenta` y `#pack-*` son rutas que gestiona `app.js`.
- Precios: los `data-p` se regeneran desde `pricing.json` (START 9,90, PLAYER 14,90, PRO 18,90, envíos 2,75 / 2,05 y 1 € con la lista del club).
- Consola: sin errores nuevos. Solo aparecen avisos antiguos de cuando el servidor estaba apagado.
- El acceso al panel (`/admin/login`) se ve con los nuevos tonos.

## 7. Pruebas que no he podido hacer

- Pagos y suscripciones de prueba en Stripe, el webhook, los correos, las cancelaciones y los cupones. No he cambiado nada de eso, pero tampoco lo he ejecutado.
- Las vistas internas del panel (hace falta iniciar sesión).
- «Reducir movimiento», con el sistema operativo real.
- Core Web Vitals con Lighthouse en producción.
- Capturas de antes y después guardadas en archivos: el «antes» es rallybox.es tal como está hoy, y el «después» se puede ver en la rama.

## 8. Pendiente

- **Fotos reales** del producto (caja, botes, grips), de los clubs y de los socios. Sustituyen a las figuras SVG en el mismo hueco.
- **Datos de «Nosotros»:** nombres de los socios y la historia real. Hoy dice «dos socios de Guissona (Lleida)» y cuenta el origen del reel «Así nació RALLYBOX».
- Fichas individuales de cada pack (URL propia con galería), cuando haya fotos.
- Revisar el blog y `/suscripcion-bolas-padel` con el nuevo sistema visual. Hoy usan `styles.css`.
- Portada en catalán (F5), correo con dominio propio y opiniones verificadas cuando existan.
- La analítica (GA4/GTM) solo después de un banner de consentimiento.

## 9. Recomendaciones

1. Hacer una sesión de fotos de una tarde: caja abierta, botes, grip sobre una pala y la recepción de Interpàdel con la lista. Es la mejora con más impacto que queda.
2. Hacer una compra de prueba en modo test de Stripe antes de fusionar con `main`.
3. Pedir permiso a los clubs para usar fotos suyas y una frase del responsable.
