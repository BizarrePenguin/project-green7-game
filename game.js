const app = document.querySelector("#app");
const ACTIVE_COOKIE_PREFIX = "green7.active.";
const HISTORY_COOKIE_PREFIX = "green7.history.";
const LAST_DIFFICULTY_PREFIX = "green7.difficulty.";
const COOKIE_CHUNK_SIZE = 3000;
const HISTORY_LIMIT = 30;

function cookieValue(name) {
  const prefix = `${name}=`;
  const cookie = document.cookie.split("; ").find(entry => entry.startsWith(prefix));
  return cookie ? cookie.slice(prefix.length) : null;
}

function deleteCookie(name) {
  document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`;
}

function chunkCookieValue(value) {
  const chunks = [];
  let chunk = "";
  let encodedLength = 0;
  for (const character of value) {
    const characterLength = encodeURIComponent(character).length;
    if (chunk && encodedLength + characterLength > COOKIE_CHUNK_SIZE) {
      chunks.push(chunk);
      chunk = "";
      encodedLength = 0;
    }
    chunk += character;
    encodedLength += characterLength;
  }
  if (chunk) chunks.push(chunk);
  return chunks;
}

function writeCookieChunks(prefix, value) {
  const chunks = chunkCookieValue(JSON.stringify(value));
  let oldChunkCount = 0;
  while (cookieValue(`${prefix}${oldChunkCount}`) !== null) oldChunkCount++;
  chunks.forEach((chunk, index) => {
    document.cookie = `${prefix}${index}=${encodeURIComponent(chunk)}; Path=/; Max-Age=31536000; SameSite=Lax`;
  });
  for (let index = chunks.length; index < oldChunkCount; index++) deleteCookie(`${prefix}${index}`);
}

function readCookieChunks(prefix) {
  let value = "";
  let index = 0;
  while (true) {
    const chunk = cookieValue(`${prefix}${index}`);
    if (chunk === null) break;
    value += decodeURIComponent(chunk);
    index++;
  }
  return value || null;
}

function readStoredJson(prefix, label) {
  try {
    const value = readCookieChunks(prefix);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    console.warn(`Die gespeicherte ${label} konnte nicht gelesen werden.`, error);
    let index = 0;
    while (cookieValue(`${prefix}${index}`) !== null) {
      deleteCookie(`${prefix}${index}`);
      index++;
    }
    return null;
  }
}

function normalizeRestoredSession(session) {
  if (!session || typeof session !== "object" || !["game", "end"].includes(session.screen)) return null;
  if (!Array.isArray(session.participants) || !session.resources) return null;
  if (!validDifficulty(session.difficulty)) session.difficulty = lastDifficulty ?? defaultDifficulty();
  if (session.rolling) {
    session.rolling = false;
    session.result = null;
  }
  return session;
}

function difficultyNames() {
  return Object.keys(CONFIG.difficultyScale);
}

function defaultDifficulty() {
  const names = difficultyNames();
  return names[Math.floor(names.length / 2)];
}

function validDifficulty(name) {
  return typeof name === "string" && Object.hasOwn(CONFIG.difficultyScale, name);
}

function createSessionId() {
  return typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function readHistory() {
  const stored = readStoredJson(HISTORY_COOKIE_PREFIX, "Spielhistorie");
  return Array.isArray(stored) ? stored : [];
}

function archiveCurrentGame() {
  if (!state.sessionId || history.some(game => game.id === state.sessionId)) return;
  history.unshift({
    id: state.sessionId,
    startedAt: state.startedAt,
    completedAt: new Date().toISOString(),
    lost: Boolean(state.lost),
    endReason: state.endReason,
    summits: state.summits,
    chaptersCompleted: state.chaptersCompleted,
    team: state.participants.map(player => player.name),
    resources: { ...state.resources },
    mode: state.mode
  });
  history = history.slice(0, HISTORY_LIMIT);
  writeCookieChunks(HISTORY_COOKIE_PREFIX, history);
}

function clearActiveCookies() {
  activeSession = null;
  let index = 0;
  while (cookieValue(`${ACTIVE_COOKIE_PREFIX}${index}`) !== null) {
    deleteCookie(`${ACTIVE_COOKIE_PREFIX}${index}`);
    index++;
  }
}

function abandonCurrentGame() {
  if (state.screen !== "game") return;
  state.lost = true;
  state.endReason = UI_TEXTS.exit.aborted;
  archiveCurrentGame();
  clearActiveCookies();
  state = { screen: "menu" };
  modal = null;
}

function persistCurrentState() {
  if (state.screen === "game") {
    activeSession = state;
    writeCookieChunks(ACTIVE_COOKIE_PREFIX, state);
  } else if (state.screen === "end") {
    archiveCurrentGame();
    clearActiveCookies();
  }
}

let lastDifficulty = readStoredJson(LAST_DIFFICULTY_PREFIX, "Schwierigkeit");
if (!validDifficulty(lastDifficulty)) lastDifficulty = null;
let activeSession = normalizeRestoredSession(readStoredJson(ACTIVE_COOKIE_PREFIX, "Spielstand"));
let history = readHistory();
let state = activeSession ?? { screen: "menu" };
let gameConfig = state.screen === "game" || state.screen === "end"
  ? createGameConfig(state.difficulty)
  : null;
let modal = null;
let tutorialPointer = null;

const resourceEffectText = effects => Object.entries(effects)
  .map(([key, amount]) => {
    return `${RESOURCE_NAMES[key]} ${amount < 0 ? "−" : "+"}${Math.abs(amount)}`;
  })
  .join(", ");
const rollDie = diceMax => 1 + Math.floor(Math.random() * diceMax);
const riskSuccessFrom = (diceMax = state.diceMax) => Math.ceil(diceMax / 2) + 1;
const riskOutcomeLabel = () => `1–${riskSuccessFrom() - 1} ${UI_TEXTS.event.badLuck} · ${riskSuccessFrom()}–${state.diceMax} ${UI_TEXTS.event.goodLuck}`;
const summitEventCount = chapter => {
  const height = Number(CONFIG.chapters[chapter].height.replace(/\D/g, ""));
  if (height < 3000) return 2;
  if (height < 4200) return 3;
  return 4;
};
const summitLowRollMax = diceMax => Math.floor(diceMax * 2 / 3);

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

function roleFor(roleId) { return (gameConfig?.roles ?? ROLES).find(role => role.id === roleId); }
function roleOwnerIndex(roleId) { return state.participants.findIndex(player => player.role === roleId); }
function suggestedSoloName() {
  return CONFIG.soloNames[Math.floor(Math.random() * CONFIG.soloNames.length)];
}

function diceSettingsError(settings) {
  if (!Number.isInteger(settings.diceMax) || settings.diceMax < DICE_MIN || settings.diceMax > DICE_MAX_LIMIT) {
    return UI_TEXTS.dice.rangeError(DICE_MIN, DICE_MAX_LIMIT);
  }
  if (!["digital", "physical"].includes(settings.diceMode)) return UI_TEXTS.dice.modeError;
  return "";
}

function renderDiceSettings(settings, scope) {
  const error = diceSettingsError(settings);
  return `<section class="dice-settings"><h2 class="setup-group-title">${UI_TEXTS.dice.title}</h2><label for="${scope}-dice-max">${UI_TEXTS.dice.maxLabel}</label><input id="${scope}-dice-max" data-dice-max="${scope}" type="number" min="${DICE_MIN}" max="${DICE_MAX_LIMIT}" step="1" value="${escapeHtml(settings.diceMax)}"><p class="section-copy">${UI_TEXTS.dice.integerHint(DICE_MIN, DICE_MAX_LIMIT)}</p><div><p class="section-copy"><strong>${UI_TEXTS.dice.modeLabel}</strong></p><div class="segmented dice-mode" aria-label="${UI_TEXTS.dice.modeLabel}"><button class="segment" data-action="dice-mode" data-scope="${scope}" data-value="digital" aria-pressed="${settings.diceMode === "digital"}">${UI_TEXTS.dice.digital}</button><button class="segment" data-action="dice-mode" data-scope="${scope}" data-value="physical" aria-pressed="${settings.diceMode === "physical"}">${UI_TEXTS.dice.physical}</button></div><p class="section-copy">${settings.diceMode === "physical" ? UI_TEXTS.dice.physicalHelp : UI_TEXTS.dice.digitalHelp}</p></div><p class="setup-error" data-dice-error="${scope}" role="status">${scope === "modal" ? error : ""}</p></section>`;
}

function setupError() {
  const diceError = diceSettingsError(state);
  if (diceError) return diceError;
  const normalizedNames = state.participants.map(player => player.name.trim().toLocaleLowerCase());
  if (state.mode !== "solo" && state.participants.some(player => !player.name.trim())) return UI_TEXTS.validation.missingName;
  if (state.mode !== "solo" && new Set(normalizedNames).size !== normalizedNames.length) return UI_TEXTS.validation.distinctNames;
  if (state.participants.some(player => !player.role)) return UI_TEXTS.validation.missingRole;
  if (new Set(state.participants.map(player => player.role)).size !== state.participants.length) return UI_TEXTS.validation.distinctRoles;
  return "";
}

function openSetup() {
  const participants = state.participants?.map(player => ({ ...player })) ?? [];
  const mode = state.mode ?? (participants.length === 1 ? "solo" : "team");
  const soloNameSuggestion = state.soloNameSuggestion ?? (mode === "solo" ? suggestedSoloName() : undefined);
  state = {
    screen: "setup",
    mode,
    playerCount: mode === "solo" ? 1 : Math.max(2, Math.min(5, participants.length || 3)),
    participants,
    soloNameSuggestion,
    diceMax: state.diceMax ?? 6,
    diceMode: state.diceMode ?? "digital",
    difficulty: validDifficulty(state.difficulty) ? state.difficulty : lastDifficulty ?? defaultDifficulty()
  };
  if (mode === "solo") state.participants.length = 1;
  while (state.participants.length < state.playerCount) state.participants.push({ name: "", role: "" });
  state.participants.length = state.playerCount;
  if (mode === "solo" && !state.participants[0].name.trim()) state.participants[0].name = soloNameSuggestion;
  modal = null;
  render();
}

function openDiceSettings() {
  if (state.screen !== "game") return;
  modal = { type: "dice-settings", diceMax: state.diceMax, diceMode: state.diceMode };
  render();
}

function newGame(participants) {
  const { diceMax, diceMode, difficulty } = state;
  lastDifficulty = difficulty;
  writeCookieChunks(LAST_DIFFICULTY_PREFIX, difficulty);
  gameConfig = createGameConfig(difficulty);
  const gameParticipants = participants.map(player => ({
    ...player,
    name: player.name.trim() || state.soloNameSuggestion
  }));
  state = {
    screen: "game", sessionId: createSessionId(), startedAt: new Date().toISOString(), mode: state.mode, participants: gameParticipants, diceMax, diceMode, difficulty, resources: { energy: gameConfig.startValue, food: gameConfig.startValue, morale: gameConfig.startValue },
    deck: shuffled(gameConfig.cards), chapter: 0, eventIndex: 0, phase: "event", currentCard: null,
    result: null, rolling: false, awaitingPhysicalRoll: false, activeRollDiceMax: null, activeRiskSuccessFrom: null, rollInputError: "",
    summitEvents: [], summitEventIndex: 0, currentSummitEvent: null, summitRoll: null, summitRollDiceMax: null, summitCost: null, summitStarted: false,
    summits: 0, chaptersCompleted: 0, chapterOutcomes: [], resolved: false, leaderConfirmed: false,
    leaderIndex: -1, leadHistory: [], usedJokers: Object.fromEntries(gameConfig.roles.map(role => [role.id, false])), notice: ""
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

function recordLeader(index) {
  const player = state.participants[index];
  const scenario = state.phase === "event" ? state.currentCard.title : CONFIG.chapters[state.chapter].name;
  state.leadHistory.push({ name: player.name, role: roleFor(state.leadRole).name, scenario, chapter: state.chapter + 1, phase: state.phase });
}

function confirmSoloLeader() {
  if (state.mode !== "solo" || state.leaderConfirmed) return;
  state.leaderIndex = 0;
  state.leaderConfirmed = true;
  recordLeader(0);
}

function drawCard() {
  state.currentCard = state.deck.pop();
  state.phase = "event";
  state.result = null;
  state.resolved = false;
  state.notice = "";
  prepareLeader(state.currentCard.leadRole);
  confirmSoloLeader();
}

function confirmLeader(index = state.leaderIndex) {
  if (index < 0 || !state.participants[index] || state.leaderConfirmed) return;
  state.leaderIndex = index;
  state.leaderConfirmed = true;
  recordLeader(index);
  state.notice = "";
  render();
}

function changeResources(effects) {
  for (const [key, amount] of Object.entries(effects)) {
    state.resources[key] = clamp(state.resources[key] + amount, gameConfig.maxValue);
  }
  const depleted = Object.keys(state.resources).find(key => state.resources[key] <= 0);
  if (depleted) {
    state.screen = "end";
    state.endReason = UI_TEXTS.notices.depleted(RESOURCE_NAMES[depleted]);
    state.lost = true;
  }
}

function finishEvent(outcome, roll = null, prefix = "") {
  changeResources(outcome.effects);
  state.result = { roll, copy: `${prefix}${roll ? `${roll} ${UI_TEXTS.event.rolledSuffix}` : ""}${resourceEffectText(outcome.effects)}.` };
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
    finishEvent(state.currentCard.safe, null, UI_TEXTS.event.safePrefix);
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
  state.summitEvents = shuffled(gameConfig.summitEvents[CONFIG.chapters[state.chapter].difficulty]).slice(0, summitEventCount(state.chapter));
  state.summitEventIndex = 0;
  state.currentSummitEvent = null;
  state.summitRoll = null;
  state.summitRollDiceMax = null;
  state.summitCost = null;
  state.summitStarted = false;
  state.notice = "";
  prepareLeader("rope");
  confirmSoloLeader();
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
    state.rollInputError = UI_TEXTS.validation.physicalRoll(diceMax);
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
  state.resources.morale = gameConfig.maxValue;
  state.result = {
    roll: null,
    copy: UI_TEXTS.summit.summitReached,
    summit: true,
    outcome: "success"
  };
  state.resolved = true;
  render();
}

function retreatFromSummit() {
  if (!state.leaderConfirmed || state.resolved) return;
  const moraleCost = state.summitStarted ? gameConfig.summitRetreatCosts.started : gameConfig.summitRetreatCosts.direct;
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
  state.result = { roll: null, copy: `${UI_TEXTS.summit.retreatResult} ${resourceEffectText({ morale: -moraleCost })}. ${UI_TEXTS.summit.summitNotCounted}`, summit: true, outcome: "retreated" };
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
    state.endReason = UI_TEXTS.end.allStagesCompleted;
  } else {
    state.chapter++;
    state.eventIndex = 0;
    drawCard();
  }
  render();
}

function canUseJoker(roleId) {
  if (state.screen !== "game" || state.usedJokers[roleId] || roleOwnerIndex(roleId) < 0) return false;
  if (roleId === "cook") return state.resources.food < gameConfig.maxValue;
  if (roleId === "morale") return state.resources.morale < gameConfig.maxValue;
  if (roleId === "mechanic") return state.phase === "event" && state.leaderConfirmed && !state.resolved && !state.rolling && !state.awaitingPhysicalRoll;
  if (roleId === "navigator") return state.phase === "event" && (state.mode === "solo" || !state.leaderConfirmed) && !state.resolved && state.deck.length > 0;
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
    const effects = roleFor(roleId).jokerEffect;
    changeResources(effects);
    state.notice = UI_TEXTS.notices.resourceJoker(owner.name, roleFor(roleId).name, resourceEffectText(effects));
    render();
  } else if (roleId === "mechanic") {
    finishEvent(state.currentCard.risk.good, null, UI_TEXTS.notices.mechanicJoker);
  } else if (roleId === "navigator") {
    drawCard();
    state.notice = UI_TEXTS.notices.cardExchange(owner.name);
    render();
  } else if (roleId === "rope") {
    state.notice = UI_TEXTS.notices.ropeJoker(owner.name);
    startSummitEventRoll();
  }
}

function renderMenu() {
  const resumeButton = activeSession ? `<button class="button" data-action="resume">${UI_TEXTS.menu.resume}</button>` : "";
  const historyButton = history.length ? `<button class="button secondary" data-action="history">${UI_TEXTS.menu.history}</button>` : "";
  return shell(`<main class="menu-screen">
    ${renderHeroScene(CONFIG.banner)}
    <div class="title-card"><span class="eyebrow">${UI_TEXTS.menu.eyebrow}</span><h1>${UI_TEXTS.menu.title}</h1><p class="subtitle">${CONFIG.subtitle}</p></div>
    <div class="menu-actions">${resumeButton}<button class="button" data-action="setup">${UI_TEXTS.menu.newGame}</button>${historyButton}<button class="button secondary" data-action="tutorial">${UI_TEXTS.menu.tutorial}</button><button class="button text" data-action="about">${UI_TEXTS.menu.about}</button></div><p class="menu-foot">${UI_TEXTS.menu.foot}</p>
  </main>`);
}

function renderSetup() {
  const error = setupError();
  const playerConfigs = state.participants.map((player, index) => {
    const roleConfig = `<label for="player-role-${index}">${UI_TEXTS.setup.roleLabel}</label><select id="player-role-${index}" data-player-role="${index}"><option value="">${UI_TEXTS.setup.rolePlaceholder}</option>${ROLES.map(role => { const taken = state.participants.some((other, otherIndex) => otherIndex !== index && other.role === role.id); return `<option value="${role.id}" ${player.role === role.id ? "selected" : ""} ${taken ? "disabled" : ""}>${role.name}${taken ? ` · ${UI_TEXTS.setup.roleAssigned}` : ""}</option>`; }).join("")}</select><span class="role-description">${player.role ? escapeHtml(roleFor(player.role).text) : ""}</span>`;
    return `<div class="player-config"><label for="player-name-${index}">${UI_TEXTS.setup.nameLabel}</label><input id="player-name-${index}" data-player-name="${index}" maxlength="18" autocomplete="name" placeholder="${UI_TEXTS.setup.namePlaceholder}" value="${escapeHtml(player.name)}">${roleConfig}</div>`;
  }).join("");
  const difficultyButtons = difficultyNames().map(name =>
    `<button class="segment" data-action="difficulty" data-value="${escapeHtml(name)}" aria-pressed="${state.difficulty === name}">${escapeHtml(name)}</button>`
  ).join("");
  return shell(`<main class="setup-screen"><span class="eyebrow">${UI_TEXTS.setup.eyebrow}</span><h1 class="section-title">${UI_TEXTS.setup.title}</h1><p class="section-copy">${UI_TEXTS.setup.copy}</p>
    <section class="setup-group"><h2 class="setup-group-title">${UI_TEXTS.setup.modeTitle}</h2><p class="section-copy">${UI_TEXTS.setup.modeCopy}</p><div class="segmented" aria-label="${UI_TEXTS.setup.modeTitle}"><button class="segment" data-action="mode" data-value="team" aria-pressed="${state.mode === "team"}">${UI_TEXTS.setup.team}</button><button class="segment" data-action="mode" data-value="solo" aria-pressed="${state.mode === "solo"}">${UI_TEXTS.setup.solo}</button></div></section>
    <section class="setup-group"><h2 class="setup-group-title">${state.mode === "solo" ? UI_TEXTS.setup.solo : UI_TEXTS.setup.teamTitle}</h2><p class="section-copy">${state.mode === "solo" ? UI_TEXTS.setup.soloCopy : UI_TEXTS.setup.teamCopy}</p>${state.mode === "team" ? `<div class="segmented" aria-label="${UI_TEXTS.setup.teamCopy}">${[2,3,4,5].map(count => `<button class="segment" data-action="players" data-value="${count}" aria-pressed="${state.playerCount === count}">${count}</button>`).join("")}</div>` : ""}
    <div class="role-list">${playerConfigs}</div></section>
    <section class="setup-group"><h2 class="setup-group-title">${UI_TEXTS.difficulty.title}</h2><p class="section-copy">${UI_TEXTS.difficulty.copy}</p><div class="segmented" style="grid-template-columns: repeat(${difficultyNames().length}, 1fr)" aria-label="${UI_TEXTS.difficulty.title}">${difficultyButtons}</div></section>
    ${renderDiceSettings(state, "setup")}
    <p class="setup-error" role="status">${error}</p><div class="setup-footer"><button class="button" data-action="begin-game" ${error ? "disabled" : ""}>${UI_TEXTS.setup.start}</button><button class="button text" data-action="menu">${UI_TEXTS.setup.back}</button></div></main>`);
}

function renderLeaderPrompt() {
  const isEvent = state.phase === "event";
  const role = roleFor(state.leadRole);
  const title = isEvent ? state.currentCard.title : CONFIG.chapters[state.chapter].name;
  const scene = isEvent ? state.currentCard.text : CONFIG.chapters[state.chapter].scene;
  const owner = state.leaderIndex >= 0 ? state.participants[state.leaderIndex] : null;
  const leadPrompt = owner
    ? `<span class="leader-role">${role.name}</span><p class="leader-cue">${role.cue}</p><p class="leader-cue"><strong>${escapeHtml(owner.name)}</strong>, ${UI_TEXTS.leader.moment}</p><button class="button" data-action="confirm-leader">${UI_TEXTS.leader.takesOver}</button>`
    : `<p class="leader-cue">${role.name} ${UI_TEXTS.leader.missingRole}</p><div class="leader-options">${state.participants.map((player, index) => `<button class="button secondary" data-action="choose-leader" data-value="${index}">${escapeHtml(player.name)}</button>`).join("")}</div>`;
  return `<span class="eyebrow">${isEvent ? UI_TEXTS.leader.onStage : UI_TEXTS.leader.onSummit}</span><h2>${escapeHtml(title)}</h2><p class="leader-cue">${escapeHtml(scene)}</p>${leadPrompt}`;
}

function renderGameScene(mode) {
  const hill = CONFIG.chapters[state.chapter];
  const eventStep = mode === "ride" ? state.eventIndex + 1 : state.summitEventIndex + 1;
  const eventTotal = mode === "ride" ? CONFIG.cardsPerChapter : summitEventCount(state.chapter);
  const label = mode === "ride"
    ? `${UI_TEXTS.leader.rideLabel} · ${hill.country.toUpperCase()} · ${UI_TEXTS.leader.stage} ${eventStep}/${CONFIG.cardsPerChapter}`
    : `${UI_TEXTS.leader.climbLabel} · ${hill.country.toUpperCase()} · ${UI_TEXTS.leader.stage} ${eventStep}/${eventTotal}`;
  const sceneKey = `${mode}:${state.chapter}`;
  return mode === "climb" ? renderClimbScene(label, sceneKey) : renderHeroScene(label, sceneKey);
}

function renderClimbScene(label, sceneKey) {
  return `<div class="hero-art climb-art" data-scene-key="${sceneKey}" aria-label="${escapeHtml(label)}"><div class="c-layer c-far-track" aria-hidden="true"><img src="assets/climb/climb-far.svg" alt=""><img src="assets/climb/climb-far.svg" alt=""><img src="assets/climb/climb-far.svg" alt=""></div><img class="c-layer c-rocks" src="assets/climb/climb-rocks.svg" alt=""><div class="c-layer c-snow-track c-snow-far" aria-hidden="true"><img src="assets/climb/climb-snow.svg" alt=""><img src="assets/climb/climb-snow.svg" alt=""><img src="assets/climb/climb-snow.svg" alt=""></div><div class="c-layer c-snow-track c-snow-mid" aria-hidden="true"><img src="assets/climb/climb-snow.svg" alt=""><img src="assets/climb/climb-snow.svg" alt=""><img src="assets/climb/climb-snow.svg" alt=""></div><div class="c-layer c-snow-track c-snow-near" aria-hidden="true"><img src="assets/climb/climb-snow.svg" alt=""><img src="assets/climb/climb-snow.svg" alt=""><img src="assets/climb/climb-snow.svg" alt=""></div><img class="c-layer c-slope" src="assets/climb/climb-slope.svg" alt=""><img class="c-layer c-climber" src="assets/climb/climbers-a.svg" alt=""><img class="c-layer c-climber c-climber-b" src="assets/climb/climbers-b.svg" alt=""><span class="hero-label">${escapeHtml(label)}</span></div>`;
}

function renderHeroScene(label, sceneKey) {
  return `<div class="hero-art" data-scene-key="${sceneKey}" aria-label="${escapeHtml(label)}"><img class="h-layer h-sun" src="assets/hero/sun.svg" alt=""><img class="h-layer h-rays" src="assets/hero/rays.svg" alt=""><img class="h-layer h-clouds" src="assets/hero/clouds.svg" alt=""><div class="h-layer h-ridge"><img class="h-fill" src="assets/hero/ridge.svg" alt=""><img class="h-flag h-flag-a" style="left:calc(var(--u) * 82)" src="assets/hero/flag-a.svg" alt=""><img class="h-flag h-flag-b" style="left:calc(var(--u) * 82)" src="assets/hero/flag-b.svg" alt=""><img class="h-flag h-flag-a" style="left:calc(var(--u) * 242)" src="assets/hero/flag-a.svg" alt=""><img class="h-flag h-flag-b" style="left:calc(var(--u) * 242)" src="assets/hero/flag-b.svg" alt=""><img class="h-flag h-flag-a" style="left:calc(var(--u) * 402)" src="assets/hero/flag-a.svg" alt=""><img class="h-flag h-flag-b" style="left:calc(var(--u) * 402)" src="assets/hero/flag-b.svg" alt=""></div><img class="h-layer h-hills" src="assets/hero/hills.svg" alt=""><img class="h-layer h-ground" src="assets/hero/ground.svg" alt=""><img class="h-layer h-road" src="assets/hero/road.svg" alt=""><span class="hero-label">${escapeHtml(label)}</span></div>`;
}

function renderEvent() {
  const card = state.currentCard;
  const activeDiceMax = state.activeRollDiceMax ?? state.diceMax;
  const participant = state.participants[state.leaderIndex];
  let actions;
  if (state.awaitingPhysicalRoll) actions = `<div class="result-box roll-entry"><p class="result-copy">${UI_TEXTS.event.physicalPrompt} (1–${activeDiceMax}).</p><label for="physical-roll">${UI_TEXTS.event.physicalLabel}</label><input id="physical-roll" type="number" min="1" max="${activeDiceMax}" step="1" inputmode="numeric"><button class="button" data-action="submit-physical-roll">${UI_TEXTS.event.confirmRoll}</button>${state.rollInputError ? `<p class="setup-error" role="alert">${escapeHtml(state.rollInputError)}</p>` : ""}</div>`;
  else if (state.rolling) actions = `<div class="result-box"><div id="die" class="die rolling">⚄</div><p class="result-copy">${UI_TEXTS.event.rolling}</p></div>`;
  else if (state.result) actions = `<div class="result-box"><div class="die">${state.result.roll ?? "✓"}</div><p class="result-copy">${state.result.copy}</p></div><button class="button" data-action="continue">${UI_TEXTS.event.continue}</button>`;
  else actions = `<div class="event-choices"><button class="choice" data-action="safe"><strong><span>${UI_TEXTS.event.safeLabel}: ${card.safe.label}</span><span>›</span></strong><span>${resourceEffectText(card.safe.effects)}</span></button><button class="choice risky" data-action="risk"><strong><span>${UI_TEXTS.event.riskLabel}: 🎲</span><span>${riskOutcomeLabel()}</span></strong><span>${UI_TEXTS.event.riskHint}</span></button></div>`;
  return `<span class="eyebrow">${UI_TEXTS.event.withLeader} ${escapeHtml(participant.name)} ${UI_TEXTS.event.onTheRoad}</span><h2>${escapeHtml(card.title)}</h2><p>${escapeHtml(card.text)}</p><p class="leader-strip">${escapeHtml(UI_TEXTS.event.roleNeeded(roleFor(state.leadRole)))} · ${escapeHtml(UI_TEXTS.event.holdsPhone(participant))}</p>${state.notice ? `<p class="notice">${escapeHtml(state.notice)}</p>` : ""}${actions}${!state.result && !state.rolling && !state.awaitingPhysicalRoll ? `<button class="button text" data-action="jokers">${UI_TEXTS.event.jokers}</button>` : ""}`;
}

function renderSummit() {
  const hill = CONFIG.chapters[state.chapter];
  const leader = state.participants[state.leaderIndex];
  const activeDiceMax = state.activeRollDiceMax ?? state.diceMax;
  const eventCount = summitEventCount(state.chapter);
  let actions;
  if (state.currentSummitEvent && state.summitRoll === null) {
    let rollActions;
    if (state.awaitingPhysicalRoll) rollActions = `<div class="result-box roll-entry"><p class="result-copy">${UI_TEXTS.event.physicalPrompt} (1–${activeDiceMax}).</p><label for="physical-roll">${UI_TEXTS.event.physicalLabel}</label><input id="physical-roll" type="number" min="1" max="${activeDiceMax}" step="1" inputmode="numeric"><button class="button" data-action="submit-physical-roll">${UI_TEXTS.event.confirmRoll}</button>${state.rollInputError ? `<p class="setup-error" role="alert">${escapeHtml(state.rollInputError)}</p>` : ""}</div>`;
    else if (state.rolling) rollActions = `<div class="result-box"><div id="die" class="die rolling">⚄</div><p class="result-copy">${UI_TEXTS.event.rolling}</p></div>`;
    else rollActions = `<div class="game-actions"><button class="button" data-action="roll-summit-event">${UI_TEXTS.summit.roll}</button><button class="button secondary" data-action="retreat">${UI_TEXTS.summit.retreat}</button></div>`;
    actions = `<section class="event-card result-box"><h2>${escapeHtml(state.currentSummitEvent.title)}</h2><p>${escapeHtml(state.currentSummitEvent.text)}</p><p class="result-copy">${UI_TEXTS.summit.rollPrompt}</p>${rollActions}</section>`;
  }
  else if (state.currentSummitEvent) {
    const cost = state.summitCost;
    const lowRollMax = summitLowRollMax(state.summitRollDiceMax);
    const costLabel = state.summitRoll <= lowRollMax ? UI_TEXTS.summit.lowCost : UI_TEXTS.summit.highCost;
    actions = `<section class="event-card result-box"><div class="die">${state.summitRoll}</div><h2>${escapeHtml(state.currentSummitEvent.title)}</h2><p>${escapeHtml(state.currentSummitEvent.text)}</p><p class="result-copy">${costLabel}: ${resourceEffectText(cost)}.</p><div class="game-actions">${canUseJoker("rope") ? `<button class="button secondary" data-action="use-joker" data-value="rope">${UI_TEXTS.summit.useRopeJoker}</button>` : ""}<button class="button" data-action="continue-summit-event">${UI_TEXTS.summit.continue}</button><button class="button secondary" data-action="retreat">${UI_TEXTS.summit.retreat}</button></div></section>`;
  }
  else if (state.result) {
    const summitResults = {
      success: { label: UI_TEXTS.summit.success, symbol: "✓" },
      failed: { label: UI_TEXTS.summit.failed, symbol: "×" },
      retreated: { label: UI_TEXTS.summit.retreated, symbol: "↶" }
    };
    const summitResult = summitResults[state.result.outcome];
    actions = `<section class="event-card result-box summit-result ${state.result.outcome}" aria-label="${summitResult.label}"><span class="summit-result-label">${summitResult.label}</span><div class="die">${state.result.roll ?? summitResult.symbol}</div><p class="result-copy">${state.result.copy}</p></section><button class="button" data-action="continue">${state.chapter === 6 ? UI_TEXTS.summit.finalEvaluation : UI_TEXTS.summit.nextStage}</button>`;
  }
  else if (state.summitStarted) actions = `<p class="summit-note">${UI_TEXTS.summit.eventLabel} ${state.summitEventIndex + 1} ${UI_TEXTS.summit.of} ${eventCount}. ${UI_TEXTS.summit.eventProgress}</p><div class="game-actions"><button class="button" data-action="climb">${UI_TEXTS.summit.nextEvent}</button><button class="button secondary" data-action="retreat">${UI_TEXTS.summit.retreat}</button></div>`;
  else actions = `<p class="summit-note">${UI_TEXTS.summit.directRetreat(resourceEffectText({ morale: -gameConfig.summitRetreatCosts.direct }))}</p><div class="game-actions"><button class="button" data-action="climb">${UI_TEXTS.summit.climb}</button><button class="button secondary" data-action="retreat">${UI_TEXTS.summit.retreat}</button></div>`;
  return `<span class="eyebrow">${UI_TEXTS.summit.withLeader} ${escapeHtml(leader.name)} ${UI_TEXTS.summit.atTheRope}</span><h2>${hill.name}</h2><p>${hill.height} · ${hill.country} · ${hill.difficulty} · ${eventCount} ${UI_TEXTS.summit.eventCount}</p><p>${hill.scene}</p><p class="leader-strip">${escapeHtml(UI_TEXTS.event.roleNeeded(roleFor(state.leadRole)))} · ${escapeHtml(UI_TEXTS.event.holdsPhone(leader))}</p>${state.notice ? `<p class="notice">${escapeHtml(state.notice)}</p>` : ""}${actions}${!state.result && !state.rolling && !state.awaitingPhysicalRoll && !state.currentSummitEvent ? `<button class="button text summit-joker-button" data-action="jokers">${UI_TEXTS.event.jokers}</button>` : ""}`;
}

function renderGame() {
  const eventStep = state.phase === "event"
    ? state.eventIndex + (state.resolved ? 1 : 0)
    : CONFIG.cardsPerChapter;
  const progressPercent = state.phase === "summit"
    ? ((state.chapter + 1) / CONFIG.chapters.length) * 100
    : ((state.chapter + eventStep / (CONFIG.cardsPerChapter + 1)) / CONFIG.chapters.length) * 100;
  const startStop = `<span class="route-stop route-start" aria-label="${UI_TEXTS.route.startAria}"><i>S</i><small>${UI_TEXTS.route.startLabel}</small></span>`;
  const routeStops = CONFIG.chapters.map((chapter, index) => {
    const outcome = state.chapterOutcomes[index];
    const status = index < state.chaptersCompleted
      ? outcome === "failed" ? "failed" : outcome === "retreated" ? "retreated" : "done"
      : index === state.chapter ? "current" : "";
    const symbol = status === "done" ? "✓" : status === "failed" ? "×" : status === "retreated" ? "↶" : index + 1;
    const statusLabel = status === "done" ? `, ${UI_TEXTS.route.done}` : status === "failed" ? `, ${UI_TEXTS.route.failed}` : status === "retreated" ? `, ${UI_TEXTS.route.retreated}` : status === "current" ? `, ${UI_TEXTS.route.current}` : "";
    return `<span class="route-stop ${status}" aria-label="${escapeHtml(chapter.name)}${statusLabel}" title="${escapeHtml(chapter.name)}"><i>${symbol}</i><small>${chapter.code}</small></span>`;
  }).join("");
  const content = state.leaderConfirmed ? (state.phase === "event" ? renderEvent() : renderSummit()) : renderLeaderPrompt();
  const sceneMode = state.phase === "event" ? "ride" : "climb";
  const cardClass = state.phase === "event"
    ? state.leaderConfirmed ? `event-card${state.result ? " compact-result" : ""}` : "leader-card"
    : "summit-card";
  return shell(`<main class="game-screen"><div class="game-top">${resourceMarkup()}<div class="summit-counter"><b>${state.summits}</b><span>${UI_TEXTS.route.summitLabel}</span></div></div>
    <div class="game-content"><section class="${cardClass}" data-game-card data-scene-key="${sceneMode}:${state.chapter}">${renderGameScene(sceneMode)}<div data-game-dynamic>${content}</div></section></div>
    <section class="journey-panel" aria-label="${UI_TEXTS.route.progressAria}">
      <div class="journey-route"><div class="route-track"><i style="width:${progressPercent}%"></i></div><div class="route-stops">${startStop}${routeStops}</div></div>
    </section>
    </main>`, true, true, true, true);
}

function renderEnd() {
  const leadersButton = state.leadHistory.length ? `<button class="button secondary" data-action="leader-summary">${UI_TEXTS.end.leaders}</button>` : "";
  return shell(`<main class="end-screen"><span class="eyebrow">${state.lost ? UI_TEXTS.end.lostEyebrow : UI_TEXTS.end.wonEyebrow}</span><h1>${state.lost ? UI_TEXTS.end.lostTitle : TITLES[state.summits]}</h1><p class="subtitle">${escapeHtml(state.endReason)}</p>
    <div class="end-stat"><span>${UI_TEXTS.end.reachedSummits}</span><strong>${state.summits} / ${CONFIG.chapters.length}</strong></div><div class="end-stat"><span>${UI_TEXTS.end.completedStages}</span><strong>${state.chaptersCompleted} / ${CONFIG.chapters.length}</strong></div><div class="end-stat"><span>${UI_TEXTS.end.team}</span><strong>${state.participants.map(player => escapeHtml(player.name)).join(", ")}</strong></div><div class="end-stat"><span>${UI_TEXTS.end.resourceSummary()}</span><strong>${state.resources.energy} · ${state.resources.food} · ${state.resources.morale}</strong></div>
    <div class="menu-actions">${leadersButton}<button class="button" data-action="setup">${UI_TEXTS.end.restart}</button><button class="button secondary" data-action="menu">${UI_TEXTS.end.menu}</button></div></main>`);
}

function renderTutorialModal() {
  const page = modal.page;
  return `<div class="modal-backdrop"><section class="modal tutorial-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><div><span class="eyebrow">${UI_TEXTS.tutorial.eyebrow} · ${page + 1} / ${TUTORIAL.length}</span><h2 id="modal-title">${TUTORIAL[page][0]}</h2></div><button class="icon-button" data-action="close-modal" aria-label="${UI_TEXTS.tutorial.close}">×</button></div><p class="modal-copy">${TUTORIAL[page][1]}</p><div class="modal-foot"><button class="button text" data-action="tutorial-prev" ${page === 0 ? "disabled" : ""}>${UI_TEXTS.tutorial.back}</button><div class="dots">${TUTORIAL.map((_, index) => `<i class="${index === page ? "active" : ""}"></i>`).join("")}</div><button class="button secondary" data-action="tutorial-next">${page === TUTORIAL.length - 1 ? UI_TEXTS.tutorial.done : UI_TEXTS.tutorial.next}</button></div></section></div>`;
}

