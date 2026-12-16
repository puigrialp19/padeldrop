// Copia els preus de config/pricing.json (única font) a la portada i a public/js/config.js.
// A index.html s'actualitza el text dels elements amb data-p="start|player|pro|from|ship-home|ship-office",
// el «Desde X € con IVA» de les descripcions i les ofertes del JSON-LD (Product #pack-<slug>).
// L'executa «npm run build:content». No toca res de Stripe ni de la base de dades.
import fs from 'node:fs';
import path from 'node:path';

export function syncPrices(root) {
  const pub = path.join(root, 'public');
  const pr = JSON.parse(fs.readFileSync(path.join(root, 'config', 'pricing.json'), 'utf8'));
  const txt = (c) => `${(c / 100).toFixed(2).replace('.', ',')} €`;
  const dot = (c) => (c / 100).toFixed(2);
  const bySlug = Object.fromEntries(pr.packs.map((p) => [p.slug, p]));
  const min = Math.min(...pr.packs.map((p) => p.cents));
  const val = {
    ...Object.fromEntries(pr.packs.map((p) => [p.slug, txt(p.cents)])),
    from: txt(min), 'ship-home': txt(pr.shipping.home), 'ship-office': txt(pr.shipping.office),
    // Descuento de la lista física del club («1 €» si es un número redondo de euros)
    'club-off': (pr.clubListDiscountCents ?? 100) % 100 === 0 ? `${(pr.clubListDiscountCents ?? 100) / 100} €` : txt(pr.clubListDiscountCents),
  };

  const file = path.join(pub, 'index.html');
  let html = fs.readFileSync(file, 'utf8');
  html = html.replace(/(<(\w+)\b[^>]*\sdata-p="([\w-]+)"[^>]*>)[^<]*(<\/\2>)/g, (m, open, tag, k, close) => (val[k] ? open + val[k] + close : m));
  html = html.replace(/Desde \d+,\d\d € con IVA/g, `Desde ${val.from} con IVA`);
  html = html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (m, a, json, b) => {
    const data = JSON.parse(json);
    const walk = (n) => {
      if (Array.isArray(n)) { n.forEach(walk); return; }
      if (!n || typeof n !== 'object') return;
      const slug = n['@type'] === 'Product' && String(n['@id'] || '').split('#pack-')[1];
      if (slug && bySlug[slug] && n.offers) {
        n.offers.price = dot(bySlug[slug].cents);
        if (n.offers.priceSpecification) n.offers.priceSpecification.price = dot(bySlug[slug].cents);
        for (const sd of n.offers.shippingDetails || []) {
          const label = sd.shippingLabel || '';
          const kind = /correos|citypaq|oficina/i.test(label) ? 'office' : /club|recogida/i.test(label) ? 'club' : 'home';
          if (sd.shippingRate) sd.shippingRate.value = dot(pr.shipping[kind]);
        }
      }
      Object.values(n).forEach(walk);
    };
    walk(data);
    return a + JSON.stringify(data) + b;
  });
  fs.writeFileSync(file, html);

  // Otras páginas con precios en elementos data-p (calculadora de /clubes y página para jugadores)
  for (const extra of ['clubes.html', 'rallybox-en-mi-club.html']) {
    const f = path.join(pub, extra);
    if (!fs.existsSync(f)) continue;
    const h = fs.readFileSync(f, 'utf8');
    fs.writeFileSync(f, h.replace(/(<(\w+)\b[^>]*\sdata-p="([\w-]+)"[^>]*>)[^<]*(<\/\2>)/g, (m, open, tag, k, close) => (val[k] ? open + val[k] + close : m)));
  }

  const cfgFile = path.join(pub, 'js', 'config.js');
  let js = fs.readFileSync(cfgFile, 'utf8');
  for (const p of pr.packs) js = js.replace(new RegExp(`(\\{id:"${p.slug}"[^}]*?price:)[\\d.]+`), `$1${p.cents / 100}`);
  js = js.replace(/shipping:[\d.]+,/, `shipping:${pr.shipping.home / 100},`).replace(/officeShipping:[\d.]+/, `officeShipping:${pr.shipping.office / 100}`);
  fs.writeFileSync(cfgFile, js);
}
