// 7 Distinct Fast Kahoot-Style Minigames (60+ punchy Spanish questions, Dixit-style & Global!)
export const MINIGAME_BANK = [
  // === 1. WHAT_WOULD ("Acierta qué haría {player}..." — Dixit-style scoring!) ===
  {
    id: 'ww-super',
    type: 'what_would',
    category: 'normal',
    prompt: '¿Qué haría {player} si sale del súper sin pagar un jamón por error?',
    options: ['Volver a pagar', 'Salir corriendo', 'Hacerse el loco', 'Dejarlo tirado'],
  },
  {
    id: 'ww-audio',
    type: 'what_would',
    category: 'normal',
    prompt: '¿Qué haría {player} si manda un audio rajando al grupo equivocado?',
    options: ['Borrarlo ya', 'Fingir hackeo', 'Decir "broma"', 'Salir del grupo'],
  },
  {
    id: 'ww-boda',
    type: 'what_would',
    category: 'normal',
    prompt: '¿Qué haría {player} si se cuela sin querer en una boda con barra libre?',
    options: ['Irse rápido', 'Beber gratis', 'Cenar ahí', 'Bailar conga'],
  },
  {
    id: 'ww-ascensor',
    type: 'what_would',
    category: 'normal',
    prompt: '¿Qué haría {player} si se tira un pedo letal en el ascensor con un vecino?',
    options: ['Bajarse ya', 'Culpar a otro', 'Reír y confesar', 'Cara de póker'],
  },
  {
    id: 'ww-loteria',
    type: 'what_would',
    category: 'normal',
    prompt: '¿Qué haría {player} si le tocan 5 millones mañana?',
    options: ['Callárselo', 'Fiesta épica', 'Dejar el curro', 'Invertirlo todo'],
  },
  {
    id: 'ww-zombie',
    type: 'what_would',
    category: 'normal',
    prompt: '¿Qué haría {player} en los primeros 10 minutos de un apocalipsis zombi?',
    options: ['Ir al súper', 'Grabar TikTok', 'Encerrarse', 'Morir primero'],
  },
  {
    id: 'ww-billete',
    type: 'what_would',
    category: 'normal',
    prompt: '¿Qué haría {player} si ve caer un billete de 50€ a un desconocido?',
    options: ['Devolverlo', 'Pisar y esperar', 'Cogerlo y huir', 'Invitar rondas'],
  },
  {
    id: 'ww-jefe',
    type: 'what_would',
    category: 'normal',
    prompt: '¿Qué haría {player} si le pillan durmiendo en clase o en el trabajo?',
    options: ['Decir "pensaba"', 'Fingir mareo', 'Reír nervioso', 'Seguir dormido'],
  },
  {
    id: 'ww-disfraz',
    type: 'what_would',
    category: 'spicy',
    prompt: '¿Qué haría {player} si su pareja propone un rol raro en la cama?',
    options: ['Dar el 100%', 'Partirse de risa', 'Solo sin luz', 'Decir que no'],
  },
  {
    id: 'ww-crush',
    type: 'what_would',
    category: 'spicy',
    prompt: '¿Qué haría {player} si su crush le escribe "¿despiert@?" a las 3 AM?',
    options: ['Responder ya', 'Hacerse esperar', 'Captura al grupo', 'Ignorarlo'],
  },
  {
    id: 'ww-cita-ex',
    type: 'what_would',
    category: 'spicy',
    prompt: '¿Qué haría {player} si en una cita le dicen que aún viven con su ex?',
    options: ['Huir ya', 'Seguir chisme', 'Decir "red flag"', 'Quedarse igual'],
  },
  {
    id: 'ww-foto',
    type: 'what_would',
    category: 'spicy',
    prompt: '¿Qué haría {player} si sube por error una foto picante a Instagram?',
    options: ['Borrar cuenta', 'Dejarla puesta', 'Subir paisajes', 'Ver quién vio'],
  },
  {
    id: 'ww-hotel',
    type: 'what_would',
    category: 'spicy',
    prompt: '¿Qué haría {player} si los vecinos de hotel hacen ruido apasionado a las 3 AM?',
    options: ['Aplaudir fuerte', 'Ponerse cascos', 'Golpear pared', 'Cotillear'],
  },
  {
    id: 'ww-ex-calle',
    type: 'what_would',
    category: 'spicy',
    prompt: '¿Qué haría {player} si se cruza de frente con su ex en una calle estrecha?',
    options: ['Cruzar acera', 'Saludar feliz', 'Entrar a tienda', 'Hablar 10 min'],
  },

  // === 2. MOST_LIKELY ("¿Quién es más probable que...?" — Votes on actual players!) ===
  {
    id: 'ml-carcel',
    type: 'most_likely',
    category: 'normal',
    prompt: '¿Quién es más probable que acabe detenido por una tontería?',
  },
  {
    id: 'ml-millonario',
    type: 'most_likely',
    category: 'normal',
    prompt: '¿Quién es más probable que se haga millonario por pura suerte?',
  },
  {
    id: 'ml-boda',
    type: 'most_likely',
    category: 'normal',
    prompt: '¿Quién es más probable que llore primero en una boda?',
  },
  {
    id: 'ml-tarde',
    type: 'most_likely',
    category: 'normal',
    prompt: '¿Quién es más probable que llegue 1 hora tarde a su propia boda?',
  },
  {
    id: 'ml-famoso',
    type: 'most_likely',
    category: 'normal',
    prompt: '¿Quién es más probable que se haga viral por un ridículo en TikTok?',
  },
  {
    id: 'ml-ex',
    type: 'most_likely',
    category: 'spicy',
    prompt: '¿Quién es más probable que vuelva con su ex a las 4 de la mañana?',
  },
  {
    id: 'ml-fiesta',
    type: 'most_likely',
    category: 'spicy',
    prompt: '¿Quién es más probable que ligue hoy con un desconocido?',
  },
  {
    id: 'ml-secreto',
    type: 'most_likely',
    category: 'spicy',
    prompt: '¿Quién es más probable que tenga un perfil secreto en redes?',
  },
  {
    id: 'ml-tinder',
    type: 'most_likely',
    category: 'spicy',
    prompt: '¿Quién es más probable que tenga una cita desastrosa esta semana?',
  },
  {
    id: 'ml-celoso',
    type: 'most_likely',
    category: 'spicy',
    prompt: '¿Quién es más probable que mire el móvil de su pareja a escondidas?',
  },

  // === 3. WOULD_YOU_RATHER ("¿Qué prefieres?" — 2 Giant Buttons!) ===
  {
    id: 'wyr-dinero',
    type: 'would_you_rather',
    category: 'normal',
    prompt: '¿Qué prefieres?',
    options: ['1 millón hoy', '5.000€ al mes'],
  },
  {
    id: 'wyr-poder',
    type: 'would_you_rather',
    category: 'normal',
    prompt: '¿Qué superpoder prefieres?',
    options: ['Ser invisible', 'Leer mentes'],
  },
  {
    id: 'wyr-viaje',
    type: 'would_you_rather',
    category: 'normal',
    prompt: '¿Qué prefieres para siempre?',
    options: ['Solo playa', 'Solo montaña'],
  },
  {
    id: 'wyr-sinmovil',
    type: 'would_you_rather',
    category: 'normal',
    prompt: '¿Qué prefieres dejar un año?',
    options: ['Sin móvil', 'Sin música'],
  },
  {
    id: 'wyr-tiempo',
    type: 'would_you_rather',
    category: 'normal',
    prompt: '¿Qué prefieres?',
    options: ['Ver el futuro', 'Cambiar pasado'],
  },
  {
    id: 'wyr-spicy1',
    type: 'would_you_rather',
    category: 'spicy',
    prompt: '¿Qué prefieres que vean tus padres?',
    options: ['Tu historial', 'Tus chats'],
  },
  {
    id: 'wyr-spicy2',
    type: 'would_you_rather',
    category: 'spicy',
    prompt: '¿Qué prefieres en una cita?',
    options: ['Beso robado', 'Cena de lujo'],
  },
  {
    id: 'wyr-spicy3',
    type: 'would_you_rather',
    category: 'spicy',
    prompt: '¿Qué prefieres saber?',
    options: ['Quién te odia', 'Quién te desea'],
  },
  {
    id: 'wyr-spicy4',
    type: 'would_you_rather',
    category: 'spicy',
    prompt: '¿Qué prefieres confesar ahora?',
    options: ['Mayor mentira', 'Último crush'],
  },

  // === 4. HOT_TAKE ("Acierta la opinión / Confesión de {player}" — Dixit-style!) ===
  {
    id: 'ht-stalker',
    type: 'hot_take',
    category: 'normal',
    prompt: '¿{player} ha stalkeado a alguien hasta fotos de hace 5 años?',
    options: ['Sí, obvio', 'Alguna vez', 'Jamás', 'Peor aún'],
  },
  {
    id: 'ht-mentira',
    type: 'hot_take',
    category: 'normal',
    prompt: '¿{player} ha fingido estar enfermo para no ir a un plan?',
    options: ['Mil veces', 'Una vez', 'Nunca', 'Hoy mismo'],
  },
  {
    id: 'ht-ducha',
    type: 'hot_take',
    category: 'normal',
    prompt: '¿{player} canta conciertos enteros en la ducha?',
    options: ['Todos los días', 'A veces', 'Jamás', 'Con baile'],
  },
  {
    id: 'ht-crush-amigo',
    type: 'hot_take',
    category: 'spicy',
    prompt: '¿{player} se liaría con alguien de esta sala por 1.000€?',
    options: ['Gratis', 'Por 1.000€ sí', 'Ni loco', 'Depende quién'],
  },
  {
    id: 'ht-ghosting',
    type: 'hot_take',
    category: 'spicy',
    prompt: '¿{player} ha hecho ghosting alguna vez sin dar explicaciones?',
    options: ['Sí, culpable', 'Solo una vez', 'Jamás', 'Me lo hicieron'],
  },
  {
    id: 'ht-relacion-abierta',
    type: 'hot_take',
    category: 'spicy',
    prompt: '¿Qué opina {player} de tener una relación abierta?',
    options: ['Ni de broma', 'Lo probaría', 'Me encanta', 'Solo verano'],
  },

  // === 5. NEVER_HAVE_I ("Yo nunca nunca..." — 2 Giant Buttons) ===
  {
    id: 'nhi-mentir-edad',
    type: 'never_have_i',
    category: 'normal',
    prompt: 'Yo nunca nunca he mentido sobre mi edad para entrar en un sitio.',
    options: ['Yo SÍ', 'Yo NUNCA'],
  },
  {
    id: 'nhi-robar-vaso',
    type: 'never_have_i',
    category: 'normal',
    prompt: 'Yo nunca nunca me he llevado un vaso de un bar a casa.',
    options: ['Yo SÍ', 'Yo NUNCA'],
  },
  {
    id: 'nhi-dormir-clase',
    type: 'never_have_i',
    category: 'normal',
    prompt: 'Yo nunca nunca me he quedado dormido en clase o en el trabajo.',
    options: ['Yo SÍ', 'Yo NUNCA'],
  },
  {
    id: 'nhi-colarse',
    type: 'never_have_i',
    category: 'normal',
    prompt: 'Yo nunca nunca me he colado en el metro, bus o cine sin pagar.',
    options: ['Yo SÍ', 'Yo NUNCA'],
  },
  {
    id: 'nhi-ex-borracho',
    type: 'never_have_i',
    category: 'spicy',
    prompt: 'Yo nunca nunca he escrito a un ex estando borracho.',
    options: ['Yo SÍ', 'Yo NUNCA'],
  },
  {
    id: 'nhi-beso-desconocido',
    type: 'never_have_i',
    category: 'spicy',
    prompt: 'Yo nunca nunca me he liado con alguien sin saber ni su nombre.',
    options: ['Yo SÍ', 'Yo NUNCA'],
  },
  {
    id: 'nhi-mentir-pareja',
    type: 'never_have_i',
    category: 'spicy',
    prompt: 'Yo nunca nunca he revisado el móvil de una pareja a escondidas.',
    options: ['Yo SÍ', 'Yo NUNCA'],
  },
  {
    id: 'nhi-playa-noche',
    type: 'never_have_i',
    category: 'spicy',
    prompt: 'Yo nunca nunca me he bañado sin ropa en la playa o piscina.',
    options: ['Yo SÍ', 'Yo NUNCA'],
  },

  // === 6. UNPOPULAR_OPINION ("Dilema Exprés" — Majority wins!) ===
  {
    id: 'uo-pina-pizza',
    type: 'unpopular_opinion',
    category: 'normal',
    prompt: 'Dilema serio: ¿Pizza con piña?',
    options: ['Delicia', 'Delito', 'Da igual', 'Solo gratis'],
  },
  {
    id: 'uo-tortilla',
    type: 'unpopular_opinion',
    category: 'normal',
    prompt: 'Dilema nacional: ¿Tortilla de patatas?',
    options: ['Con cebolla', 'Sin cebolla', 'Poco hecha', 'Bien cuajada'],
  },
  {
    id: 'uo-primera-cita',
    type: 'unpopular_opinion',
    category: 'normal',
    prompt: 'En una primera cita, ¿quién paga la cuenta?',
    options: ['A medias', 'Quien invita', 'A suertes', 'El más rico'],
  },
  {
    id: 'uo-infidelidad',
    type: 'unpopular_opinion',
    category: 'spicy',
    prompt: '¿Perdonarías un beso borracho de tu pareja?',
    options: ['Jamás', 'Depende', 'Sí, una vez', 'Hago igual'],
  },
  {
    id: 'uo-amigos-ex',
    type: 'unpopular_opinion',
    category: 'spicy',
    prompt: '¿Se puede ser mejor amigo de tu ex?',
    options: ['Sí, normal', 'Imposible', 'Años después', 'Trampa mortal'],
  },

  // === 7. QUICK_QUIZ ("Reto Relámpago" — 1 Correct Answer!) ===
  {
    id: 'qq-planeta',
    type: 'quick_quiz',
    category: 'normal',
    prompt: 'Reto relámpago: ¿Cuál es el planeta más grande del sistema solar?',
    options: ['Saturno', 'Júpiter', 'Neptuno', 'Marte'],
    correctIndex: 1,
  },
  {
    id: 'qq-huesos',
    type: 'quick_quiz',
    category: 'normal',
    prompt: 'Reto relámpago: ¿Cuántos corazones tiene un pulpo?',
    options: ['Uno', 'Dos', 'Tres', 'Cuatro'],
    correctIndex: 2,
  },
  {
    id: 'qq-australia',
    type: 'quick_quiz',
    category: 'normal',
    prompt: 'Reto relámpago: ¿Cuál es la capital de Australia?',
    options: ['Sídney', 'Melbourne', 'Canberra', 'Perth'],
    correctIndex: 2,
  },
  {
    id: 'qq-mario',
    type: 'quick_quiz',
    category: 'normal',
    prompt: 'Reto relámpago: ¿Qué fruta come Yoshi para escupir fuego?',
    options: ['Manzana', 'Guindilla', 'Plátano', 'Sandía'],
    correctIndex: 1,
  },
  {
    id: 'qq-minutos',
    type: 'quick_quiz',
    category: 'normal',
    prompt: 'Reto relámpago: ¿Cuántos minutos tiene un día entero?',
    options: ['1.240', '1.440', '1.600', '2.400'],
    correctIndex: 1,
  },
  {
    id: 'qq-oceano',
    type: 'quick_quiz',
    category: 'normal',
    prompt: 'Reto relámpago: ¿Cuál es el océano más grande del mundo?',
    options: ['Atlántico', 'Índico', 'Pacífico', 'Ártico'],
    correctIndex: 2,
  },
  {
    id: 'qq-huesos-humanos',
    type: 'quick_quiz',
    category: 'normal',
    prompt: 'Reto relámpago: ¿Cuántos huesos tiene el cuerpo humano adulto?',
    options: ['186', '206', '226', '256'],
    correctIndex: 1,
  },
  {
    id: 'qq-pais-pequeno',
    type: 'quick_quiz',
    category: 'normal',
    prompt: 'Reto relámpago: ¿Cuál es el país más pequeño del mundo?',
    options: ['Mónaco', 'Andorra', 'Vaticano', 'Malta'],
    correctIndex: 2,
  },
];

export function pickMinigame(mode = 'mix', usedIds = [], playerCount = 1, lastType = null) {
  let pool = MINIGAME_BANK;
  if (mode === 'normal') {
    pool = pool.filter((q) => q.category === 'normal');
  } else if (mode === 'spicy') {
    pool = pool.filter((q) => q.category === 'spicy');
  }

  if (playerCount < 2) {
    pool = pool.filter((q) => q.type !== 'most_likely');
  }

  let available = pool.filter((q) => !usedIds.includes(q.id));
  if (available.length === 0) available = pool;

  const varied = lastType ? available.filter((q) => q.type !== lastType) : available;
  const finalPool = varied.length > 0 ? varied : available;

  return finalPool[Math.floor(Math.random() * finalPool.length)];
}