function canUseJoker(roleId) {
  if (state.screen !== "game" || state.usedJokers[roleId] || roleOwnerIndex(roleId) < 0) return false;
  if (roleId === "cook") return state.resources.food < gameConfig.maxValue;
  if (roleId === "morale") return state.resources.morale < gameConfig.maxValue;
  if (roleId === "mechanic") return state.phase === "event" && state.leaderConfirmed && !state.resolved && !state.rolling;
  if (roleId === "navigator") return state.phase === "event" && !state.leaderConfirmed && !state.resolved && state.deck.length > 0;
  if (roleId === "rope") return state.phase === "summit" && state.currentSummitEvent !== null && !state.resolved;
  return false;
}

function renderJokersModal() {
  const items = gameConfig.roles.map(role => {
    const index = roleOwnerIndex(role.id);
    const owner = index >= 0 ? state.participants[index] : null;
    const used = state.usedJokers[role.id];
    const available = canUseJoker(role.id);
    const label = used ? UI_TEXTS.jokers.used : !owner ? UI_TEXTS.jokers.unoccupied : available ? UI_TEXTS.jokers.available : UI_TEXTS.jokers.unavailable;
    const jokerText = role.jokerEffect ? resourceEffectText(role.jokerEffect) : role.joker;
    return `<div class="joker-item"><strong>${role.name}${owner ? ` · ${escapeHtml(owner.name)}` : ""}</strong><p>${jokerText}</p><button class="button secondary" data-action="use-joker" data-value="${role.id}" ${available ? "" : "disabled"}>${label}</button></div>`;
  }).join("");
  return `<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><div><span class="eyebrow">${UI_TEXTS.jokers.eyebrow}</span><h2 id="modal-title">${UI_TEXTS.jokers.title}</h2></div><button class="icon-button" data-action="close-modal" aria-label="${UI_TEXTS.jokers.close}">×</button></div><div class="joker-list">${items}</div></section></div>`;
}

