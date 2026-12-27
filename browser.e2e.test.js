import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "playwright";

const PORT = 4173;
const BASE_URL = "http://127.0.0.1:" + PORT;

async function stopServer(server) {
  if (server.exitCode !== null) return;
  const exited = new Promise(resolve => server.once("exit", resolve));
  server.kill("SIGTERM");
  await Promise.race([exited, delay(1000)]);
}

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
    assert.equal(await page.locator("#applyPartyBtn").isVisible(), true, "portrait-rotated layout must expose party deployment");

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
    await stopServer(server);
  }
});

test("campaign first victory persists reward and unlocks the next encounter", { timeout: 90000 }, async () => {
  const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], {
    cwd: process.cwd(),
    stdio: "ignore"
  });
  let browser;
  try {
    await waitForServer(server);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    page.on("console", message => { if (message.type() === "error") pageErrors.push(message.text()); });
    await page.addInitScript(() => {
      const nativeGetContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        if (type === "webgl" || type === "webgl2" || type === "experimental-webgl") return null;
        return nativeGetContext.call(this, type, ...args);
      };
      if (!localStorage.getItem("astral-atelier-e2e-seeded")) {
        localStorage.setItem("astral-atelier-save-v1", JSON.stringify({
          schemaVersion: 2, gems: 3200, dust: 0, legendPity: 0, epicPity: 0,
          owned: { luna: 1, sol: 1, pippin: 1 }, freeUsed: true, campaignClears: []
        }));
        localStorage.setItem("astral-atelier-party-v1", JSON.stringify(["luna", "sol", "pippin"]));
        localStorage.setItem("astral-atelier-e2e-seeded", "1");
      }
      Math.random = () => 0;
      const nativeTimeout = window.setTimeout.bind(window);
      window.setTimeout = (callback, ms, ...args) => nativeTimeout(callback, Math.min(Number(ms) || 0, 10), ...args);
      window.setInterval(() => {
        const view = document.querySelector("#clashView");
        const message = document.querySelector("#clashMessage")?.textContent ?? "";
        if (view?.classList.contains("open") &&
            (message.includes(" wins COLLISION.") || message.includes("COLLISION stalemate."))) {
          document.querySelector("#clashNext")?.click();
        }
      }, 20);
    });
    await page.goto(BASE_URL + "/combat.html?encounter=null-signal", { waitUntil: "networkidle" });

    for (let turn = 0; turn < 8; turn += 1) {
      if (await page.locator("#encounterResult").isVisible()) break;
      for (const [unitId, threadId] of [["luna", "l1"], ["sol", "s1"], ["pippin", "p2"]]) {
        await page.locator('#dashboard [data-actor-unit="' + unitId + '"][data-actor-thread="' + threadId + '"]').click();
        await page.locator('#enemyField [data-unit="drone"]').click();
      }
      assert.equal(await page.locator("#commitBtn").isEnabled(), true);
      await page.locator("#commitBtn").click();
      const expectedTurn = String(turn + 2).padStart(2, "0");
      await page.waitForFunction(expected => {
        const result = document.querySelector("#encounterResult");
        const label = document.querySelector("#turnLabel")?.textContent ?? "";
        return (result && !result.hidden) || label.startsWith("TURN " + expected + " · PLANNING");
      }, expectedTurn, { timeout: 20000 });
    }

    assert.equal(await page.locator("#encounterResult").isVisible(), true);
    assert.equal((await page.locator("#encounterResultTitle").textContent()).trim(), "SIGNAL CONTAINED");
    assert.equal(pageErrors.some(error => error.includes("'normal' : undeclared identifier")), false, pageErrors.join("\n"));
    assert.match(await page.locator("#encounterReward").textContent(), /\+160 STAR SHARDS/);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("astral-atelier-save-v1")));
    assert.equal(saved.gems, 3360);
    assert.deepEqual(saved.campaignClears, ["null-signal"]);
    assert.equal(await page.locator('#encounterSelect option[value="echoes-in-static"]').isDisabled(), false);

    await page.locator("#retryEncounterBtn").click();
    await page.waitForURL(
      url => url.searchParams.get("encounter") === "echoes-in-static",
      { waitUntil: "domcontentloaded" }
    );
    await page.waitForFunction(() =>
      document.querySelector("#encounterTitle")?.textContent?.includes("ECHOES IN STATIC") &&
      document.querySelectorAll('#enemyField [data-unit]').length === 2,
      null, { timeout: 10000 }
    );
    const stageTwoState = await page.evaluate(() => ({
      search: location.search,
      title: document.querySelector("#encounterTitle")?.textContent ?? "",
      enemies: [...document.querySelectorAll('#enemyField [data-unit]')].map(node => node.getAttribute("data-unit"))
    }));
    assert.deepEqual(stageTwoState.enemies, ["drone", "wisp"], JSON.stringify({ ...stageTwoState, pageErrors }));
  } finally {
    await browser?.close();
    if (server.exitCode === null) server.kill("SIGTERM");
  }
});

