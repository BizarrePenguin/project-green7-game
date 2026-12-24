// Allgemeine Spielregeln
const CONFIG = {
  subtitle: "7 Gipfel, 7 Länder - by fair means",
  banner: "Eine Pixel-Art Reise durch die Alpen",
  difficultyScale: {
    leicht: 0.5,
    mittel: 1.0,
    schwer: 1.5
  },
  startValue: 0.8,
  maxValue: 42,
  summitRetreatCosts: {
    direct: 0.1,
    started: 0.3
  },
  cardsPerChapter: 3,
  soloNames: ["Alpenfuchs", "Gipfelgeist", "Wolkenläufer", "Steinadler", "Kletterkeks", "Felsflitzer", "Höhenwolf", "Nebellöwe"],
  chapters: [
    { name: "Gran Paradiso", height: "4061 m", country: "Italien", code: "IT", difficulty: "mittel", scene: "Der erste lange Anstieg liegt vor euch." },
    { name: "Mont Blanc", height: "4805 m", country: "Frankreich", code: "FR", difficulty: "schwer", scene: "Die Luft wird dünner. Vor euch liegt der höchste Gipfel der Alpen."},
    { name: "Dufourspitze", height: "4634 m", country: "Schweiz", code: "CH", difficulty: "schwer", scene: "Der Fels wird steiler und der Blick reicht weit über die Grenze."},
    { name: "Vorder Grauspitz", height: "2599 m", country: "Liechtenstein", code: "LI", difficulty: "leicht", scene: "Ein kleines Land, ein ernstzunehmender Gipfel."},
    { name: "Zugspitze", height: "2962 m", country: "Deutschland", code: "DE", difficulty: "leicht", scene: "Auf dem Gipfel ist heute gut was los. Gemeinsam findet ihr euren Weg nach oben." },
    { name: "Großglockner", height: "3798 m", country: "Österreich", code: "AT", difficulty: "mittel", scene: "Der Großglockner macht seinem Namen alle Ehre." },
    { name: "Triglav", height: "2864 m", country: "Slowenien", code: "SI", difficulty: "leicht", scene: "Der letzte Gipfel. Noch einmal zusammen anpacken." }
  ]
};
const absoluteResourceValue = relative => Math.floor(relative * CONFIG.maxValue);
const clamp = (value, maxValue = CONFIG.maxValue) => Math.max(0, Math.min(maxValue, value));

// Würfel
const DICE_MIN = 6;
const DICE_MAX_LIMIT = 20;

// Anleitung
const TUTORIAL = [
  ["Sieben Gipfel", `Ihr reist als Team durch sieben Alpenländer. Vor dem Start wählt ihr Würfelgröße (D${DICE_MIN} bis D${DICE_MAX_LIMIT}) und Würfelart (analog/digital). Während der Tour könnt ihr sie über das Zahnrad ändern.`],
  ["Drei gemeinsame Werte", "Energie, Proviant und Moral werden von allen geteilt. Sinkt eines davon auf 0, endet die Tour sofort."],
  ["Unterwegs", "Auf den Rad-Etappen zwischen den Gipfeln geschehen verschiedene Ereignisse. Bei jedem Ereignis besprecht ihr die sichere oder die riskante Option. Bei einem analogen Würfel tragt ihr das Ergebnis ein, bei einem digitalen Würfel würfelt das Spiel für euch. Die Ereignisse beeinflussen eure Ressourcen."],
  ["Rollen und Joker", "Jede Person wählt eine Rolle. Passend zur Rolle führt die Person das Ereignis an und würfelt. Jede Rolle hat einen Joker, den ihr einmal pro Tour einsetzen könnt."],
  ["Am Gipfel", `Jeder Gipfel hat eine feste Schwierigkeit und eine Anzahl von Ereignissen. Vor jedem Ereignis wird gewürfelt; der Wurf bestimmt die Energie- und Proviantkosten. Weiter zahlt diese Kosten, Umkehr kostet Moral. Direkt vor dem ersten Ereignis sind es −${absoluteResourceValue(CONFIG.summitRetreatCosts.direct)} Moral, danach −${absoluteResourceValue(CONFIG.summitRetreatCosts.started)}. Auf dem Gipfel ist Moral wieder auf Maximum.`]
];

