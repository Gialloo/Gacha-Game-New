import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";

const PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PORT}`;

async function waitForServer(server) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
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

test("mobile browser: summon, choose an owned party, and enter Packet Collision", { timeout: 90000 }, async () => {
  const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], {
    cwd: process.cwd(),
    stdio: "ignore"
  });
  let browser;
  try {
    await waitForServer(server);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    // Stable summon outcome: a Rare companion (Kip) for a repeatable smoke test.
    await page.addInitScript(() => { Math.random = () => 0.5; });

    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    await page.locator("#freeBtn").click();
    await page.waitForFunction(() => {
      const save = JSON.parse(localStorage.getItem("astral-atelier-save-v1") || "{}");
      return Number(save.owned?.kip || 0) === 1;
    });
    assert.equal(await page.locator("#ownedCount").textContent(), "1");

    await page.locator('a[href="./combat.html"]').click();
    await page.waitForURL("**/combat.html");
    assert.equal(await page.locator('[data-party-id="kip"]').isVisible(), true);
    assert.equal(await page.locator("#applyPartyBtn").isEnabled(), true);

    await Promise.all([
      page.waitForNavigation({ waitUntil: "load" }),
      page.locator("#applyPartyBtn").click()
    ]);

    assert.equal(await page.locator('#allyField [data-unit="kip"]').count(), 1);
    assert.equal(await page.locator("#dashboard .slot").count(), 1);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("astral-atelier-party-v1") || "[]").join(",")), "kip");

    await page.locator("#dashboard .slot").first().click();
    await page.locator("#skillList [data-thread]").first().click();
    await page.locator("#targetList [data-target]").first().click();
    assert.match(await page.locator("#dashboard").innerText(), /Parcel Dart/);
    assert.equal(await page.locator("#commitBtn").isEnabled(), true);
  } finally {
    await browser?.close();
    server.kill("SIGTERM");
  }
});