function renderLeaderSummaryModal() {
  const summaries = state.participants.map(player => {
    const scenarios = state.leadHistory.filter(entry => entry.name === player.name);
    const entries = scenarios.map(entry => `${UI_TEXTS.leaders.chapter} ${entry.chapter}: ${escapeHtml(entry.scenario)}`).join("<br>");
    return `<section><h3>${escapeHtml(player.name)} · ${roleFor(player.role).name} · ${scenarios.length} ${scenarios.length === 1 ? UI_TEXTS.leaders.lead : UI_TEXTS.leaders.leads}</h3><p>${entries || UI_TEXTS.leaders.empty}</p></section>`;
  }).join("");
  return `<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><h2 id="modal-title">${UI_TEXTS.leaders.title}</h2><button class="icon-button" data-action="close-modal" aria-label="${UI_TEXTS.leaders.close}">×</button></div><div class="lead-log">${summaries}</div></section></div>`;
}

function renderHistoryModal() {
  const entries = history.map(game => {
    const date = new Date(game.completedAt).toLocaleDateString("de-DE");
    const status = game.lost ? UI_TEXTS.history.lost : UI_TEXTS.history.won;
    return `<section class="history-item"><div><strong>${escapeHtml(status)}</strong><span>${escapeHtml(date)}</span></div><p>${UI_TEXTS.history.summits}: ${game.summits} / ${CONFIG.chapters.length} · ${UI_TEXTS.history.stages}: ${game.chaptersCompleted} / ${CONFIG.chapters.length}</p><p>${UI_TEXTS.history.team}: ${game.team.map(escapeHtml).join(", ")}</p><p>${UI_TEXTS.history.resources}: ${game.resources.energy} · ${game.resources.food} · ${game.resources.morale}</p><p>${escapeHtml(game.endReason)}</p></section>`;
  }).join("");
  return `<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><h2 id="modal-title">${UI_TEXTS.history.title}</h2><button class="icon-button" data-action="close-modal" aria-label="${UI_TEXTS.history.close}">×</button></div><div class="history-list">${entries || `<p class="modal-copy">${UI_TEXTS.history.empty}</p>`}</div></section></div>`;
}