// Rollen
const ROLES = [
  { id: "cook", name: "Koch", text: "Hält die Vorräte im Blick", joker: "Proviant", jokerEffect: { food: 0.1 }, cue: "Ein Blick in die Taschen könnte sich lohnen." },
  { id: "morale", name: "Moralbooster", text: "Hält die Stimmung oben", joker: "Moral", jokerEffect: { morale: 0.1 }, cue: "Ein bisschen Rückenwind für die Laune wäre gut." },
  { id: "rope", name: "Seilführer", text: "Behält den Berg im Blick", joker: "Einen Gipfelwurf wiederholen", cue: "Am Berg ist ein ruhiger Griff gefragt." },
  { id: "mechanic", name: "Mechaniker", text: "Kennt jedes Radgeräusch", joker: "Bei einem Risiko den guten Ausgang wählen", cue: "Da klingt etwas nicht ganz rund." },
  { id: "navigator", name: "Navigator", text: "Findet den Weg durch die Etappe", joker: "Eine Ereigniskarte tauschen", cue: "Der Weg hält eine Entscheidung bereit." }
];

// Rad-Ereignisse
const CARDS = [
  { title: "Passstraße, endlich!", text: "Die Beine maulen, aber die Kehren werden flacher. Oben verstummt sogar das Navi kurz.", leadRole: "navigator", resource: "food", safe: { label: "Riegel teilen", effects: { food: -0.04 } }, risk: { good: { effects: { food: 0.1 } }, bad: { effects: { food: -0.17 } } } },
  { title: "Gegenwind deluxe", text: "Der Wind kommt frontal und offenbar mit einer persönlichen Botschaft.", leadRole: "navigator", resource: "energy", safe: { label: "Kleiner Gang", effects: { energy: -0.04 } }, risk: { good: { effects: { energy: 0.22 } }, bad: { effects: { energy: -0.17 } } } },
  { title: "Das Café am Weg", text: "Kaffee, Kuchen und kurz so tun, als wäre das ein Sonntagsausflug.", leadRole: "cook", resource: "food", safe: { label: "Kuchen für alle", effects: { food: -0.04 } }, risk: { good: { effects: { food: 0.22 } }, bad: { effects: { food: -0.17 } } } },
  { title: "Ein Platten", text: "Das Hinterrad macht pfffft. Immerhin ist der Boden trocken.", leadRole: "mechanic", resource: "energy", safe: { label: "In Ruhe flicken", effects: { energy: -0.04 } }, risk: { good: { effects: { energy: 0.22 } }, bad: { effects: { energy: -0.25 } } } },
  { title: "Mittagshitze", text: "Der Asphalt flimmert. Selbst die Kühe suchen Schatten.", leadRole: "morale", resource: "food", safe: { label: "Wasserpause", effects: { food: -0.04 } }, risk: { good: { effects: { food: 0.22 } }, bad: { effects: { food: -0.17 } } } },
  { title: "Zeltplatz mit Aussicht", text: "Der Platz ist eben, der Himmel klar. Das Zelt steht nach nur drei Diskussionen.", leadRole: "cook", resource: "energy", safe: { label: "Früh ins Zelt", effects: { energy: 0.1 } }, risk: { good: { effects: { energy: 0.22 } }, bad: { effects: { energy: -0.08 } } } },
  { title: "Wetterumschwung", text: "Eine dunkle Wolke rollt über den Grat. Regenjacken werden plötzlich Luxusmode.", leadRole: "navigator", resource: "energy", safe: { label: "Regenzeug anziehen", effects: { energy: -0.04 } }, risk: { good: { effects: { energy: 0.1 } }, bad: { effects: { energy: -0.17 } } } },
  { title: "Die Beine werden schwer", text: "Der Tacho zeigt weiter bergauf. Die Beine melden einen Darstellungsfehler.", leadRole: "morale", resource: "energy", safe: { label: "Tempo rausnehmen", effects: { energy: -0.04 } }, risk: { good: { effects: { energy: 0.22 } }, bad: { effects: { energy: -0.17 } } } },
  { title: "Gute Laune steckt an", text: "Jemand stimmt ein Lied an. Niemand kennt die zweite Strophe, alle singen sie trotzdem.", leadRole: "morale", resource: "morale", safe: { label: "Mitsingen", effects: { morale: 0.1 } }, risk: { good: { effects: { morale: 0.22 } }, bad: { effects: { morale: -0.08 } } } },
  { title: "Der letzte Riegel", text: "Im Gepäck raschelt eine Notration. Später ist offenbar jetzt.", leadRole: "cook", resource: "food", safe: { label: "Notration teilen", effects: { food: 0.1 } }, risk: { good: { effects: { food: 0.22 } }, bad: { effects: { food: -0.17 } } } },
  { title: "Der lange Tunnel", text: "Ein Licht am Ende ist zu sehen. Es ist tatsächlich der Ausgang.", leadRole: "navigator", resource: "energy", safe: { label: "Zusammenbleiben", effects: { energy: -0.04 } }, risk: { good: { effects: { energy: 0.1 } }, bad: { effects: { energy: -0.17 } } } },
  { title: "Lose Schraube", text: "Irgendwo am Rad klappert es im Takt. Der Takt wird langsam nervig.", leadRole: "mechanic", resource: "energy", safe: { label: "Anhalten und prüfen", effects: { energy: -0.04 } }, risk: { good: { effects: { energy: 0.1 } }, bad: { effects: { energy: -0.25 } } } },
  { title: "Der Brunnen", text: "Klares Wasser, kalte Hände und ein kurzer Grund zum Anhalten.", leadRole: "cook", resource: "food", safe: { label: "Flaschen auffüllen", effects: { food: 0.1 } }, risk: { good: { effects: { food: 0.22 } }, bad: { effects: { food: -0.08 } } } },
  { title: "Rampe ohne Ende", text: "Hinter der Kurve kommt eine weitere Rampe. Natürlich kommt sie.", leadRole: "rope", resource: "energy", safe: { label: "Schieben und sparen", effects: { energy: -0.04 } }, risk: { good: { effects: { energy: 0.33 } }, bad: { effects: { energy: -0.25 } } } },
  { title: "Das Gepäck wackelt", text: "Eine Tasche hat sich gelöst und schwingt verdächtig nah an den Speichen.", leadRole: "mechanic", resource: "energy", safe: { label: "Neu verzurren", effects: { energy: -0.04 } }, risk: { good: { effects: { energy: 0.1 } }, bad: { effects: { energy: -0.17 } } } },
  { title: "Kuhherde auf der Straße", text: "Die Kühe haben Vorfahrt. Das scheint hier nicht verhandelbar.", leadRole: "navigator", resource: "food", safe: { label: "Warten", effects: { food: -0.04 } }, risk: { good: { effects: { food: 0.22 } }, bad: { effects: { food: -0.08 } } } },
  { title: "Schuhsohle auf Wanderschaft", text: "Ein Schuh macht sich selbstständig. Der Fuß ist weniger begeistert.", leadRole: "mechanic", resource: "energy", safe: { label: "Reparieren", effects: { energy: -0.04 } }, risk: { good: { effects: { energy: 0.22 } }, bad: { effects: { energy: -0.08 } } } },
  { title: "Abendrot am Hang", text: "Der Himmel wird rosa. Die Steigung bleibt leider dieselbe.", leadRole: "morale", resource: "morale", safe: { label: "Abendrot genießen", effects: { morale: 0.1 } }, risk: { good: { effects: { morale: 0.22 } }, bad: { effects: { morale: -0.08 } } } },
  { title: "Der Campingplatz ist voll", text: "Alle Plätze belegt. Ein flaches Stück Wiese sieht plötzlich sehr einladend aus.", leadRole: "cook", resource: "food", safe: { label: "Einfaches Abendessen", effects: { food: -0.04 } }, risk: { good: { effects: { food: 0.22 } }, bad: { effects: { food: -0.17 } } } },
  { title: "Aussicht mit Umweg", text: "Der Wegweiser verspricht einen tollen Blick und verschweigt den kleinen Umweg.", leadRole: "navigator", resource: "food", safe: { label: "Direkt weiter", effects: { food: 0.1 } }, risk: { good: { effects: { food: 0.22 } }, bad: { effects: { food: -0.17 } } } },
  { title: "Abfahrt mit Respektabstand", text: "Die Straße fällt steil ab. Die Bremsen dürfen heute zeigen, was sie können.", leadRole: "rope", resource: "energy", safe: { label: "Langsam rollen", effects: { energy: -0.04 } }, risk: { good: { effects: { energy: 0.22 } }, bad: { effects: { energy: -0.25 } } } },
  { title: "Regen im Anmarsch", text: "Die Wolken schließen sich. Das Wetter hat offenbar den kürzeren Weg gefunden.", leadRole: "navigator", resource: "food", safe: { label: "Schutz suchen", effects: { food: -0.04 } }, risk: { good: { effects: { food: 0.1 } }, bad: { effects: { food: -0.25 } } } },
  { title: "Die Kette springt", text: "Ein Knacken, ein Ruck, dann ist die Kette neben statt auf dem Ritzel.", leadRole: "mechanic", resource: "energy", safe: { label: "Sauber wieder auflegen", effects: { energy: -0.04 } }, risk: { good: { effects: { energy: 0.22 } }, bad: { effects: { energy: -0.25 } } } },
  { title: "Gipfelstau", text: "Kurz vor dem Gipfel wird es eng. Auch hier gibt es offenbar Stoßzeiten.", leadRole: "rope", resource: "morale", safe: { label: "Warten und durchatmen", effects: { morale: 0.1 } }, risk: { good: { effects: { morale: 0.22 } }, bad: { effects: { morale: -0.17 } } } },
  { title: "Der kleine Laden", text: "Am Ortsrand öffnet ein Laden. Für eine kurze Pause gibt es frische Vorräte.", leadRole: "cook", resource: "food", safe: { label: "Vorräte auffüllen", effects: { food: -0.04 } }, risk: { good: { effects: { food: 0.22 } }, bad: { effects: { food: -0.17 } } } },
  { title: "Picknick an der Straße", text: "Eine Bank im Schatten lädt zum Essen. Die Aussicht ist gratis.", leadRole: "cook", resource: "food", safe: { label: "Kurzes Picknick", effects: { food: -0.04 } }, risk: { good: { effects: { food: 0.22 } }, bad: { effects: { food: -0.17 } } } },
  { title: "Die letzte Wasserflasche", text: "Die Flasche ist fast leer. Die Quelle ist zum Glück nicht weit.", leadRole: "cook", resource: "food", safe: { label: "Wasser rationieren", effects: { food: -0.04 } }, risk: { good: { effects: { food: 0.22 } }, bad: { effects: { food: -0.17 } } } }
];

