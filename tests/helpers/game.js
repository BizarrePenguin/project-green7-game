const { expect } = require("@playwright/test");

class Spiel {
  constructor(page) {
    this.page = page;
  }

  async öffnen() {
    await this.page.addInitScript(() => {
      Math.random = () => 0;
    });
    await this.page.goto("/");
  }

  async neuesSpiel(team, diceMax = 6, würfelart = "digital", difficulty = "mittel") {
    await this.page.getByRole("button", { name: "Neues Spiel" }).click();
    await this.page.locator(`[data-action="players"][data-value="${team.length}"]`).click();
    await this.page.locator("#setup-dice-max").fill(String(diceMax));
    await this.page.locator(`[data-action="difficulty"][data-value="${difficulty}"]`).click();
    if (würfelart === "physical") {
      await this.page.locator('[data-action="dice-mode"][data-scope="setup"][data-value="physical"]').click();
    }

    for (let index = 0; index < team.length; index++) {
      await this.page.locator(`[data-player-name="${index}"]`).fill(team[index].name);
      await this.page.locator(`[data-player-role="${index}"]`).selectOption(team[index].role);
    }

    await this.page.getByRole("button", { name: "Auf geht's" }).click();
    await expect(this.page.locator(".leader-card")).toBeVisible();
  }

  async neuesSoloSpiel(name = "Anna", role = "cook", diceMax = 6, würfelart = "digital", difficulty = "mittel") {
    await this.page.getByRole("button", { name: "Neues Spiel" }).click();
    await this.page.locator('[data-action="mode"][data-value="solo"]').click();
    await this.page.locator("#setup-dice-max").fill(String(diceMax));
    await this.page.locator(`[data-action="difficulty"][data-value="${difficulty}"]`).click();
    if (würfelart === "physical") {
      await this.page.locator('[data-action="dice-mode"][data-scope="setup"][data-value="physical"]').click();
    }
    await this.page.locator('[data-player-name="0"]').fill(name);
    await this.page.locator('[data-player-role="0"]').selectOption(role);
    await this.page.getByRole("button", { name: "Auf geht's" }).click();
    await expect(this.page.locator(".event-card")).toBeVisible();
  }

  async führungÜbernehmen(index = 0) {
    const eigeneFührung = this.page.getByRole("button", { name: "Ich übernehme" });
    if (await eigeneFührung.count()) {
      await eigeneFührung.click();
      return;
    }
    await this.page.locator(`[data-action="choose-leader"][data-value="${index}"]`).click();
  }

  async sichereEntscheidung() {
    await this.page.locator('[data-action="safe"]').click();
  }

  async riskanteEntscheidung(wurf = null) {
    await this.page.locator('[data-action="risk"]').click();
    if (wurf !== null) {
      await this.page.locator("#physical-roll").fill(String(wurf));
      await this.page.getByRole("button", { name: "Ergebnis bestätigen" }).click();
    }
  }

  async weiter() {
    await this.page.getByRole("button", { name: "Weiter" }).click();
  }

  async gipfelBesteigen(wurf) {
    await this.page.getByRole("button", { name: /Besteigen/ }).click();
    await this.page.getByRole("button", { name: "Würfeln" }).click();
    await this.page.locator("#physical-roll").fill(String(wurf));
    await this.page.getByRole("button", { name: "Ergebnis bestätigen" }).click();
    while (await this.page.locator('[data-action="continue-summit-event"]').count()) {
      await this.page.getByRole("button", { name: "Weiter", exact: true }).click();
      if (await this.page.locator('[data-action="climb"]').count()) {
        await this.page.locator('[data-action="climb"]').click();
        await this.page.getByRole("button", { name: "Würfeln" }).click();
        await this.page.locator("#physical-roll").fill(String(wurf));
        await this.page.getByRole("button", { name: "Ergebnis bestätigen" }).click();
      }
    }
  }

  async gipfelWeiter() {
    await this.page.getByRole("button", { name: /Nächste Etappe|Auswertung ansehen/ }).click();
  }

  async ressourcen() {
    const values = await this.page.locator(".stat-num").allTextContents();
    return {
      energie: Number(values[0]),
      proviant: Number(values[1]),
      moral: Number(values[2])
    };
  }

  async pause() {
    if (process.env.PW_PAUSE === "1") {
      await this.page.pause();
    }
  }
}

module.exports = { Spiel };