function renderDiceSettingsModal() {
  return `<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><h2 id="modal-title">${UI_TEXTS.settings.title}</h2><button class="icon-button" data-action="cancel-settings" aria-label="${UI_TEXTS.settings.close}">×</button></div><p class="modal-copy">${UI_TEXTS.settings.copy}</p>${renderDiceSettings(modal, "modal")}<div class="modal-foot"><button class="button secondary" data-action="cancel-settings">${UI_TEXTS.settings.cancel}</button><button class="button" data-action="save-settings" ${diceSettingsError(modal) ? "disabled" : ""}>${UI_TEXTS.settings.apply}</button></div></section></div>`;
}

function renderModal() {
  if (!modal) return "";
  if (modal.type === "dice-settings") return renderDiceSettingsModal();
  if (modal.type === "exit") return `<div class="modal-backdrop"><section class="modal" role="alertdialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><h2 id="modal-title">${UI_TEXTS.exit.title}</h2></div><p class="modal-copy">${UI_TEXTS.exit.copy}</p><div class="modal-foot"><button class="button secondary" data-action="cancel-exit">${UI_TEXTS.exit.continue}</button><button class="button danger" data-action="confirm-exit">${UI_TEXTS.exit.confirm}</button></div></section></div>`;
  if (modal.type === "tutorial") return renderTutorialModal();
  if (modal.type === "jokers") return renderJokersModal();
  if (modal.type === "leaders") return renderLeaderSummaryModal();
  if (modal.type === "history") return renderHistoryModal();
  if (modal.type === "about") return `<div class="modal-backdrop"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><h2 id="modal-title">${UI_TEXTS.about.title}</h2><button class="icon-button" data-action="close-modal" aria-label="${UI_TEXTS.about.close}">×</button></div><p class="modal-copy">${UI_TEXTS.about.copy}<br><br><em>${UI_TEXTS.about.gift}</em></p></section></div>`;
  return "";
}