// Gipfel-Ereignisse
const SUMMIT_EVENTS = {
  leicht: [
    { title: "Unerwarteter Steilhang", text: "Der Weg zieht plötzlich steil an.", low: { energy: -0.04, food: -0.04 }, high: { energy: -0.08, food: -0.04 } },
    { title: "Kuhherde am Felsband", text: "Die Kühe kommen auf euch zu.", low: { energy: -0.04, food: -0.04 }, high: { energy: -0.08, food: -0.04 } },
    { title: "Rutschige Stufen", text: "Der Pfad ist nass und jeder Tritt ist eine Herausforderung.", low: { energy: -0.04, food: -0.04 }, high: { energy: -0.08, food: -0.04 } },
    { title: "Leichter Nebel", text: "Die Sicht verschlechtert sich.", low: { energy: -0.04, food: -0.04 }, high: { energy: -0.08, food: -0.04 } },
    { title: "Lose Wegmarkierung", text: "Der rote Punkt zeigt plötzlich in die falsche Richtung.", low: { energy: -0.04, food: -0.04 }, high: { energy: -0.08, food: -0.04 } },
    { title: "Bachüberquerung", text: "Das Wasser ist kalt und die Steine sind glatt.", low: { energy: -0.04, food: -0.04 }, high: { energy: -0.08, food: -0.04 } },
    { title: "Starker Böenwind", text: "Eine Böe trifft euch genau von der Seite.", low: { energy: -0.04, food: -0.04 }, high: { energy: -0.08, food: -0.04 } },
    { title: "Schnee im Schatten", text: "Eine weiße Stelle blockiert den sonst trockenen Weg.", low: { energy: -0.04, food: -0.04 }, high: { energy: -0.08, food: -0.04 } }
  ],
  mittel: [
    { title: "Steilhang ohne Halt", text: "Die nächste Passage verlangt alle Kräfte.", low: { energy: -0.08, food: -0.08 }, high: { energy: -0.15, food: -0.1 } },
    { title: "Wild gewordene Kuhherde", text: "Die Herde steht genau auf dem schmalen Weg.", low: { energy: -0.08, food: -0.08 }, high: { energy: -0.15, food: -0.1 } },
    { title: "Felsrutsch", text: "Lose Steine machen das Weiterkommen unberechenbar.", low: { energy: -0.08, food: -0.08 }, high: { energy: -0.15, food: -0.1 } },
    { title: "Dichter Nebel", text: "Der Weg ist kaum noch zu erkennen.", low: { energy: -0.08, food: -0.08 }, high: { energy: -0.15, food: -0.1 } },
    { title: "Schneefeld mit Spalten", text: "Jeder Schritt braucht Konzentration.", low: { energy: -0.08, food: -0.08 }, high: { energy: -0.15, food: -0.1 } },
    { title: "Kalter Regenschauer", text: "Der Weg wird glatt und die Kleidung schwer.", low: { energy: -0.08, food: -0.08 }, high: { energy: -0.15, food: -0.1 } },
    { title: "Geröllkante", text: "Unter den Füßen verschiebt sich der Boden.", low: { energy: -0.08, food: -0.08 }, high: { energy: -0.15, food: -0.1 } },
    { title: "Auf Komoot kein Verlass", text: "Der bekannte Weg endet überraschend.", low: { energy: -0.08, food: -0.08 }, high: { energy: -0.15, food: -0.1 } }
  ],
  schwer: [
    { title: "Ausgesetzter Steilhang", text: "Der Anstieg ist steil, lang und ohne Ausweichmöglichkeit.", low: { energy: -0.1, food: -0.1 }, high: { energy: -0.2, food: -0.15 } },
    { title: "Wütende Kuhherde", text: "Die Tiere sind nervös und versperren den Aufstieg.", low: { energy: -0.1, food: -0.1 }, high: { energy: -0.2, food: -0.15 } },
    { title: "Einsturzstelle", text: "Der Pfad ist unterbrochen und muss vorsichtig umgangen werden.", low: { energy: -0.1, food: -0.1 }, high: { energy: -0.2, food: -0.15 } },
    { title: "Weißer Nebel", text: "Ohne Sicht wird jede Entscheidung schwerer.", low: { energy: -0.1, food: -0.1 }, high: { energy: -0.2, food: -0.15 } },
    { title: "Gletscherbruch", text: "Die Eisfläche fordert sichere Schritte.", low: { energy: -0.1, food: -0.1 }, high: { energy: -0.2, food: -0.15 } },
    { title: "Blizzard", text: "Wind und Schnee greifen von allen Seiten an.", low: { energy: -0.1, food: -0.1 }, high: { energy: -0.2, food: -0.15 } },
    { title: "Eistunnel", text: "Nur ein schmaler Weg durch ein dunkles Loch führt nach oben.", low: { energy: -0.1, food: -0.1 }, high: { energy: -0.2, food: -0.15 } },
    { title: "Langer Höhenanstieg", text: "Die Luft wird dünner und jeder Schritt bleibt.", low: { energy: -0.1, food: -0.1 }, high: { energy: -0.2, food: -0.15 } }
  ]
};

