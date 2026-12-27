import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";

const PORT = 4173;
const BASE_URL = "http://127.0.0.1:" + PORT;

async function waitForServer(server) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (server.exitCode !== null) throw new Error("Local test server exited before becoming ready.");
    try {
      const response = await fetch(BASE_URL);
      if (response.ok) return;
    } catch {
      // The server is still starting.
    }
    await delay(100);
  }
  throw new Error("Local test server did not become ready.");
}

test("mobile portrait browser: summon, deploy a party, and plan a THREAD target", { timeout: 90000 }, async () => {
  const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], {
    cwd: process.cwd(),
    stdio: "ignore"
  });
  let browser;
  try {
    await waitForServer(server);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    // First roll guarantees Rare; the second chooses Kip (index 2 of 5 Rare entries).
    await page.addInitScript(() => {
      let calls = 0;
      Math.random = () => calls++ === 0 ? 0.999 : 0.4;
    });
    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    await page.locator("#freeBtn").click();
    await page.waitForFunction(() => {
      const save = JSON.parse(localStorage.getItem("astral-atelier-save-v1") || "{}");
      return Number(save.owned?.kip || 0) === 1;
    });
    assert.equal(await page.locator("#ownedCount").textContent(), "1");

    await page.locator('a[href="./combat.html"]').click();
    await page.waitForURL("**/combat.html");
    const campaignSave = await page.evaluate(() => JSON.parse(localStorage.getItem("astral-atelier-save-v1") || "{}"));
    const encounterOptions = await page.locator("#encounterSelect option").evaluateAll(options => options.map(option => ({ value: option.value, disabled: option.disabled })));
    assert.deepEqual({ campaignClears: campaignSave.campaignClears, encounterOptions }, {
      campaignClears: [],
      encounterOptions: [
        { value: "null-signal", disabled: false },
        { value: "echoes-in-static", disabled: true },
        { value: "broken-kernel", disabled: true }
      ]
    });
    const kipChoice = page.locator('#partyRoster [data-party-id="kip"]');
    await kipChoice.waitFor({ state: "visible" });
    assert.equal(await kipChoice.isChecked(), true);
    assert.equal(await page.locator("#applyPartyBtn").isEnabled(), true);
    assert.equal(await page.locator("#applyPartyBtn").isVisible(), true, "responsive mobile layout must expose party deployment");

    await page.locator("#applyPartyBtn").click();
    await page.waitForFunction(() => {
      return JSON.stringify(JSON.parse(localStorage.getItem("astral-atelier-party-v1") || "[]")) === JSON.stringify(["kip"]);
    });
    // The app may reload immediately after saving; an explicit reload also verifies persistence
    // without making the test depend on catching the exact navigation event.
    await page.reload({ waitUntil: "load" });
    assert.equal(await page.locator('#allyField [data-unit="kip"]').count(), 1);
    assert.equal(await page.locator("#dashboard [data-slot]").count(), 1);
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem("astral-atelier-party-v1") || "[]")), ["kip"]);
    const battlefieldGeometry = await page.evaluate(() => {
      const rect = selector => {
        const r = document.querySelector(selector).getBoundingClientRect();
        return { left: r.left, right: r.right, width: r.width };
      };
      return {
        viewportWidth: window.innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        arena: rect(".arena"),
        allies: rect("#allyField"),
        center: rect(".arena-mid"),
        enemies: rect("#enemyField")
      };
    });
    assert.ok(battlefieldGeometry.documentWidth <= battlefieldGeometry.viewportWidth + 1, "mobile battle layout must not create horizontal page overflow");
    assert.ok(battlefieldGeometry.allies.left >= battlefieldGeometry.arena.left, "allies must stay inside the left battlefield lane");
    assert.ok(battlefieldGeometry.allies.right <= battlefieldGeometry.center.left + 1, "allies must remain left of the central lane");
    assert.ok(battlefieldGeometry.enemies.left >= battlefieldGeometry.center.right - 1, "enemies must remain right of the central lane");
    assert.ok(battlefieldGeometry.enemies.right <= battlefieldGeometry.arena.right + 1, "enemies must stay inside the right battlefield lane");
    await page.setViewportSize({ width: 1280, height: 800 });
    const desktopGeometry = await page.evaluate(() => {
      const rect = selector => {
        const r = document.querySelector(selector).getBoundingClientRect();
        return { left: r.left, right: r.right };
      };
      return {
        viewportWidth: window.innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        arena: rect(".arena"),
        allies: rect("#allyField"),
        center: rect(".arena-mid"),
        enemies: rect("#enemyField")
      };
    });
    assert.ok(desktopGeometry.documentWidth <= desktopGeometry.viewportWidth + 1, "desktop battle layout must not create horizontal page overflow");
    assert.ok(desktopGeometry.allies.right <= desktopGeometry.center.left + 1, "desktop allies must remain left of the central lane");
    assert.ok(desktopGeometry.enemies.left >= desktopGeometry.center.right - 1, "desktop enemies must remain right of the central lane");
    await page.setViewportSize({ width: 390, height: 844 });

    await page.locator("#dashboard [data-slot]").first().click();
    const thread = page.locator("#dashboard [data-actor-thread]").first();
    const threadName = (await thread.locator("b").textContent()).trim();
    await thread.click();
    assert.equal((await page.locator("#forecastTitle").textContent()).trim(), threadName);

    await page.locator("#enemyField [data-unit]").first().click();
    await page.waitForFunction(() => {
      const title = document.querySelector("#forecastTitle")?.textContent?.trim();
      const target = document.querySelector("#forecastTarget")?.textContent?.trim();
      return Boolean(title && title !== "SELECT A THREAD" && target && target !== "—");
    });
    assert.equal(await page.locator("#commitBtn").isEnabled(), true);
    assert.equal(await page.locator("#dashboard .slot").count(), 1);
  } finally {
    await browser?.close();
    if (server.exitCode === null) server.kill("SIGTERM");
  }
});
