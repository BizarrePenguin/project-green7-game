const CONFIG = {
  subtitle: "7 Gipfel, 7 Länder - by fair means",
  banner: "Eine Pixel Art Reise durch die Alpen",
  startValue: 7,
  maxValue: 9,
  cardsPerChapter: 3,
  chapters: [
    { name: "Gran Paradiso", height: "4061 m", country: "Italien", code: "IT", difficulty: "mittel", scene: "Der erste lange Anstieg liegt vor euch.", fact: "Ein guter Anfang. Italien liegt hinter euch. Der Rest der Alpen wartet schon." },
    { name: "Mont Blanc", height: "4805 m", country: "Frankreich", code: "FR", difficulty: "schwer", scene: "Die Luft wird dünner. Vor euch liegt der höchste Gipfel der Alpen.", fact: "Höchster Berg der Alpen. Die Aussicht ist verdient, die Abfahrt auch." },
    { name: "Dufourspitze", height: "4634 m", country: "Schweiz", code: "CH", difficulty: "schwer", scene: "Der Fels wird steiler und der Blick reicht weit über die Grenze.", fact: "Die Dufourspitze ist der höchste Gipfel der Schweiz." },
    { name: "Vorder Grauspitz", height: "2599 m", country: "Liechtenstein", code: "LI", difficulty: "leicht", scene: "Ein kleines Land, ein ernstzunehmender Gipfel.", fact: "Der Vorder Grauspitz ist Liechtensteins höchster Berg." },
    { name: "Zugspitze", height: "2962 m", country: "Deutschland", code: "DE", difficulty: "leicht", scene: "Auf dem Gipfel ist heute gut was los. Gemeinsam findet ihr euren Weg nach oben.", fact: "Die Zugspitze ist Deutschlands höchster Berg." },
    { name: "Großglockner", height: "3798 m", country: "Österreich", code: "AT", difficulty: "mittel", scene: "Der Großglockner macht seinem Namen alle Ehre.", fact: "Der Großglockner ist Österreichs höchster Berg." },
    { name: "Triglav", height: "2864 m", country: "Slowenien", code: "SI", difficulty: "leicht", scene: "Der letzte Gipfel. Noch einmal zusammen anpacken.", fact: "Der Triglav ist Sloweniens höchster Berg und ein nationales Symbol." }
  ]
};
const DICE_MIN = 4;
const DICE_MAX_LIMIT = 100;
const ROLES = [
  { id: "cook", name: "Koch", text: "Hält die Vorräte im Blick", joker: "Proviant +3", cue: "Ein Blick in die Taschen könnte sich lohnen." },
  { id: "morale", name: "Moralbooster", text: "Hält die Stimmung oben", joker: "Moral +3", cue: "Ein bisschen Rückenwind für die Laune wäre gut." },
  { id: "rope", name: "Seilführer", text: "Behält den Berg im Blick", joker: "Einen Gipfelwurf wiederholen", cue: "Am Berg ist ein ruhiger Griff gefragt." },
  { id: "mechanic", name: "Mechaniker", text: "Kennt jedes Radgeräusch", joker: "Bei einem Risiko den guten Ausgang wählen", cue: "Da klingt etwas nicht ganz rund." },
  { id: "navigator", name: "Navigator", text: "Findet den Weg durch die Etappe", joker: "Eine Ereigniskarte tauschen", cue: "Der Weg hält eine Entscheidung bereit." }
];
const CARDS = [
  { title: "Passstraße, endlich!", text: "Die Beine maulen, aber die Kehren werden flacher. Oben verstummt sogar das Navi kurz.", leadRole: "navigator", safe: { label: "Riegel teilen", effects: { food: -1 }, text: "Proviant −1" }, risk: { good: { effects: { morale: 1 }, text: "Moral +1" }, bad: { effects: { energy: -2 }, text: "Energie −2" } } },
  { title: "Gegenwind deluxe", text: "Der Wind kommt frontal und offenbar mit einer persönlichen Botschaft.", leadRole: "navigator", safe: { label: "Kleiner Gang", effects: { energy: -1 }, text: "Energie −1" }, risk: { good: { effects: { energy: 2 }, text: "Energie +2" }, bad: { effects: { morale: -2 }, text: "Moral −2" } } },
  { title: "Das Café am Weg", text: "Kaffee, Kuchen und kurz so tun, als wäre das ein Sonntagsausflug.", leadRole: "cook", safe: { label: "Kuchen für alle", effects: { food: -2 }, text: "Proviant −2" }, risk: { good: { effects: { morale: 2 }, text: "Moral +2" }, bad: { effects: { food: -2 }, text: "Proviant −2" } } },
  { title: "Ein Platten", text: "Das Hinterrad macht pfffft. Immerhin ist der Boden trocken.", leadRole: "mechanic", safe: { label: "In Ruhe flicken", effects: { energy: -1 }, text: "Energie −1" }, risk: { good: { effects: { energy: 2 }, text: "Energie +2" }, bad: { effects: { energy: -3 }, text: "Energie −3" } } },
  { title: "Mittagshitze", text: "Der Asphalt flimmert. Selbst die Kühe suchen Schatten.", leadRole: "morale", safe: { label: "Wasserpause", effects: { food: -1 }, text: "Proviant −1" }, risk: { good: { effects: { energy: 2 }, text: "Energie +2" }, bad: { effects: { morale: -2 }, text: "Moral −2" } } },
  { title: "Zeltplatz mit Aussicht", text: "Der Platz ist eben, der Himmel klar. Das Zelt steht nach nur drei Diskussionen.", leadRole: "cook", safe: { label: "Früh ins Zelt", effects: { energy: 1 }, text: "Energie +1" }, risk: { good: { effects: { morale: 2 }, text: "Moral +2" }, bad: { effects: { food: -1 }, text: "Proviant −1" } } },
  { title: "Wetterumschwung", text: "Eine dunkle Wolke rollt über den Grat. Regenjacken werden plötzlich Luxusmode.", leadRole: "navigator", safe: { label: "Regenzeug anziehen", effects: { energy: -1 }, text: "Energie −1" }, risk: { good: { effects: { food: 1 }, text: "Proviant +1" }, bad: { effects: { energy: -2 }, text: "Energie −2" } } },
  { title: "Die Beine werden schwer", text: "Der Tacho zeigt weiter bergauf. Die Beine melden einen Darstellungsfehler.", leadRole: "morale", safe: { label: "Tempo rausnehmen", effects: { morale: -1 }, text: "Moral −1" }, risk: { good: { effects: { energy: 2 }, text: "Energie +2" }, bad: { effects: { morale: -2 }, text: "Moral −2" } } },
  { title: "Gute Laune steckt an", text: "Jemand stimmt ein Lied an. Niemand kennt die zweite Strophe, alle singen sie trotzdem.", leadRole: "morale", safe: { label: "Mitsingen", effects: { morale: 1 }, text: "Moral +1" }, risk: { good: { effects: { morale: 2 }, text: "Moral +2" }, bad: { effects: { energy: -1 }, text: "Energie −1" } } },
  { title: "Der letzte Riegel", text: "Im Gepäck raschelt eine Notration. Später ist offenbar jetzt.", leadRole: "cook", safe: { label: "Notration teilen", effects: { food: 1 }, text: "Proviant +1" }, risk: { good: { effects: { energy: 2 }, text: "Energie +2" }, bad: { effects: { food: -2 }, text: "Proviant −2" } } },
  { title: "Der lange Tunnel", text: "Ein Licht am Ende ist zu sehen. Es ist tatsächlich der Ausgang.", leadRole: "navigator", safe: { label: "Zusammenbleiben", effects: { morale: -1 }, text: "Moral −1" }, risk: { good: { effects: { morale: 1 }, text: "Moral +1" }, bad: { effects: { energy: -2 }, text: "Energie −2" } } },
  { title: "Lose Schraube", text: "Irgendwo am Rad klappert es im Takt. Der Takt wird langsam nervig.", leadRole: "mechanic", safe: { label: "Anhalten und prüfen", effects: { energy: -1 }, text: "Energie −1" }, risk: { good: { effects: { energy: 1 }, text: "Energie +1" }, bad: { effects: { energy: -3 }, text: "Energie −3" } } },
  { title: "Der Brunnen", text: "Klares Wasser, kalte Hände und ein kurzer Grund zum Anhalten.", leadRole: "cook", safe: { label: "Flaschen auffüllen", effects: { food: 1 }, text: "Proviant +1" }, risk: { good: { effects: { energy: 2 }, text: "Energie +2" }, bad: { effects: { morale: -1 }, text: "Moral −1" } } },
  { title: "Rampe ohne Ende", text: "Hinter der Kurve kommt eine weitere Rampe. Natürlich kommt sie.", leadRole: "rope", safe: { label: "Schieben und sparen", effects: { energy: -2 }, text: "Energie −2" }, risk: { good: { effects: { energy: 3 }, text: "Energie +3" }, bad: { effects: { energy: -3 }, text: "Energie −3" } } },
  { title: "Das Gepäck wackelt", text: "Eine Tasche hat sich gelöst und schwingt verdächtig nah an den Speichen.", leadRole: "mechanic", safe: { label: "Neu verzurren", effects: { energy: -1 }, text: "Energie −1" }, risk: { good: { effects: { food: 1 }, text: "Proviant +1" }, bad: { effects: { energy: -2 }, text: "Energie −2" } } },
  { title: "Kuhherde auf der Straße", text: "Die Kühe haben Vorfahrt. Das scheint hier nicht verhandelbar.", leadRole: "navigator", safe: { label: "Warten", effects: { morale: -1 }, text: "Moral −1" }, risk: { good: { effects: { morale: 2 }, text: "Moral +2" }, bad: { effects: { energy: -1 }, text: "Energie −1" } } },
  { title: "Schuhsohle auf Wanderschaft", text: "Ein Schuh macht sich selbstständig. Der Fuß ist weniger begeistert.", leadRole: "mechanic", safe: { label: "Reparieren", effects: { energy: -1 }, text: "Energie −1" }, risk: { good: { effects: { energy: 2 }, text: "Energie +2" }, bad: { effects: { food: -1 }, text: "Proviant −1" } } },
  { title: "Abendrot am Hang", text: "Der Himmel wird rosa. Die Steigung bleibt leider dieselbe.", leadRole: "morale", safe: { label: "Kurz verschnaufen", effects: { energy: 1 }, text: "Energie +1" }, risk: { good: { effects: { morale: 2 }, text: "Moral +2" }, bad: { effects: { food: -1 }, text: "Proviant −1" } } },
  { title: "Der Campingplatz ist voll", text: "Alle Plätze belegt. Ein flaches Stück Wiese sieht plötzlich sehr einladend aus.", leadRole: "cook", safe: { label: "Einfaches Abendessen", effects: { food: -1 }, text: "Proviant −1" }, risk: { good: { effects: { morale: 2 }, text: "Moral +2" }, bad: { effects: { energy: -2 }, text: "Energie −2" } } },
  { title: "Aussicht mit Umweg", text: "Der Wegweiser verspricht einen tollen Blick und verschweigt den kleinen Umweg.", leadRole: "navigator", safe: { label: "Direkt weiter", effects: { morale: -1 }, text: "Moral −1" }, risk: { good: { effects: { morale: 2 }, text: "Moral +2" }, bad: { effects: { energy: -2 }, text: "Energie −2" } } },
  { title: "Abfahrt mit Respektabstand", text: "Die Straße fällt steil ab. Die Bremsen dürfen heute zeigen, was sie können.", leadRole: "rope", safe: { label: "Langsam rollen", effects: { energy: -1 }, text: "Energie −1" }, risk: { good: { effects: { energy: 2 }, text: "Energie +2" }, bad: { effects: { energy: -3 }, text: "Energie −3" } } },
  { title: "Regen im Anmarsch", text: "Die Wolken schließen sich. Das Wetter hat offenbar den kürzeren Weg gefunden.", leadRole: "navigator", safe: { label: "Schutz suchen", effects: { energy: -1 }, text: "Energie −1" }, risk: { good: { effects: { morale: 1 }, text: "Moral +1" }, bad: { effects: { energy: -3 }, text: "Energie −3" } } },
  { title: "Die Kette springt", text: "Ein Knacken, ein Ruck, dann ist die Kette neben statt auf dem Ritzel.", leadRole: "mechanic", safe: { label: "Sauber wieder auflegen", effects: { energy: -1 }, text: "Energie −1" }, risk: { good: { effects: { energy: 2 }, text: "Energie +2" }, bad: { effects: { energy: -3 }, text: "Energie −3" } } },
  { title: "Gipfelstau", text: "Kurz vor dem Gipfel wird es eng. Auch hier gibt es offenbar Stoßzeiten.", leadRole: "rope", safe: { label: "Warten und durchatmen", effects: { energy: 1 }, text: "Energie +1" }, risk: { good: { effects: { morale: 2 }, text: "Moral +2" }, bad: { effects: { morale: -2 }, text: "Moral −2" } } }
];
const SUMMIT_EVENTS = {
  leicht: [
    { title: "Unerwarteter Steilhang", text: "Der Weg zieht plötzlich steil an.", low: { energy: -1, food: -1 }, high: { energy: -2, food: -1 } },
    { title: "Wild gewordene Kuhherde", text: "Die Kühe kommen nicht nur aus dem Weg.", low: { energy: -1, food: -1 }, high: { energy: -2, food: -1 } },
    { title: "Rutschige Stufen", text: "Der Pfad ist nass und jedes Trittstück will prüfen.", low: { energy: -1, food: -1 }, high: { energy: -2, food: -1 } },
    { title: "Kurzer Nebel", text: "Die Sicht verschwindet, die Route bleibt nur eine Ahnung.", low: { energy: -1, food: -1 }, high: { energy: -2, food: -1 } },
    { title: "Lose Wegmarkierung", text: "Der rote Punkt zeigt plötzlich in die falsche Richtung.", low: { energy: -1, food: -1 }, high: { energy: -2, food: -1 } },
    { title: "Bachüberquerung", text: "Das Wasser ist kalt und die Steine sind glatt.", low: { energy: -1, food: -1 }, high: { energy: -2, food: -1 } },
    { title: "Starker Böenwind", text: "Eine Böe trifft euch genau von der Seite.", low: { energy: -1, food: -1 }, high: { energy: -2, food: -1 } },
    { title: "Schnee im Schatten", text: "Eine weiße Stelle blockiert den sonst trockenen Weg.", low: { energy: -1, food: -1 }, high: { energy: -2, food: -1 } }
  ],
  mittel: [
    { title: "Steilhang ohne Halt", text: "Die nächste Passage verlangt alle Kräfte.", low: { energy: -2, food: -1 }, high: { energy: -3, food: -2 } },
    { title: "Kuhherde am Felsband", text: "Die Herde steht genau auf dem schmalen Weg.", low: { energy: -2, food: -1 }, high: { energy: -3, food: -2 } },
    { title: "Felsrutsch", text: "Lose Steine machen das Weiterkommen unberechenbar.", low: { energy: -2, food: -1 }, high: { energy: -3, food: -2 } },
    { title: "Dichter Nebel", text: "Der Weg ist kaum noch zu erkennen.", low: { energy: -2, food: -1 }, high: { energy: -3, food: -2 } },
    { title: "Schneefeld mit Spalten", text: "Jeder Schritt braucht Konzentration.", low: { energy: -2, food: -1 }, high: { energy: -3, food: -2 } },
    { title: "Kalter Regenschauer", text: "Der Weg wird glatt und die Kleidung schwer.", low: { energy: -2, food: -1 }, high: { energy: -3, food: -2 } },
    { title: "Geröllkante", text: "Unter den Füßen verschiebt sich der Boden.", low: { energy: -2, food: -1 }, high: { energy: -3, food: -2 } },
    { title: "Abbruch der Route", text: "Der bekannte Weg endet überraschend.", low: { energy: -2, food: -1 }, high: { energy: -3, food: -2 } }
  ],
  schwer: [
    { title: "Ausgesetzter Steilhang", text: "Der Anstieg ist steil, lang und ohne Ausweichmöglichkeit.", low: { energy: -2, food: -1 }, high: { energy: -3, food: -2 } },
    { title: "Wütende Kuhherde", text: "Die Tiere sind nervös und versperren den Aufstieg.", low: { energy: -2, food: -1 }, high: { energy: -3, food: -2 } },
    { title: "Einsturzstelle", text: "Der Pfad ist unterbrochen und muss vorsichtig umgangen werden.", low: { energy: -2, food: -1 }, high: { energy: -3, food: -2 } },
    { title: "Weißer Nebel", text: "Ohne Sicht wird jede Entscheidung schwerer.", low: { energy: -2, food: -1 }, high: { energy: -3, food: -2 } },
    { title: "Gletscherbruch", text: "Die Eisfläche fordert sichere Schritte.", low: { energy: -2, food: -1 }, high: { energy: -3, food: -2 } },
    { title: "Blizzard", text: "Wind und Schnee greifen von allen Seiten an.", low: { energy: -2, food: -1 }, high: { energy: -3, food: -2 } },
    { title: "Schmale Eisrinne", text: "Nur ein schmaler Weg führt weiter.", low: { energy: -2, food: -1 }, high: { energy: -3, food: -2 } },
    { title: "Langer Höhenanstieg", text: "Die Luft wird dünner und jeder Schritt bleibt.", low: { energy: -2, food: -1 }, high: { energy: -3, food: -2 } }
  ]
};
const TUTORIAL = [
  ["Sieben Gipfel", "Ihr reist als Team durch sieben Alpenländer. Vor dem Start wählt ihr Würfelgröße (D4, D6, ..., D20) und Würfelart (analog/digital). Während der Tour könnt ihr sie über das Zahnrad ändern."],
  ["Drei gemeinsame Werte", "Energie, Proviant und Moral werden von allen geteilt. Sinkt eines davon auf 0, endet die Tour sofort."],
  ["Unterwegs", "Auf den Rad-Etappen zwischen den Gipfeln geschehen verschiedene Ereignisse. Bei jedem Ereignis besprecht ihr die sichere oder die riskante Option. Bei einem analogen Würfel tragt ihr das Ergebnis ein, bei einem digitalen Würfel würfelt das Spiel für euch. Die Ereignisse beeinflussen eure Ressourcen."],
  ["Rollen und Joker", "Jede Person wählt eine Rolle. Passend zur Rolle führt die Person das Ereignis an und würfelt. Jede Rolle hat einen Joker, den ihr einmal pro Tour einsetzen könnt."],
  ["Am Gipfel", "Jeder Gipfel hat eine feste Schwierigkeit und eine Anzahl von Ereignissen. Vor jedem Ereignis wird gewürfelt; der Wurf bestimmt die Energie- und Proviantkosten. Weiter zahlt diese Kosten, Umkehr kostet Moral. Direkt vor dem ersten Ereignis sind es −1 Moral, danach −3. Auf dem Gipfel ist Moral wieder auf Maximum."]
];
const TITLES = ["Talstation", "Hüttenhocker", "Hüttenhocker", "Wanderlust", "Wanderlust", "Gipfelstürmer", "Gipfelstürmer", "Vollsieg"];
const app = document.querySelector("#app");
const names = { energy: "Energie", food: "Proviant", morale: "Moral" };
let state = { screen: "menu" };
let modal = null;
let tutorialPointer = null;

