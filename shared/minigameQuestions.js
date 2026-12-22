// 4 Core Fast Kahoot-Style Minigames (64 punchy Spanish questions!)
// 1. what_would (Blue)   — "¿Qué haría X?" (Dixit + speed scoring)
// 2. spicy      (Red)    — "Modo Spicy +18" (Dixit + speed scoring)
// 3. trivia     (Green)  — "Info General" (Correct answer + speed scoring)
// 4. majority   (Purple) — "¿Qué elegiría la mayoría?" (Most voted + speed scoring)

export const MINIGAME_BANK = [
  // ==================== 1. WHAT_WOULD (AZUL) ====================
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
    id: 'ww-coche',
    type: 'what_would',
    category: 'normal',
    prompt: '¿Qué haría {player} si raya un coche aparcando y no hay nadie mirando?',
    options: ['Dejar nota', 'Huir rápido', 'Mirar cámaras', 'Fingir que nada'],
  },
  {
    id: 'ww-cuenta',
    type: 'what_would',
    category: 'normal',
    prompt: '¿Qué haría {player} si le traen mal la cuenta cobrándole 40€ de menos?',
    options: ['Avisar', 'Pagar y huir', 'Dejar propina', 'Reírse bajo'],
  },
  {
    id: 'ww-ex-calle',
    type: 'what_would',
    category: 'normal',
    prompt: '¿Qué haría {player} si se cruza de frente con su ex en una calle estrecha?',
    options: ['Cruzar acera', 'Saludar feliz', 'Entrar a tienda', 'Hablar 10 min'],
  },
  {
    id: 'ww-nombre',
    type: 'what_would',
    category: 'normal',
    prompt: '¿Qué haría {player} si lleva 20 min hablando con alguien y no sabe su nombre?',
    options: ['Decir "tío/a"', 'Preguntarlo ya', 'Mirar su IG', 'Huir al baño'],
  },
  {
    id: 'ww-avion',
    type: 'what_would',
    category: 'normal',
    prompt: '¿Qué haría {player} si un bebé llora sin parar en un vuelo de 8 horas?',
    options: ['Cascos a tope', 'Mirar mal', 'Hacerle burla', 'Dormir igual'],
  },
  {
    id: 'ww-policia',
    type: 'what_would',
    category: 'normal',
    prompt: '¿Qué haría {player} si le para la policía por saltarse un semáforo en ámbar?',
    options: ['Pedir perdón', 'Poner excusa', 'Hacerse el tonto', 'Discutir'],
  },
  {
    id: 'ww-famoso',
    type: 'what_would',
    category: 'normal',
    prompt: '¿Qué haría {player} si ve a su ídolo comiendo tranquilo en un restaurante?',
    options: ['Pedir foto ya', 'Mirar de lejos', 'No molestar', 'Mandar nota'],
  },
  {
    id: 'ww-regalo',
    type: 'what_would',
    category: 'normal',
    prompt: '¿Qué haría {player} si le regalan algo horrible delante de todos?',
    options: ['Fingir ilusión', 'Cara rara', 'Revenderlo', 'Decir la verdad'],
  },

  // ==================== 2. SPICY +18 (ROJO/ROSA PICANTE) ====================
  {
    id: 'sp-pose',
    type: 'spicy',
    category: 'spicy',
    prompt: '¿Qué postura preferiría {player} en una noche intensa?',
    options: ['Arriba mandando', 'Perrito', 'Misionero top', 'Improvisar'],
  },
  {
    id: 'sp-sumiso',
    type: 'spicy',
    category: 'spicy',
    prompt: 'En la cama, ¿a {player} le importaría ser sumiso/a?',
    options: ['Sí, le encanta', 'No, prefiere mandar'],
  },
  {
    id: 'sp-disfraz',
    type: 'spicy',
    category: 'spicy',
    prompt: '¿Qué haría {player} si su pareja propone un juego de rol raro en la cama?',
    options: ['Dar el 100%', 'Partirse de risa', 'Solo sin luz', 'Decir que no'],
  },
  {
    id: 'sp-luz',
    type: 'spicy',
    category: 'spicy',
    prompt: '¿Cómo lo prefiere {player} normalmente?',
    options: ['Luz encendida', 'A oscuras', 'Luz tenue', 'Da igual'],
  },
  {
    id: 'sp-trio',
    type: 'spicy',
    category: 'spicy',
    prompt: 'Si su pareja le propone hacer un trío, ¿{player} aceptaría?',
    options: ['Sí, de cabeza', 'No, ni loco/a'],
  },
  {
    id: 'sp-lugar',
    type: 'spicy',
    category: 'spicy',
    prompt: '¿Dónde le daría más morbo a {player} hacerlo?',
    options: ['En la playa', 'En un coche', 'En un ascensor', 'Solo en cama'],
  },
  {
    id: 'sp-crush3am',
    type: 'spicy',
    category: 'spicy',
    prompt: '¿Qué haría {player} si su crush le escribe "¿despiert@?" a las 3 AM?',
    options: ['Responder ya', 'Hacerse esperar', 'Captura al grupo', 'Ignorarlo'],
  },
  {
    id: 'sp-esposas',
    type: 'spicy',
    category: 'spicy',
    prompt: '¿A {player} le gustaría usar esposas o vendas en la cama?',
    options: ['Sí, qué morbo', 'No, paso'],
  },
  {
    id: 'sp-foto',
    type: 'spicy',
    category: 'spicy',
    prompt: '¿Qué haría {player} si sube por error una foto picante a Instagram?',
    options: ['Borrar cuenta', 'Dejarla puesta', 'Subir paisajes', 'Ver quién vio'],
  },
  {
    id: 'sp-ex-noche',
    type: 'spicy',
    category: 'spicy',
    prompt: '¿{player} volvería a liarse una noche con su ex si nadie se entera?',
    options: ['Sí, caería', 'No, nunca'],
  },
  {
    id: 'sp-hotel',
    type: 'spicy',
    category: 'spicy',
    prompt: '¿Qué haría {player} si los vecinos de hotel hacen ruido apasionado a las 3 AM?',
    options: ['Aplaudir fuerte', 'Ponerse cascos', 'Competir más', 'Cotillear'],
  },
  {
    id: 'sp-primeracita',
    type: 'spicy',
    category: 'spicy',
    prompt: '¿{player} se acostaría con alguien en la primera cita si hay química?',
    options: ['Sí, claro', 'No, prefiere esperar'],
  },
  {
    id: 'sp-grabar',
    type: 'spicy',
    category: 'spicy',
    prompt: 'Si le piden grabar un vídeo íntimo privado, ¿{player} aceptaría?',
    options: ['Sí, sin caras', 'No, jamás'],
  },
  {
    id: 'sp-duracion',
    type: 'spicy',
    category: 'spicy',
    prompt: '¿Qué prefiere {player} en la cama?',
    options: ['Rápido e intenso', 'Lento y largo', 'Mañanero', 'Con música'],
  },
  {
    id: 'sp-infiel-famoso',
    type: 'spicy',
    category: 'spicy',
    prompt: 'Si {player} tuviera "pase libre" con un famoso/a, ¿lo usaría?',
    options: ['Sí, sin dudar', 'No, fiel 100%'],
  },
  {
    id: 'sp-dirtytalk',
    type: 'spicy',
    category: 'spicy',
    prompt: '¿A {player} le pone que le hablen sucio al oído?',
    options: ['Sí, muchísimo', 'No, le da risa'],
  },

  // ==================== 3. TRIVIA / INFO GENERAL (VERDE) ====================
  {
    id: 'tr-fruta-espana',
    type: 'trivia',
    category: 'normal',
    prompt: '¿Cuál es la fruta que más se come en España?',
    options: ['Naranja', 'Manzana', 'Pera', 'Fresa'],
    correctIndex: 0,
  },
  {
    id: 'tr-oceano',
    type: 'trivia',
    category: 'normal',
    prompt: '¿Cuál es el océano más grande del planeta?',
    options: ['Atlántico', 'Pacífico', 'Índico', 'Ártico'],
    correctIndex: 1,
  },
  {
    id: 'tr-planeta',
    type: 'trivia',
    category: 'normal',
    prompt: '¿Qué planeta del sistema solar tiene más lunas confirmadas?',
    options: ['Marte', 'Saturno', 'Venus', 'Neptuno'],
    correctIndex: 1,
  },
  {
    id: 'tr-huesos',
    type: 'trivia',
    category: 'normal',
    prompt: '¿Cuántos huesos tiene un cuerpo humano adulto?',
    options: ['186', '206', '236', '256'],
    correctIndex: 1,
  },
  {
    id: 'tr-pais-peq',
    type: 'trivia',
    category: 'normal',
    prompt: '¿Cuál es el país más pequeño del mundo?',
    options: ['Mónaco', 'Andorra', 'Vaticano', 'Malta'],
    correctIndex: 2,
  },
  {
    id: 'tr-capital-aus',
    type: 'trivia',
    category: 'normal',
    prompt: '¿Cuál es la capital de Australia?',
    options: ['Sídney', 'Melbourne', 'Canberra', 'Brisbane'],
    correctIndex: 2,
  },
  {
    id: 'tr-rio-espana',
    type: 'trivia',
    category: 'normal',
    prompt: '¿Cuál es el río más largo de la península ibérica?',
    options: ['Ebro', 'Tajo', 'Duero', 'Guadalquivir'],
    correctIndex: 1,
  },
  {
    id: 'tr-elemento-oro',
    type: 'trivia',
    category: 'normal',
    prompt: '¿Cuál es el símbolo químico del oro?',
    options: ['Ag', 'Or', 'Au', 'Fe'],
    correctIndex: 2,
  },
  {
    id: 'tr-mondial-esp',
    type: 'trivia',
    category: 'normal',
    prompt: '¿En qué año ganó España el Mundial de fútbol en Sudáfrica?',
    options: ['2008', '2010', '2012', '2014'],
    correctIndex: 1,
  },
  {
    id: 'tr-corazones-pulpo',
    type: 'trivia',
    category: 'normal',
    prompt: '¿Cuántos corazones tiene un pulpo?',
    options: ['1', '2', '3', '4'],
    correctIndex: 2,
  },
  {
    id: 'tr-monte-esp',
    type: 'trivia',
    category: 'normal',
    prompt: '¿Cuál es la montaña más alta de España?',
    options: ['Mulhacén', 'Teide', 'Aneto', 'Veleta'],
    correctIndex: 1,
  },
  {
    id: 'tr-idioma',
    type: 'trivia',
    category: 'normal',
    prompt: '¿Cuál es el idioma con más hablantes nativos del mundo?',
    options: ['Inglés', 'Español', 'Chino mandarín', 'Hindi'],
    correctIndex: 2,
  },
  {
    id: 'tr-mona-lisa',
    type: 'trivia',
    category: 'normal',
    prompt: '¿En qué museo está expuesta la Mona Lisa?',
    options: ['El Prado', 'Louvre', 'British Museum', 'Uffizi'],
    correctIndex: 1,
  },
  {
    id: 'tr-velocidad-luz',
    type: 'trivia',
    category: 'normal',
    prompt: '¿Qué animal es el mamífero terrestre más rápido?',
    options: ['León', 'Guepardo', 'Caballo', 'Gacela'],
    correctIndex: 1,
  },
  {
    id: 'tr-planeta-rojo',
    type: 'trivia',
    category: 'normal',
    prompt: '¿Qué planeta es conocido como el planeta rojo?',
    options: ['Venus', 'Marte', 'Júpiter', 'Mercurio'],
    correctIndex: 1,
  },
  {
    id: 'tr-continentes',
    type: 'trivia',
    category: 'normal',
    prompt: '¿En qué continente está el desierto del Sáhara?',
    options: ['Asia', 'África', 'América', 'Oceanía'],
    correctIndex: 1,
  },

  // ==================== 4. MAJORITY / ¿QUÉ ELEGIRÍA LA MAYORÍA? (MORADO) ====================
  {
    id: 'mj-concierto',
    type: 'majority',
    category: 'normal',
    prompt: 'En este grupo, ¿la mayoría preferiría ir a un concierto de...?',
    options: ['BTS', 'Bad Bunny', 'Taylor Swift', 'Rock clásico'],
  },
  {
    id: 'mj-vacaciones',
    type: 'majority',
    category: 'normal',
    prompt: 'En este grupo, ¿qué elegiría la mayoría para vacaciones?',
    options: ['Playa y fiesta', 'Montaña y relax'],
  },
  {
    id: 'mj-cena',
    type: 'majority',
    category: 'normal',
    prompt: 'Si pedimos cena ahora, ¿qué elegiría la mayoría del grupo?',
    options: ['Pizza', 'Sushi', 'Hamburguesa', 'Tacos'],
  },
  {
    id: 'mj-sin',
    type: 'majority',
    category: 'normal',
    prompt: '¿Qué preferiría la mayoría de este grupo?',
    options: ['1 mes sin móvil', '1 mes sin salir'],
  },
  {
    id: 'mj-poder',
    type: 'majority',
    category: 'normal',
    prompt: '¿Qué superpoder elegiría la mayoría del grupo?',
    options: ['Volar', 'Invisibilidad', 'Leer mentes', 'Parar tiempo'],
  },
  {
    id: 'mj-tortilla',
    type: 'majority',
    category: 'normal',
    prompt: 'Debate eterno: ¿cómo prefiere la tortilla la mayoría aquí?',
    options: ['Con cebolla', 'Sin cebolla'],
  },
  {
    id: 'mj-plan',
    type: 'majority',
    category: 'normal',
    prompt: 'Viernes noche: ¿qué elegiría la mayoría de este grupo?',
    options: ['Discoteca', 'Casa y juegos', 'Cena chill', 'Dormir pronto'],
  },
  {
    id: 'mj-dinero-amor',
    type: 'majority',
    category: 'normal',
    prompt: 'En este grupo, ¿qué elegiría la mayoría?',
    options: ['Ser millonario', 'Amor perfecto'],
  },
  {
    id: 'mj-viaje',
    type: 'majority',
    category: 'normal',
    prompt: 'Viaje gratis mañana: ¿a dónde iría la mayoría?',
    options: ['Japón', 'Nueva York', 'Maldivas', 'Ibiza'],
  },
  {
    id: 'mj-mascota',
    type: 'majority',
    category: 'normal',
    prompt: '¿Qué animal preferiría tener la mayoría aquí?',
    options: ['Perro', 'Gato'],
  },
  {
    id: 'mj-estacion',
    type: 'majority',
    category: 'normal',
    prompt: '¿Qué estación del año prefiere la mayoría del grupo?',
    options: ['Verano', 'Invierno', 'Primavera', 'Otoño'],
  },
  {
    id: 'mj-pizza-pina',
    type: 'majority',
    category: 'normal',
    prompt: 'Pizza con piña: ¿qué votaría la mayoría de este grupo?',
    options: ['Sí, está buena', 'No, delito'],
  },
  {
    id: 'mj-madrugar',
    type: 'majority',
    category: 'normal',
    prompt: 'En este grupo, ¿la mayoría es más de...?',
    options: ['Trasnochar', 'Madrugar'],
  },
  {
    id: 'mj-bebida',
    type: 'majority',
    category: 'normal',
    prompt: 'De fiesta, ¿qué pide la mayoría de este grupo?',
    options: ['Cerveza', 'Copas', 'Vino / Tinto', 'Sin alcohol'],
  },
  {
    id: 'mj-cine',
    type: 'majority',
    category: 'normal',
    prompt: 'Noche de peli: ¿qué género elegiría la mayoría?',
    options: ['Comedia', 'Terror', 'Acción', 'Ciencia ficción'],
  },
  {
    id: 'mj-tiempo',
    type: 'majority',
    category: 'normal',
    prompt: 'Si pudieras viajar en el tiempo, ¿qué elegiría la mayoría?',
    options: ['Ir al pasado', 'Ir al futuro'],
  },
];

export function pickMinigame(mode = 'mix', usedIds = [], playerCount = 2, lastType = null, preferredType = null) {
  let pool = MINIGAME_BANK.filter((q) => {
    if (mode === 'normal' && q.type === 'spicy') return false;
    if (mode === 'spicy' && q.type === 'what_would') return false;
    return true;
  });

  if (preferredType) {
    const byPreferred = pool.filter((q) => q.type === preferredType);
    if (byPreferred.length > 0) pool = byPreferred;
  }

  let unused = pool.filter((q) => !usedIds.includes(q.id));
  if (unused.length === 0) unused = pool;

  if (!preferredType && lastType) {
    const differentType = unused.filter((q) => q.type !== lastType);
    if (differentType.length > 0) unused = differentType;
  }

  return unused[Math.floor(Math.random() * unused.length)];
}
