
/* CONFIGURACIÓN EDITABLE. Precios orientativos, pendientes de validar comercialmente.
   Los enlaces de pago de Stripe están en js/links.js (los genera "npm run stripe:setup"). */
var CONFIG={
  /* Envío a oficina de Correos o CityPaq (€ por caja). Los enlaces de pago están en js/links.js (los crea "npm run stripe:setup"). */
  officeShipping:2.05,
  /* Clubs donde se puede recoger gratis (tienen que coincidir con server/services/clubs.js). */
  pickupClubs:["Interpàdel Guissona","Interpàdel Tàrrega","Interpàdel Golmés","Sió Pàdel Indoor","La Noguera Pàdel Indoor"],
  interpadel:{enabled:true,subDiscount:"10 % en el pack del primer cobro",productDiscount:"",codes:["INTERPADEL-GUISSONA-TARREGA-GOLMES-3"],conditions:"Descuento del 10 % sobre el precio del pack en el primer cobro, para nuevos suscriptores socios de Interpàdel. No se aplica a los gastos de envío ni se acumula con otros descuentos. Introduce el código al pagar."},
  /* Oferta FUNDADOR de los carteles de club (QR: ?ref=qr-<club>&codigo=FUNDADOR). Cada club tiene sus propios códigos en Stripe,
     uno por pack: <code>-<CLUB>, p. ej. FUNDADOR50-GUISSONA. Usos máximos por club: START 4, PLAYER 3, PRO 3 (10 en total).
     Descuento solo en el pack y solo en el primer cobro. refs: valor de ?ref= de cada cartel → terminación del código. */
  offers:{"FUNDADOR":{start:{code:"FUNDADOR50",pct:50},player:{code:"FUNDADOR40",pct:40},pro:{code:"FUNDADOR30",pct:30},
    refs:{"qr-interpadel-guissona":"GUISSONA","qr-interpadel-tarrega":"TARREGA","qr-interpadel-golmes":"GOLMES","qr-sio-padel-indoor":"SIO","qr-lanoguera":"NOGUERA"}}},
  /* ID del píxel de Meta (Administrador de eventos → conjunto de datos «RALLYBOX web»). Vacío = sin píxel ni aviso de cookies.
     Solo se carga si el visitante lo acepta en el aviso (js/consent.js). */
  metaPixel:"1512060770862828",
  portalUrl:"https://billing.stripe.com/p/login/7sY28t0Ja8Ca88jgRgeZ200",
  /* Envío a domicilio (€/mes). Lo actualiza "npm run stripe:setup" junto con los enlaces. */
  shipping:2.75,
  shippingNote:"",
  /* Asistente virtual: número de WhatsApp de atención al cliente, solo dígitos y con prefijo de país (por ejemplo "34600111222").
     Mientras esté vacío, el chat no muestra el botón de WhatsApp y ofrece el correo electrónico. */
  whatsapp:"34682794409",
  /* Mensajes iniciales de WhatsApp: botón flotante y enlaces con data-wa="cliente" o data-wa="club". */
  waText:{cliente:"Hola RALLYBOX, tengo una pregunta sobre las suscripciones.",club:"Hola RALLYBOX, escribo desde un club de pádel y me interesa colaborar con vosotros."},
  /* Clubs colaboradores (iguales que PARTNER_CLUBS en server/services/clubs.js). URL del QR: rallybox.es/clubes/<clave>.
     El código solo identifica de qué club viene la suscripción: NO aplica descuentos ni cambia precios. */
  clubs:{guissona:{name:"Interpàdel Guissona",code:"RALLYBOX-GUISSONA",pickup:true},tarrega:{name:"Interpàdel Tàrrega",code:"RALLYBOX-TARREGA",pickup:true},golmes:{name:"Interpàdel Golmés",code:"RALLYBOX-GOLMES",pickup:true},sio:{name:"Sió Pàdel Indoor",code:"RALLYBOX-SIO",pickup:true},noguera:{name:"La Noguera Pàdel Indoor",code:"RALLYBOX-NOGUERA",pickup:true}}
};
var PLANS=[
  {id:"start",name:"RALLYBOX START",short:"Start",tag:"Pack básico",who:"Sencillo y accesible. Ideal para 1 partido a la semana.",grips:2,cans:1,price:9.9,eq:"Lo justo para llegar a punto a tu partido semanal. IVA incluido."},
  {id:"player",name:"RALLYBOX PLAYER",short:"Player",tag:"Pack intermedio",who:"El equilibrio entre cantidad y precio.",grips:3,cans:2,price:14.9,featured:true,eq:"El equilibrio perfecto: bolas nuevas y grip fresco en cada caja. IVA incluido."},
  {id:"pro",name:"RALLYBOX PRO",short:"Pro",tag:"Pack premium",who:"Para jugadores que consumen más material.",grips:3,cans:3,price:18.9,eq:"Máxima reserva para los que no salen de la pista. IVA incluido."}
];
