const { test, expect } = require("@playwright/test");
const { Spiel } = require("./helpers/game");

const team = [
  { name: "Anna", role: "cook" },
  { name: "Ben", role: "mechanic" },
  { name: "Clara", role: "navigator" }
];

test("Ein neues Team kann eine Tour starten", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSpiel(team);

  await expect(page.locator(".leader-card h2")).toHaveText("Passstraße, endlich!");
  await expect(page.getByText("Navigator ist heute nicht dabei.")).toHaveCount(0);
});

test("Die mittlere Schwierigkeit ist Standard und die letzte Wahl bleibt erhalten", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await page.getByRole("button", { name: "Neues Spiel" }).click();
  await expect(page.locator('[data-action="difficulty"][data-value="mittel"]')).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Zurück" }).click();

  await spiel.neuesSpiel(team, 6, "digital", "leicht");
  await page.getByRole("button", { name: "Tour beenden", exact: true }).click();
  await page.locator('[data-action="confirm-exit"]').click();
  await page.getByRole("button", { name: "Neues Spiel" }).click();

  await expect(page.locator('[data-action="difficulty"][data-value="leicht"]')).toHaveAttribute("aria-pressed", "true");
});

test("Eine Person kann eine Tour im Solo-Modus starten", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSoloSpiel("Anna");

  await expect(page.locator(".leader-card")).toHaveCount(0);
  await expect(page.getByText("Ich übernehme")).toHaveCount(0);
  await expect(page.locator(".event-card")).toContainText("Anna");
  await page.locator('button[data-action="jokers"].button.text').click();
  await expect(page.locator(".joker-item").filter({ hasText: "Koch · Anna" })).toBeVisible();
  await expect(page.locator(".joker-item").filter({ hasText: "Mechaniker" }).getByRole("button", { name: "Rolle unbesetzt" })).toBeVisible();
});

test("Die Hero-Animation läuft über Ereignis-Wechsel hinweg weiter", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSoloSpiel("Anna");

  await page.evaluate(() => {
    window.heroScene = document.querySelector(".hero-art");
  });
  const beforeAnimationTime = await page.evaluate(() => document.querySelector(".h-clouds").getAnimations()[0].currentTime);
  await page.waitForTimeout(100);
  await spiel.sichereEntscheidung();
  const resultAnimationTime = await page.evaluate(() => document.querySelector(".h-clouds").getAnimations()[0].currentTime);
  expect(resultAnimationTime).toBeGreaterThan(beforeAnimationTime);
  await spiel.weiter();

  await expect.poll(() => page.evaluate(() => window.heroScene === document.querySelector(".hero-art"))).toBe(true);
  await expect.poll(() => page.evaluate(() => document.querySelector(".h-clouds").getAnimations()[0].currentTime)).toBeGreaterThan(resultAnimationTime);
  await expect(page.locator(".hero-art")).toHaveAttribute("aria-label", /ETAPPE 2\/3/);
});

test("Der aktuelle Spielstand wird nach einem Reload fortgesetzt", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSoloSpiel("Anna");
  await spiel.sichereEntscheidung();

  await page.reload();

  await expect(page.locator(".result-copy")).toContainText("Sicher gewählt");
  await expect.poll(() => spiel.ressourcen()).toEqual({
    energie: 33,
    proviant: 31,
    moral: 33
  });
});

test("Eine manuell beendete Tour erscheint als abgebrochen", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSoloSpiel("Anna");

  await page.getByRole("button", { name: "Tour beenden", exact: true }).click();
  await page.locator('[data-action="confirm-exit"]').click();
  await page.getByRole("button", { name: "Vergangene Spiele" }).click();

  await expect(page.locator(".history-item")).toContainText("Tour abgebrochen");
  await expect(page.locator(".history-item")).toContainText("Tour manuell abgebrochen.");
});

test("Statusleisten-Kästchen sind gleich breit und vertikal zentriert", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSoloSpiel("Anna");

  const layout = await page.evaluate(() => {
    const boxes = [...document.querySelectorAll(".game-top .stat, .summit-counter")];
    const widths = boxes.map(box => box.getBoundingClientRect().width);
    const resourceCenters = [...document.querySelectorAll(".game-top .stat")].map(stat => {
      const rect = stat.getBoundingClientRect();
      const style = getComputedStyle(stat);
      const contentTop = rect.top + stat.clientTop + parseFloat(style.paddingTop);
      const contentHeight = stat.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      const contentCenter = contentTop + contentHeight / 2;
      const head = stat.querySelector(".stat-head").getBoundingClientRect();
      const meter = stat.querySelector(".meter").getBoundingClientRect();
      return { contentCenter, contentGroupCenter: (head.top + meter.bottom) / 2 };
    });
    return { widths, resourceCenters };
  });

  expect(Math.max(...layout.widths) - Math.min(...layout.widths)).toBeLessThanOrEqual(1);
  for (const { contentCenter, contentGroupCenter } of layout.resourceCenters) {
    expect(Math.abs(contentCenter - contentGroupCenter)).toBeLessThanOrEqual(1);
  }
});

test("Im Solo-Modus ist der vorgeschlagene Name optional", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await page.getByRole("button", { name: "Neues Spiel" }).click();
  await page.locator('[data-action="mode"][data-value="solo"]').click();
  const nameInput = page.locator('[data-player-name="0"]');
  const suggestedName = await nameInput.inputValue();

  await expect(nameInput).not.toHaveValue("");
  await expect.poll(() => page.evaluate(name => CONFIG.soloNames.includes(name), suggestedName)).toBe(true);
  await nameInput.fill("");
  await page.locator('[data-player-role="0"]').selectOption("cook");
  await page.getByRole("button", { name: "Auf geht's" }).click();

  await expect(page.locator(".event-card")).toContainText(suggestedName);
});

test("Eine sichere Entscheidung verändert nur den erwarteten Wert", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSpiel(team);
  await spiel.führungÜbernehmen();
  await spiel.sichereEntscheidung();

  await expect(page.locator(".result-copy")).toContainText("Proviant −2");
  await expect.poll(() => spiel.ressourcen()).toEqual({
    energie: 33,
    proviant: 31,
    moral: 33
  });
});

test("Ein riskantes Ereignis kann mit einem bestimmten Würfel schlecht ausgehen", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSpiel(team);
  await spiel.führungÜbernehmen();
  await spiel.riskanteEntscheidung();

  await expect(page.locator(".result-copy")).toContainText("1 gewürfelt");
  await expect(page.locator(".result-copy")).toContainText("Proviant −8");
  await expect.poll(() => spiel.ressourcen()).toEqual({
    energie: 33,
    proviant: 25,
    moral: 33
  });
});

test("Eine fehlende Rolle wird von einem Teammitglied übernommen", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSpiel([
    { name: "Anna", role: "cook" },
    { name: "Ben", role: "mechanic" },
    { name: "Clara", role: "morale" }
  ]);

  await expect(page.getByText("Navigator ist heute nicht dabei.")).toBeVisible();
  await spiel.führungÜbernehmen();
  await expect(page.locator('[data-action="safe"]')).toBeVisible();
});

