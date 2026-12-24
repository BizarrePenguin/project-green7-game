const { test, expect } = require("@playwright/test");
const { Spiel } = require("./helpers/game");

const vollständigesTeam = [
  { name: "Anna", role: "cook" },
  { name: "Ben", role: "morale" },
  { name: "Clara", role: "rope" },
  { name: "Dani", role: "mechanic" },
  { name: "Erik", role: "navigator" }
];

test("ride events keep one resource type and safe losses stay at two points", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();

  const cards = await page.evaluate(() => CARDS.map(card => ({
    resource: card.resource,
    safe: card.safe.effects,
    good: card.risk.good.effects,
    bad: card.risk.bad.effects
  })));

  const resourceCounts = cards.reduce((counts, card) => {
    counts[card.resource] = (counts[card.resource] ?? 0) + 1;
    return counts;
  }, {});
  expect(resourceCounts).toEqual({ food: 12, energy: 12, morale: 3 });

  for (const card of cards) {
    for (const effects of [card.safe, card.good, card.bad]) {
      expect(Object.keys(effects)).toEqual([card.resource]);
    }
    const safeLoss = card.safe[card.resource];
    if (safeLoss < 0) expect(Math.floor(-safeLoss * 42)).toBeLessThanOrEqual(2);
  }
});

test("game config transforms relative resource values to absolute values", async ({ page }) => {
  const spiel = new Spiel(page);
  const infoMessages = [];
  page.on("console", message => {
    if (message.type() === "info") infoMessages.push(message);
  });
  await spiel.öffnen();

  const values = await page.evaluate(() => {
    const medium = createGameConfig("mittel");
    const easy = createGameConfig("leicht");
    const hard = createGameConfig("schwer");
    return {
      medium: {
        startValue: medium.startValue,
        retreatCosts: medium.summitRetreatCosts,
        joker: medium.roles[0].jokerEffect,
        cardSafe: medium.cards[0].safe.effects,
        cardGood: medium.cards[0].risk.good.effects,
        cardBad: medium.cards[0].risk.bad.effects,
        summitLow: medium.summitEvents.mittel[0].low,
        summitHigh: medium.summitEvents.mittel[0].high
      },
      easyCardBad: easy.cards[0].risk.bad.effects,
      hardCardBad: hard.cards[0].risk.bad.effects,
      easySummitLow: easy.summitEvents.leicht[0].low,
      hardSummitLow: hard.summitEvents.leicht[0].low
    };
  });

  expect(values).toEqual({
    medium: {
      startValue: 33,
      retreatCosts: { direct: 4, started: 12 },
      joker: { food: 4 },
      cardSafe: { food: -2 },
      cardGood: { food: 4 },
      cardBad: { food: -8 },
      summitLow: { energy: -4, food: -4 },
      summitHigh: { energy: -7, food: -5 }
    },
    easyCardBad: { food: -4 },
    hardCardBad: { food: -11 },
    easySummitLow: { energy: -1, food: -1 },
    hardSummitLow: { energy: -3, food: -3 }
  });

  const configMessage = infoMessages.find(message => message.text().includes("Angepasste Spielkonfiguration"));
  expect(configMessage).toBeDefined();
  expect(await configMessage.args()[0].jsonValue()).toBe("Angepasste Spielkonfiguration");
});

test("configured difficulty scales negative ride and summit event costs", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSpiel(vollständigesTeam, 6, "physical", "leicht");

  await spiel.führungÜbernehmen();
  await expect(page.locator('[data-action="safe"]')).toContainText("Proviant −1");

  for (let ereignis = 0; ereignis < 3; ereignis++) {
    if (ereignis > 0) await spiel.führungÜbernehmen();
    await spiel.riskanteEntscheidung(1);
    await expect(page.locator(".result-copy")).toContainText("Proviant −4");
    await spiel.weiter();
  }

  await spiel.führungÜbernehmen();
  await page.getByRole("button", { name: /Besteigen/ }).click();
  await page.getByRole("button", { name: "Würfeln" }).click();
  await page.locator("#physical-roll").fill("3");
  await page.getByRole("button", { name: "Ergebnis bestätigen" }).click();

  await expect(page.locator(".result-copy")).toContainText("Niedrige Kosten: Energie −2, Proviant −2.");
});

