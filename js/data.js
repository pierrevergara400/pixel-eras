// Datos del juego: biomas, eras, rasgos, dogmas, tradiciones, gobiernos.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';

  PX.B = { DEEP: 0, OCEAN: 1, SHALLOW: 2, LAKE: 3, BEACH: 4, GRASS: 5, PLAINS: 6, FOREST: 7, JUNGLE: 8, DESERT: 9, SAVANNA: 10, SWAMP: 11, HILLS: 12, MOUNTAIN: 13, SNOW: 14, TUNDRA: 15, TAIGA: 16 };

  // food: alimento base por casilla · cost: coste (medias casillas) para expandir territorio (0 = infranqueable)
  PX.BIOMES = [
    { n: 'Océano profundo', food: 0, cost: 0, water: true },
    { n: 'Océano', food: 0.2, cost: 0, water: true },
    { n: 'Aguas costeras', food: 1.0, cost: 3, water: true },
    { n: 'Lago', food: 1.6, cost: 3, water: true },
    { n: 'Playa', food: 1.0, cost: 2 },
    { n: 'Pradera', food: 3.0, cost: 2 },
    { n: 'Llanura', food: 2.4, cost: 2 },
    { n: 'Bosque', food: 1.6, cost: 3 },
    { n: 'Selva', food: 1.4, cost: 4 },
    { n: 'Desierto', food: 0.2, cost: 3 },
    { n: 'Sabana', food: 1.9, cost: 2 },
    { n: 'Pantano', food: 1.0, cost: 4 },
    { n: 'Colinas', food: 1.4, cost: 3 },
    { n: 'Montaña', food: 0.2, cost: 6 },
    { n: 'Nieve', food: 0.05, cost: 5 },
    { n: 'Tundra', food: 0.6, cost: 3 },
    { n: 'Taiga', food: 0.9, cost: 3 },
  ];

  // tp: puntos de saber acumulados para alcanzarla
  // ritmo del saber por era: las eras tardías piden más tiempo, para que la historia no se acabe antes que la partida
  PX.ERA_PACE = [1, 1, 1, 1, 0.95, 0.85, 0.75, 0.65, 0.65];
  PX.ERAS = [
    { n: 'Edad de Piedra', tp: 0, food: 1.0, growth: 0.011, mil: 1.0, sea: 0, style: 0, inv: '' },
    { n: 'Neolítico', tp: 60, food: 2.4, growth: 0.013, mil: 1.3, sea: 5, style: 1, inv: 'la agricultura y la cerámica' },
    { n: 'Edad del Bronce', tp: 380, food: 3.6, growth: 0.014, mil: 2.0, sea: 10, style: 2, inv: 'la fundición del bronce y la rueda' },
    { n: 'Edad del Hierro', tp: 1000, food: 4.6, growth: 0.015, mil: 3.0, sea: 15, style: 2, inv: 'la forja del hierro' },
    { n: 'Era Clásica', tp: 2100, food: 5.8, growth: 0.015, mil: 4.0, sea: 22, style: 3, inv: 'la filosofía, la escritura y la ingeniería' },
    { n: 'Edad Media', tp: 3900, food: 6.8, growth: 0.014, mil: 5.0, sea: 30, style: 4, inv: 'el molino de agua y el arado pesado' },
    { n: 'Renacimiento', tp: 7400, food: 9, growth: 0.016, mil: 8.0, sea: 70, style: 4, inv: 'la imprenta y la pólvora' },
    { n: 'Era Industrial', tp: 12000, food: 18, growth: 0.022, mil: 16, sea: 140, style: 5, inv: 'la máquina de vapor' },
    { n: 'Era Moderna', tp: 18500, food: 34, growth: 0.02, mil: 35, sea: 999, style: 6, inv: 'la electricidad y la radio' },
  ];

  // artículo + nombre de la era: «la Edad del Bronce», «el Renacimiento»
  PX.eraName = (i, prep) => { const n = PX.ERAS[i].n; const m = /^(Neolítico|Renacimiento)/.test(n); return (prep === 'a' ? (m ? 'al ' : 'a la ') : prep === 'de' ? (m ? 'del ' : 'de la ') : prep === 'en' ? (m ? 'en el ' : 'en la ') : (m ? 'el ' : 'la ')) + n; };

  // rank: escalón de poder · elective: el líder se elige · art: artículo del nombre
  PX.GOV = {
    tribu: { n: 'Tribu', rank: 0, t: ['Jefe', 'Jefa'], fmt: n => 'Tribu de ' + n, art: 'la', d: 'Clanes unidos por la sangre y la costumbre.' },
    jefatura: { n: 'Jefatura', rank: 1, t: ['Gran Jefe', 'Gran Jefa'], fmt: n => 'Jefatura de ' + n, art: 'la', d: 'Varios poblados bajo un caudillo hereditario.' },
    horda: { n: 'Horda', rank: 1, t: ['Kan', 'Katún'], fmt: n => 'Horda de ' + n, art: 'la', d: 'Jinetes nómadas: temibles en la guerra (+40% militar), inquietos en la paz.' },
    principado: { n: 'Principado', rank: 2, t: ['Príncipe', 'Princesa'], fmt: n => 'Principado de ' + n, art: 'el', d: 'Un pequeño estado soberano de pocas ciudades.' },
    reino: { n: 'Reino', rank: 3, t: ['Rey', 'Reina'], fmt: n => 'Reino de ' + n, art: 'el', d: 'Una monarquía hereditaria consolidada.' },
    imperio: { n: 'Imperio', rank: 4, t: ['Emperador', 'Emperatriz'], fmt: n => 'Imperio de ' + n, art: 'el', d: 'Domina muchos pueblos y culturas.' },
    confederacion: { n: 'Confederación', rank: 2, t: ['Gran Caudillo', 'Gran Caudilla'], fmt: n => 'Confederación de ' + n, art: 'la', elective: true, d: 'Pueblos hermanos unidos que eligen a su caudillo.' },
    republica: { n: 'República', rank: 3, t: ['Cónsul', 'Cónsul'], fmt: n => 'República de ' + n, art: 'la', elective: true, d: 'Los ciudadanos eligen a sus gobernantes por mandatos.' },
    mercante: { n: 'República mercante', rank: 3, t: ['Dux', 'Dogaresa'], fmt: n => 'Serenísima República de ' + n, art: 'la', elective: true, d: 'Gobernada por las grandes familias comerciantes (+50% comercio).' },
    teocracia: { n: 'Teocracia', rank: 3, t: ['Sumo Sacerdote', 'Suma Sacerdotisa'], fmt: n => 'Sede Sagrada de ' + n, art: 'la', elective: true, celibate: true, d: 'El clero gobierna en nombre de los dioses: difunde la fe, convoca guerras santas y bendice o excomulga a los reyes fieles.' },
  };
  // Estilos de títulos según la cultura
  PX.STYLES = {
    clasico: { n: 'Clásico' },
    oriental: { n: 'Oriental', principado: { t: ['Emir', 'Emira'], fmt: n => 'Emirato de ' + n, art: 'el' }, reino: { t: ['Sultán', 'Sultana'], fmt: n => 'Sultanato de ' + n, art: 'el' }, imperio: { t: ['Gran Sultán', 'Gran Sultana'], fmt: n => 'Gran Sultanato de ' + n, art: 'el' } },
    estepario: { n: 'Estepario', jefatura: { t: ['Kan', 'Katún'], fmt: n => 'Kanato de ' + n, art: 'el' }, reino: { t: ['Kan', 'Katún'], fmt: n => 'Kanato de ' + n, art: 'el' }, imperio: { t: ['Gran Kan', 'Gran Katún'], fmt: n => 'Gran Kanato de ' + n, art: 'el' } },
    nordico: { n: 'Nórdico', jefatura: { t: ['Jarl', 'Jarl'], fmt: n => 'Jarlazgo de ' + n, art: 'el' }, principado: { t: ['Duque', 'Duquesa'], fmt: n => 'Ducado de ' + n, art: 'el' }, imperio: { t: ['Alto Rey', 'Alta Reina'], fmt: n => 'Alto Reino de ' + n, art: 'el' } },
    solar: { n: 'Solar', jefatura: { t: ['Señor', 'Señora'], fmt: n => 'Señorío de ' + n, art: 'el' }, reino: { t: ['Hijo del Sol', 'Hija del Sol'], fmt: n => 'Reino Solar de ' + n, art: 'el' }, imperio: { t: ['Hijo del Cielo', 'Hija del Cielo'], fmt: n => 'Imperio Celeste de ' + n, art: 'el' } },
  };

  // Recursos estratégicos y de lujo
  {
    const B = PX.B;
    PX.RES = [
      { k: 'trigo', n: 'Trigo', b: [B.GRASS, B.PLAINS], food: 0.2, c: '#e8cf5a', d: '+20% de alimento.' },
      { k: 'pescado', n: 'Pescado', b: [B.SHALLOW], food: 0.15, c: '#9fd3f0', d: '+15% de alimento.' },
      { k: 'ganado', n: 'Ganado', b: [B.GRASS, B.PLAINS, B.SAVANNA], food: 0.15, c: '#c98a55', d: '+15% de alimento.' },
      { k: 'caballos', n: 'Caballos', b: [B.PLAINS, B.SAVANNA, B.TUNDRA], mil: 0.15, era: 1, c: '#9a5a32', d: '+15% de poder militar.' },
      { k: 'cobre', n: 'Cobre', b: [B.HILLS], mil: 0.08, era: 1, lux: 0.6, c: '#d0804a', d: 'Armas de bronce (+8% militar).' },
      { k: 'hierro', n: 'Hierro', b: [B.HILLS, B.MOUNTAIN], mil: 0.18, era: 3, c: '#9aa0aa', d: 'Armas de hierro (+18% militar desde la Edad del Hierro).' },
      { k: 'madera', n: 'Madera noble', b: [B.FOREST, B.TAIGA, B.JUNGLE], sea: 0.25, c: '#7a5230', d: 'Grandes barcos: +25% de alcance marítimo.' },
      { k: 'marmol', n: 'Mármol', b: [B.HILLS, B.MOUNTAIN], wonder: true, lux: 0.6, c: '#ecebe2', d: 'Más grandes obras.' },
      { k: 'oro', n: 'Oro', b: [B.HILLS, B.MOUNTAIN, B.DESERT], lux: 2, c: '#f1c94b', d: 'Lujo muy valioso.' },
      { k: 'plata', n: 'Plata', b: [B.HILLS, B.MOUNTAIN, B.TUNDRA], lux: 1.5, c: '#d8dde6', d: 'Lujo valioso.' },
      { k: 'gemas', n: 'Gemas', b: [B.JUNGLE, B.MOUNTAIN], lux: 2, c: '#c04ad0', d: 'Lujo muy valioso.' },
      { k: 'especias', n: 'Especias', b: [B.JUNGLE, B.SAVANNA], lux: 1.8, c: '#e0562a', d: 'Codiciadas en todo el mundo.' },
      { k: 'seda', n: 'Seda', b: [B.FOREST, B.GRASS], lux: 1.6, c: '#f0a0c8', d: 'Tejido de lujo.' },
      { k: 'vino', n: 'Vino', b: [B.GRASS, B.HILLS], lux: 1.2, c: '#a02a55', d: 'Lujo y estabilidad.' },
      { k: 'incienso', n: 'Incienso', b: [B.DESERT, B.SAVANNA], lux: 1.3, faith: true, c: '#f0e0b0', d: 'Lujo sagrado: refuerza la fe local.' },
      { k: 'sal', n: 'Sal', b: [B.DESERT, B.BEACH], lux: 1, food: 0.05, c: '#ffffff', d: 'Conserva alimentos.' },
      { k: 'pieles', n: 'Pieles', b: [B.TUNDRA, B.TAIGA], lux: 1, c: '#a6835e', d: 'Lujo del norte.' },
      { k: 'purpura', n: 'Púrpura', b: [B.SHALLOW], lux: 1.4, c: '#8a3ac0', d: 'Tinte real.' },
      { k: 'carbon', n: 'Carbón', b: [B.HILLS, B.FOREST], era: 7, ind: 0.3, c: '#3a3a3a', d: 'Industria: +30% de crecimiento en la Era Industrial.' },
      { k: 'petroleo', n: 'Petróleo', b: [B.DESERT, B.SWAMP, B.TUNDRA], era: 8, ind: 0.3, c: '#151515', d: 'Industria moderna.' },
    ];
  }

  PX.TRAITS = {
    valiente: { n: 'Valiente', d: 'No teme al combate.', mar: 3, war: 0.3, opp: 'cobarde' },
    cobarde: { n: 'Cobarde', d: 'Evita el peligro.', mar: -3, war: -0.4, opp: 'valiente' },
    ambicioso: { n: 'Ambicioso', d: 'Desea más poder y más tierras.', war: 0.6, stab: -0.02, opp: 'humilde' },
    humilde: { n: 'Humilde', d: 'Se conforma con lo que tiene.', war: -0.3, stab: 0.04, opp: 'ambicioso' },
    cruel: { n: 'Cruel', d: 'Gobierna mediante el miedo.', dip: -2, war: 0.3, stab: -0.06, opp: 'compasivo' },
    compasivo: { n: 'Compasivo', d: 'Querido por su pueblo.', dip: 2, stab: 0.06, opp: 'cruel' },
    sabio: { n: 'Sabio', d: 'Fomenta el conocimiento.', lea: 4, tech: 0.25, opp: 'necio' },
    necio: { n: 'Necio', d: 'Desprecia el saber.', lea: -3, tech: -0.15, opp: 'sabio' },
    piadoso: { n: 'Piadoso', d: 'Devoto de su fe.', dip: 1, stab: 0.03, opp: 'cinico' },
    cinico: { n: 'Cínico', d: 'No cree en nada ni en nadie.', lea: 1, opp: 'piadoso' },
    justo: { n: 'Justo', d: 'Imparte justicia con equidad.', ste: 2, stab: 0.07, opp: 'codicioso' },
    codicioso: { n: 'Codicioso', d: 'Acumula riquezas sin medida.', ste: 2, stab: -0.04, opp: 'justo' },
    diplomatico: { n: 'Diplomático', d: 'Prefiere la palabra a la espada.', dip: 4, war: -0.35 },
    paranoico: { n: 'Paranoico', d: 'Ve conspiraciones en todas partes.', dip: -2, stab: -0.03 },
    carismatico: { n: 'Carismático', d: 'Inspira lealtad allá donde va.', dip: 3, stab: 0.05 },
    estratega: { n: 'Estratega', d: 'Un genio en el campo de batalla.', mar: 5, war: 0.2 },
    constructor: { n: 'Constructor', d: 'Sueña con levantar grandes obras.', ste: 3 },
    diligente: { n: 'Diligente', d: 'Trabajador incansable.', ste: 3, opp: 'perezoso' },
    perezoso: { n: 'Perezoso', d: 'Descuida sus deberes.', ste: -3, tech: -0.1, stab: -0.02, opp: 'diligente' },
    genio: { n: 'Genio', d: 'Una mente como pocas en su generación.', lea: 6, tech: 0.5, rare: true },
    robusto: { n: 'Robusto', d: 'Salud de hierro.', health: 0.5, opp: 'enfermizo' },
    enfermizo: { n: 'Enfermizo', d: 'De salud frágil.', health: 2.2, opp: 'robusto' },
    fertil: { n: 'Fértil', d: 'Prolífico en descendencia.', fert: 1.6 },
    zelote: { n: 'Zelote', d: 'Fanático de su fe.', war: 0.2, stab: -0.01, rare: true },
    loco: { n: 'Loco', d: 'Imprevisible y temido.', war: 0.5, stab: -0.05, rare: true },
  };

  PX.TENETS = {
    monoteismo: { n: 'Monoteísmo', d: 'Un único dios verdadero.', opp: 'politeismo' },
    politeismo: { n: 'Politeísmo', d: 'Un panteón de dioses.', opp: 'monoteismo' },
    guerra_santa: { n: 'Guerra santa', d: 'La fe se expande con la espada.', opp: 'pacifismo' },
    pacifismo: { n: 'Pacifismo', d: 'La violencia es pecado.', opp: 'guerra_santa' },
    proselitismo: { n: 'Proselitismo', d: 'Misioneros difunden la fe (+expansión).' },
    ascetismo: { n: 'Ascetismo', d: 'Renuncia a lo material.' },
    sacerdocio: { n: 'Sacerdocio fuerte', d: 'Un clero poderoso: los fieles rara vez se convierten.' },
    reencarnacion: { n: 'Reencarnación', d: 'El alma renace una y otra vez.' },
    sacrificios: { n: 'Sacrificios', d: 'Ofrendas de sangre a los dioses.' },
    peregrinaje: { n: 'Peregrinaje', d: 'Viajes sagrados a la ciudad santa.' },
    culto_solar: { n: 'Culto solar', d: 'El sol es la fuente de toda vida.' },
    madre_tierra: { n: 'Madre Tierra', d: 'La tierra es sagrada.' },
    ancestros: { n: 'Culto a los ancestros', d: 'Los muertos guían a los vivos.' },
    dualismo: { n: 'Dualismo', d: 'Luz y oscuridad en lucha eterna.' },
    misticismo: { n: 'Misticismo', d: 'La verdad se alcanza en el éxtasis.' },
    tolerancia: { n: 'Tolerancia', d: 'Respeta otras creencias (mejores relaciones).' },
  };

  PX.TRADITIONS = {
    navegantes: { n: 'Navegantes', d: 'Maestros del mar: colonizan mucho más lejos.' },
    guerreros: { n: 'Guerreros juramentados', d: '+25% de poder militar.' },
    mercaderes: { n: 'Mercaderes', d: 'Sus ciudades costeras prosperan más.' },
    consejo: { n: 'Consejo de ancianos', d: 'Los líderes se eligen entre los más capaces.' },
    matriarcado: { n: 'Matriarcado', d: 'Las mujeres heredan el poder.' },
    escribas: { n: 'Escribas', d: '+20% de avance del saber.' },
    constructores: { n: 'Constructores', d: 'Levantan más grandes obras.' },
    nomadas: { n: 'Nómadas', d: 'Se expanden con rapidez y lejos.' },
    hospitalidad: { n: 'Hospitalidad sagrada', d: 'Mejores relaciones con los vecinos.' },
    pacifistas: { n: 'Paz ancestral', d: 'Rara vez declaran guerras.' },
    agricultores: { n: 'Agricultores', d: '+12% de capacidad de población.' },
    cazadores: { n: 'Cazadores', d: 'Prosperan en bosques y colinas.' },
    festivales: { n: 'Festivales', d: 'Su pueblo es más estable.' },
    duelos: { n: 'Duelos de honor', d: 'Una nobleza belicosa.' },
    astronomos: { n: 'Astrónomos', d: 'Observan los cielos: +10% de saber.' },
    tatuajes: { n: 'Tatuajes rituales', d: 'Identidad fuerte: casi imposible de asimilar.' },
    orfebres: { n: 'Orfebres', d: 'Riqueza y prestigio.' },
    poesia: { n: 'Poesía oral', d: 'Sus héroes jamás son olvidados.' },
  };

  PX.LAWS = {
    primo_m: 'Primogenitura masculina',
    primo_f: 'Primogenitura femenina',
    primo_abs: 'Primogenitura absoluta',
    antiguedad: 'Antigüedad (el mayor de la casa)',
    electiva: 'Electiva (el más capaz de la casa)',
  };

  PX.WONDERS = [
    ['Círculo de Piedras', 'Gran Menhir', 'Túmulo de los Reyes'],
    ['Gran Zigurat', 'Pirámide Escalonada', 'Templo del Sol', 'Gran Granero'],
    ['Gran Pirámide', 'Coloso', 'Murallas Ciclópeas', 'Palacio de Bronce'],
    ['Gran Biblioteca', 'Faro', 'Anfiteatro', 'Templo de Mármol', 'Acueducto'],
    ['Catedral', 'Gran Muralla', 'Ciudadela', 'Universidad', 'Monasterio'],
    ['Gran Fábrica', 'Estación Central', 'Puente de Hierro', 'Exposición Universal'],
    ['Torre de Radio', 'Rascacielos', 'Gran Estadio', 'Observatorio'],
  ];

  PX.EPITHETS = {
    longevo: ['el Longevo', 'la Longeva'], conquistador: ['el Conquistador', 'la Conquistadora'], breve: ['el Breve', 'la Breve'],
    cruel: ['el Cruel', 'la Cruel'], sabio: ['el Sabio', 'la Sabia'], piadoso: ['el Piadoso', 'la Piadosa'], justo: ['el Justo', 'la Justa'],
    valiente: ['el Valiente', 'la Valiente'], constructor: ['el Constructor', 'la Constructora'], loco: ['el Loco', 'la Loca'],
    compasivo: ['el Bueno', 'la Buena'], codicioso: ['el Avaro', 'la Avara'], perezoso: ['el Indolente', 'la Indolente'],
    estratega: ['el Victorioso', 'la Victoriosa'], genio: ['el Erudito', 'la Erudita'], fundador: ['el Fundador', 'la Fundadora'],
    cobarde: ['el Cobarde', 'la Cobarde'], ambicioso: ['el Ambicioso', 'la Ambiciosa'], paranoico: ['el Desconfiado', 'la Desconfiada'],
    carismatico: ['el Magnífico', 'la Magnífica'], grande: ['el Grande', 'la Grande'], zelote: ['el Santo', 'la Santa'],
  };

  // %T = tema abstracto, %C = ciudad, %F = reino
  PX.GREAT = [
    { r: 'Filósofo', rf: 'Filósofa', s: 'lea', t: ['escribe el tratado «Sobre %T»', 'funda en %C una escuela de pensamiento', 'enseña en %C que %T es el bien supremo'] },
    { r: 'Poeta', rf: 'Poeta', s: 'dip', t: ['compone el poema épico «El canto de %C»', 'escribe versos sobre %T que todos recitan'] },
    { r: 'Arquitecto', rf: 'Arquitecta', s: 'ste', t: ['diseña nuevas murallas para %C', 'transforma por completo la ciudad de %C'] },
    { r: 'Explorador', rf: 'Exploradora', s: 'mar', t: ['cartografía costas lejanas en nombre de %F', 'regresa a %C tras años de viaje por tierras ignotas'] },
    { r: 'Inventor', rf: 'Inventora', s: 'lea', t: ['inventa en %C un ingenio que asombra al mundo', 'perfecciona el arte de medir el tiempo'] },
    { r: 'Médico', rf: 'Médica', s: 'lea', t: ['descubre en %C un remedio contra las fiebres', 'escribe un gran tratado de medicina'] },
  ];
  PX.GREAT_TOPICS = ['la virtud', 'la justicia', 'la naturaleza', 'la muerte', 'la verdad', 'la belleza', 'la guerra', 'la amistad', 'la memoria', 'los astros', 'el mar', 'el fuego', 'el alma', 'el tiempo'];
})();