function createGameConfig(difficulty) {
  const factor = CONFIG.difficultyScale[difficulty];
  if (!Number.isFinite(factor) || factor < 0) {
    throw new Error(`Ungültiger Schwierigkeitsfaktor für "${difficulty}".`);
  }

  const absoluteEffects = (effects, scaleNegative = false) => Object.fromEntries(
    Object.entries(effects).map(([key, relative]) => {
      const scaled = relative < 0 && scaleNegative ? relative * factor : relative;
      return [key, absoluteResourceValue(scaled)];
    })
  );
  const absoluteResourceConfig = resource => Object.fromEntries(
    Object.entries(resource).map(([key, relative]) => [key, absoluteResourceValue(relative)])
  );

  const gameConfig = {
    ...CONFIG,
    difficulty,
    startValue: absoluteResourceValue(CONFIG.startValue),
    summitRetreatCosts: absoluteResourceConfig(CONFIG.summitRetreatCosts),
    roles: ROLES.map(role => ({
      ...role,
      jokerEffect: role.jokerEffect ? absoluteEffects(role.jokerEffect) : undefined
    })),
    cards: CARDS.map(card => ({
      ...card,
      safe: { ...card.safe, effects: absoluteEffects(card.safe.effects, true) },
      risk: {
        good: { ...card.risk.good, effects: absoluteEffects(card.risk.good.effects, true) },
        bad: { ...card.risk.bad, effects: absoluteEffects(card.risk.bad.effects, true) }
      }
    })),
    summitEvents: Object.fromEntries(Object.entries(SUMMIT_EVENTS).map(([level, events]) => [
      level,
      events.map(event => ({
        ...event,
        low: absoluteEffects(event.low, true),
        high: absoluteEffects(event.high, true)
      }))
    ]))
  };

  console.info("Angepasste Spielkonfiguration", gameConfig);
  return gameConfig;
}