const clamp = value => Math.max(0, Math.min(CONFIG.maxValue, value));
const rollDie = diceMax => 1 + Math.floor(Math.random() * diceMax);
const riskSuccessFrom = (diceMax = state.diceMax) => Math.ceil(diceMax / 2) + 1;
const riskOutcomeLabel = () => `1–${riskSuccessFrom() - 1} Pech · ${riskSuccessFrom()}–${state.diceMax} Glück`;
const summitEventCount = chapter => {
  const height = Number(CONFIG.chapters[chapter].height.replace(/\D/g, ""));
  if (height < 3000) return 2;
  if (height < 4200) return 3;
  return 4;
};
const summitLowRollMax = diceMax => Math.ceil(diceMax / 2);

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" })[character]);
}

function shuffled(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

function roleFor(roleId) { return ROLES.find(role => role.id === roleId); }
function roleOwnerIndex(roleId) { return state.participants.findIndex(player => player.role === roleId); }

function diceSettingsError(settings) {
  if (!Number.isInteger(settings.diceMax) || settings.diceMax < DICE_MIN || settings.diceMax > DICE_MAX_LIMIT) {
    return `Die Augenzahl muss eine ganze Zahl von ${DICE_MIN} bis ${DICE_MAX_LIMIT} sein.`;
  }
  if (!["digital", "physical"].includes(settings.diceMode)) return "Wählt eine Würfelart aus.";
  return "";
}

function renderDiceSettings(settings, scope) {
  const error = diceSettingsError(settings);
  return `<section class="dice-settings"><h2 class="setup-group-title">Würfel</h2><label for="${scope}-dice-max">Maximale Augenzahl</label><input id="${scope}-dice-max" data-dice-max="${scope}" type="number" min="${DICE_MIN}" max="${DICE_MAX_LIMIT}" step="1" value="${escapeHtml(settings.diceMax)}"><p class="section-copy">Ganze Zahl von ${DICE_MIN} bis ${DICE_MAX_LIMIT}.</p><div><p class="section-copy"><strong>Würfelart</strong></p><div class="segmented dice-mode" aria-label="Würfelart"><button class="segment" data-action="dice-mode" data-scope="${scope}" data-value="digital" aria-pressed="${settings.diceMode === "digital"}">Digital</button><button class="segment" data-action="dice-mode" data-scope="${scope}" data-value="physical" aria-pressed="${settings.diceMode === "physical"}">Analog</button></div><p class="section-copy">${settings.diceMode === "physical" ? "Ihr würfelt selbst und tragt das Ergebnis ein." : "Das Spiel würfelt für euch."}</p></div><p class="setup-error" data-dice-error="${scope}" role="status">${scope === "modal" ? error : ""}</p></section>`;
}

function setupError() {
  const diceError = diceSettingsError(state);
  if (diceError) return diceError;
  const normalizedNames = state.participants.map(player => player.name.trim().toLocaleLowerCase());
  if (state.participants.some(player => !player.name.trim())) return "Gebt allen einen Namen.";
  if (new Set(normalizedNames).size !== normalizedNames.length) return "Jeder Name muss eindeutig sein.";
  if (state.participants.some(player => !player.role)) return "Wählt für alle eine Rolle.";
  if (new Set(state.participants.map(player => player.role)).size !== state.participants.length) return "Jede Rolle kann nur einmal vergeben werden.";
  return "";
}

function openSetup() {
  const participants = state.participants?.map(player => ({ ...player })) ?? [];
  state = {
    screen: "setup",
    playerCount: Math.max(2, Math.min(5, participants.length || 3)),
    participants,
    diceMax: state.diceMax ?? 6,
    diceMode: state.diceMode ?? "digital"
  };
  while (state.participants.length < state.playerCount) state.participants.push({ name: "", role: "" });
  state.participants.length = state.playerCount;
  modal = null;
  render();
}

function openDiceSettings() {
  if (state.screen !== "game") return;
  modal = { type: "dice-settings", diceMax: state.diceMax, diceMode: state.diceMode };
  render();
}

function newGame(participants) {
  const { diceMax, diceMode } = state;
  state = {
    screen: "game", participants: participants.map(player => ({ ...player })), diceMax, diceMode, resources: { energy: CONFIG.startValue, food: CONFIG.startValue, morale: CONFIG.startValue },
    deck: shuffled(CARDS), chapter: 0, eventIndex: 0, phase: "event", currentCard: null,
    result: null, rolling: false, awaitingPhysicalRoll: false, activeRollDiceMax: null, activeRiskSuccessFrom: null, rollInputError: "",
    summitEvents: [], summitEventIndex: 0, currentSummitEvent: null, summitRoll: null, summitRollDiceMax: null, summitCost: null, summitStarted: false,
    summits: 0, chaptersCompleted: 0, chapterOutcomes: [], resolved: false, leaderConfirmed: false,
    leaderIndex: -1, leadHistory: [], usedJokers: Object.fromEntries(ROLES.map(role => [role.id, false])), notice: ""
  };
  modal = null;
  drawCard();
  render();
}

function prepareLeader(roleId) {
  state.leadRole = roleId;
  state.leaderIndex = roleOwnerIndex(roleId);
  state.leaderConfirmed = false;
}

function drawCard() {
  state.currentCard = state.deck.pop();
  state.phase = "event";
  state.result = null;
  state.resolved = false;
  state.notice = "";
  prepareLeader(state.currentCard.leadRole);
}

function confirmLeader(index = state.leaderIndex) {
  if (index < 0 || !state.participants[index] || state.leaderConfirmed) return;
  state.leaderIndex = index;
  state.leaderConfirmed = true;
  const player = state.participants[index];
  const scenario = state.phase === "event" ? state.currentCard.title : CONFIG.chapters[state.chapter].name;
  state.leadHistory.push({ name: player.name, role: roleFor(state.leadRole).name, scenario, chapter: state.chapter + 1, phase: state.phase });
  state.notice = "";
  render();
}

function changeResources(effects) {
  for (const [key, amount] of Object.entries(effects)) state.resources[key] = clamp(state.resources[key] + amount);
  const depleted = Object.keys(state.resources).find(key => state.resources[key] <= 0);
  if (depleted) {
    state.screen = "end";
    state.endReason = `${names[depleted]} ist aufgebraucht.`;
    state.lost = true;
  }
}

function finishEvent(outcome, roll = null, prefix = "") {
  changeResources(outcome.effects);
  state.result = { roll, copy: `${prefix}${roll ? `${roll} gewürfelt: ` : ""}${outcome.text}.` };
  state.rolling = false;
  state.awaitingPhysicalRoll = false;
  state.activeRollDiceMax = null;
  state.activeRiskSuccessFrom = null;
  state.rollInputError = "";
  state.resolved = true;
  render();
}

function applyCard(safe) {
  if (state.rolling || state.resolved || !state.leaderConfirmed) return;
  if (safe) {
    finishEvent(state.currentCard.safe, null, "Sicher gewählt: ");
    return;
  }
  if (state.diceMode === "physical") {
    state.awaitingPhysicalRoll = true;
    state.activeRollDiceMax = state.diceMax;
    state.activeRiskSuccessFrom = riskSuccessFrom(state.diceMax);
    state.rollInputError = "";
    render();
    return;
  }
  const rollDiceMax = state.diceMax;
  const successFrom = riskSuccessFrom(rollDiceMax);
  state.rolling = true;
  state.result = null;
  render();
  let ticks = 0;
  const die = setInterval(() => {
    ticks++;
    const dieElement = document.querySelector("#die");
    if (dieElement) dieElement.textContent = rollDie(rollDiceMax);
    if (ticks >= 10) {
      clearInterval(die);
      const roll = rollDie(rollDiceMax);
      const outcome = roll >= successFrom ? state.currentCard.risk.good : state.currentCard.risk.bad;
      finishEvent(outcome, roll);
    }
  }, 75);
}

function beginSummit() {
  state.phase = "summit";
  state.result = null;
  state.resolved = false;
  state.awaitingPhysicalRoll = false;
  state.activeRollDiceMax = null;
  state.activeRiskSuccessFrom = null;
  state.summitEvents = shuffled(SUMMIT_EVENTS[CONFIG.chapters[state.chapter].difficulty]).slice(0, summitEventCount(state.chapter));
  state.summitEventIndex = 0;
  state.currentSummitEvent = null;
  state.summitRoll = null;
  state.summitRollDiceMax = null;
  state.summitCost = null;
  state.summitStarted = false;
  state.notice = "";
  prepareLeader("rope");
}

function resolveSummitRoll(roll, diceMax) {
  const event = state.summitEvents[state.summitEventIndex];
  const cost = roll <= summitLowRollMax(diceMax) ? event.low : event.high;
  state.summitRoll = roll;
  state.summitRollDiceMax = diceMax;
  state.summitCost = { energy: cost.energy, food: cost.food };
  state.currentSummitEvent = event;
  state.summitStarted = true;
  state.rolling = false;
  state.awaitingPhysicalRoll = false;
  state.activeRollDiceMax = null;
  state.rollInputError = "";
  render();
}

function showSummitEvent() {
  if (state.rolling || state.resolved || !state.leaderConfirmed || state.currentSummitEvent) return;
  state.currentSummitEvent = state.summitEvents[state.summitEventIndex];
  state.summitStarted = true;
  render();
}

function startSummitEventRoll() {
  if (state.rolling || state.resolved || !state.leaderConfirmed) return;
  state.summitRoll = null;
  state.summitRollDiceMax = null;
  state.summitCost = null;
  if (state.diceMode === "physical") {
    state.awaitingPhysicalRoll = true;
    state.activeRollDiceMax = state.diceMax;
    state.rollInputError = "";
    render();
    return;
  }
  const rollDiceMax = state.diceMax;
  state.rolling = true;
  render();
  let ticks = 0;
  const die = setInterval(() => {
    ticks++;
    const dieElement = document.querySelector("#die");
    if (dieElement) dieElement.textContent = rollDie(rollDiceMax);
    if (ticks >= 10) {
      clearInterval(die);
      resolveSummitRoll(rollDie(rollDiceMax), rollDiceMax);
    }
  }, 75);
}

function submitPhysicalRoll() {
  if (!state.awaitingPhysicalRoll) return;
  const diceMax = state.activeRollDiceMax;
  const roll = Number(app.querySelector("#physical-roll")?.value);
  if (!Number.isInteger(roll) || roll < 1 || roll > diceMax) {
    state.rollInputError = `Gebt eine ganze Zahl von 1 bis ${diceMax} ein.`;
    render();
    return;
  }
  state.awaitingPhysicalRoll = false;
  state.rollInputError = "";
  if (state.phase === "event") {
    const outcome = roll >= state.activeRiskSuccessFrom ? state.currentCard.risk.good : state.currentCard.risk.bad;
    finishEvent(outcome, roll);
    return;
  }
  resolveSummitRoll(roll, diceMax);
}

function continueSummitEvent() {
  if (!state.currentSummitEvent || state.resolved) return;
  changeResources(state.summitCost);
  if (state.screen === "end") {
    render();
    return;
  }
  state.summitEventIndex++;
  state.currentSummitEvent = null;
  state.summitRoll = null;
  state.summitRollDiceMax = null;
  state.summitCost = null;
  if (state.summitEventIndex >= summitEventCount(state.chapter)) {
    completeSummit();
    return;
  }
  render();
}

function completeSummit() {
  const hill = CONFIG.chapters[state.chapter];
  state.summits++;
  state.chaptersCompleted = state.chapter + 1;
  state.chapterOutcomes[state.chapter] = "success";
  state.resources.morale = CONFIG.maxValue;
  state.result = {
    roll: null,
    copy: `Der Gipfel ist erreicht. Moral ist wieder auf Maximum. ${hill.fact}`,
    summit: true,
    outcome: "success"
  };
  state.resolved = true;
  render();
}

function retreatFromSummit() {
  if (!state.leaderConfirmed || state.resolved) return;
  const moraleCost = state.summitStarted ? 3 : 1;
  changeResources({ morale: -moraleCost });
  if (state.screen === "end") {
    render();
    return;
  }
  state.chaptersCompleted = state.chapter + 1;
  state.chapterOutcomes[state.chapter] = "retreated";
  state.currentSummitEvent = null;
  state.summitRoll = null;
  state.summitRollDiceMax = null;
  state.summitCost = null;
  state.result = { roll: null, copy: `Ihr kehrt gemeinsam um. Moral −${moraleCost}. ${CONFIG.chapters[state.chapter].fact} Der Gipfel zählt nicht.`, summit: true, outcome: "retreated" };
  state.resolved = true;
  render();
}

function advance() {
  if (state.screen === "end" || !state.resolved) return;
  state.notice = "";
  if (state.phase === "event") {
    state.eventIndex++;
    if (state.eventIndex >= CONFIG.cardsPerChapter) beginSummit();
    else drawCard();
  } else if (state.chapter + 1 >= CONFIG.chapters.length) {
    state.screen = "end";
    state.lost = false;
    state.endReason = "Ihr habt alle sieben Etappen bewältigt.";
  } else {
    state.chapter++;
    state.eventIndex = 0;
    drawCard();
  }
  render();
}

function canUseJoker(roleId) {
  if (state.screen !== "game" || state.usedJokers[roleId] || roleOwnerIndex(roleId) < 0) return false;
  if (roleId === "cook") return state.resources.food < CONFIG.maxValue;
  if (roleId === "morale") return state.resources.morale < CONFIG.maxValue;
  if (roleId === "mechanic") return state.phase === "event" && state.leaderConfirmed && !state.resolved && !state.rolling && !state.awaitingPhysicalRoll;
  if (roleId === "navigator") return state.phase === "event" && !state.leaderConfirmed && !state.resolved && state.deck.length > 0;
  if (roleId === "rope") return state.phase === "summit" && state.currentSummitEvent !== null && !state.resolved;
  return false;
}

function useJoker(roleId) {
  if (!canUseJoker(roleId)) return;
  const owner = state.participants[roleOwnerIndex(roleId)];
  state.usedJokers[roleId] = true;
  modal = null;
  if (roleId === "cook" || roleId === "morale") {
    const key = roleId === "cook" ? "food" : "morale";
    changeResources({ [key]: 3 });
    state.notice = `${owner.name} setzt den ${roleFor(roleId).name}-Joker ein: ${names[key]} +3.`;
    render();
  } else if (roleId === "mechanic") {
    finishEvent(state.currentCard.risk.good, null, "Mechaniker-Joker: ");
  } else if (roleId === "navigator") {
    drawCard();
    state.notice = `${owner.name} tauscht die Karte gegen eine neue.`;
    render();
  } else if (roleId === "rope") {
    state.notice = `${owner.name} nutzt den Seilführer-Joker. Noch einmal würfeln.`;
    startSummitEventRoll();
  }
}

function renderMenu() {
  return shell(`<main class="menu-screen">
    ${renderHeroScene(CONFIG.banner)}
    <div class="title-card"><span class="eyebrow">A CO-OP ADVENTURE</span><h1>Immer weiter</h1><p class="subtitle">${CONFIG.subtitle}</p></div>
    <div class="menu-actions"><button class="button" data-action="setup">Neues Spiel</button><button class="button secondary" data-action="tutorial">So wird gespielt</button><button class="button text" data-action="about">Über das Spiel</button></div><p class="menu-foot">Ein kooperatives Alpen-Abenteuer</p>
  </main>`);
}

function renderSetup() {
  const error = setupError();
  return shell(`<main class="setup-screen"><span class="eyebrow">Bevor es losgeht</span><h1 class="section-title">Spiel vorbereiten</h1><p class="section-copy">Stellt euer Team und die Würfelregeln für diese Tour ein.</p>
    <section class="setup-group"><h2 class="setup-group-title">Team</h2><p class="section-copy">Gruppengröße und Rollen</p><div class="segmented" aria-label="Gruppengröße">${[2,3,4,5].map(count => `<button class="segment" data-action="players" data-value="${count}" aria-pressed="${state.playerCount === count}">${count}</button>`).join("")}</div>
    <div class="role-list">${state.participants.map((player, index) => `<div class="player-config"><label for="player-name-${index}">Name</label><input id="player-name-${index}" data-player-name="${index}" maxlength="18" autocomplete="name" placeholder="Name" value="${escapeHtml(player.name)}"><label for="player-role-${index}">Rolle</label><select id="player-role-${index}" data-player-role="${index}"><option value="">Rolle wählen</option>${ROLES.map(role => { const taken = state.participants.some((other, otherIndex) => otherIndex !== index && other.role === role.id); return `<option value="${role.id}" ${player.role === role.id ? "selected" : ""} ${taken ? "disabled" : ""}>${role.name}${taken ? " · vergeben" : ""}</option>`; }).join("")}</select><span class="role-description">${player.role ? escapeHtml(roleFor(player.role).text) : ""}</span></div>`).join("")}</div></section>
    ${renderDiceSettings(state, "setup")}
    <p class="setup-error" role="status">${error}</p><div class="setup-footer"><button class="button" data-action="begin-game" ${error ? "disabled" : ""}>Auf geht's</button><button class="button text" data-action="menu">Zurück</button></div></main>`);
}

function renderLeaderPrompt() {
  const isEvent = state.phase === "event";
  const role = roleFor(state.leadRole);
  const title = isEvent ? state.currentCard.title : CONFIG.chapters[state.chapter].name;
  const scene = isEvent ? state.currentCard.text : CONFIG.chapters[state.chapter].scene;
  const owner = state.leaderIndex >= 0 ? state.participants[state.leaderIndex] : null;
  const leadPrompt = owner
    ? `<span class="leader-role">${role.name}</span><p class="leader-cue">${role.cue}</p><p class="leader-cue"><strong>${escapeHtml(owner.name)}</strong>, das sieht nach deinem Moment aus.</p><button class="button" data-action="confirm-leader">Ich übernehme</button>`
    : `<p class="leader-cue">${role.name} ist heute nicht dabei. Wer nimmt diesen Abschnitt in die Hand?</p><div class="leader-options">${state.participants.map((player, index) => `<button class="button secondary" data-action="choose-leader" data-value="${index}">${escapeHtml(player.name)}</button>`).join("")}</div>`;
  return `<section class="leader-card">${renderGameScene(isEvent ? "ride" : "climb")}<span class="eyebrow">${isEvent ? "Auf der Etappe" : "Am Gipfel"}</span><h2>${escapeHtml(title)}</h2><p class="leader-cue">${escapeHtml(scene)}</p>${leadPrompt}</section>`;
}

function renderGameScene(mode) {
  const hill = CONFIG.chapters[state.chapter];
  const eventStep = mode === "ride" ? state.eventIndex + 1 : state.summitEventIndex + 1;
  const eventTotal = mode === "ride" ? CONFIG.cardsPerChapter : summitEventCount(state.chapter);
  const label = mode === "ride"
    ? `RAD-ETAPPE · ${hill.country.toUpperCase()} · ETAPPE ${eventStep}/${CONFIG.cardsPerChapter}`
    : `BERGBESTEIGUNG · ${hill.country.toUpperCase()} · ETAPPE ${eventStep}/${eventTotal}`;
  return renderHeroScene(label);
}

function renderHeroScene(label) {
  return `<div class="hero-art" aria-label="${escapeHtml(label)}"><img class="h-layer h-sun" src="assets/hero/sun.svg" alt=""><img class="h-layer h-rays" src="assets/hero/rays.svg" alt=""><img class="h-layer h-clouds" src="assets/hero/clouds.svg" alt=""><div class="h-layer h-ridge"><img class="h-fill" src="assets/hero/ridge.svg" alt=""><img class="h-flag h-flag-a" style="left:calc(var(--u) * 82)" src="assets/hero/flag-a.svg" alt=""><img class="h-flag h-flag-b" style="left:calc(var(--u) * 82)" src="assets/hero/flag-b.svg" alt=""><img class="h-flag h-flag-a" style="left:calc(var(--u) * 242)" src="assets/hero/flag-a.svg" alt=""><img class="h-flag h-flag-b" style="left:calc(var(--u) * 242)" src="assets/hero/flag-b.svg" alt=""><img class="h-flag h-flag-a" style="left:calc(var(--u) * 402)" src="assets/hero/flag-a.svg" alt=""><img class="h-flag h-flag-b" style="left:calc(var(--u) * 402)" src="assets/hero/flag-b.svg" alt=""></div><img class="h-layer h-hills" src="assets/hero/hills.svg" alt=""><img class="h-layer h-ground" src="assets/hero/ground.svg" alt=""><img class="h-layer h-road" src="assets/hero/road.svg" alt=""><span class="hero-label">${escapeHtml(label)}</span></div>`;
}

function renderEvent() {
  const card = state.currentCard;
  const activeDiceMax = state.activeRollDiceMax ?? state.diceMax;
  let actions;
  if (state.awaitingPhysicalRoll) actions = `<div class="result-box roll-entry"><p class="result-copy">Würfelt mit eurem Würfel und tragt das Ergebnis ein (1–${activeDiceMax}).</p><label for="physical-roll">Gewürfelte Augenzahl</label><input id="physical-roll" type="number" min="1" max="${activeDiceMax}" step="1" inputmode="numeric"><button class="button" data-action="submit-physical-roll">Ergebnis bestätigen</button>${state.rollInputError ? `<p class="setup-error" role="alert">${escapeHtml(state.rollInputError)}</p>` : ""}</div>`;
  else if (state.rolling) actions = `<div class="result-box"><div id="die" class="die rolling">⚄</div><p class="result-copy">Der Würfel rollt …</p></div>`;
  else if (state.result) actions = `<div class="result-box"><div class="die">${state.result.roll ?? "✓"}</div><p class="result-copy">${state.result.copy}</p></div><button class="button" data-action="continue">Weiter</button>`;
  else actions = `<div class="event-choices"><button class="choice" data-action="safe"><strong><span>Sicher: ${card.safe.label}</span><span>›</span></strong><span>${card.safe.text}</span></button><button class="choice risky" data-action="risk"><strong><span>Riskant: 🎲</span><span>${riskOutcomeLabel()}</span></strong><span>Vielleicht ein Schub, vielleicht ein Dämpfer.</span></button></div>`;
  return `<section class="event-card ${state.result ? "compact-result" : ""}">${renderGameScene("ride")}<span class="eyebrow">Mit ${escapeHtml(state.participants[state.leaderIndex].name)} unterwegs</span><h2>${escapeHtml(card.title)}</h2><p>${escapeHtml(card.text)}</p><p class="leader-strip">${roleFor(state.leadRole).name} · ${escapeHtml(state.participants[state.leaderIndex].name)} hält das Handy</p>${state.notice ? `<p class="notice">${escapeHtml(state.notice)}</p>` : ""}${actions}</section>${!state.result && !state.rolling && !state.awaitingPhysicalRoll ? `<button class="button text" data-action="jokers">Joker ansehen</button>` : ""}`;
}

function renderSummit() {
  const hill = CONFIG.chapters[state.chapter];
  const leader = state.participants[state.leaderIndex];
  const activeDiceMax = state.activeRollDiceMax ?? state.diceMax;
  const eventCount = summitEventCount(state.chapter);
  let actions;
  if (state.currentSummitEvent && state.summitRoll === null) {
    let rollActions;
    if (state.awaitingPhysicalRoll) rollActions = `<div class="result-box roll-entry"><p class="result-copy">Würfelt mit eurem Würfel und tragt das Ergebnis ein (1–${activeDiceMax}).</p><label for="physical-roll">Gewürfelte Augenzahl</label><input id="physical-roll" type="number" min="1" max="${activeDiceMax}" step="1" inputmode="numeric"><button class="button" data-action="submit-physical-roll">Ergebnis bestätigen</button>${state.rollInputError ? `<p class="setup-error" role="alert">${escapeHtml(state.rollInputError)}</p>` : ""}</div>`;
    else if (state.rolling) rollActions = `<div class="result-box"><div id="die" class="die rolling">⚄</div><p class="result-copy">Der Würfel rollt …</p></div>`;
    else rollActions = `<div class="game-actions"><button class="button" data-action="roll-summit-event">Würfeln</button><button class="button secondary" data-action="retreat">Umkehren</button></div>`;
    actions = `<section class="event-card result-box"><h2>${escapeHtml(state.currentSummitEvent.title)}</h2><p>${escapeHtml(state.currentSummitEvent.text)}</p><p class="result-copy">Ein Würfelwurf entscheidet über niedrige oder hohe Energie- und Proviantkosten.</p>${rollActions}</section>`;
  }
  else if (state.currentSummitEvent) {
    const cost = state.summitCost;
    const lowRollMax = summitLowRollMax(state.summitRollDiceMax);
    const costLabel = state.summitRoll <= lowRollMax ? "Niedrige Kosten" : "Hohe Kosten";
    actions = `<section class="event-card result-box"><div class="die">${state.summitRoll}</div><h2>${escapeHtml(state.currentSummitEvent.title)}</h2><p>${escapeHtml(state.currentSummitEvent.text)}</p><p class="result-copy">${costLabel}: Energie −${Math.abs(cost.energy)}, Proviant −${Math.abs(cost.food)}.</p><div class="game-actions">${canUseJoker("rope") ? `<button class="button secondary" data-action="use-joker" data-value="rope">Seilführer-Joker einsetzen</button>` : ""}<button class="button" data-action="continue-summit-event">Weiter</button><button class="button secondary" data-action="retreat">Umkehren</button></div></section>`;
  }
  else if (state.result) {
    const summitResults = {
      success: { label: "Gipfel geschafft!", symbol: "✓" },
      failed: { label: "Gipfel nicht geschafft", symbol: "×" },
      retreated: { label: "Umgekehrt", symbol: "↶" }
    };
    const summitResult = summitResults[state.result.outcome];
    actions = `<section class="event-card result-box summit-result ${state.result.outcome}" aria-label="${summitResult.label}"><span class="summit-result-label">${summitResult.label}</span><div class="die">${state.result.roll ?? summitResult.symbol}</div><p class="result-copy">${state.result.copy}</p></section><button class="button" data-action="continue">${state.chapter === 6 ? "Auswertung ansehen" : "Nächste Etappe"}</button>`;
  }
  else if (state.summitStarted) actions = `<p class="summit-note">Ereignis ${state.summitEventIndex + 1} von ${eventCount}. Das nächste Ereignis wird angezeigt.</p><div class="game-actions"><button class="button" data-action="climb">Nächstes Ereignis zeigen</button><button class="button secondary" data-action="retreat">Umkehren</button></div>`;
  else actions = `<p class="summit-note">Direkte Umkehr vor dem ersten Ereignis kostet Moral −1.</p><div class="game-actions"><button class="button" data-action="climb">Besteigen</button><button class="button secondary" data-action="retreat">Umkehren</button></div>`;
  return `<section class="summit-card">${renderGameScene("climb")}<span class="eyebrow">Mit ${escapeHtml(leader.name)} am Seil</span><h2>${hill.name}</h2><p>${hill.height} · ${hill.country} · ${hill.difficulty} · ${eventCount} Ereignisse</p><p>${hill.scene}</p></section><p class="leader-strip">${roleFor(state.leadRole).name} · ${escapeHtml(leader.name)} hält das Handy</p>${state.notice ? `<p class="notice">${escapeHtml(state.notice)}</p>` : ""}${actions}${!state.result && !state.rolling && !state.awaitingPhysicalRoll && !state.currentSummitEvent ? `<button class="button text" data-action="jokers">Joker ansehen</button>` : ""}`;
}

function renderGame() {
  const hill = CONFIG.chapters[state.chapter];
  const eventStep = state.phase === "event"
    ? state.eventIndex + (state.resolved ? 1 : 0)
    : CONFIG.cardsPerChapter;
  const progressPercent = state.phase === "summit"
    ? ((state.chapter + 1) / CONFIG.chapters.length) * 100
    : ((state.chapter + eventStep / (CONFIG.cardsPerChapter + 1)) / CONFIG.chapters.length) * 100;
  const startStop = `<span class="route-stop route-start" aria-label="Start"><i>S</i><small>START</small></span>`;
  const routeStops = CONFIG.chapters.map((chapter, index) => {
    const outcome = state.chapterOutcomes[index];
    const status = index < state.chaptersCompleted
      ? outcome === "failed" ? "failed" : outcome === "retreated" ? "retreated" : "done"
      : index === state.chapter ? "current" : "";
    const symbol = status === "done" ? "✓" : status === "failed" ? "×" : status === "retreated" ? "↶" : index + 1;
    const statusLabel = status === "done" ? ", geschafft" : status === "failed" ? ", nicht geschafft" : status === "retreated" ? ", umgekehrt" : status === "current" ? ", aktuelle Etappe" : "";
    return `<span class="route-stop ${status}" aria-label="${escapeHtml(chapter.name)}${statusLabel}" title="${escapeHtml(chapter.name)}"><i>${symbol}</i><small>${chapter.code}</small></span>`;
  }).join("");
  const content = state.leaderConfirmed ? (state.phase === "event" ? renderEvent() : renderSummit()) : renderLeaderPrompt();
  return shell(`<main class="game-screen"><div class="game-top"><div class="chapter-heading"><h1 class="chapter-name">${hill.name}</h1><span class="chapter-height">${hill.height}</span></div>${resourceMarkup()}<div class="summit-counter"><b>${state.summits}</b><span>GIPFEL</span></div></div>
    <div class="game-content">${content}</div>
    <section class="journey-panel" aria-label="Tourfortschritt">
      <div class="journey-route"><div class="route-track"><i style="width:${progressPercent}%"></i></div><div class="route-stops">${startStop}${routeStops}</div></div>
    </section>
    </main>`, true, true, true, true);
}

function renderEnd() {
  const leadersButton = state.leadHistory.length ? `<button class="button secondary" data-action="leader-summary">Führungen ansehen</button>` : "";
  return shell(`<main class="end-screen"><span class="eyebrow">${state.lost ? "Tour beendet" : "Tour geschafft"}</span><h1>${state.lost ? "Tour abgebrochen!" : TITLES[state.summits]}</h1><p class="subtitle">${escapeHtml(state.endReason)}</p>
    <div class="end-stat"><span>Erreichte Gipfel</span><strong>${state.summits} / 7</strong></div><div class="end-stat"><span>Etappen geschafft</span><strong>${state.chaptersCompleted} / 7</strong></div><div class="end-stat"><span>Team</span><strong>${state.participants.map(player => escapeHtml(player.name)).join(", ")}</strong></div><div class="end-stat"><span>Energie · Proviant · Moral</span><strong>${state.resources.energy} · ${state.resources.food} · ${state.resources.morale}</strong></div>
    <div class="menu-actions">${leadersButton}<button class="button" data-action="setup">Nochmal los</button><button class="button secondary" data-action="menu">Zum Menü</button></div></main>`);
}

function renderTutorialModal() {
  const page = modal.page;
  return `<div class="modal-backdrop"><section class="modal tutorial-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><div><span class="eyebrow">So wird gespielt · ${page + 1} / ${TUTORIAL.length}</span><h2 id="modal-title">${TUTORIAL[page][0]}</h2></div><button class="icon-button" data-action="close-modal" aria-label="Schließen">×</button></div><p class="modal-copy">${TUTORIAL[page][1]}</p><div class="modal-foot"><button class="button text" data-action="tutorial-prev" ${page === 0 ? "disabled" : ""}>Zurück</button><div class="dots">${TUTORIAL.map((_, index) => `<i class="${index === page ? "active" : ""}"></i>`).join("")}</div><button class="button secondary" data-action="tutorial-next">${page === TUTORIAL.length - 1 ? "Fertig" : "Weiter"}</button></div></section></div>`;
}

function canUseJoker(roleId) {
  if (state.screen !== "game" || state.usedJokers[roleId] || roleOwnerIndex(roleId) < 0) return false;
  if (roleId === "cook") return state.resources.food < CONFIG.maxValue;
  if (roleId === "morale") return state.resources.morale < CONFIG.maxValue;
  if (roleId === "mechanic") return state.phase === "event" && state.leaderConfirmed && !state.resolved && !state.rolling;
  if (roleId === "navigator") return state.phase === "event" && !state.leaderConfirmed && !state.resolved && state.deck.length > 0;
  if (roleId === "rope") return state.phase === "summit" && state.currentSummitEvent !== null && !state.resolved;
  return false;
}

function renderJokersModal() {
  const items = ROLES.map(role => {
    const index = roleOwnerIndex(role.id);
    const owner = index >= 0 ? state.participants[index] : null;
    const used = state.usedJokers[role.id];
    const available = canUseJoker(role.id);
    const label = used ? "Schon eingesetzt" : !owner ? "Rolle unbesetzt" : available ? "Joker einsetzen" : "Jetzt nicht passend";
    return `<div class="joker-item"><strong>${role.name}${owner ? ` · ${escapeHtml(owner.name)}` : ""}</strong><p>${role.joker}</p><button class="button secondary" data-action="use-joker" data-value="${role.id}" ${available ? "" : "disabled"}>${label}</button></div>`;
  }).join("");
  return `<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><div><span class="eyebrow">Einmal pro Tour</span><h2 id="modal-title">Joker im Team</h2></div><button class="icon-button" data-action="close-modal" aria-label="Schließen">×</button></div><div class="joker-list">${items}</div></section></div>`;
}

function renderLeaderSummaryModal() {
  const summaries = state.participants.map(player => {
    const scenarios = state.leadHistory.filter(entry => entry.name === player.name);
    const entries = scenarios.map(entry => `Kapitel ${entry.chapter}: ${escapeHtml(entry.scenario)}`).join("<br>");
    return `<section><h3>${escapeHtml(player.name)} · ${roleFor(player.role).name} · ${scenarios.length} ${scenarios.length === 1 ? "Führung" : "Führungen"}</h3><p>${entries || "Hat diesmal keine Szene geführt."}</p></section>`;
  }).join("");
  return `<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><h2 id="modal-title">Wer hat was geführt?</h2><button class="icon-button" data-action="close-modal" aria-label="Schließen">×</button></div><div class="lead-log">${summaries}</div></section></div>`;
}

function renderDiceSettingsModal() {
  return `<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><h2 id="modal-title">Würfeleinstellungen</h2><button class="icon-button" data-action="cancel-settings" aria-label="Schließen">×</button></div><p class="modal-copy">Die Änderungen gelten ab dem nächsten Wurf. Ein bereits begonnener Wurf bleibt unverändert.</p>${renderDiceSettings(modal, "modal")}<div class="modal-foot"><button class="button secondary" data-action="cancel-settings">Abbrechen</button><button class="button" data-action="save-settings" ${diceSettingsError(modal) ? "disabled" : ""}>Übernehmen</button></div></section></div>`;
}

function renderModal() {
  if (!modal) return "";
  if (modal.type === "dice-settings") return renderDiceSettingsModal();
  if (modal.type === "exit") return `<div class="modal-backdrop"><section class="modal" role="alertdialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><h2 id="modal-title">Tour beenden?</h2></div><p class="modal-copy">Euer bisheriger Fortschritt geht verloren.</p><div class="modal-foot"><button class="button secondary" data-action="cancel-exit">Weiterspielen</button><button class="button danger" data-action="confirm-exit">Tour beenden</button></div></section></div>`;
  if (modal.type === "tutorial") return renderTutorialModal();
  if (modal.type === "jokers") return renderJokersModal();
  if (modal.type === "leaders") return renderLeaderSummaryModal();
  if (modal.type === "about") return `<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><h2 id="modal-title">Über das Spiel</h2><button class="icon-button" data-action="close-modal" aria-label="Schließen">×</button></div><p class="modal-copy">Ein kleines kooperatives Spiel zur Tour Project Green 7: sieben Gipfel, sieben Alpenländer und der Weg dazwischen. Für alle, die wissen: Es geht immer weiter.<br><br><em>Ein Weihnachtsgeschenk für Nino Schneyer</em></p></section></div>`;
  return "";
}

function render() {
  if (state.screen === "menu") app.innerHTML = renderMenu();
  else if (state.screen === "setup") app.innerHTML = renderSetup();
  else if (state.screen === "game") app.innerHTML = renderGame();
  else app.innerHTML = renderEnd();
  app.insertAdjacentHTML("beforeend", renderModal());
  const beginButton = app.querySelector('[data-action="begin-game"]');
  if (beginButton) beginButton.disabled = Boolean(setupError());
  const saveSettingsButton = app.querySelector('[data-action="save-settings"]');
  if (saveSettingsButton) saveSettingsButton.disabled = Boolean(diceSettingsError(modal));
}

app.addEventListener("input", event => {
  const diceInput = event.target.closest("[data-dice-max]");
  if (diceInput) {
    const value = diceInput.value === "" ? NaN : Number(diceInput.value);
    if (diceInput.dataset.diceMax === "modal" && modal?.type === "dice-settings") {
      modal.diceMax = value;
      const error = diceSettingsError(modal);
      app.querySelector('[data-dice-error="modal"]').textContent = error;
      app.querySelector('[data-action="save-settings"]').disabled = Boolean(error);
    } else if (diceInput.dataset.diceMax === "setup" && state.screen === "setup") {
      state.diceMax = value;
      const error = setupError();
      app.querySelector('[data-action="begin-game"]').disabled = Boolean(error);
      app.querySelector(".setup-error[role='status']").textContent = error;
    }
    return;
  }
  const nameInput = event.target.closest("[data-player-name]");
  if (!nameInput || state.screen !== "setup") return;
  state.participants[Number(nameInput.dataset.playerName)].name = nameInput.value;
  const error = setupError();
  app.querySelector('[data-action="begin-game"]').disabled = Boolean(error);
  app.querySelector(".setup-screen > .setup-error").textContent = error;
});

app.addEventListener("change", event => {
  const select = event.target.closest("[data-player-role]");
  if (!select || state.screen !== "setup") return;
  state.participants[Number(select.dataset.playerRole)].role = select.value;
  render();
});

app.addEventListener("pointerdown", event => {
  if (modal?.type === "tutorial") tutorialPointer = { x: event.clientX, y: event.clientY };
});

app.addEventListener("pointerup", event => {
  if (modal?.type !== "tutorial" || !tutorialPointer) return;
  const deltaX = event.clientX - tutorialPointer.x;
  const deltaY = event.clientY - tutorialPointer.y;
  tutorialPointer = null;
  if (Math.abs(deltaX) < 55 || Math.abs(deltaX) < Math.abs(deltaY)) return;
  modal.page = Math.max(0, Math.min(TUTORIAL.length - 1, modal.page + (deltaX < 0 ? 1 : -1)));
  render();
});

app.addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) { if (event.target.classList.contains("modal-backdrop")) modal = null, render(); return; }
  const action = button.dataset.action;
  if (action === "menu") { state = { screen: "menu" }; modal = null; }
  else if (action === "setup") openSetup();
  else if (action === "exit") modal = { type: "exit" };
  else if (action === "cancel-exit") modal = null;
  else if (action === "confirm-exit") { state = { screen: "menu" }; modal = null; }
  else if (action === "players") {
    const count = Number(button.dataset.value);
    while (state.participants.length < count) state.participants.push({ name: "", role: "" });
    state.participants.length = count;
    state.playerCount = count;
  }
  else if (action === "dice-mode") {
    if (button.dataset.scope === "modal" && modal?.type === "dice-settings") modal.diceMode = button.dataset.value;
    else state.diceMode = button.dataset.value;
  }
  else if (action === "settings") { openDiceSettings(); return; }
  else if (action === "save-settings") {
    if (modal?.type !== "dice-settings" || diceSettingsError(modal)) return;
    state.diceMax = modal.diceMax;
    state.diceMode = modal.diceMode;
    modal = null;
  }
  else if (action === "cancel-settings") modal = null;
  else if (action === "begin-game") { if (setupError()) return; newGame(state.participants); return; }
  else if (action === "confirm-leader") { confirmLeader(); return; }
  else if (action === "choose-leader") { confirmLeader(Number(button.dataset.value)); return; }
  else if (action === "safe") { applyCard(true); return; }
  else if (action === "risk") { applyCard(false); return; }
  else if (action === "submit-physical-roll") { submitPhysicalRoll(); return; }
  else if (action === "climb") { showSummitEvent(); return; }
  else if (action === "roll-summit-event") { startSummitEventRoll(); return; }
  else if (action === "retreat") { retreatFromSummit(); return; }
  else if (action === "continue-summit-event") { continueSummitEvent(); return; }
  else if (action === "use-joker") { useJoker(button.dataset.value); return; }
  else if (action === "jokers") modal = { type: "jokers" };
  else if (action === "leader-summary") modal = { type: "leaders" };
  else if (action === "tutorial") modal = { type: "tutorial", page: 0 };
  else if (action === "tutorial-next") { if (modal.page === TUTORIAL.length - 1) modal = null; else modal.page++; }
  else if (action === "tutorial-prev") modal.page = Math.max(0, modal.page - 1);
  else if (action === "about") modal = { type: "about" };
  else if (action === "close-modal") modal = null;
  else if (action === "continue") { advance(); return; }
  render();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && modal) { modal = null; render(); }
});