test("summit profiles show difficulty and event count", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSpiel(vollständigesTeam, 6, "physical");

  const profiles = [
    "mittel · 3 Ereignisse",
    "schwer · 4 Ereignisse",
    "schwer · 4 Ereignisse",
    "leicht · 2 Ereignisse",
    "leicht · 2 Ereignisse",
    "mittel · 3 Ereignisse",
    "leicht · 2 Ereignisse"
  ];
  for (let kapitel = 0; kapitel < profiles.length; kapitel++) {
    for (let ereignis = 0; ereignis < 3; ereignis++) {
      await spiel.führungÜbernehmen();
      await spiel.riskanteEntscheidung(6);
      await spiel.weiter();
    }
    await spiel.führungÜbernehmen();
    await expect(page.locator(".summit-card")).toContainText(profiles[kapitel]);
    await page.getByRole("button", { name: "Umkehren" }).click();
    await spiel.gipfelWeiter();
  }

  await expect(page.locator(".end-screen")).toBeVisible();
});

// Bei ausgewählten Gipfeln kann umgekehrt und die Tour fortgesetzt werden
test("avoid some summits", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSpiel(vollständigesTeam, 6, "physical");

  for (let kapitel = 0; kapitel < 7; kapitel++) {
    for (let ereignis = 0; ereignis < 3; ereignis++) {
      await spiel.führungÜbernehmen();
      await spiel.riskanteEntscheidung(6);
      await spiel.weiter();
    }

    await spiel.führungÜbernehmen();
    if ([1, 2, 4, 5].includes(kapitel)) {
      await page.getByRole("button", { name: "Umkehren" }).click();
    } else {
      await spiel.gipfelBesteigen(1);
    }
    await spiel.gipfelWeiter();
  }

  await expect(page.locator(".end-screen")).toBeVisible();
  await expect(page.locator(".end-stat").filter({ hasText: "Erreichte Gipfel" }).locator("strong")).toHaveText("3 / 7");
  await expect(page.locator(".end-stat").filter({ hasText: "Etappen geschafft" }).locator("strong")).toHaveText("7 / 7");
});

test("summit results show success and retreat distinctly", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSpiel(vollständigesTeam, 6, "physical");

  for (let ereignis = 0; ereignis < 3; ereignis++) {
    await spiel.führungÜbernehmen();
    await spiel.riskanteEntscheidung(6);
    await spiel.weiter();
  }
  await spiel.führungÜbernehmen();
  await spiel.gipfelBesteigen(1);
  await expect(page.locator(".summit-result.success")).toContainText("Gipfel geschafft!");
  await expect.poll(() => spiel.ressourcen()).toEqual({
    energie: 21,
    proviant: 30,
    moral: 42
  });

  await spiel.gipfelWeiter();
  for (let ereignis = 0; ereignis < 3; ereignis++) {
    await spiel.führungÜbernehmen();
    await spiel.riskanteEntscheidung(6);
    await spiel.weiter();
  }
  await spiel.führungÜbernehmen();
  await page.getByRole("button", { name: "Umkehren" }).click();
  await expect(page.locator(".summit-result.retreated")).toContainText("Umgekehrt");
});

test("summit events use low and high costs from a single die", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSpiel(vollständigesTeam, 6, "physical");

  for (let ereignis = 0; ereignis < 3; ereignis++) {
    await spiel.führungÜbernehmen();
    await spiel.riskanteEntscheidung(6);
    await spiel.weiter();
  }
  await spiel.führungÜbernehmen();
  await expect(page.locator(".summit-card")).toContainText("mittel · 3 Ereignisse");

  await page.getByRole("button", { name: /Besteigen/ }).click();
  await expect(page.locator(".event-card")).toContainText("Ein Würfelwurf entscheidet");
  await page.getByRole("button", { name: "Würfeln" }).click();
  await page.locator("#physical-roll").fill("3");
  await page.getByRole("button", { name: "Ergebnis bestätigen" }).click();
  await expect(page.locator(".result-copy")).toContainText("Niedrige Kosten: Energie −4, Proviant −4.");

  await page.getByRole("button", { name: "Weiter", exact: true }).click();
  await expect.poll(() => spiel.ressourcen()).toEqual({
    energie: 29,
    proviant: 38,
    moral: 33
  });

  await page.locator('[data-action="climb"]').click();
  await page.getByRole("button", { name: "Würfeln" }).click();
  await page.locator("#physical-roll").fill("4");
  await page.getByRole("button", { name: "Ergebnis bestätigen" }).click();
  await expect(page.locator(".result-copy")).toContainText("Niedrige Kosten: Energie −4, Proviant −4.");

  await page.getByRole("button", { name: "Weiter", exact: true }).click();
  await page.locator('[data-action="climb"]').click();
  await page.getByRole("button", { name: "Würfeln" }).click();
  await page.locator("#physical-roll").fill("5");
  await page.getByRole("button", { name: "Ergebnis bestätigen" }).click();
  await expect(page.locator(".result-copy")).toContainText("Hohe Kosten: Energie −7, Proviant −5.");
});