// Texte und Auswertung
const TITLES = ["Talstation", "Hüttenhocker", "Hüttenhocker", "Wanderlust", "Wanderlust", "Gipfelstürmer", "Gipfelstürmer", "Vollsieg"];
const RESOURCE_NAMES = { energy: "Energie", food: "Proviant", morale: "Moral" };

// Benutzeroberfläche
const UI_TEXTS = {
  menu: {
    eyebrow: "Ein kooperatives Alpen-Abenteuer",
    title: "Immer weiter",
    newGame: "Neues Spiel",
    resume: "Spiel fortsetzen",
    history: "Vergangene Spiele",
    tutorial: "So wird gespielt",
    about: "Über das Spiel",
    foot: "Ein Wihnachtsgeschenk für Nino Schneyer"
  },
  history: {
    title: "Vergangene Spiele",
    close: "Schließen",
    empty: "Noch keine beendeten Spiele.",
    won: "Tour geschafft",
    lost: "Tour abgebrochen",
    summits: "Gipfel",
    stages: "Etappen",
    team: "Team",
    resources: "Ressourcen"
  },
  setup: {
    eyebrow: "Bevor es losgeht",
    title: "Spiel vorbereiten",
    copy: "Wählt euer Team, die Schwierigkeit und die Würfelregeln für diese Tour.",
    modeTitle: "Spielmodus",
    modeCopy: "Solo oder Team",
    solo: "Solo",
    soloCopy: "Eine Person übernimmt in jeder Szene die Führung.",
    team: "Team",
    teamTitle: "Team",
    teamCopy: "Gruppengröße und Rollen",
    nameLabel: "Name",
    namePlaceholder: "Name",
    roleLabel: "Rolle",
    rolePlaceholder: "Rolle wählen",
    roleAssigned: "vergeben",
    start: "Auf geht's",
    back: "Zurück"
  },
  difficulty: {
    title: "Schwierigkeit",
    copy: "Wie stark negative Ereignisse eure Ressourcen belasten."
  },
  dice: {
    title: "Würfel",
    maxLabel: "Maximale Augenzahl",
    modeLabel: "Würfelart",
    physical: "Analog",
    physicalHelp: "Ihr würfelt selbst und tragt das Ergebnis ein.",
    digital: "Digital",
    digitalHelp: "Das Spiel würfelt für euch.",
    modeError: "Wählt eine Würfelart aus.",
    integerHint: (min, max) => `Ganze Zahl von ${min} bis ${max}.`,
    rangeError: (min, max) => `Die Augenzahl muss eine ganze Zahl von ${min} bis ${max} sein.`
  },
  validation: {
    missingName: "Gebt allen einen Namen.",
    distinctNames: "Jeder Name muss eindeutig sein.",
    missingRole: "Wählt für alle eine Rolle.",
    distinctRoles: "Jede Rolle kann nur einmal vergeben werden.",
    physicalRoll: max => `Gebt eine ganze Zahl von 1 bis ${max} ein.`
  },
  event: {
    physicalPrompt: "Würfelt mit eurem Würfel und tragt das Ergebnis ein",
    physicalLabel: "Gewürfelte Augenzahl",
    confirmRoll: "Ergebnis bestätigen",
    rolling: "Der Würfel rollt …",
    safePrefix: "Sicher gewählt: ",
    rolledSuffix: "gewürfelt: ",
    safeLabel: "Sicher",
    riskLabel: "Riskant",
    riskHint: "Vielleicht ein Schub, vielleicht ein Dämpfer.",
    badLuck: "Pech",
    goodLuck: "Glück",
    withLeader: "Mit",
    onTheRoad: "unterwegs",
    roleNeeded: role => `Ein ${role.name} wird hier gebraucht`,
    holdsPhone: participant => `${participant.name} führt als ${roleFor(participant.role).name} das Event an und würfelt...`,
    jokers: "Joker ansehen",
    continue: "Weiter"
  },
  summit: {
    withLeader: "Mit",
    atTheRope: "am Seil",
    eventCount: "Ereignisse",
    rollPrompt: "Ein Würfelwurf entscheidet über niedrige oder hohe Energie- und Proviantkosten.",
    lowCost: "Niedrige Kosten",
    highCost: "Hohe Kosten",
    roll: "Würfeln",
    retreat: "Umkehren",
    useRopeJoker: "Seilführer-Joker einsetzen",
    continue: "Weiter",
    nextEvent: "Nächstes Ereignis zeigen",
    directRetreat: effect => `Direkte Umkehr vor dem ersten Ereignis kostet ${effect}.`,
    climb: "Besteigen",
    eventProgress: "Das nächste Ereignis wird angezeigt.",
    nextStage: "Nächste Etappe",
    finalEvaluation: "Auswertung ansehen",
    success: "Gipfel geschafft!",
    failed: "Gipfel nicht geschafft",
    retreated: "Umgekehrt",
    summitReached: "Der Gipfel ist erreicht. Moral ist wieder auf Maximum.",
    retreatResult: "Ihr kehrt gemeinsam um.",
    summitNotCounted: "Der Gipfel zählt nicht.",
    eventLabel: "Ereignis",
    of: "von"
  },
  leader: {
    onStage: "Auf der Etappe",
    onSummit: "Am Gipfel",
    takesOver: "Ich übernehme",
    moment: "das sieht nach deinem Moment aus.",
    missingRole: "ist heute nicht dabei. Wer nimmt diesen Abschnitt in die Hand?",
    rideLabel: "RAD-ETAPPE",
    climbLabel: "BERGBESTEIGUNG",
    stage: "ETAPPE"
  },
  end: {
    lostEyebrow: "Tour beendet",
    wonEyebrow: "Tour geschafft",
    lostTitle: "Tour abgebrochen!",
    reachedSummits: "Erreichte Gipfel",
    completedStages: "Etappen geschafft",
    team: "Team",
    resourceSummary: () => `${RESOURCE_NAMES.energy} · ${RESOURCE_NAMES.food} · ${RESOURCE_NAMES.morale}`,
    leaders: "Führungen ansehen",
    restart: "Nochmal los",
    menu: "Zum Menü",
    allStagesCompleted: "Ihr habt alle sieben Etappen bewältigt."
  },
  tutorial: {
    eyebrow: "So wird gespielt",
    close: "Schließen",
    back: "Zurück",
    done: "Fertig",
    next: "Weiter"
  },
  jokers: {
    eyebrow: "Einmal pro Tour",
    title: "Joker im Team",
    close: "Schließen",
    used: "Schon eingesetzt",
    unoccupied: "Rolle unbesetzt",
    available: "Joker einsetzen",
    unavailable: "Jetzt nicht passend"
  },
  leaders: {
    title: "Wer hat was geführt?",
    close: "Schließen",
    chapter: "Kapitel",
    lead: "Führung",
    leads: "Führungen",
    empty: "Hat diesmal keine Szene geführt."
  },
  settings: {
    title: "Würfeleinstellungen",
    close: "Schließen",
    copy: "Die Änderungen gelten ab dem nächsten Wurf. Ein bereits begonnener Wurf bleibt unverändert.",
    cancel: "Abbrechen",
    apply: "Übernehmen"
  },
  exit: {
    title: "Tour beenden?",
    copy: "Euer bisheriger Fortschritt geht verloren.",
    continue: "Weiterspielen",
    confirm: "Tour beenden",
    aborted: "Tour manuell abgebrochen."
  },
  about: {
    title: "Über das Spiel",
    close: "Schließen",
    copy: "Ein kleines kooperatives Spiel zur Tour Project Green 7: sieben Gipfel, sieben Alpenländer und der Weg dazwischen. Für alle, die wissen: Es geht immer weiter.",
    gift: "Ein Weihnachtsgeschenk für Nino Schneyer"
  },
  shell: {
    brandName: "Project Green 7",
    brandTagline: "Alpen-Expedition",
    exitAria: "Tour beenden",
    settingsAria: "Würfeleinstellungen ändern",
    settingsTitle: "Würfeleinstellungen",
    jokersAria: "Joker ansehen",
    helpAria: "Hilfe öffnen"
  },
  route: {
    startAria: "Start",
    startLabel: "START",
    progressAria: "Tourfortschritt",
    summitLabel: "GIPFEL",
    done: "geschafft",
    failed: "nicht geschafft",
    retreated: "umgekehrt",
    current: "aktuelle Etappe"
  },
  notices: {
    mechanicJoker: "Mechaniker-Joker: ",
    cardExchange: name => `${name} tauscht die Karte gegen eine neue.`,
    ropeJoker: name => `${name} nutzt den Seilführer-Joker. Noch einmal würfeln.`,
    joker: "Joker",
    resourceJoker: (name, role, effect) => `${name} setzt den ${role}-${UI_TEXTS.notices.joker} ein: ${effect}.`,
    depleted: resource => `${resource} ist aufgebraucht.`
  }
};