function render() {
  const currentCard = app.querySelector("[data-game-card]");
  const currentSceneKey = currentCard?.dataset.sceneKey;
  const nextSceneKey = state.screen === "game"
    ? `${state.phase === "event" ? "ride" : "climb"}:${state.chapter}`
    : null;
  if (state.screen === "game" && currentCard && currentSceneKey === nextSceneKey) {
    const template = document.createElement("template");
    template.innerHTML = renderGame();
    const nextCard = template.content.querySelector("[data-game-card]");
    const nextTop = template.content.querySelector(".game-top");
    const nextJourney = template.content.querySelector(".journey-panel");
    const currentScene = currentCard.querySelector(".hero-art");
    const nextScene = nextCard.querySelector(".hero-art");
    currentCard.className = nextCard.className;
    currentScene.setAttribute("aria-label", nextScene.getAttribute("aria-label"));
    currentScene.querySelector(".hero-label").textContent = nextScene.querySelector(".hero-label").textContent;
    currentCard.querySelector("[data-game-dynamic]").innerHTML = nextCard.querySelector("[data-game-dynamic]").innerHTML;
    app.querySelector(".game-top").innerHTML = nextTop.innerHTML;
    app.querySelector(".journey-panel").innerHTML = nextJourney.innerHTML;
  } else if (state.screen === "menu") app.innerHTML = renderMenu();
  else if (state.screen === "setup") app.innerHTML = renderSetup();
  else if (state.screen === "game") app.innerHTML = renderGame();
  else app.innerHTML = renderEnd();
  app.querySelector(".modal-backdrop")?.remove();
  const modalMarkup = renderModal();
  if (modalMarkup) {
    app.insertAdjacentHTML("beforeend", modalMarkup);
  }
  const beginButton = app.querySelector('[data-action="begin-game"]');
  if (beginButton) beginButton.disabled = Boolean(setupError());
  const saveSettingsButton = app.querySelector('[data-action="save-settings"]');
  if (saveSettingsButton) saveSettingsButton.disabled = Boolean(diceSettingsError(modal));
  persistCurrentState();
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
  else if (action === "resume") {
    if (!activeSession) return;
    state = normalizeRestoredSession(activeSession) ?? { screen: "menu" };
    modal = null;
  }
  else if (action === "history") modal = { type: "history" };
  else if (action === "setup") openSetup();
  else if (action === "mode") {
    state.mode = button.dataset.value;
    state.playerCount = state.mode === "solo" ? 1 : Math.max(2, state.playerCount);
    while (state.participants.length < state.playerCount) state.participants.push({ name: "", role: "" });
    state.participants.length = state.playerCount;
    if (state.mode === "solo") {
      state.soloNameSuggestion ??= suggestedSoloName();
      if (!state.participants[0].name.trim()) state.participants[0].name = state.soloNameSuggestion;
    }
  }
  else if (action === "difficulty") {
    if (validDifficulty(button.dataset.value)) state.difficulty = button.dataset.value;
  }
  else if (action === "exit") modal = { type: "exit" };
  else if (action === "cancel-exit") modal = null;
  else if (action === "confirm-exit") abandonCurrentGame();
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
  return `<div class="shell"><div class="topline"><div class="brand"><img class="brand-mark" src="assets/icons/icon.svg" alt=""><div class="brand-copy"><span class="brand-name">${UI_TEXTS.shell.brandName}</span><span class="brand-tagline">${UI_TEXTS.shell.brandTagline}</span></div></div><div class="top-actions">${exitButton ? `<button class="icon-button" data-action="exit" aria-label="${UI_TEXTS.shell.exitAria}" title="${UI_TEXTS.shell.exitAria}">×</button>` : ""}${settingsButton ? `<button class="icon-button" data-action="settings" aria-label="${UI_TEXTS.shell.settingsAria}" title="${UI_TEXTS.shell.settingsTitle}">⚙</button>` : ""}${jokerButton ? `<button class="icon-button" data-action="jokers" aria-label="${UI_TEXTS.shell.jokersAria}" title="${UI_TEXTS.shell.jokersAria}">✳</button>` : ""}${help ? `<button class="icon-button" data-action="tutorial" aria-label="${UI_TEXTS.shell.helpAria}">?</button>` : ""}</div></div>${content}</div>`;
}

function resourceMarkup() {
  return `<div class="stats">${Object.entries(state.resources).map(([key, value]) => `<div class="stat"><div class="stat-head"><span>${RESOURCE_NAMES[key]}</span><span class="stat-num">${value}</span></div><div class="meter"><b style="width:${value / gameConfig.maxValue * 100}%"></b></div></div>`).join("")}</div>`;
}

render();
