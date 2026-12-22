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

  await expect(page.locator(".chapter-name")).toHaveText("Gran Paradiso");
  await expect(page.locator(".leader-card h2")).toHaveText("Passstraße, endlich!");
  await expect(page.getByText("Navigator ist heute nicht dabei.")).toHaveCount(0);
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

  await expect(page.locator(".result-copy")).toContainText("Proviant −1");
  await expect.poll(() => spiel.ressourcen()).toEqual({
    energie: 7,
    proviant: 6,
    moral: 7
  });
});

test("Ein riskantes Ereignis kann mit einem bestimmten Würfel schlecht ausgehen", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSpiel(team);
  await spiel.führungÜbernehmen();
  await spiel.riskanteEntscheidung();

  await expect(page.locator(".result-copy")).toContainText("1 gewürfelt");
  await expect(page.locator(".result-copy")).toContainText("Energie −2");
  await expect.poll(() => spiel.ressourcen()).toEqual({
    energie: 5,
    proviant: 7,
    moral: 7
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

