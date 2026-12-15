// Banco de posts propios del agente de X: se usa cuando la IA no está disponible o se ha agotado su cupo.
// Escritos a mano, con datos seguros (reglamento y material) y sin inventar nada. Los hilos separan sus partes con ---.
// Los de «marca» se generan con los datos reales de la web (packs, precios, clubs).

const eur = (x) => x.toLocaleString('es-ES', { minimumFractionDigits: 2 }) + ' €';

export function buildBank(D) {
  const [s, p, r] = D.packs;
  const clubs = D.clubs.map((c) => c.short || c.name);
  const clubList = clubs.length > 1 ? `${clubs.slice(0, -1).join(', ')} y ${clubs[clubs.length - 1]}` : clubs[0] || '';
  return {
    consejos: [
      { topic: 'Pelotas muertas: 4 señales', format: 'hilo', image: 'Vídeo de 5 s: una pelota nueva y una vieja cayendo a la vez desde la misma altura.',
        text: 'Cómo saber si tus pelotas están muertas sin discutir con tu compañero 🧵\n---\n1. El bote. Déjala caer desde la altura del hombro. Si apenas te llega a la cintura, ha perdido presión.\n---\n2. El apretón. Apriétala con una mano. Si se hunde sin esfuerzo, está blanda.\n---\n3. El sonido. Una pelota con vida suena seca al golpearla. Una muerta hace «plof».\n---\n4. El fondo. Si después del cristal se queda pegada y no sale, no es tu golpe: es la pelota.\n\n¿Cuál de las cuatro notas antes tú?' },
      { topic: 'Pádel en invierno con boira', format: 'hilo', image: 'Foto de una pista exterior con niebla a primera hora.',
        text: 'Enero, las 9 de la mañana, pista exterior en Lleida y una boira que no deja ver la red. Lo que te salva el partido 🧵\n---\nCalienta el doble. Con frío los músculos tardan más en arrancar y el primer remate en frío es el que lesiona.\n---\nBote nuevo. Con frío la pelota bota menos. Si además está gastada, juegas a otro deporte.\n---\nCapas. Empieza con sudadera y quítatela al segundo juego, no al revés.\n---\nOvergrip de recambio en la bolsa. Con humedad el grip resbala antes.\n\nY si puedes, reserva indoor. 😅' },
      { topic: 'Cuándo cambiar el overgrip', format: 'lista', image: 'Foto de un overgrip nuevo al lado de uno gastado y brillante.',
        text: 'Tu overgrip te está pidiendo el cambio si:\n\n· Brilla\n· Resbala en cuanto sudas\n· Se mueve al girar la pala\n· Ya no recuerdas de qué color era\n\nCambiarlo cuesta dos minutos. Jugar con él cuesta puntos (y antebrazo).' },
      { topic: 'Qué llevar en el paletero', format: 'lista', image: 'Foto cenital del paletero abierto con todo ordenado.',
        text: 'Lo que siempre debería haber en tu paletero:\n\n· Un bote sin abrir\n· Un overgrip de recambio\n· Muñequeras\n· Agua (de verdad, no la del bar)\n· Una sudadera para después\n\nEl bote sin abrir es el que te convierte en el héroe del partido.' },
      { topic: 'Calentar en 5 minutos', format: 'lista', image: '',
        text: 'Calentamiento de 5 minutos para cuando llegas justo:\n\n1. Hombros: círculos hacia delante y hacia atrás\n2. Muñecas y antebrazos\n3. Desplazamientos laterales en la línea de fondo\n4. Peloteo suave desde el fondo, sin rematar\n\nEl primer remate en frío déjalo para nunca.' },
      { topic: 'Volea: pala delante', format: 'post', image: '',
        text: 'Truco de volea que cambia el partido: pala delante y arriba ANTES de que llegue la bola.\n\nSi la esperas abajo y la subes al final, llegas tarde siempre.' },
      { topic: 'El globo es táctica', format: 'post', image: '',
        text: 'El globo no es rendirse.\n\nCuando estás en apuros, un globo alto y profundo te da tiempo para recolocarte y obliga a la pareja rival a salir de la red. Es la jugada más infravalorada del pádel amateur.' },
      { topic: 'Hablar en pista', format: 'post', image: '',
        text: '«Mía». «Tuya». «Cambio».\n\nTres palabras que ahorran más puntos que cualquier golpe nuevo. En pádel se juega en pareja también con la boca.' },
    ],
    humor: [
      { topic: 'Tipos de compañero', format: 'lista', image: '',
        text: 'Tipos de compañero de pádel:\n\n· El que dice «mía» y no va\n· El que pide revancha a las 23:30\n· El de la pala más cara del club y las pelotas de 2021\n· El que canta 40-15 cuando vais 30-40\n· El que trae pelotas (no existe)\n\n¿Cuál eres tú?' },
      { topic: 'Excusas tras perder', format: 'lista', image: '',
        text: 'Excusas oficiales después de perder un partido de pádel:\n\n· La luz\n· El cristal, que hoy botaba raro\n· No he calentado\n· Mi compañero\n· Las pelotas estaban muertas\n\nLa última, a veces, es verdad.' },
      { topic: 'El bote del maletero', format: 'post', image: 'Foto de un bote de pelotas olvidado en el maletero de un coche.',
        text: 'El bote de pelotas que llevas en el maletero desde octubre no es un bote de pelotas.\n\nEs un recuerdo.' },
      { topic: 'El pssst del bote', format: 'post', image: 'Vídeo de 3 s abriendo un bote nuevo, con sonido.',
        text: 'Ranking de los mejores sonidos del pádel:\n\n3. El «toc» de una volea bien dada\n2. El cristal cuando la bola sale por 3\n1. El «pssst» de abrir un bote nuevo' },
      { topic: 'La próxima es mía', format: 'post', image: '',
        text: 'Tu compañero: «tranquilo, la próxima es mía».\n\nLa próxima: no era suya.' },
      { topic: 'Partido de martes noche', format: 'post', image: '',
        text: 'Partido un martes a las 22:00. Mañana a las 7, en pie para ir a trabajar.\n\n¿Merece la pena? Siempre. Hasta el miércoles a las 15:00.' },
      { topic: '¿Quién trae pelotas?', format: 'post', image: '',
        text: 'La frase más temida antes de un partido: «¿alguien ha traído pelotas?».\n\nSilencio. Miradas. Alguien saca de la bolsa un bote abierto del año pasado.' },
    ],
    debate: [
      { topic: 'Bote nuevo en el 5-5', format: 'pregunta', image: '',
        text: 'Partido amistoso, 5-5 en el tercer set y la pelota está muerta.\n\n¿Abrís bote nuevo o acabáis con la que hay?' },
      { topic: 'Quién trae las pelotas', format: 'pregunta', image: '',
        text: 'Debate que rompe grupos de WhatsApp: ¿quién tiene que traer las pelotas?\n\nA) El que reserva la pista\nB) El que perdió la última vez\nC) El que tiene el bote más nuevo' },
      { topic: 'Quién juega el revés', format: 'pregunta', image: '',
        text: 'Pregunta seria para parejas de pádel: ¿quién juega el revés y cómo lo decidisteis?\n\nPorque nadie lo decide. Simplemente pasa.' },
      { topic: 'Indoor o exterior en invierno', format: 'pregunta', image: '',
        text: 'En pleno invierno: ¿pista indoor o exterior?\n\nEn Lleida, con boira, esta pregunta tiene trampa.' },
      { topic: 'Bandeja o víbora', format: 'pregunta', image: '',
        text: 'Bandeja o víbora: ¿cuál te sale de verdad y cuál solo crees que te sale?\n\nSinceridad, que aquí no nos ve nadie.' },
    ],
    opinion: [
      { topic: 'Calentar es el mejor fichaje', format: 'post', image: '',
        text: 'Opinión: el mejor fichaje para tu pareja de pádel no es una pala nueva de gama alta.\n\nEs llegar 10 minutos antes y calentar.' },
      { topic: 'Pelota muerta, otro deporte', format: 'post', image: '',
        text: 'Opinión impopular: jugar con pelotas muertas no te hace mejor jugador. Te hace jugar a otro deporte.\n\nCon bola nueva el pádel es más rápido, más vivo y mucho más divertido.' },
      { topic: 'Overgrip viejo no es ahorro', format: 'post', image: '',
        text: 'Si juegas dos veces por semana y llevas el mismo overgrip que el mes pasado, no estás ahorrando.\n\nLa diferencia la paga tu antebrazo.' },
    ],
    curiosidades: [
      { topic: '5 reglas que poca gente sabe', format: 'hilo', image: 'Foto de la red de pádel con una cinta métrica.',
        text: '5 reglas del pádel que mucha gente que juega cada semana no conoce 🧵\n---\n1. La red no mide lo mismo en todo su largo: 88 cm en el centro y 92 cm en los extremos.\n---\n2. El saque se hace por debajo de la cintura y después de botar la pelota en el suelo.\n---\n3. Si en el saque la pelota bota en el cuadro y toca la malla metálica antes que el cristal, es falta.\n---\n4. Si la pista tiene puertas, puedes salir a buscar una pelota y devolverla desde fuera.\n---\n5. Si la pelota te toca a ti o a tu compañero antes de botar, el punto es del rival. Aunque fuera a salir.\n\n¿Cuál no sabías?' },
      { topic: 'Origen del pádel', format: 'post', image: '',
        text: 'El pádel nació a finales de los años 60 en Acapulco, en la casa de Enrique Corcuera, que construyó una pista con paredes porque no tenía espacio para una de tenis.\n\nMedio siglo después, aquí estamos: discutiendo quién trae pelotas.' },
      { topic: 'Medidas de la pista', format: 'post', image: '',
        text: 'Una pista de pádel mide 20 x 10 metros. La mitad que una de tenis, más o menos.\n\nPor eso todo pasa tan rápido y por eso las paredes son parte del juego, no un estorbo.' },
      { topic: 'Pelota de pádel vs tenis', format: 'post', image: '',
        text: 'La pelota de pádel se parece mucho a la de tenis, pero lleva menos presión.\n\nBota algo menos y da más control. Por eso, cuando pierde presión, se nota tanto.' },
    ],
    marca: [
      { topic: 'RALLYBOX en una frase', format: 'post', image: 'Foto de la caja RALLYBOX encima de un banco de pista.',
        text: 'Lo que hace RALLYBOX, en una frase: que no vuelvas a preguntar «¿alguien trae pelotas?».\n\nEliges pack, eliges cada cuánto y las pelotas nuevas te llegan solas.' },
      { topic: 'Qué pack necesitas', format: 'lista', image: '',
        text: `Cuántas pelotas necesitas de verdad:\n\n· 1 partido a la semana → ${s.short} (${s.cans} bote)\n· 2 partidos → ${p.short} (${p.cans} botes)\n· 3 o más → ${r.short} (${r.cans} botes)\n\nTodos llevan overgrips. Desde ${eur(s.price)} la caja.` },
      ...(clubList ? [{ topic: 'Recogida en club', format: 'post', image: 'Foto de la recepción de un club colaborador con cajas RALLYBOX.',
        text: `¿Juegas en ${clubList}?\n\nRecoges tu caja en el club, sin gastos de envío. Llegas a jugar y las pelotas nuevas ya te están esperando.` }] : []),
      { topic: 'Sin permanencia', format: 'post', image: '',
        text: 'Sin permanencia y sin letra pequeña: si un mes no juegas, la pausas o la cancelas.\n\nLas pelotas nuevas tienen que ser una alegría, no otra cuota que olvidas.' },
    ],
  };
}
