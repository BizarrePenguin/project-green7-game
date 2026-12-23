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
    energie: 17,
    proviant: 27,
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
  await expect(page.locator(".result-copy")).toContainText("Niedrige Kosten: Energie −5, Proviant −5.");

  await page.getByRole("button", { name: "Weiter", exact: true }).click();
  await expect.poll(() => spiel.ressourcen()).toEqual({
    energie: 27,
    proviant: 37,
    moral: 32
  });

  await page.locator('[data-action="climb"]').click();
  await page.getByRole("button", { name: "Würfeln" }).click();
  await page.locator("#physical-roll").fill("4");
  await page.getByRole("button", { name: "Ergebnis bestätigen" }).click();
  await expect(page.locator(".result-copy")).toContainText("Niedrige Kosten: Energie −5, Proviant −5.");

  await page.getByRole("button", { name: "Weiter", exact: true }).click();
  await page.locator('[data-action="climb"]').click();
  await page.getByRole("button", { name: "Würfeln" }).click();
  await page.locator("#physical-roll").fill("5");
  await page.getByRole("button", { name: "Ergebnis bestätigen" }).click();
  await expect(page.locator(".result-copy")).toContainText("Hohe Kosten: Energie −9, Proviant −7.");
});

test("retreat after starting a summit costs three morale", async ({ page }) => {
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

  await expect(page.locator(".summit-result.retreated")).toContainText("Moral −14");
  await expect.poll(() => spiel.ressourcen()).toEqual({
    energie: 32,
    proviant: 42,
    moral: 18
  });
});

test("direct retreat before the first event costs one morale", async ({ page }) => {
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

  await expect(page.locator(".summit-result.retreated")).toContainText("Moral −5");
  await expect.poll(() => spiel.ressourcen()).toEqual({
    energie: 32,
    proviant: 42,
    moral: 27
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
