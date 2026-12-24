# Project Green 7

A retro pixel-art cooperative alpine adventure inspired by the Project Green 7 tour. Players travel together by bike and on foot, manage shared supplies, and see how many of the seven highest peaks in the Alpine countries they can reach.

The game is in German and supports both solo play and in a group of 2 to 5 people. It is a personal, lightweight project.

## Play

Play on [GitHub Pages](https://bizarrepenguin.github.io/project-green7-game/). The game is designed for a modern mobile or desktop browser. Scan the QR Code below to play directly from your phone.

![QR-Code für Immer weiter – Project Green 7](assets/qr-code//qr-code.svg)

At the start, choose solo or team play. In team mode, each person enters a name and chooses a unique role. Scenarios have a matching lead role; when that role is not in the group, the group picks who takes the phone and rolles the dice. The group discusses choices together while the named lead handles the current screen. In solo mode, the person can keep a randomly selected pseudonym from the configured list or enter their own name, choose one role, automatically lead every scene, and have that role's Joker.

Each chapter has three random cycling events followed by a summit. Cycling events offer a safer fixed outcome or a riskier die roll. At the summit, the group faces 2 to 4 random events. A die roll chooses a lower or higher cost for each event; the team then pays energy and supplies to continue or loses morale by turning back. A direct retreat before the first event costs 1 morale, while a retreat after the climb has started costs 3. Reaching the summit restores morale to its maximum. Energy and supplies can only be gained on cycling stages. If any shared value reaches zero, the tour ends.

Before starting, choose the die's maximum face value (an integer from 4 to 100) and whether the game rolls digitally or you use a physical die and enter its result. The default is a six-sided digital die. Cycling risk and summit cost bands scale with the chosen size. The settings icon during a game lets you change these options; changes take effect on the next roll.

Each role has one Joker per game:

- **Cook:** gain 3 supplies.
- **Morale booster:** gain 3 morale.
- **Rope leader:** reroll a summit die.
- **Mechanic:** choose the positive result of a risky event without rolling.
- **Navigator:** exchange the current event for a new one.

The in-game `×` button opens a confirmation before leaving the current tour. The end screen shows the team's result and a record of who led each scenario.

## Technical aspects

The game uses in-memory state only. It has no accounts, backend, analytics, or external assets. Leaving a tour discards its current progress.

## Automatisierte Tests

Die Browser-Test-Suite nutzt Playwright und deutsche, lesbare Test-Schritte. Die
Einzelaktionen und Features liegen in
[`tests/actions.spec.js`](tests/actions.spec.js), vollständige Tourabläufe in
[`tests/scenarios.spec.js`](tests/scenarios.spec.js). Wiederverwendbare
Spielaktionen stehen in [`tests/helpers/game.js`](tests/helpers/game.js).

```bash
npm install
npx playwright install chromium
npm test
```

Für die Ausführung mit sichtbarem Browser:

```bash
npm run test:headed
```

Für Playwright UI mit Watch-Modus:

```bash
npm run test:ui
```

Die Klickgeschwindigkeit lässt sich über `PW_SLOW_MO` begrenzen:

```bash
PW_SLOW_MO=750 npm run test:headed
```

`npm run test:slow` verwendet bereits 500 ms Verzögerung. `npm run test:debug`
öffnet den Playwright Inspector.

## Files

- [`index.html`](index.html): the game page and entry point.
- [`styles.css`](styles.css): layout, styling, and responsive rules.
- [`game.js`](game.js): game content, rules, and interaction.
- [`tests/actions.spec.js`](tests/actions.spec.js): browser tests for individual actions and features.
- [`tests/scenarios.spec.js`](tests/scenarios.spec.js): complete tours, including all peaks, retreats, and early endings.
- [`tests/helpers/game.js`](tests/helpers/game.js): reusable game actions.
- `README.md`: project overview and play instructions.
- [`assets/*`]: various assets like icons, graphics for scene animations etc.
