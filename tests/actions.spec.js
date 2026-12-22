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

