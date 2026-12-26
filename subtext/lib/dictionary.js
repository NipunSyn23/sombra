(function (global) {
  'use strict';

  const CEFR_ORDER = Object.freeze(['A2', 'B1', 'B2', 'C1']);

  const REGION_META = Object.freeze({
    neutral: { label: 'Neutral', badge: 'Neutral', short: 'Neutral' },
    spain: { label: 'Spain', badge: 'ES Spain', short: 'ES' },
    mexico: { label: 'Mexico', badge: 'MX Mexico', short: 'MX' },
    argentina: { label: 'Argentina', badge: 'AR Argentina', short: 'AR' },
  });

  function makeEntry(en, es, pos, cefr, opts) {
    const o = opts || {};
    const variants = Object.assign(
      { neutral: es, spain: es, mexico: es, argentina: es },
      o.variants || {}
    );
    const regionalNote = Object.assign(
      {
        neutral: o.note || '',
        spain: o.noteSpain || o.note || '',
        mexico: o.noteMexico || o.note || '',
        argentina: o.noteArgentina || o.note || '',
      },
      o.regionalNote || {}
    );
    return {
      en,
      es,
      pos,
      cefr,
      variants,
      isColloquial: Boolean(o.isColloquial),
      literalMeaning: o.literalMeaning || '',
      idiomaticMeaning: o.idiomaticMeaning || '',
      regionalNote,
    };
  }

  // Curated 124-entry starter dictionary covering A2-C1 nouns, verbs, adjectives, and idioms
  const ENTRIES = [
    // --- Everyday Nouns (A2-B1) ---
    makeEntry('car', 'coche', 'n.', 'A2', {
      variants: { neutral: 'auto', spain: 'coche', mexico: 'carro', argentina: 'auto' },
      noteSpain: 'In Spain, "coche" is the standard everyday word for car.',
      noteMexico: 'In Mexico, "carro" is used far more often than "coche".',
      noteArgentina: 'In Argentina, "auto" is universally used.',
    }),
    makeEntry('bus', 'autobús', 'n.', 'A2', {
      variants: { neutral: 'autobús', spain: 'autobús', mexico: 'camión', argentina: 'colectivo' },
      noteMexico: 'In Mexico, city buses are commonly called "camión".',
      noteArgentina: 'In Argentina, a city bus is always a "colectivo" (or "bondi" colloquially).',
    }),
    makeEntry('apartment', 'apartamento', 'n.', 'A2', {
      variants: { neutral: 'apartamento', spain: 'piso', mexico: 'departamento', argentina: 'departamento' },
      noteSpain: 'In Spain, "piso" refers to an apartment, not just a floor.',
      noteMexico: 'In Mexico, "departamento" (or "depa") is standard.',
      noteArgentina: 'In Argentina, "departamento" (or "depto") is standard.',
    }),
    makeEntry('phone', 'teléfono', 'n.', 'A2', {
      variants: { neutral: 'teléfono', spain: 'móvil', mexico: 'celular', argentina: 'celular' },
      noteSpain: 'In Spain, a mobile phone is always "el móvil".',
      noteMexico: 'In Latin America, "celular" (or "cel") is the everyday term.',
      noteArgentina: 'In Argentina, "celular" or "celu" is standard.',
    }),
    makeEntry('computer', 'computadora', 'n.', 'A2', {
      variants: { neutral: 'computadora', spain: 'ordenador', mexico: 'computadora', argentina: 'computadora' },
      noteSpain: 'In Spain, "ordenador" is standard; "computadora" sounds Latin American.',
      noteArgentina: 'Often shortened to "la compu" in Argentina.',
    }),
    makeEntry('job', 'trabajo', 'n.', 'A2', {
      variants: { neutral: 'trabajo', spain: 'curro', mexico: 'chamba', argentina: 'laburo' },
      isColloquial: true,
      noteSpain: '"Curro" is ubiquitous colloquial Spanish in Spain for work/job.',
      noteMexico: '"Chamba" is the signature Mexican colloquial word for job.',
      noteArgentina: '"Laburo" (from Italian lavoro) is everyday Rioplatense for job.',
    }),
    makeEntry('money', 'dinero', 'n.', 'A2', {
      variants: { neutral: 'dinero', spain: 'pasta', mexico: 'lana', argentina: 'plata' },
      isColloquial: true,
      noteSpain: 'Colloquially called "pasta" in Spain.',
      noteMexico: 'Colloquially called "lana" or "feria" in Mexico.',
      noteArgentina: '"Plata" is standard everyday speech; "guita" is slang.',
    }),
    makeEntry('friend', 'amigo', 'n.', 'A2', {
      variants: { neutral: 'amigo', spain: 'colega', mexico: 'cuate', argentina: 'amigo' },
      noteSpain: '"Colega" or "tío/tía" is common among friends in Spain.',
      noteMexico: '"Cuate" or "compa" is warm colloquial Mexican for buddy.',
      noteArgentina: '"Che" or "pibe/piba" is often used in friendly address.',
    }),
    makeEntry('kid', 'niño', 'n.', 'A2', {
      variants: { neutral: 'niño', spain: 'crío', mexico: 'chamaco', argentina: 'pibe' },
      noteSpain: '"Crío" or "chaval" is very common in Spain.',
      noteMexico: '"Chamaco" or "escuincle" is used colloquially in Mexico.',
      noteArgentina: '"Pibe" (or "chico") is quintessential Argentine Spanish.',
    }),
    makeEntry('jacket', 'chaqueta', 'n.', 'A2', {
      variants: { neutral: 'chaqueta', spain: 'cazadora', mexico: 'chamarra', argentina: 'campera' },
      noteMexico: 'In Mexico, "chamarra" is the universal word for jacket.',
      noteArgentina: 'In Argentina, "campera" is used for almost all jackets.',
    }),
    makeEntry('glasses', 'gafas', 'n.', 'A2', {
      variants: { neutral: 'lentes', spain: 'gafas', mexico: 'lentes', argentina: 'anteojos' },
      noteSpain: 'In Spain, eyeglasses are always "gafas".',
      noteArgentina: 'In Argentina, "anteojos" is the everyday word.',
    }),
    makeEntry('strawberry', 'fresa', 'n.', 'A2', {
      variants: { neutral: 'fresa', spain: 'fresa', mexico: 'fresa', argentina: 'frutilla' },
      noteArgentina: 'In Argentina and Chile, strawberries are called "frutillas".',
    }),
    makeEntry('peach', 'durazno', 'n.', 'A2', {
      variants: { neutral: 'durazno', spain: 'melocotón', mexico: 'durazno', argentina: 'durazno' },
      noteSpain: 'In Spain, a peach is called "melocotón".',
    }),
    makeEntry('potato', 'papa', 'n.', 'A2', {
      variants: { neutral: 'papa', spain: 'patata', mexico: 'papa', argentina: 'papa' },
      noteSpain: 'In Spain, "patata" is standard ("papa" is used in Latin America and the Canary Islands).',
    }),
    makeEntry('juice', 'jugo', 'n.', 'A2', {
      variants: { neutral: 'jugo', spain: 'zumo', mexico: 'jugo', argentina: 'jugo' },
      noteSpain: 'In Spain, fruit juice is always "zumo".',
    }),
    makeEntry('cake', 'pastel', 'n.', 'A2', {
      variants: { neutral: 'pastel', spain: 'tarta', mexico: 'pastel', argentina: 'torta' },
      noteSpain: 'In Spain, birthday cake is "tarta".',
      noteArgentina: 'In Argentina, cake is "torta" (whereas in Mexico, a "torta" is a sandwich).',
    }),
    makeEntry('avocado', 'aguacate', 'n.', 'A2', {
      variants: { neutral: 'aguacate', spain: 'aguacate', mexico: 'aguacate', argentina: 'palta' },
      noteArgentina: 'In Argentina, Chile, and Peru, avocado is "palta".',
    }),
    makeEntry('pool', 'piscina', 'n.', 'A2', {
      variants: { neutral: 'piscina', spain: 'piscina', mexico: 'alberca', argentina: 'pileta' },
      noteMexico: 'In Mexico, a swimming pool is an "alberca".',
      noteArgentina: 'In Argentina, a swimming pool is a "pileta".',
    }),
    makeEntry('ticket', 'boleto', 'n.', 'A2', {
      variants: { neutral: 'boleto', spain: 'entrada', mexico: 'boleto', argentina: 'entrada' },
      noteSpain: '"Entrada" for events and "billete" for transport in Spain.',
    }),
    makeEntry('wallet', 'billetera', 'n.', 'A2', {
      variants: { neutral: 'billetera', spain: 'cartera', mexico: 'cartera', argentina: 'billetera' },
    }),
    makeEntry('suitcase', 'maleta', 'n.', 'A2', {
      variants: { neutral: 'maleta', spain: 'maleta', mexico: 'maleta', argentina: 'valija' },
      noteArgentina: 'In Argentina, a suitcase is commonly called "valija".',
    }),
    makeEntry('sidewalk', 'acera', 'n.', 'B1', {
      variants: { neutral: 'acera', spain: 'acera', mexico: 'banqueta', argentina: 'vereda' },
      noteMexico: 'In Mexico, the sidewalk is the "banqueta".',
      noteArgentina: 'In Argentina, the sidewalk is the "vereda".',
    }),
    makeEntry('refrigerator', 'refrigerador', 'n.', 'A2', {
      variants: { neutral: 'refrigerador', spain: 'nevera', mexico: 'refri', argentina: 'heladera' },
      noteSpain: 'In Spain, "nevera" or "frigorífico" is standard.',
      noteArgentina: 'In Argentina, a fridge is always "heladera".',
    }),
    makeEntry('straw', 'pajita', 'n.', 'B1', {
      variants: { neutral: 'popote', spain: 'pajita', mexico: 'popote', argentina: 'sorbete' },
      noteMexico: 'In Mexico, a drinking straw is a "popote".',
      noteArgentina: 'In Argentina, use "sorbete" (avoid "pajita").',
    }),
    makeEntry('pen', 'bolígrafo', 'n.', 'A2', {
      variants: { neutral: 'bolígrafo', spain: 'boli', mexico: 'pluma', argentina: 'birome' },
      noteMexico: 'In Mexico, an everyday pen is simply "pluma".',
      noteArgentina: 'In Argentina, pens are called "birome" (after inventor László Bíró).',
    }),
    makeEntry('hangover', 'resaca', 'n.', 'B1', {
      variants: { neutral: 'resaca', spain: 'resaca', mexico: 'cruda', argentina: 'resaca' },
      isColloquial: true,
      noteMexico: 'In Mexico, a hangover is universally called "la cruda".',
    }),
    makeEntry('party', 'fiesta', 'n.', 'A2', {
      variants: { neutral: 'fiesta', spain: 'fiesta', mexico: 'pachanga', argentina: 'joda' },
      isColloquial: true,
      noteMexico: '"Pachanga" or "peda" is colloquial Mexican for a lively party.',
      noteArgentina: '"Salir de joda" means to go out partying in Argentina.',
    }),
    makeEntry('house', 'casa', 'n.', 'A2'),
    makeEntry('book', 'libro', 'n.', 'A2'),
    makeEntry('water', 'agua', 'n.', 'A2'),
    makeEntry('coffee', 'café', 'n.', 'A2'),
    makeEntry('morning', 'mañana', 'n.', 'A2'),
    makeEntry('night', 'noche', 'n.', 'A2'),
    makeEntry('city', 'ciudad', 'n.', 'A2'),
    makeEntry('street', 'calle', 'n.', 'A2'),
    makeEntry('weather', 'clima', 'n.', 'A2', {
      variants: { neutral: 'clima', spain: 'tiempo', mexico: 'clima', argentina: 'clima' },
      noteSpain: 'In Spain, daily weather is usually "el tiempo".',
    }),
    makeEntry('window', 'ventana', 'n.', 'A2'),
    makeEntry('door', 'puerta', 'n.', 'A2'),
    makeEntry('table', 'mesa', 'n.', 'A2'),
    makeEntry('chair', 'silla', 'n.', 'A2'),
    makeEntry('kitchen', 'cocina', 'n.', 'A2'),
    makeEntry('market', 'mercado', 'n.', 'A2'),
    makeEntry('bridge', 'puente', 'n.', 'B1'),
    makeEntry('neighborhood', 'barrio', 'n.', 'B1', {
      variants: { neutral: 'barrio', spain: 'barrio', mexico: 'colonia', argentina: 'barrio' },
      noteMexico: 'In Mexico, urban neighborhoods are officially called "colonias".',
    }),
    makeEntry('shadow', 'sombra', 'n.', 'B1', {
      note: 'Also means shade—e.g., "a la sombra" (in the shade).',
    }),
    makeEntry('whisper', 'susurro', 'n.', 'B2'),
    makeEntry('challenge', 'desafío', 'n.', 'B1', {
      variants: { neutral: 'desafío', spain: 'reto', mexico: 'reto', argentina: 'desafío' },
    }),
    makeEntry('habit', 'costumbre', 'n.', 'B1'),
    makeEntry('schedule', 'horario', 'n.', 'B1'),
    makeEntry('meeting', 'reunión', 'n.', 'B1'),
    makeEntry('budget', 'presupuesto', 'n.', 'B2'),
    makeEntry('deadline', 'plazo', 'n.', 'B2'),
    makeEntry('outcome', 'resultado', 'n.', 'B2'),
    makeEntry('pattern', 'patrón', 'n.', 'B2'),
    makeEntry('nuance', 'matiz', 'n.', 'C1'),
    makeEntry('threshold', 'umbral', 'n.', 'C1'),
    makeEntry('breakthrough', 'avance', 'n.', 'C1'),
    makeEntry('predicament', 'aprieto', 'n.', 'C1'),
    makeEntry('resilience', 'resiliencia', 'n.', 'C1'),
    makeEntry('footprint', 'huella', 'n.', 'B2'),

    // --- High-Frequency Real-Article Nouns (A2-B2) ---
    makeEntry('world', 'mundo', 'n.', 'A2'),
    makeEntry('people', 'gente', 'n.', 'A2'),
    makeEntry('time', 'tiempo', 'n.', 'A2'),
    makeEntry('year', 'año', 'n.', 'A2'),
    makeEntry('day', 'día', 'n.', 'A2'),
    makeEntry('week', 'semana', 'n.', 'A2'),
    makeEntry('month', 'mes', 'n.', 'A2'),
    makeEntry('life', 'vida', 'n.', 'A2'),
    makeEntry('work', 'trabajo', 'n.', 'A2'),
    makeEntry('home', 'hogar', 'n.', 'A2'),
    makeEntry('family', 'familia', 'n.', 'A2'),
    makeEntry('school', 'escuela', 'n.', 'A2'),
    makeEntry('food', 'comida', 'n.', 'A2'),
    makeEntry('music', 'música', 'n.', 'A2'),
    makeEntry('country', 'país', 'n.', 'A2'),
    makeEntry('place', 'lugar', 'n.', 'A2'),
    makeEntry('story', 'historia', 'n.', 'A2'),
    makeEntry('question', 'pregunta', 'n.', 'A2'),
    makeEntry('answer', 'respuesta', 'n.', 'A2'),
    makeEntry('problem', 'problema', 'n.', 'A2'),
    makeEntry('idea', 'idea', 'n.', 'A2'),
    makeEntry('hand', 'mano', 'n.', 'A2'),
    makeEntry('head', 'cabeza', 'n.', 'A2'),
    makeEntry('heart', 'corazón', 'n.', 'A2'),
    makeEntry('body', 'cuerpo', 'n.', 'A2'),
    makeEntry('light', 'luz', 'n.', 'A2'),
    makeEntry('rain', 'lluvia', 'n.', 'A2'),
    makeEntry('sun', 'sol', 'n.', 'A2'),
    makeEntry('river', 'río', 'n.', 'A2'),
    makeEntry('mountain', 'montaña', 'n.', 'A2'),
    makeEntry('ocean', 'océano', 'n.', 'A2'),
    makeEntry('forest', 'bosque', 'n.', 'B1'),
    makeEntry('nature', 'naturaleza', 'n.', 'B1'),
    makeEntry('earth', 'tierra', 'n.', 'A2'),
    makeEntry('tree', 'árbol', 'n.', 'A2'),
    makeEntry('plant', 'planta', 'n.', 'A2'),
    makeEntry('seed', 'semilla', 'n.', 'B1'),
    makeEntry('cup', 'taza', 'n.', 'A2'),
    makeEntry('drink', 'bebida', 'n.', 'A2'),
    makeEntry('taste', 'sabor', 'n.', 'B1'),
    makeEntry('energy', 'energía', 'n.', 'B1'),
    makeEntry('health', 'salud', 'n.', 'A2'),
    makeEntry('history', 'historia', 'n.', 'A2'),
    makeEntry('future', 'futuro', 'n.', 'A2'),
    makeEntry('power', 'poder', 'n.', 'B1'),
    makeEntry('change', 'cambio', 'n.', 'B1'),
    makeEntry('company', 'empresa', 'n.', 'B1'),
    makeEntry('government', 'gobierno', 'n.', 'B1'),
    makeEntry('system', 'sistema', 'n.', 'B1'),
    makeEntry('group', 'grupo', 'n.', 'A2'),
    makeEntry('number', 'número', 'n.', 'A2'),
    makeEntry('team', 'equipo', 'n.', 'A2'),
    makeEntry('leader', 'líder', 'n.', 'B1'),
    makeEntry('plan', 'plan', 'n.', 'A2'),
    makeEntry('goal', 'meta', 'n.', 'B1'),
    makeEntry('price', 'precio', 'n.', 'A2'),
    makeEntry('value', 'valor', 'n.', 'B1'),
    makeEntry('cost', 'costo', 'n.', 'B1', {
      variants: { neutral: 'costo', spain: 'coste', mexico: 'costo', argentina: 'costo' },
      noteSpain: 'In Spain, "coste" is preferred over "costo".',
    }),
    makeEntry('risk', 'riesgo', 'n.', 'B1'),
    makeEntry('reason', 'razón', 'n.', 'B1'),
    makeEntry('result', 'resultado', 'n.', 'B1'),
    makeEntry('effect', 'efecto', 'n.', 'B1'),
    makeEntry('truth', 'verdad', 'n.', 'A2'),
    makeEntry('hope', 'esperanza', 'n.', 'B1'),
    makeEntry('fear', 'miedo', 'n.', 'A2'),
    makeEntry('love', 'amor', 'n.', 'A2'),
    makeEntry('peace', 'paz', 'n.', 'A2'),
    makeEntry('dream', 'sueño', 'n.', 'A2'),
    makeEntry('voice', 'voz', 'n.', 'A2'),
    makeEntry('sound', 'sonido', 'n.', 'A2'),
    makeEntry('mind', 'mente', 'n.', 'B1'),
    makeEntry('law', 'ley', 'n.', 'B1'),
    makeEntry('science', 'ciencia', 'n.', 'B1'),
    makeEntry('art', 'arte', 'n.', 'A2'),
    makeEntry('trade', 'comercio', 'n.', 'B2'),
    makeEntry('growth', 'crecimiento', 'n.', 'B2'),
    makeEntry('source', 'fuente', 'n.', 'B1'),
    makeEntry('season', 'temporada', 'n.', 'B1'),
    makeEntry('region', 'región', 'n.', 'A2'),
    makeEntry('culture', 'cultura', 'n.', 'A2'),
    makeEntry('language', 'idioma', 'n.', 'A2'),
    makeEntry('word', 'palabra', 'n.', 'A2'),
    makeEntry('news', 'noticias', 'n.', 'A2'),
    makeEntry('letter', 'carta', 'n.', 'A2'),
    makeEntry('project', 'proyecto', 'n.', 'B1'),
    makeEntry('decision', 'decisión', 'n.', 'B1'),
    makeEntry('research', 'investigación', 'n.', 'B1'),
    makeEntry('example', 'ejemplo', 'n.', 'A2'),

    // --- High-Frequency Real-Article Verbs (A2-B2) ---
    makeEntry('know', 'saber', 'v.', 'A2'),
    makeEntry('think', 'pensar', 'v.', 'A2'),
    makeEntry('make', 'hacer', 'v.', 'A2'),
    makeEntry('find', 'encontrar', 'v.', 'A2'),
    makeEntry('give', 'dar', 'v.', 'A2'),
    makeEntry('help', 'ayudar', 'v.', 'A2'),
    makeEntry('learn', 'aprender', 'v.', 'A2'),
    makeEntry('live', 'vivir', 'v.', 'A2'),
    makeEntry('read', 'leer', 'v.', 'A2'),
    makeEntry('write', 'escribir', 'v.', 'A2'),
    makeEntry('speak', 'hablar', 'v.', 'A2'),
    makeEntry('listen', 'escuchar', 'v.', 'A2'),
    makeEntry('watch', 'mirar', 'v.', 'A2'),
    makeEntry('walk', 'caminar', 'v.', 'A2'),
    makeEntry('run', 'correr', 'v.', 'A2'),
    makeEntry('wait', 'esperar', 'v.', 'A2'),
    makeEntry('open', 'abrir', 'v.', 'A2'),
    makeEntry('close', 'cerrar', 'v.', 'A2'),
    makeEntry('start', 'empezar', 'v.', 'A2'),
    makeEntry('begin', 'comenzar', 'v.', 'B1'),
    makeEntry('continue', 'continuar', 'v.', 'B1'),
    makeEntry('create', 'crear', 'v.', 'A2'),
    makeEntry('develop', 'desarrollar', 'v.', 'B1'),
    makeEntry('grow', 'crecer', 'v.', 'A2'),
    makeEntry('keep', 'mantener', 'v.', 'B1'),
    makeEntry('leave', 'dejar', 'v.', 'A2'),
    makeEntry('move', 'mover', 'v.', 'A2'),
    makeEntry('need', 'necesitar', 'v.', 'A2'),
    makeEntry('offer', 'ofrecer', 'v.', 'B1'),
    makeEntry('play', 'jugar', 'v.', 'A2'),
    makeEntry('provide', 'brindar', 'v.', 'B2'),
    makeEntry('show', 'mostrar', 'v.', 'A2'),
    makeEntry('spend', 'gastar', 'v.', 'B1'),
    makeEntry('stay', 'quedarse', 'v.', 'A2'),
    makeEntry('study', 'estudiar', 'v.', 'A2'),
    makeEntry('travel', 'viajar', 'v.', 'A2'),
    makeEntry('try', 'intentar', 'v.', 'A2'),
    makeEntry('want', 'querer', 'v.', 'A2'),
    makeEntry('win', 'ganar', 'v.', 'A2'),
    makeEntry('drink', 'beber', 'v.', 'A2'),
    makeEntry('eat', 'comer', 'v.', 'A2'),
    makeEntry('sleep', 'dormir', 'v.', 'A2'),
    makeEntry('feel', 'sentir', 'v.', 'A2'),
    makeEntry('believe', 'creer', 'v.', 'A2'),
    makeEntry('explain', 'explicar', 'v.', 'A2'),

    // --- High-Frequency Real-Article Adjectives (A2-B2) ---
    makeEntry('new', 'nuevo', 'adj.', 'A2'),
    makeEntry('good', 'bueno', 'adj.', 'A2'),
    makeEntry('great', 'gran', 'adj.', 'A2'),
    makeEntry('small', 'pequeño', 'adj.', 'A2'),
    makeEntry('large', 'grande', 'adj.', 'A2'),
    makeEntry('long', 'largo', 'adj.', 'A2'),
    makeEntry('short', 'corto', 'adj.', 'A2'),
    makeEntry('old', 'viejo', 'adj.', 'A2'),
    makeEntry('young', 'joven', 'adj.', 'A2'),
    makeEntry('early', 'temprano', 'adj.', 'A2'),
    makeEntry('late', 'tarde', 'adj.', 'A2'),
    makeEntry('fast', 'rápido', 'adj.', 'A2'),
    makeEntry('slow', 'lento', 'adj.', 'A2'),
    makeEntry('strong', 'fuerte', 'adj.', 'A2'),
    makeEntry('weak', 'débil', 'adj.', 'B1'),
    makeEntry('clear', 'claro', 'adj.', 'A2'),
    makeEntry('dark', 'oscuro', 'adj.', 'A2'),
    makeEntry('deep', 'profundo', 'adj.', 'B1'),
    makeEntry('high', 'alto', 'adj.', 'A2'),
    makeEntry('low', 'bajo', 'adj.', 'A2'),
    makeEntry('true', 'verdadero', 'adj.', 'B1'),
    makeEntry('free', 'libre', 'adj.', 'A2'),
    makeEntry('full', 'lleno', 'adj.', 'A2'),
    makeEntry('empty', 'vacío', 'adj.', 'A2'),
    makeEntry('simple', 'sencillo', 'adj.', 'B1'),
    makeEntry('important', 'importante', 'adj.', 'A2'),
    makeEntry('different', 'diferente', 'adj.', 'A2'),
    makeEntry('possible', 'posible', 'adj.', 'A2'),
    makeEntry('modern', 'moderno', 'adj.', 'A2'),
    makeEntry('natural', 'natural', 'adj.', 'A2'),
    makeEntry('local', 'local', 'adj.', 'A2'),
    makeEntry('global', 'global', 'adj.', 'B1'),
    makeEntry('public', 'público', 'adj.', 'A2'),
    makeEntry('human', 'humano', 'adj.', 'A2'),
    makeEntry('common', 'común', 'adj.', 'B1'),
    makeEntry('special', 'especial', 'adj.', 'A2'),
    makeEntry('happy', 'feliz', 'adj.', 'A2'),
    makeEntry('tired', 'cansado', 'adj.', 'A2'),
    makeEntry('cold', 'frío', 'adj.', 'A2'),
    makeEntry('hot', 'caliente', 'adj.', 'A2'),
    makeEntry('warm', 'cálido', 'adj.', 'B1'),
    makeEntry('fresh', 'fresco', 'adj.', 'A2'),
    makeEntry('clean', 'limpio', 'adj.', 'A2'),
    makeEntry('safe', 'seguro', 'adj.', 'A2'),
    makeEntry('rich', 'rico', 'adj.', 'A2'),
    makeEntry('sweet', 'dulce', 'adj.', 'A2'),
    makeEntry('bitter', 'amargo', 'adj.', 'B1'),
    makeEntry('heavy', 'pesado', 'adj.', 'B1'),
    makeEntry('wide', 'amplio', 'adj.', 'B1'),
    makeEntry('soft', 'suave', 'adj.', 'B1'),

    // --- High-Frequency Verbs (A2-C1) ---
    makeEntry('drive', 'conducir', 'v.', 'A2', {
      variants: { neutral: 'manejar', spain: 'conducir', mexico: 'manejar', argentina: 'manejar' },
      noteSpain: 'In Spain, "conducir" is standard; "manejar" is standard across Latin America.',
    }),
    makeEntry('take', 'tomar', 'v.', 'A2', {
      variants: { neutral: 'tomar', spain: 'coger', mexico: 'agarrar', argentina: 'agarrar' },
      noteSpain: '"Coger" is completely neutral in Spain (e.g., coger el metro), but taboo in Mexico and Argentina!',
      noteMexico: 'Use "tomar" or "agarrar" in Mexico; avoid "coger".',
      noteArgentina: 'Use "tomar" or "agarrar" in Argentina; avoid "coger".',
    }),
    makeEntry('hurry', 'apurar', 'v.', 'B1', {
      variants: { neutral: 'apresurarse', spain: 'darse prisa', mexico: 'apurarse', argentina: 'apurarse' },
      noteSpain: '"¡Date prisa!" is standard in Spain.',
      noteMexico: '"¡Apúrate!" is everyday Mexican Spanish.',
      noteArgentina: '"¡Apurate!" (voseo) is everyday Argentine Spanish.',
    }),
    makeEntry('understand', 'entender', 'v.', 'A2', {
      variants: { neutral: 'entender', spain: 'entender', mexico: 'captar', argentina: 'entender' },
    }),
    makeEntry('remember', 'recordar', 'v.', 'A2'),
    makeEntry('forget', 'olvidar', 'v.', 'A2'),
    makeEntry('improve', 'mejorar', 'v.', 'B1'),
    makeEntry('achieve', 'lograr', 'v.', 'B1'),
    makeEntry('avoid', 'evitar', 'v.', 'B1'),
    makeEntry('suggest', 'sugerir', 'v.', 'B1'),
    makeEntry('notice', 'notar', 'v.', 'B1', {
      variants: { neutral: 'notar', spain: 'fijarse', mexico: 'fijarse', argentina: 'notar' },
    }),
    makeEntry('solve', 'resolver', 'v.', 'B1'),
    makeEntry('share', 'compartir', 'v.', 'A2'),
    makeEntry('build', 'construir', 'v.', 'B1'),
    makeEntry('choose', 'elegir', 'v.', 'A2'),
    makeEntry('discover', 'descubrir', 'v.', 'B1'),
    makeEntry('overcome', 'superar', 'v.', 'B2'),
    makeEntry('thrive', 'prosperar', 'v.', 'C1'),
    makeEntry('unravel', 'desentrañar', 'v.', 'C1'),
    makeEntry('postpone', 'posponer', 'v.', 'B2', {
      variants: { neutral: 'posponer', spain: 'aplazar', mexico: 'posponer', argentina: 'postergar' },
    }),
    makeEntry('wander', 'deambular', 'v.', 'C1'),
    makeEntry('whisper', 'susurrar', 'v.', 'B2'),
    makeEntry('adapt', 'adaptarse', 'v.', 'B1'),
    makeEntry('hesitate', 'dudar', 'v.', 'B2'),
    makeEntry('summarize', 'resumir', 'v.', 'B2'),
    makeEntry('highlight', 'destacar', 'v.', 'B2'),
    makeEntry('embrace', 'abrazar', 'v.', 'B2'),
    makeEntry('trigger', 'desencadenar', 'v.', 'C1'),

    // --- High-Frequency Adjectives (A2-C1) ---
    makeEntry('cool', 'genial', 'adj.', 'A2', {
      variants: { neutral: 'genial', spain: 'guay', mexico: 'chido', argentina: 'copado' },
      isColloquial: true,
      noteSpain: '"Guay" (or "mola") is classic colloquial Spanish in Spain.',
      noteMexico: '"Chido" or "padre" is iconic Mexican slang for cool.',
      noteArgentina: '"Copado" or "bárbaro" is everyday Argentine for cool.',
    }),
    makeEntry('angry', 'enojado', 'adj.', 'A2', {
      variants: { neutral: 'enojado', spain: 'enfadado', mexico: 'enojado', argentina: 'enojado' },
      noteSpain: 'In Spain, "enfadado" is standard ("enojado" sounds formal or Latin American).',
    }),
    makeEntry('cute', 'lindo', 'adj.', 'A2', {
      variants: { neutral: 'lindo', spain: 'mono', mexico: 'lindo', argentina: 'lindo' },
      noteSpain: 'In Spain, "mono/mona" is very common for cute.',
    }),
    makeEntry('lazy', 'perezoso', 'adj.', 'B1', {
      variants: { neutral: 'perezoso', spain: 'vago', mexico: 'flojo', argentina: 'fiaca' },
      isColloquial: true,
      noteMexico: '"Flojo" (and "qué flojera") is standard in Mexico.',
      noteArgentina: '"Tener fiaca" means feeling lazy in Argentina.',
    }),
    makeEntry('embarrassed', 'avergonzado', 'adj.', 'B1', {
      variants: { neutral: 'avergonzado', spain: 'cortado', mexico: 'apenado', argentina: 'avergonzado' },
      noteMexico: 'In Mexico, "apenado" or "qué pena" usually means embarrassed, not sad.',
    }),
    makeEntry('quiet', 'silencioso', 'adj.', 'A2'),
    makeEntry('bright', 'brillante', 'adj.', 'B1'),
    makeEntry('subtle', 'sutil', 'adj.', 'B2'),
    makeEntry('steady', 'constante', 'adj.', 'B2'),
    makeEntry('reliable', 'confiable', 'adj.', 'B2', {
      variants: { neutral: 'confiable', spain: 'fiable', mexico: 'confiable', argentina: 'confiable' },
      noteSpain: 'In Spain, "fiable" is preferred over "confiable".',
    }),
    makeEntry('seamless', 'fluido', 'adj.', 'C1'),
    makeEntry('overwhelming', 'abrumador', 'adj.', 'C1'),
    makeEntry('curious', 'curioso', 'adj.', 'A2'),
    makeEntry('patient', 'paciente', 'adj.', 'B1'),
    makeEntry('stubborn', 'terco', 'adj.', 'B2', {
      variants: { neutral: 'terco', spain: 'cabezota', mexico: 'necio', argentina: 'cabeza dura' },
    }),
    makeEntry('thoughtful', 'considerado', 'adj.', 'B2'),
    makeEntry('scarce', 'escaso', 'adj.', 'C1'),
    makeEntry('vivid', 'vívido', 'adj.', 'C1'),
    makeEntry('everyday', 'cotidiano', 'adj.', 'B2'),
    makeEntry('fleeting', 'efímero', 'adj.', 'C1'),

    // --- Common Everyday Idioms & Colloquial Phrases (B1-C1) ---
    makeEntry('hit the nail on the head', 'dar en el clavo', 'idiom', 'B2', {
      variants: {
        neutral: 'dar en el clavo',
        spain: 'dar en el clavo',
        mexico: 'darle al clavo',
        argentina: 'pegar en el clavo',
      },
      isColloquial: true,
      literalMeaning: 'to hit the nail',
      idiomaticMeaning: 'to get something exactly right or identify the exact cause of a problem',
      note: 'Widely understood across the Spanish-speaking world.',
      noteSpain: 'In Spain, "dar en el clavo" or "dar en la diana" is used in everyday conversation.',
      noteMexico: 'In Mexico, you will often hear "darle al clavo" or "atinarle".',
      noteArgentina: 'In Argentina, both "dar en el clavo" and "pegarla" are common.',
    }),
    makeEntry('piece of cake', 'pan comido', 'idiom', 'B1', {
      variants: {
        neutral: 'pan comido',
        spain: 'pan comido',
        mexico: 'papita',
        argentina: 'una pavada',
      },
      isColloquial: true,
      literalMeaning: 'eaten bread',
      idiomaticMeaning: 'something extremely easy to do',
      noteSpain: '"Estar chupado" is also very common in Spain.',
      noteMexico: 'In Mexico, "está papita" or "pan comido" is everyday speech.',
      noteArgentina: 'In Argentina, "es una pavada" or "es una papa" means super easy.',
    }),
    makeEntry('cost an arm and a leg', 'costar un ojo de la cara', 'idiom', 'B2', {
      variants: {
        neutral: 'costar un ojo de la cara',
        spain: 'costar un riñón',
        mexico: 'salir en un ojo de la cara',
        argentina: 'salir un huevo',
      },
      isColloquial: true,
      literalMeaning: 'to cost an eye from the face',
      idiomaticMeaning: 'to be extraordinarily expensive',
      noteSpain: '"Costar un riñón" (a kidney) is equally popular in Spain.',
      noteArgentina: 'Colloquially "salir un ojo de la cara" or "salir carísimo".',
    }),
    makeEntry('beat around the bush', 'andarse por las ramas', 'idiom', 'B2', {
      variants: {
        neutral: 'andarse por las ramas',
        spain: 'irse por las ramas',
        mexico: 'darle vueltas al asunto',
        argentina: 'dar vueltas',
      },
      isColloquial: true,
      literalMeaning: 'to walk through the branches',
      idiomaticMeaning: 'to avoid getting directly to the main point',
    }),
    makeEntry('pull someone\'s leg', 'tomar el pelo', 'idiom', 'B2', {
      variants: {
        neutral: 'tomar el pelo',
        spain: 'tomar el pelo',
        mexico: 'cotorrear',
        argentina: 'cargar',
      },
      isColloquial: true,
      literalMeaning: 'to take the hair',
      idiomaticMeaning: 'to tease or joke with someone playfully',
      noteArgentina: 'In Argentina, "me estás cargando" means "are you kidding me?".',
    }),
    makeEntry('break the ice', 'romper el hielo', 'idiom', 'B1', {
      isColloquial: true,
      literalMeaning: 'to break the ice',
      idiomaticMeaning: 'to ease tension and start a friendly conversation',
    }),
    makeEntry('in the blink of an eye', 'en un abrir y cerrar de ojos', 'idiom', 'B2', {
      isColloquial: true,
      literalMeaning: 'in an opening and closing of eyes',
      idiomaticMeaning: 'instantly; very quickly',
    }),
    makeEntry('speak of the devil', 'hablando del rey de Roma', 'idiom', 'B2', {
      isColloquial: true,
      literalMeaning: 'speaking of the king of Rome',
      idiomaticMeaning: 'said when the person you were just talking about walks in',
    }),
    makeEntry('never mind', 'no importa', 'idiom', 'A2', {
      variants: {
        neutral: 'no importa',
        spain: 'da igual',
        mexico: 'no pasa nada',
        argentina: 'no pasa nada',
      },
      isColloquial: true,
      literalMeaning: 'nothing happens / it gives equal',
      idiomaticMeaning: 'no worries; it does not matter',
    }),
    makeEntry('no way', 'de ninguna manera', 'idiom', 'B1', {
      variants: {
        neutral: 'ni hablar',
        spain: 'ni de broma',
        mexico: 'ni modo',
        argentina: 'ni loco',
      },
      isColloquial: true,
      literalMeaning: 'not even as a joke',
      idiomaticMeaning: 'absolutely not; no chance',
    }),
    makeEntry('take it easy', 'tomarlo con calma', 'idiom', 'B1', {
      variants: {
        neutral: 'tomarlo con calma',
        spain: 'tómatelo con calma',
        mexico: 'tranqui',
        argentina: 'tranqui',
      },
      isColloquial: true,
      literalMeaning: 'to take it with calm',
      idiomaticMeaning: 'relax; do not stress about it',
    }),
    makeEntry('get along', 'llevarse bien', 'idiom', 'B1', {
      isColloquial: false,
      literalMeaning: 'to carry oneself well',
      idiomaticMeaning: 'to have a good relationship with someone',
    }),
    makeEntry('by chance', 'por casualidad', 'idiom', 'B1', {
      isColloquial: false,
      literalMeaning: 'by coincidence',
      idiomaticMeaning: 'accidentally or unexpectedly',
    }),
    makeEntry('at the last minute', 'a última hora', 'idiom', 'B1', {
      variants: {
        neutral: 'a última hora',
        spain: 'a última hora',
        mexico: 'a la mera hora',
        argentina: 'sobre la hora',
      },
      isColloquial: true,
      literalMeaning: 'at the final hour',
      idiomaticMeaning: 'just before a deadline or event',
      noteMexico: '"A la mera hora" is classic Mexican Spanish for at the last moment.',
    }),
    makeEntry('make ends meet', 'llegar a fin de mes', 'idiom', 'B2', {
      isColloquial: true,
      literalMeaning: 'to arrive at the end of the month',
      idiomaticMeaning: 'to have enough money to cover living expenses',
    }),
    makeEntry('out of the blue', 'de la nada', 'idiom', 'B2', {
      isColloquial: true,
      literalMeaning: 'out of nothing',
      idiomaticMeaning: 'completely unexpectedly without warning',
    }),
    makeEntry('have a good time', 'pasarlo bien', 'idiom', 'A2', {
      variants: {
        neutral: 'pasarlo bien',
        spain: 'pasarlo genial',
        mexico: 'pasarla padre',
        argentina: 'pasarla bárbaro',
      },
      isColloquial: true,
      literalMeaning: 'to pass it well',
      idiomaticMeaning: 'to enjoy oneself',
    }),
    makeEntry('what a shame', 'qué lástima', 'idiom', 'B1', {
      variants: {
        neutral: 'qué lástima',
        spain: 'qué pena',
        mexico: 'qué mala onda',
        argentina: 'qué bajón',
      },
      isColloquial: true,
      literalMeaning: 'what a pity / what a drop',
      idiomaticMeaning: 'that is unfortunate; what a bummer',
      noteArgentina: '"Qué bajón" is everyday Argentine for "what a bummer".',
    }),
    makeEntry('pay attention', 'prestar atención', 'idiom', 'A2', {
      variants: {
        neutral: 'prestar atención',
        spain: 'hacer caso',
        mexico: 'poner atención',
        argentina: 'prestar atención',
      },
      isColloquial: false,
      literalMeaning: 'to lend attention',
      idiomaticMeaning: 'to focus or listen carefully',
    }),
    makeEntry('hang out', 'pasar el rato', 'idiom', 'B1', {
      variants: {
        neutral: 'pasar el rato',
        spain: 'quedar',
        mexico: 'cotorrear',
        argentina: 'juntarse',
      },
      isColloquial: true,
      literalMeaning: 'to pass the while',
      idiomaticMeaning: 'to spend relaxed time together',
      noteSpain: 'In Spain, "quedar con amigos" is the go-to verb for meeting up.',
      noteArgentina: 'In Argentina, "juntarse" is the everyday verb for hanging out.',
    }),

    // --- High-Frequency Phrases & Collocations (A2-B2) ---
    makeEntry('for example', 'por ejemplo', 'phrase', 'A2'),
    makeEntry('for instance', 'por ejemplo', 'phrase', 'B1'),
    makeEntry('in fact', 'de hecho', 'phrase', 'A2'),
    makeEntry('at least', 'al menos', 'phrase', 'A2'),
    makeEntry('of course', 'por supuesto', 'phrase', 'A2'),
    makeEntry('in addition', 'además', 'phrase', 'B1'),
    makeEntry('as well as', 'así como', 'phrase', 'B1'),
    makeEntry('on the other hand', 'por otro lado', 'phrase', 'B1'),
    makeEntry('in general', 'en general', 'phrase', 'A2'),
    makeEntry('at the same time', 'al mismo tiempo', 'phrase', 'A2'),
    makeEntry('in order to', 'para', 'phrase', 'B1'),
    makeEntry('right now', 'ahora mismo', 'phrase', 'A2'),
    makeEntry('so far', 'hasta ahora', 'phrase', 'B1'),
    makeEntry('each other', 'el uno al otro', 'phrase', 'B1'),
    makeEntry('more than', 'más de', 'phrase', 'A2'),
    makeEntry('less than', 'menos de', 'phrase', 'A2'),
    makeEntry('in the end', 'al final', 'phrase', 'A2'),
    makeEntry('at first', 'al principio', 'phrase', 'A2'),
    makeEntry('from time to time', 'de vez en cuando', 'phrase', 'B1'),
    makeEntry('every day', 'todos los días', 'phrase', 'A2'),
    makeEntry('last year', 'el año pasado', 'phrase', 'A2'),
    makeEntry('next week', 'la próxima semana', 'phrase', 'A2'),
    makeEntry('for a long time', 'durante mucho tiempo', 'phrase', 'A2'),
    makeEntry('a lot of', 'mucho', 'phrase', 'A2'),
    makeEntry('no longer', 'ya no', 'phrase', 'B1'),
    makeEntry('even though', 'aunque', 'phrase', 'B1'),
    makeEntry('as soon as', 'tan pronto como', 'phrase', 'B1'),
    makeEntry('because of', 'debido a', 'phrase', 'A2'),
    makeEntry('instead of', 'en lugar de', 'phrase', 'B1'),
    makeEntry('according to', 'según', 'phrase', 'B1'),
    makeEntry('such as', 'como', 'phrase', 'A2'),
    makeEntry('rather than', 'en vez de', 'phrase', 'B1'),
    makeEntry('make sure', 'asegurarse', 'phrase', 'B1'),
    makeEntry('find out', 'descubrir', 'phrase', 'A2'),
    makeEntry('figure out', 'averiguar', 'phrase', 'B1'),
    makeEntry('give up', 'rendirse', 'phrase', 'B1'),
    makeEntry('look for', 'buscar', 'phrase', 'A2'),
    makeEntry('take care', 'cuidarse', 'phrase', 'A2'),
    makeEntry('turn into', 'convertirse en', 'phrase', 'B1'),
    makeEntry('end up', 'terminar', 'phrase', 'B1'),
    makeEntry('carry out', 'llevar a cabo', 'phrase', 'B2'),
    makeEntry('point out', 'señalar', 'phrase', 'B1'),
    makeEntry('deal with', 'lidiar con', 'phrase', 'B1'),
    makeEntry('come back', 'volver', 'phrase', 'A2'),
    makeEntry('grow up', 'crecer', 'phrase', 'A2'),
    makeEntry('keep in mind', 'tener en cuenta', 'phrase', 'B1'),
    makeEntry('take place', 'tener lugar', 'phrase', 'B1'),
    makeEntry('in particular', 'en particular', 'phrase', 'B1'),
    makeEntry('above all', 'sobre todo', 'phrase', 'B1'),
    makeEntry('in spite of', 'a pesar de', 'phrase', 'B1'),
    makeEntry('as a result', 'como resultado', 'phrase', 'B1'),
    makeEntry('in other words', 'en otras palabras', 'phrase', 'B1'),
    makeEntry('by the way', 'por cierto', 'phrase', 'A2'),
    makeEntry('in the middle of', 'en medio de', 'phrase', 'A2'),
    makeEntry('all over the world', 'en todo el mundo', 'phrase', 'A2'),
    makeEntry('once again', 'una vez más', 'phrase', 'A2'),
    makeEntry('little by little', 'poco a poco', 'phrase', 'A2'),
    makeEntry('face to face', 'cara a cara', 'phrase', 'A2'),
    makeEntry('day by day', 'día a día', 'phrase', 'A2'),
    makeEntry('sooner or later', 'tarde o temprano', 'phrase', 'B1'),

    // --- High-Frequency Adverbs, Connectors & Everyday Words (A2-B2) ---
    makeEntry('always', 'siempre', 'adv.', 'A2'),
    makeEntry('never', 'nunca', 'adv.', 'A2'),
    makeEntry('often', 'a menudo', 'adv.', 'A2'),
    makeEntry('sometimes', 'a veces', 'adv.', 'A2'),
    makeEntry('usually', 'normalmente', 'adv.', 'A2'),
    makeEntry('already', 'ya', 'adv.', 'A2'),
    makeEntry('still', 'todavía', 'adv.', 'A2'),
    makeEntry('almost', 'casi', 'adv.', 'A2'),
    makeEntry('enough', 'suficiente', 'adv.', 'A2'),
    makeEntry('together', 'juntos', 'adv.', 'A2'),
    makeEntry('perhaps', 'quizás', 'adv.', 'B1'),
    makeEntry('finally', 'finalmente', 'adv.', 'A2'),
    makeEntry('suddenly', 'de repente', 'adv.', 'B1'),
    makeEntry('especially', 'especialmente', 'adv.', 'A2'),
    makeEntry('actually', 'en realidad', 'adv.', 'B1'),
    makeEntry('recently', 'recientemente', 'adv.', 'B1'),
    makeEntry('probably', 'probablemente', 'adv.', 'A2'),
    makeEntry('quickly', 'rápidamente', 'adv.', 'A2'),
    makeEntry('slowly', 'lentamente', 'adv.', 'A2'),
    makeEntry('clearly', 'claramente', 'adv.', 'A2'),
    makeEntry('simply', 'simplemente', 'adv.', 'A2'),
    makeEntry('nearly', 'casi', 'adv.', 'B1'),
    makeEntry('however', 'sin embargo', 'adv.', 'B1'),
    makeEntry('therefore', 'por lo tanto', 'adv.', 'B1'),
    makeEntry('although', 'aunque', 'conj.', 'B1'),
    makeEntry('meanwhile', 'mientras tanto', 'adv.', 'B1'),
    makeEntry('otherwise', 'de lo contrario', 'adv.', 'B2'),
    makeEntry('during', 'durante', 'prep.', 'A2'),
    makeEntry('between', 'entre', 'prep.', 'A2'),
    makeEntry('through', 'a través de', 'prep.', 'A2'),
    makeEntry('without', 'sin', 'prep.', 'A2'),
    makeEntry('against', 'contra', 'prep.', 'A2'),
    makeEntry('within', 'dentro de', 'prep.', 'B1'),
    makeEntry('behind', 'detrás de', 'prep.', 'A2'),
    makeEntry('beyond', 'más allá de', 'prep.', 'B1'),
    makeEntry('among', 'entre', 'prep.', 'B1'),
    makeEntry('today', 'hoy', 'adv.', 'A2'),
    makeEntry('tomorrow', 'mañana', 'adv.', 'A2'),
    makeEntry('yesterday', 'ayer', 'adv.', 'A2'),
    makeEntry('tonight', 'esta noche', 'adv.', 'A2'),
    makeEntry('everywhere', 'en todas partes', 'adv.', 'A2'),
    makeEntry('everyone', 'todos', 'pron.', 'A2'),
    makeEntry('someone', 'alguien', 'pron.', 'A2'),
    makeEntry('nobody', 'nadie', 'pron.', 'A2'),
    makeEntry('everything', 'todo', 'pron.', 'A2'),
    makeEntry('nothing', 'nada', 'pron.', 'A2'),
    makeEntry('something', 'algo', 'pron.', 'A2'),
    makeEntry('century', 'siglo', 'n.', 'B1'),
    makeEntry('decade', 'década', 'n.', 'B1'),
    makeEntry('hour', 'hora', 'n.', 'A2'),
    makeEntry('minute', 'minuto', 'n.', 'A2'),
    makeEntry('moment', 'momento', 'n.', 'A2'),
    makeEntry('afternoon', 'tarde', 'n.', 'A2'),
    makeEntry('evening', 'noche', 'n.', 'A2'),
    makeEntry('spring', 'primavera', 'n.', 'A2'),
    makeEntry('summer', 'verano', 'n.', 'A2'),
    makeEntry('autumn', 'otoño', 'n.', 'A2'),
    makeEntry('winter', 'invierno', 'n.', 'A2'),
    makeEntry('north', 'norte', 'n.', 'A2'),
    makeEntry('south', 'sur', 'n.', 'A2'),
    makeEntry('east', 'este', 'n.', 'A2'),
    makeEntry('west', 'oeste', 'n.', 'A2'),
    makeEntry('island', 'isla', 'n.', 'A2'),
    makeEntry('coast', 'costa', 'n.', 'A2'),
    makeEntry('valley', 'valle', 'n.', 'B1'),
    makeEntry('desert', 'desierto', 'n.', 'A2'),
    makeEntry('field', 'campo', 'n.', 'A2'),
    makeEntry('garden', 'jardín', 'n.', 'A2'),
    makeEntry('farm', 'granja', 'n.', 'A2'),
    makeEntry('village', 'pueblo', 'n.', 'A2'),
    makeEntry('town', 'pueblo', 'n.', 'A2'),
    makeEntry('road', 'camino', 'n.', 'A2'),
    makeEntry('path', 'sendero', 'n.', 'B1'),
    makeEntry('corner', 'esquina', 'n.', 'A2'),
    makeEntry('floor', 'suelo', 'n.', 'A2'),
    makeEntry('wall', 'pared', 'n.', 'A2'),
    makeEntry('roof', 'techo', 'n.', 'A2'),
    makeEntry('room', 'habitación', 'n.', 'A2'),
    makeEntry('bed', 'cama', 'n.', 'A2'),
    makeEntry('glass', 'vaso', 'n.', 'A2'),
    makeEntry('bottle', 'botella', 'n.', 'A2'),
    makeEntry('plate', 'plato', 'n.', 'A2'),
    makeEntry('bread', 'pan', 'n.', 'A2'),
    makeEntry('milk', 'leche', 'n.', 'A2'),
    makeEntry('sugar', 'azúcar', 'n.', 'A2'),
    makeEntry('salt', 'sal', 'n.', 'A2'),
    makeEntry('fruit', 'fruta', 'n.', 'A2'),
    makeEntry('meat', 'carne', 'n.', 'A2'),
    makeEntry('fish', 'pescado', 'n.', 'A2'),
    makeEntry('tea', 'té', 'n.', 'A2'),
    makeEntry('wine', 'vino', 'n.', 'A2'),
    makeEntry('beer', 'cerveza', 'n.', 'A2'),
    makeEntry('breakfast', 'desayuno', 'n.', 'A2'),
    makeEntry('lunch', 'almuerzo', 'n.', 'A2'),
    makeEntry('dinner', 'cena', 'n.', 'A2'),
    makeEntry('doctor', 'médico', 'n.', 'A2'),
    makeEntry('teacher', 'profesor', 'n.', 'A2'),
    makeEntry('student', 'estudiante', 'n.', 'A2'),
    makeEntry('writer', 'escritor', 'n.', 'A2'),
    makeEntry('artist', 'artista', 'n.', 'A2'),
    makeEntry('worker', 'trabajador', 'n.', 'A2'),
    makeEntry('woman', 'mujer', 'n.', 'A2'),
    makeEntry('man', 'hombre', 'n.', 'A2'),
    makeEntry('child', 'niño', 'n.', 'A2'),
    makeEntry('mother', 'madre', 'n.', 'A2'),
    makeEntry('father', 'padre', 'n.', 'A2'),
    makeEntry('brother', 'hermano', 'n.', 'A2'),
    makeEntry('sister', 'hermana', 'n.', 'A2'),
    makeEntry('son', 'hijo', 'n.', 'A2'),
    makeEntry('daughter', 'hija', 'n.', 'A2'),
    makeEntry('name', 'nombre', 'n.', 'A2'),
    makeEntry('age', 'edad', 'n.', 'A2'),
    makeEntry('face', 'cara', 'n.', 'A2'),
    makeEntry('eye', 'ojo', 'n.', 'A2'),
    makeEntry('mouth', 'boca', 'n.', 'A2'),
    makeEntry('hair', 'pelo', 'n.', 'A2'),
    makeEntry('blood', 'sangre', 'n.', 'A2'),
    makeEntry('skin', 'piel', 'n.', 'A2'),
    makeEntry('paper', 'papel', 'n.', 'A2'),
    makeEntry('page', 'página', 'n.', 'A2'),
    makeEntry('image', 'imagen', 'n.', 'A2'),
    makeEntry('map', 'mapa', 'n.', 'A2'),
    makeEntry('key', 'llave', 'n.', 'A2'),
    makeEntry('box', 'caja', 'n.', 'A2'),
    makeEntry('bag', 'bolsa', 'n.', 'A2'),
    makeEntry('gift', 'regalo', 'n.', 'A2'),
    makeEntry('game', 'juego', 'n.', 'A2'),
    makeEntry('sport', 'deporte', 'n.', 'A2'),
    makeEntry('film', 'película', 'n.', 'A2'),
    makeEntry('song', 'canción', 'n.', 'A2'),
    makeEntry('journey', 'viaje', 'n.', 'A2'),
    makeEntry('trip', 'viaje', 'n.', 'A2'),
    makeEntry('flight', 'vuelo', 'n.', 'A2'),
    makeEntry('train', 'tren', 'n.', 'A2'),
    makeEntry('ship', 'barco', 'n.', 'A2'),
    makeEntry('boat', 'bote', 'n.', 'A2'),
  ];

  function stripAccents(str) {
    return String(str || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  function normalizeText(str) {
    return String(str || '')
      .trim()
      .toLowerCase()
      .replace(/[¡!¿?.,;:()[\]"{}«»—–]/g, '')
      .replace(/\s+/g, ' ');
  }

  function getRegionMeta(region) {
    return REGION_META[region] || REGION_META.neutral;
  }

  function getRegionLabel(region) {
    return getRegionMeta(region).badge;
  }

  function getRegionShort(region) {
    return getRegionMeta(region).short;
  }

  function getSpanishForRegion(entry, region) {
    if (!entry) return '';
    const key = REGION_META[region] ? region : 'neutral';
    return (entry.variants && entry.variants[key]) || entry.es;
  }

  function getRegionalNote(entry, region) {
    if (!entry || !entry.regionalNote) return '';
    const key = REGION_META[region] ? region : 'neutral';
    return entry.regionalNote[key] || entry.regionalNote.neutral || '';
  }

  function getEntriesUpToLevel(cefrLevel) {
    const idx = CEFR_ORDER.indexOf(cefrLevel);
    const maxIdx = idx === -1 ? 1 : idx; // default B1
    return ENTRIES.filter((e) => CEFR_ORDER.indexOf(e.cefr) <= maxIdx);
  }

  // Build fast lookup indexes
  const englishIndex = new Map();
  const spanishIndex = new Map();
  const spanishAsciiIndex = new Map();

  for (const entry of ENTRIES) {
    const enKey = normalizeText(entry.en);
    if (!englishIndex.has(enKey)) {
      englishIndex.set(enKey, entry);
    }

    const esCandidates = new Set([entry.es]);
    if (entry.variants) {
      for (const v of Object.values(entry.variants)) {
        if (v) esCandidates.add(v);
      }
    }
    for (const candidate of esCandidates) {
      const esKey = normalizeText(candidate);
      if (!spanishIndex.has(esKey)) {
        spanishIndex.set(esKey, entry);
      }
      const asciiKey = stripAccents(esKey);
      if (!spanishAsciiIndex.has(asciiKey)) {
        spanishAsciiIndex.set(asciiKey, entry);
      }
    }
  }

  function lookupEnglish(word, region) {
    const norm = normalizeText(word);
    if (!norm) return null;

    let entry = englishIndex.get(norm);
    // Basic English plural fallback (cars -> car, glasses stays glasses)
    if (!entry && norm.length > 3 && norm.endsWith('s') && !norm.endsWith('ss')) {
      entry = englishIndex.get(norm.slice(0, -1));
    }
    if (!entry && norm.length > 4 && norm.endsWith('es')) {
      entry = englishIndex.get(norm.slice(0, -2));
    }
    if (!entry) return null;

    const reg = REGION_META[region] ? region : 'neutral';
    const spanish = getSpanishForRegion(entry, reg);
    return {
      entry,
      word: entry.en,
      spanish,
      translation: entry.en,
      partOfSpeech: entry.pos,
      cefr: entry.cefr,
      isColloquial: entry.isColloquial,
      literalMeaning: entry.literalMeaning,
      idiomaticMeaning: entry.idiomaticMeaning,
      regionalNote: getRegionalNote(entry, reg),
      regionalEquivalent: spanish,
      regionLabel: getRegionLabel(reg),
    };
  }

  function lookupSpanish(text, region) {
    const norm = normalizeText(text);
    if (!norm) return null;

    let entry = spanishIndex.get(norm) || spanishAsciiIndex.get(stripAccents(norm));
    // Basic Spanish plural fallback (coches -> coche, ciudades -> ciudad)
    if (!entry && norm.length > 3 && norm.endsWith('s')) {
      const singular = norm.slice(0, -1);
      entry = spanishIndex.get(singular) || spanishAsciiIndex.get(stripAccents(singular));
    }
    if (!entry && norm.length > 4 && norm.endsWith('es')) {
      const singular = norm.slice(0, -2);
      entry = spanishIndex.get(singular) || spanishAsciiIndex.get(stripAccents(singular));
    }
    if (!entry) return null;

    const reg = REGION_META[region] ? region : 'neutral';
    const regionalEquivalent = getSpanishForRegion(entry, reg);
    const hasRegionalDiff =
      regionalEquivalent &&
      normalizeText(regionalEquivalent) !== normalizeText(entry.variants.neutral || entry.es);

    return {
      entry,
      translation: entry.en,
      partOfSpeech: entry.pos,
      cefr: entry.cefr,
      isColloquial: Boolean(entry.isColloquial || hasRegionalDiff),
      literalMeaning: entry.literalMeaning || '',
      idiomaticMeaning: entry.idiomaticMeaning || '',
      regionalNote: getRegionalNote(entry, reg),
      regionalEquivalent,
      regionLabel: getRegionLabel(reg),
    };
  }

  const api = {
    CEFR_ORDER,
    REGION_META,
    ENTRIES,
    normalizeText,
    stripAccents,
    getRegionMeta,
    getRegionLabel,
    getRegionShort,
    getSpanishForRegion,
    getRegionalNote,
    getEntriesUpToLevel,
    lookupEnglish,
    lookupSpanish,
  };

  global.SubtextDictionary = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : self);
