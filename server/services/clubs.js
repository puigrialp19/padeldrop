// Clubs donde se puede recoger la caja gratis (vamos nosotros cada mes). La clave es el valor del desplegable de Stripe.
// Sin imports: lo usa también server/scripts/stripe-setup.js, que no carga la configuración del servidor.
export const PICKUP_CLUBS = {
  guissona: 'Interpàdel Guissona',
  tarrega: 'Interpàdel Tàrrega',
  golmes: 'Interpàdel Golmés',
  sio: 'Sió Pàdel Indoor',
  noguera: 'La Noguera Pàdel Indoor',
};

// Clubs colaboradores: cada uno tiene una URL propia (rallybox.es/clubes/<slug>, la que lleva su QR) y un código
// identificativo (RALLYBOX-<SLUG>). Sirven SOLO para saber de qué club viene cada visita y cada suscripción:
// no aplican descuentos ni cambian precios. Para añadir un club nuevo, añade una línea aquí y en public/js/config.js (CLUBS).
// pickup: clave de PICKUP_CLUBS si sus jugadores pueden recoger la caja en el club.
export const PARTNER_CLUBS = {
  guissona: { name: 'Interpàdel Guissona', code: 'RALLYBOX-GUISSONA', pickup: 'guissona' },
  tarrega: { name: 'Interpàdel Tàrrega', code: 'RALLYBOX-TARREGA', pickup: 'tarrega' },
  golmes: { name: 'Interpàdel Golmés', code: 'RALLYBOX-GOLMES', pickup: 'golmes' },
  sio: { name: 'Sió Pàdel Indoor', code: 'RALLYBOX-SIO', pickup: 'sio' },
  noguera: { name: 'La Noguera Pàdel Indoor', code: 'RALLYBOX-NOGUERA', pickup: 'noguera' },
};

/** Referencia de origen que viaja hasta Stripe (client_reference_id) y vuelve en el webhook: "club-guissona". */
export const clubRef = (slug) => (PARTNER_CLUBS[slug] ? `club-${slug}` : '');