test("Die Climb-Animation läuft über Gipfel-Ereignisse hinweg weiter", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSpiel(vollständigesTeam);

  for (let ereignis = 0; ereignis < 3; ereignis++) {
    await spiel.führungÜbernehmen();
    await spiel.riskanteEntscheidung();
    await spiel.weiter();
  }

  await page.evaluate(() => {
    window.climbScene = document.querySelector(".hero-art");
  });
  const beforeAnimationTime = await page.evaluate(() => document.querySelector(".c-far-track").getAnimations()[0].currentTime);
  await spiel.führungÜbernehmen();

  await expect.poll(() => page.evaluate(() => window.climbScene === document.querySelector(".hero-art"))).toBe(true);
  await expect.poll(() => page.evaluate(() => document.querySelector(".c-far-track").getAnimations()[0].currentTime)).toBeGreaterThan(beforeAnimationTime);
  await page.getByRole("button", { name: /Besteigen/ }).click();
  await expect.poll(() => page.evaluate(() => window.climbScene === document.querySelector(".hero-art"))).toBe(true);
});

test("Der Gipfel-Szenentext wird nicht als zweiter Schatten gerendert", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSpiel(vollständigesTeam);

  for (let ereignis = 0; ereignis < 3; ereignis++) {
    await spiel.führungÜbernehmen();
    await spiel.riskanteEntscheidung();
    await spiel.weiter();
  }
  await spiel.führungÜbernehmen();

  await expect(page.locator(".summit-card p").filter({ hasText: "Der erste lange Anstieg" })).toHaveCSS("text-shadow", "none");
});

test("retreat after starting a summit costs configured morale", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSpiel(vollständigesTeam, 6, "physical");

  for (let ereignis = 0; ereignis < 3; ereignis++) {
    await spiel.führungÜbernehmen();
    await spiel.riskanteEntscheidung(6);
    await spiel.weiter();
  }
  await spiel.führungÜbernehmen();
  await page.getByRole("button", { name: /Besteigen/ }).click();
  await page.getByRole("button", { name: "Würfeln" }).click();
  await page.locator("#physical-roll").fill("6");
  await page.getByRole("button", { name: "Ergebnis bestätigen" }).click();
  await page.getByRole("button", { name: "Umkehren" }).click();

  await expect(page.locator(".summit-result.retreated")).toContainText("Moral −12");
  await expect.poll(() => spiel.ressourcen()).toEqual({
    energie: 33,
    proviant: 42,
    moral: 21
  });
});

test("direct retreat before the first event costs configured morale", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSpiel(vollständigesTeam, 6, "physical");

  for (let ereignis = 0; ereignis < 3; ereignis++) {
    await spiel.führungÜbernehmen();
    await spiel.riskanteEntscheidung(6);
    await spiel.weiter();
  }
  await spiel.führungÜbernehmen();
  await page.getByRole("button", { name: "Umkehren" }).click();

  await expect(page.locator(".summit-result.retreated")).toContainText("Moral −4");
  await expect.poll(() => spiel.ressourcen()).toEqual({
    energie: 33,
    proviant: 42,
    moral: 29
  });
});

// Die Tour endet vorzeitig, wenn der Proviant aufgebraucht ist
test("early finish", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSpiel(vollständigesTeam, 6, "physical");

  let tourBeendet = false;
  for (let kapitel = 0; kapitel < 7; kapitel++) {
    for (let ereignis = 0; ereignis < 3; ereignis++) {
      await spiel.führungÜbernehmen();
      await spiel.riskanteEntscheidung(1);

      if (await page.locator(".end-screen").count()) {
        tourBeendet = true;
        break;
      }
      await spiel.weiter();
    }

    if (tourBeendet) break;
    if (kapitel < 6) {
      await spiel.führungÜbernehmen();
      await page.getByRole("button", { name: "Umkehren" }).click();
      await spiel.gipfelWeiter();
    }
  }

  await expect(page.locator(".end-screen")).toBeVisible();
  await expect(page.getByText("Proviant ist aufgebraucht.")).toBeVisible();
  await expect(page.locator(".end-stat").filter({ hasText: "Erreichte Gipfel" }).locator("strong")).toHaveText("0 / 7");
  await page.getByRole("button", { name: "Zum Menü" }).click();
  await page.getByRole("button", { name: "Vergangene Spiele" }).click();
  await expect(page.locator(".history-item")).toContainText("Tour abgebrochen");
  await page.reload();
  await page.getByRole("button", { name: "Vergangene Spiele" }).click();
  await expect(page.locator(".history-item")).toContainText("Tour abgebrochen");
});
