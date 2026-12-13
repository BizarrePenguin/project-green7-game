# Project Green 7

A small cooperative alpine adventure inspired by the Project Green 7 tour. Players travel together by bike and on foot, manage shared supplies, and see how many of the seven highest peaks in the Alpine countries they can reach.

The game is in German and designed for one phone passed around a group of 2 to 5 people. It is a personal, lightweight project rather than a commercial product.

## Play

Open [`index.html`](index.html) in a modern mobile or desktop browser. There is no installation, build step, server, or internet connection required.

At the start, each person enters a name and chooses a unique role. Scenarios have a matching lead role; when that role is not in the group, the group picks who takes the phone. The group discusses choices together while the named lead handles the current screen.

Each chapter has three random cycling events followed by a summit. Events offer a safer fixed outcome or a riskier die roll. At the summit, the group can attempt the climb or turn back. Energy, supplies, and morale are shared across the team; if any value reaches zero, the tour ends.

Before starting, choose the die's maximum face value (an integer from 4 to 100) and whether the game rolls digitally or you use a physical die and enter its result. The default is a six-sided digital die. Risk and summit thresholds scale with the chosen size. The settings icon during a game lets you change these options; changes take effect on the next roll.

Each role has one Joker per game:

- **Cook:** gain 3 supplies.
- **Morale booster:** gain 3 morale.
- **Rope leader:** reroll a summit die.
- **Mechanic:** choose the positive result of a risky event without rolling.
- **Navigator:** exchange the current event for a new one.

The in-game `×` button opens a confirmation before leaving the current tour. The end screen shows the team's result and a record of who led each scenario.

## Project status

The standalone prototype includes all seven summit chapters and 24 event cards. The final content milestone calls for at least 30 event cards, so the current deck is still provisional. A simultaneous multi-touch team challenge is intentionally deferred while its interaction is reconsidered.

The game uses in-memory state only. It has no accounts, backend, analytics, external assets, or network dependencies. Leaving a tour discards its current progress.

## Files

- [`index.html`](index.html): the complete game, including markup, styles, game content, and vanilla JavaScript.
- `README.md`: project overview and quick start.