function shell(content, help = false, jokerButton = false, exitButton = false, settingsButton = false) {
  return `<div class="shell"><div class="topline"><div class="brand"><img class="brand-mark" src="assets/icons/icon.svg" alt=""><div class="brand-copy"><span class="brand-name">Project Green 7</span><span class="brand-tagline">Alpen-Expedition</span></div></div><div class="top-actions">${exitButton ? `<button class="icon-button" data-action="exit" aria-label="Tour beenden" title="Tour beenden">×</button>` : ""}${settingsButton ? `<button class="icon-button" data-action="settings" aria-label="Würfeleinstellungen ändern" title="Würfeleinstellungen">⚙</button>` : ""}${jokerButton ? `<button class="icon-button" data-action="jokers" aria-label="Joker ansehen" title="Joker ansehen">✳</button>` : ""}${help ? `<button class="icon-button" data-action="tutorial" aria-label="Hilfe öffnen">?</button>` : ""}</div></div>${content}</div>`;
}

function resourceMarkup() {
  return `<div class="stats">${Object.entries(state.resources).map(([key, value]) => `<div class="stat"><div class="stat-head"><span>${names[key]}</span><span class="stat-num">${value}</span></div><div class="meter"><b style="width:${value / CONFIG.maxValue * 100}%"></b></div></div>`).join("")}</div>`;
}

render();
