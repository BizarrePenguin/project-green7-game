const { test, expect } = require("@playwright/test");
const { Spiel } = require("./helpers/game");

const vollständigesTeam = [
  { name: "Anna", role: "cook" },
  { name: "Ben", role: "morale" },
  { name: "Clara", role: "rope" },
  { name: "Dani", role: "mechanic" },
  { name: "Erik", role: "navigator" }
];

async function alleGipfelErreichen(spiel) {
  for (let kapitel = 0; kapitel < 7; kapitel++) {
    for (let ereignis = 0; ereignis < 3; ereignis++) {
      await spiel.führungÜbernehmen();
      await spiel.riskanteEntscheidung(6);
      await spiel.weiter();
    }

    await spiel.führungÜbernehmen();
    await spiel.gipfelBesteigen(6);
    await spiel.gipfelWeiter();
  }
}

// Eine Tour kann mit allen sieben Gipfeln abgeschlossen werden
test("complete all summits", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSpiel(vollständigesTeam, 6, "physical");

  await alleGipfelErreichen(spiel);

  await expect(page.locator(".end-screen")).toBeVisible();
  await expect(page.locator(".end-stat").filter({ hasText: "Erreichte Gipfel" }).locator("strong")).toHaveText("7 / 7");
  await expect(page.locator(".end-stat").filter({ hasText: "Etappen geschafft" }).locator("strong")).toHaveText("7 / 7");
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
    if ([1, 4].includes(kapitel)) {
      await page.getByRole("button", { name: "Umkehren" }).click();
    } else {
      await spiel.gipfelBesteigen(6);
    }
    await spiel.gipfelWeiter();
  }

  await expect(page.locator(".end-screen")).toBeVisible();
  await expect(page.locator(".end-stat").filter({ hasText: "Erreichte Gipfel" }).locator("strong")).toHaveText("5 / 7");
  await expect(page.locator(".end-stat").filter({ hasText: "Etappen geschafft" }).locator("strong")).toHaveText("7 / 7");
});

test("summit results show success, failure and retreat distinctly", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSpiel(vollständigesTeam, 6, "physical");

  for (let ereignis = 0; ereignis < 3; ereignis++) {
    await spiel.führungÜbernehmen();
    await spiel.riskanteEntscheidung(6);
    await spiel.weiter();
  }
  await spiel.führungÜbernehmen();
  await spiel.gipfelBesteigen(6);
  await expect(page.locator(".summit-result.success")).toContainText("Gipfel geschafft!");

  await spiel.gipfelWeiter();
  for (let ereignis = 0; ereignis < 3; ereignis++) {
    await spiel.führungÜbernehmen();
    await spiel.riskanteEntscheidung(6);
    await spiel.weiter();
  }
  await spiel.führungÜbernehmen();
  await spiel.gipfelBesteigen(1);
  await expect(page.locator(".summit-result.failed")).toContainText("Gipfel nicht geschafft");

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

// Die Tour endet vorzeitig, wenn die Energie aufgebraucht ist
test("early finish", async ({ page }) => {
  const spiel = new Spiel(page);
  await spiel.öffnen();
  await spiel.neuesSpiel(vollständigesTeam);

  let tourBeendet = false;
  for (let kapitel = 0; kapitel < 7; kapitel++) {
    for (let ereignis = 0; ereignis < 3; ereignis++) {
      await spiel.führungÜbernehmen();
      await spiel.sichereEntscheidung();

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
  await expect(page.getByText("Energie ist aufgebraucht.")).toBeVisible();
  await expect(page.locator(".end-stat").filter({ hasText: "Erreichte Gipfel" }).locator("strong")).toHaveText("0 / 7");
});
