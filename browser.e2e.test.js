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
    // Add a second owned companion as a deterministic test fixture so the browser
    // test can exercise switching between two independent ally slots.
    await page.evaluate(() => {
      const key="astral-atelier-save-v1";
      const save=JSON.parse(localStorage.getItem(key)||"{}");
      save.owned={...(save.owned||{}),fern:1};
      localStorage.setItem(key,JSON.stringify(save));
    });
    await page.reload({waitUntil:"load"});
    assert.equal(await page.locator("#ownedCount").textContent(), "2");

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
    await page.locator("#rosterToggle").click();
    const kipChoice = page.locator('#partyRoster [data-party-id="kip"]');
    const fernChoice = page.locator('#partyRoster [data-party-id="fern"]');
    await kipChoice.waitFor({ state: "visible" });
    assert.equal(await kipChoice.isChecked(), true);
    assert.equal(await fernChoice.isChecked(), true);
    assert.equal(await page.locator("#applyPartyBtn").isEnabled(), true);
    assert.equal(await page.locator("#applyPartyBtn").isVisible(), true, "responsive mobile layout must expose party deployment");

    await page.locator("#applyPartyBtn").click();
    await page.waitForFunction(() => {
      const party=JSON.parse(localStorage.getItem("astral-atelier-party-v1") || "[]");
      return party.length===2&&party.includes("kip")&&party.includes("fern");
    });
    // The app may reload immediately after saving; an explicit reload also verifies persistence
    // without making the test depend on catching the exact navigation event.
    await page.reload({ waitUntil: "load" });
    assert.equal(await page.locator('#allyField [data-unit="kip"]').count(), 1);
    assert.equal(await page.locator('#allyField [data-unit="fern"]').count(), 1);
    assert.equal(await page.locator("#dashboard [data-slot]").count(), 2);
    assert.equal((await page.evaluate(() => JSON.parse(localStorage.getItem("astral-atelier-party-v1") || "[]")).then(ids=>ids.length)), 2);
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
    const mobileHud = await page.evaluate(() => {
      const rect = selector => { const r = document.querySelector(selector).getBoundingClientRect(); return { bottom:r.bottom, height:r.height }; };
      const style = selector => { const c=getComputedStyle(document.querySelector(selector)); return {display:c.display,position:c.position,height:c.height,flex:c.flex,gridRows:c.gridTemplateRows}; };
      const buttons=[...document.querySelectorAll("#dashboard [data-actor-thread],#dashboard [data-slot]")];
      return { viewportHeight:window.innerHeight, documentHeight:document.documentElement.scrollHeight, wrap:rect(".wrap"),stage:rect(".stage"),tactical:rect(".tactical-bar"),right:rect(".right"),dashboard:rect(".dashboard"),commandBox:rect(".dashboard-box"),commandColumns:rect(".command-columns"),defense:rect(".defense-actions"),commit:rect("#commitBtn"),partyDisplay:getComputedStyle(document.querySelector("#partyPanel")).display,logDisplay:getComputedStyle(document.querySelector("#logPanel")).display,
        styles:{wrap:style(".wrap"),stage:style(".stage"),tactical:style(".tactical-bar"),right:style(".right")},
        threadButtons:[...document.querySelectorAll("#dashboard [data-actor-thread]")].map(node=>{const r=node.getBoundingClientRect();const el=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {top:r.top,bottom:r.bottom,width:r.width,height:r.height,fontSize:parseFloat(getComputedStyle(node.querySelector("b")).fontSize),hit:!!el&&node.contains(el),visible:r.width>0&&r.height>=44};}),
        slotButtons:[...document.querySelectorAll("#dashboard [data-slot]")].map(node=>{const r=node.getBoundingClientRect();const el=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {top:r.top,bottom:r.bottom,width:r.width,height:r.height,hit:!!el&&node.contains(el),visible:r.width>0&&r.height>=44};}),
        actorRows:[...document.querySelectorAll("#dashboard .actor-row")].map(node=>{const r=node.getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,height:r.height}}) };
    });
    assert.ok(mobileHud.documentHeight >= mobileHud.viewportHeight - 1, "portrait layout may scroll naturally rather than crushing the combat HUD");
    assert.ok(mobileHud.threadButtons.length > 0 && mobileHud.threadButtons.every(item=>item.visible&&item.height>=60), "THREAD cards must remain full-size and readable: " + JSON.stringify(mobileHud));
    assert.ok(mobileHud.threadButtons.every(item=>item.fontSize>=11), "THREAD labels must remain readable: "+JSON.stringify(mobileHud));
    assert.ok(mobileHud.slotButtons.length>0&&mobileHud.slotButtons.every(item=>item.visible&&item.height>=44), "every slot control must remain a comfortable touch target: "+JSON.stringify(mobileHud));
    assert.equal(mobileHud.partyDisplay,"none","roster panel must not occupy combat HUD space until opened");
    assert.equal(mobileHud.logDisplay,"none","log panel must not occupy combat HUD space until opened");
    assert.ok(mobileHud.actorRows.every((row,i,rows)=>i===0||rows[i-1].bottom<=row.top+1),"ally command rows must not overlap");

    // An uncommitted THREAD draft must survive switching to another ally.
    const actorRows=page.locator("#dashboard .actor-row");
    const firstSkill=actorRows.nth(0).locator("[data-actor-thread]").first();
    const secondSkill=actorRows.nth(1).locator("[data-actor-thread]").first();
    const firstSkillName=(await firstSkill.locator("b").textContent()).trim();
    await firstSkill.click();
    await secondSkill.click();
    const firstSlot=actorRows.nth(0).locator("[data-slot]").first();
    const secondSlot=actorRows.nth(1).locator("[data-slot]").first();
    assert.ok((await firstSlot.getAttribute("class")).includes("drafted"),"the first ally's unfinished slot must remain visibly drafted");
    assert.ok((await secondSlot.getAttribute("class")).includes("drafted"),"the second ally's unfinished slot must remain visibly drafted");
    await firstSlot.click();
    assert.equal((await page.locator("#forecastTitle").textContent()).trim(),firstSkillName,"switching back must restore the first ally's pending THREAD");

    // Drag the first ally's saved THREAD onto a declared enemy intent.
    const firstEnemyIntent=page.locator("#enemyField .intent-drop[data-enemy-slot]").first();
    await firstEnemyIntent.scrollIntoViewIfNeeded();
    await firstSkill.scrollIntoViewIfNeeded();
    const sourceBox=await firstSkill.boundingBox();
    const intentBox=await firstEnemyIntent.boundingBox();
    assert.ok(sourceBox&&intentBox,"saved THREAD and enemy intent must both be available for drag assignment");
    const dragHitTests=await page.evaluate(({sx,sy,tx,ty})=>({
      source:document.elementsFromPoint(sx,sy).some(node=>node.closest?.("[data-actor-thread]")),
      target:document.elementsFromPoint(tx,ty).some(node=>node.closest?.("[data-enemy-slot],[data-enemy-unit]"))
    }),{sx:sourceBox.x+sourceBox.width/2,sy:sourceBox.y+sourceBox.height/2,tx:intentBox.x+intentBox.width/2,ty:intentBox.y+intentBox.height/2});
    assert.ok(dragHitTests.source&&dragHitTests.target,"both drag endpoints must be hit-testable in the viewport: "+JSON.stringify({sourceBox,intentBox,dragHitTests}));
    await page.mouse.move(sourceBox.x+sourceBox.width/2,sourceBox.y+sourceBox.height/2);
    await page.mouse.down();
    await page.mouse.move(intentBox.x+intentBox.width/2,intentBox.y+intentBox.height/2,{steps:12});
    await page.mouse.up();
    await page.waitForTimeout(120);
    const dragLog=await page.locator("#log").textContent();
    assert.match(dragLog,/assigned|Drop the THREAD|cannot be assigned/i,"drag must either assign the THREAD or report why it was rejected: "+dragLog);
    await page.waitForFunction(name=>document.querySelector("#forecastTitle")?.textContent?.trim()===name,firstSkillName);
    const draggedIntentName=(await firstEnemyIntent.locator("b").textContent()).trim();const draggedForecast=(await page.locator("#forecastDetails").textContent()).trim();assert.ok(draggedForecast.includes(draggedIntentName),"drag assignment must preserve the chosen enemy intent; expected="+draggedIntentName+" forecast="+draggedForecast+" log="+dragLog);

    // A second ally can focus the same enemy unit directly.
    await secondSlot.click();
    const focusTarget=page.locator("#targetList .focus-target").first();
    const sharedTargetName=(await focusTarget.locator("small").textContent()).trim().replace(/^FOCUS · /,"").replace(/ · UNOPPOSED$/,"");
    await focusTarget.click();
    const assignedTargets=await page.locator("#dashboard .slot.filled small").evaluateAll(nodes=>nodes.map(node=>node.textContent.trim()));
    assert.equal(assignedTargets.length,2,"both ally slots must have committed actions");
    assert.ok(assignedTargets.every(name=>name===sharedTargetName),"both ally actions must retain the same enemy unit as target");

    await page.setViewportSize({ width: 390, height: 667 });
    const shortHud = await page.evaluate(() => ({height:window.innerHeight,scroll:document.documentElement.scrollHeight,threads:[...document.querySelectorAll("#dashboard [data-actor-thread]")].map(n=>{const r=n.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height}}),commit:(()=>{const r=document.querySelector("#commitBtn").getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height}})()}));
    assert.ok(shortHud.scroll>=shortHud.height-1&&shortHud.threads.every(x=>x.height>=60)&&shortHud.commit.height>=44,"short portrait screens must scroll instead of clipping the HUD: "+JSON.stringify(shortHud));
    await page.setViewportSize({ width: 390, height: 844 });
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
    const desktopThreads=await page.locator("#dashboard [data-actor-thread]").evaluateAll(nodes=>nodes.map(node=>({height:node.getBoundingClientRect().height,fontSize:parseFloat(getComputedStyle(node.querySelector("b")).fontSize)})));
    assert.ok(desktopThreads.length>0&&desktopThreads.every(card=>card.height>=58&&card.fontSize>=9),"desktop THREAD cards must remain readable at laptop widths: "+JSON.stringify(desktopThreads));
    await page.setViewportSize({ width: 390, height: 844 });

    assert.equal(await page.locator("#commitBtn").isEnabled(), true);
    assert.equal(await page.locator("#dashboard .slot").count(), 2);
    assert.ok((await page.locator("#dashboard .slot small").first().textContent()).includes("NULL DRONE"),"the assigned ally slot must visibly record its target");
    const landscapeIntent=await page.locator("#enemyField .intent-drop").first().boundingBox();
    await page.setViewportSize({width:844,height:390});
    const landscapeLayout=await page.evaluate(()=>{
      const r=s=>{const x=document.querySelector(s).getBoundingClientRect();return {left:x.left,right:x.right,top:x.top,bottom:x.bottom,width:x.width,height:x.height};};
      return {viewport:{width:innerWidth,height:innerHeight},documentWidth:document.documentElement.scrollWidth,stage:r(".stage"),arena:r(".arena"),right:r(".right"),dashboard:r(".dashboard"),intent:r("#enemyField .intent-drop"),thread:r("#dashboard [data-actor-thread]")};
    });
    assert.ok(landscapeLayout.documentWidth<=landscapeLayout.viewport.width+1,"landscape layout must not overflow horizontally: "+JSON.stringify(landscapeLayout));
    assert.ok(landscapeLayout.stage.width>300&&landscapeLayout.dashboard.width>250,"landscape battlefield and command deck must both retain usable width: "+JSON.stringify(landscapeLayout));
    assert.ok(landscapeLayout.intent.width>=80&&landscapeLayout.thread.height>=44,"landscape enemy intents and THREAD cards must remain interactive: "+JSON.stringify(landscapeLayout));
    await page.setViewportSize({width:390,height:844});
    assert.equal(await page.locator("#commitBtn").isEnabled(), true);
    const allyControl=page.locator('#allyField [data-unit="kip"]');
    assert.equal(await allyControl.getAttribute("role"),"button");
    assert.equal(await allyControl.getAttribute("tabindex"),"0");
    await allyControl.focus();
    await page.keyboard.press("Enter");
    assert.equal(await page.locator("#dashboard .slot.active").count(),1,"keyboard Enter must select an ally slot");
    const enemyControl=page.locator('#enemyField [data-unit="drone"]');
    assert.equal(await enemyControl.getAttribute("role"),"group");
    const intentControl=page.locator("#enemyField .intent-drop").first();
    assert.equal(await intentControl.getAttribute("role"),"button");
    await intentControl.focus();
    await page.keyboard.press("Enter");
    assert.equal((await page.locator("#forecastTarget").textContent()).trim(),"NULL DRONE","keyboard Enter must select the exact enemy intent target");
  } finally {
    await browser?.close();
    if (server.exitCode === null) server.kill("SIGTERM");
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
          });
    await page.goto(BASE_URL + "/combat.html?encounter=null-signal", { waitUntil: "networkidle" });

    for (let turn = 0; turn < 8; turn += 1) {
      if (await page.locator("#encounterResult").isVisible()) break;
      const threadByUnit={luna:"l1",sol:"s1",pippin:"p2"};
      const slotIds=await page.locator("#dashboard [data-slot]").evaluateAll(nodes=>nodes.map(node=>node.dataset.slot));
      for (const slotId of slotIds) {
        const unitId=slotId.split("-slot-")[0],threadId=threadByUnit[unitId];
        if(!threadId)continue;
        await page.locator('#dashboard [data-slot="' + slotId + '"]').click();
        const thread = page.locator('#dashboard [data-actor-unit="' + unitId + '"][data-actor-thread="' + threadId + '"]');
        const hit = await thread.evaluate(el => {
          const r=el.getBoundingClientRect(), x=r.left+r.width/2, y=r.top+r.height/2, top=document.elementFromPoint(x,y);
          const box=selector=>{const n=document.querySelector(selector);if(!n)return null;const b=n.getBoundingClientRect();return {top:b.top,bottom:b.bottom,height:b.height};};
          return {button:{top:r.top,bottom:r.bottom,left:r.left,right:r.right,width:r.width,height:r.height},hit:top?.outerHTML?.slice(0,180),isTarget:top===el||el.contains(top),scrollY:window.scrollY,viewport:window.innerHeight,deck:box(".dashboard-box"),dashboard:box(".dashboard"),defense:box(".defense-actions"),footer:box(".command-footer")};
        });
        assert.ok(hit.isTarget, "THREAD tap target is covered: " + JSON.stringify(hit));
        await thread.click();
        await page.locator("#enemyField .fighter:not(.dead)").first().click();
        if(slotId===slotIds[0]&&slotIds.length>1)assert.equal(await page.locator("#commitBtn").isEnabled(),false,"Commit must remain disabled until every slot has an explicit THREAD and target");
      }
      assert.equal(await page.locator("#commitBtn").isEnabled(), true);
      await page.locator("#commitBtn").click();
      if (turn === 0) {
        const clashSeen = await page.evaluate(() => new Promise(resolve => {
          const started=Date.now();
          const check=()=>{
            const view=document.querySelector("#clashView"),left=document.querySelector("#clashLeftPortrait"),right=document.querySelector("#clashRightPortrait");
            const message=document.querySelector("#clashMessage")?.textContent??"";
            const leftPower=document.querySelector("#clashLeftPower")?.textContent??"—";
            const rightPower=document.querySelector("#clashRightPower")?.textContent??"—";
            if(view?.classList.contains("open")&&left?.querySelector("svg")&&right?.querySelector("svg")&&message.startsWith("Exchange 1 /")&&leftPower!=="—"&&rightPower!=="—"){
              resolve({open:true,leftVisible:left.getBoundingClientRect().width>0,rightVisible:right.getBoundingClientRect().width>0,leftActive:left.classList.contains("active"),rightActive:right.classList.contains("active"),resultsVisible:true});return;
            }
            if(Date.now()-started>10000){resolve({open:false});return;}requestAnimationFrame(check);
          };check();
        }));
        assert.deepEqual(clashSeen,{open:true,leftVisible:true,rightVisible:true,leftActive:true,rightActive:true,resultsVisible:true},"both combatants must be visible and animated while clash results are displayed");
        const selectedDuringResolution=await page.locator("#dashboard .slot.active").count();
        await page.evaluate(() => document.querySelector("#dashboard [data-slot]")?.dispatchEvent(new MouseEvent("click",{bubbles:true})));
        assert.equal(await page.locator("#dashboard .slot.active").count(),selectedDuringResolution,"planning input must not change the selected slot while the turn is resolving");
        await page.waitForFunction(() => { const message=document.querySelector("#clashMessage")?.textContent??""; return !message.startsWith("Exchange "); });
        await page.waitForFunction(() => !document.querySelector("#clashView")?.classList.contains("open"),{timeout:5000});
        assert.equal(await page.locator("#clashView").getAttribute("aria-hidden"),"true","collision dialog must restore its hidden state");
        assert.equal(await page.evaluate(()=>document.activeElement?.id),"phaseTitle","focus must return to the combat phase when Commit is disabled during resolution");
      }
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



test("campaign defeat grants no reward and does not unlock the next encounter", { timeout: 90000 }, async () => {
  const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], {
    cwd: process.cwd(),
    stdio: "ignore"
  });
  let browser;
  try {
    await waitForServer(server);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    await page.route("**/combat.html*", async route => {
      const response = await route.fetch();
      const source = await response.text();
      const fragileEnemy = source.replace("hp:115,maxHp:115,maxSlots:2,speedRange:[2,6],corruzione:50,offense:27,defense:26", "hp:999,maxHp:999,maxSlots:2,speedRange:[9,9],corruzione:50,offense:999,defense:999");
      assert.notEqual(fragileEnemy, source, "test fixture must strengthen the enemy");
      await route.fulfill({ response, body: fragileEnemy });
    });
    await page.route("**/character-catalog.js", async route => {
      const response = await route.fetch();
      const source = await response.text();
      const fragileCatalog = source.replace("hp:130, maxHp:130, speedRange:[3,7]", "hp:1, maxHp:1, speedRange:[1,1]").replace("offense:30, defense:28", "offense:0, defense:0");
      assert.notEqual(fragileCatalog, source, "test fixture must weaken playable characters");
      await route.fulfill({ response, body: fragileCatalog });
    });
    await page.addInitScript(() => {
      localStorage.setItem("astral-atelier-save-v1", JSON.stringify({
        schemaVersion: 2, gems: 3200, dust: 0, legendPity: 0, epicPity: 0,
        owned: { luna: 1 }, freeUsed: true, campaignClears: []
      }));
      localStorage.setItem("astral-atelier-party-v1", JSON.stringify(["luna"]));
      Math.random = () => 0.999;
    });
    await page.goto(BASE_URL + "/combat.html?encounter=null-signal", { waitUntil: "networkidle" });
    await page.locator("#dashboard [data-slot]").first().click();
    await page.locator("#dashboard [data-actor-thread]").first().click();
    await page.locator("#targetList [data-target]").first().click();
    assert.equal(await page.locator("#commitBtn").isEnabled(), true);
    await page.locator("#commitBtn").click();
    await page.locator("#encounterResult").waitFor({ state: "visible", timeout: 15000 });
    assert.equal((await page.locator("#encounterResultTitle").textContent()).trim(), "SIGNAL LOST");
    assert.match(await page.locator("#encounterReward").textContent(), /NO REWARD/);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("astral-atelier-save-v1")));
    assert.equal(saved.gems, 3200);
    assert.deepEqual(saved.campaignClears, []);
    await page.goto(BASE_URL + "/combat.html?encounter=echoes-in-static", { waitUntil: "networkidle" });
    assert.match(await page.locator("#encounterTitle").textContent(), /NULL SIGNAL/, "a locked encounter URL must fall back to the first unlocked encounter");
    assert.equal(await page.locator("#retryEncounterBtn").textContent(), "Retry encounter");
  } finally {
    await browser?.close();
    if (server.exitCode === null) server.kill("SIGTERM");
  }
});


test("summons from two open tabs preserve the latest currency, pity, free-wish and ownership state", { timeout: 90000 }, async () => {
  const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], {
    cwd: process.cwd(),
    stdio: "ignore"
  });
  let browser, context;
  try {
    await waitForServer(server);
    browser = await chromium.launch({ headless: true });
    context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const first = await context.newPage();
    const second = await context.newPage();
    await first.addInitScript(() => { Math.random = () => 0; });
    await second.addInitScript(() => {
      let calls = 0;
      Math.random = () => calls++ === 0 ? 0.999 : 0.4;
      const nativeAdd = window.addEventListener.bind(window);
      window.addEventListener = (type, listener, options) => {
        if (type === "storage") return;
        return nativeAdd(type, listener, options);
      };
    });
    await Promise.all([
      first.goto(BASE_URL, { waitUntil: "networkidle" }),
      second.goto(BASE_URL, { waitUntil: "networkidle" })
    ]);
    await first.locator("#freeBtn").click();
    await first.waitForFunction(() => {
      const save = JSON.parse(localStorage.getItem("astral-atelier-save-v1") || "{}");
      return save.freeUsed === true && Number(save.owned?.luna || 0) === 1;
    });
    await second.locator("#singleBtn").click();
    await second.waitForFunction(() => {
      const save = JSON.parse(localStorage.getItem("astral-atelier-save-v1") || "{}");
      return save.gems === 3040 && save.freeUsed === true && Object.keys(save.owned || {}).length === 2;
    });
    const finalSave = await first.evaluate(() => JSON.parse(localStorage.getItem("astral-atelier-save-v1")));
    assert.equal(finalSave.gems, 3040);
    assert.equal(finalSave.freeUsed, true);
    assert.equal(finalSave.owned.luna, 1, "the first tab's companion must not be overwritten by a stale second tab");
    assert.equal(Object.keys(finalSave.owned).length, 2, "both tab summons must remain in the collection");
    await first.waitForFunction(() => document.querySelector("#gems")?.textContent?.replaceAll(",", "") === "3040");
    await first.waitForFunction(() => document.querySelector("#ownedCount")?.textContent === "2");
  } finally {
    await context?.close();
    await browser?.close();
    if (server.exitCode === null) server.kill("SIGTERM");
  }
});

test("a panicked enemy remains targetable and does not softlock the player turn", { timeout: 90000 }, async () => {
  const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], { cwd: process.cwd(), stdio: "ignore" });
  let browser;
  try {
    await waitForServer(server);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const errors = [];
    let fixtureApplied = false;
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/combat.html*", async route => {
      const response = await route.fetch();
      const source = await response.text();
      const panickedEnemy = source.replace("hp:115,maxHp:115,maxSlots:2,speedRange:[2,6],corruzione:50,offense:27,defense:26", "hp:115,maxHp:115,maxSlots:2,speedRange:[2,6],corruzione:100,offense:27,defense:26");
      assert.notEqual(panickedEnemy, source, "fixture must force the enemy into Panic");
      fixtureApplied = true;
      await route.fulfill({ response, body: panickedEnemy });
    });
    await page.addInitScript(() => {
      localStorage.setItem("astral-atelier-save-v1", JSON.stringify({
        schemaVersion: 2, gems: 3200, dust: 0, legendPity: 0, epicPity: 0,
        owned: { luna: 1 }, freeUsed: true, campaignClears: []
      }));
      localStorage.setItem("astral-atelier-party-v1", JSON.stringify(["luna"]));
      Math.random = () => 0.999;
    });
    await page.goto(BASE_URL + "/combat.html?encounter=null-signal", { waitUntil: "networkidle" });
    assert.equal(fixtureApplied, true, "enemy fixture route must intercept the combat page including its query string");
    assert.match(await page.locator("#log").textContent(), /PANICS/);
    assert.match(await page.locator("#targetList").textContent(), /NO ACTIVE THREAD · UNOPPOSED/);
    await page.locator("#dashboard [data-slot]").first().click();
    await page.locator("#dashboard [data-actor-thread]").first().click();
    await page.locator("#targetList [data-target]").first().click();
    assert.match(await page.locator("#forecastDetails").textContent(), /UNOPPOSED ATTACK/);
    assert.equal(await page.locator("#commitBtn").isEnabled(), true);
    await page.locator("#commitBtn").click();
    await page.waitForFunction(() => document.querySelector("#turnLabel")?.textContent?.startsWith("TURN 02 · PLANNING") || !document.querySelector("#encounterResult")?.hidden, null, { timeout: 20000 });
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    if (server.exitCode === null) server.kill("SIGTERM");
  }
});


test("full campaign: all three first clears and rewards persist across encounters", { timeout: 90000 }, async () => {
  const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], {
    cwd: process.cwd(),
    stdio: "ignore"
  });
  let browser;
  try {
    await waitForServer(server);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });

    // Keep this test focused on campaign progression: enemies remain real catalog
    // entries but have one HP, one slow slot and a zero-power intent.
    await page.route("**/combat.html*", async route => {
      const response = await route.fetch();
      const source = await response.text();
      const campaignFixture = source
        .replace("hp:115,maxHp:115,maxSlots:2,speedRange:[2,6],corruzione:50,offense:27,defense:26",
          "hp:1,maxHp:1,maxSlots:1,speedRange:[1,1],corruzione:50,offense:0,defense:0")
        .replace("hp:95,maxHp:95,maxSlots:2,speedRange:[4,8],corruzione:50,offense:28,defense:25",
          "hp:1,maxHp:1,maxSlots:1,speedRange:[1,1],corruzione:50,offense:0,defense:0")
        .replace("hp:160,maxHp:160,maxSlots:2,speedRange:[1,5],corruzione:50,offense:29,defense:29",
          "hp:1,maxHp:1,maxSlots:1,speedRange:[1,1],corruzione:50,offense:0,defense:0")
        .replaceAll("basePower:4,bits:[{coinPower:2},{coinPower:2}]", "basePower:0,bits:[{coinPower:0}]")
        .replaceAll("basePower:3,bits:[{coinPower:3},{coinPower:3},{coinPower:3}]", "basePower:0,bits:[{coinPower:0}]")
        .replace("basePower:5,bits:[{coinPower:2},{coinPower:2}]", "basePower:0,bits:[{coinPower:0}]");
      assert.notEqual(campaignFixture, source, "campaign fixture must modify the three enemy definitions");
      assert.equal((campaignFixture.match(/hp:1,maxHp:1,maxSlots:1/g) || []).length, 3,
        "all three campaign enemies must be covered by the fixture");
      assert.equal((campaignFixture.match(/basePower:0/g) || []).length, 6,
        "all six enemy THREAD definitions must be weakened");
      await route.fulfill({ response, body: campaignFixture });
    });

    // Seed once only: full-page encounter transitions must retain earned campaign clears.
    await page.addInitScript(() => {
      if (!sessionStorage.getItem("astral-campaign-e2e-seeded")) {
        localStorage.setItem("astral-atelier-save-v1", JSON.stringify({
          schemaVersion: 2, gems: 3200, dust: 0, legendPity: 0, epicPity: 0,
          owned: { luna: 1, sol: 1, pippin: 1 }, freeUsed: true, campaignClears: []
        }));
        localStorage.setItem("astral-atelier-party-v1", JSON.stringify(["luna", "sol", "pippin"]));
        sessionStorage.setItem("astral-campaign-e2e-seeded", "1");
      }
      Math.random = () => 0;
    });

    const encounterIds = ["null-signal", "echoes-in-static", "broken-kernel"];
    const expectedEnemies = [1, 2, 3];
    const threadByUnit = { luna: "l1", sol: "s1", pippin: "p2" };
    await page.goto(BASE_URL + "/combat.html?encounter=null-signal", { waitUntil: "networkidle" });

    for (let stage = 0; stage < encounterIds.length; stage += 1) {
      if (stage > 0) {
        await page.waitForURL(url => url.searchParams.get("encounter") === encounterIds[stage],
          { waitUntil: "domcontentloaded" });
      }
      await page.waitForFunction(count =>
        document.querySelectorAll("#enemyField [data-unit]").length === count,
      expectedEnemies[stage], { timeout: 10000 });

      for (let turn = 0; turn < 3; turn += 1) {
        if (await page.locator("#encounterResult").isVisible()) break;
        const slotIds = await page.locator("#dashboard [data-slot]")
          .evaluateAll(nodes => nodes.map(node => node.dataset.slot));
        for (const slotId of slotIds) {
          const unitId = slotId.split("-slot-")[0];
          const threadId = threadByUnit[unitId];
          assert.ok(threadId, "every deployed ally must have a test THREAD");
          await page.locator('#dashboard [data-slot="' + slotId + '"]').click();
          await page.locator('#dashboard [data-actor-unit="' + unitId + '"][data-actor-thread="' + threadId + '"]').click();
          await page.locator("#enemyField .fighter:not(.dead)").first().click();
        }
        assert.equal(await page.locator("#commitBtn").isEnabled(), true,
          "every available ally slot must be assigned before committing");
        await page.locator("#commitBtn").click();
        await page.locator("#encounterResult").waitFor({ state: "visible", timeout: 15000 });
      }

      assert.equal(await page.locator("#encounterResult").isVisible(), true,
        "each ordered campaign encounter must reach a terminal result");
      const expectedTitle = stage === encounterIds.length - 1 ? "CAMPAIGN COMPLETE" : "SIGNAL CONTAINED";
      assert.equal((await page.locator("#encounterResultTitle").textContent()).trim(), expectedTitle);
      assert.match(await page.locator("#encounterReward").textContent(), /\+160 STAR SHARDS/);

      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("astral-atelier-save-v1")));
      assert.equal(saved.gems, 3200 + 160 * (stage + 1));
      assert.deepEqual(saved.campaignClears, encounterIds.slice(0, stage + 1));

      if (stage < encounterIds.length - 1) {
        await page.locator("#retryEncounterBtn").click();
      }
    }

    const finalSave = await page.evaluate(() => JSON.parse(localStorage.getItem("astral-atelier-save-v1")));
    assert.equal(finalSave.gems, 3680);
    assert.deepEqual(finalSave.campaignClears, encounterIds);
  } finally {
    await browser?.close();
    if (server.exitCode === null) server.kill("SIGTERM");
  }
});


test("EGO player journey: affinity generation, payment, Corruzione and cinematic resolve", { timeout: 90000 }, async () => {
  const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], {
    cwd: process.cwd(),
    stdio: "ignore"
  });
  let browser;
  try {
    await waitForServer(server);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));

    await page.route("**/combat.html*", async route => {
      const response = await route.fetch();
      const source = await response.text();
      const durableEnemy = source
        .replace("hp:115,maxHp:115,maxSlots:2,speedRange:[2,6],corruzione:50,offense:27,defense:26",
          "hp:999,maxHp:999,maxSlots:1,speedRange:[1,1],corruzione:50,offense:0,defense:0")
        .replaceAll("basePower:4,bits:[{coinPower:2},{coinPower:2}]", "basePower:0,bits:[{coinPower:0}]")
        .replaceAll("basePower:3,bits:[{coinPower:3},{coinPower:3},{coinPower:3}]", "basePower:0,bits:[{coinPower:0}]");
      assert.notEqual(durableEnemy, source, "EGO fixture must weaken the enemy while keeping it alive");
      await route.fulfill({ response, body: durableEnemy });
    });

    await page.route("**/character-catalog.js", async route => {
      const response = await route.fetch();
      const source = await response.text();
      const oneSlotParty = source.replace(/(id:"(?:luna|sol|pippin)", name:"[^"]+")/g, "$1, maxSlots:1");
      assert.equal((oneSlotParty.match(/maxSlots:1/g) || []).length, 3,
        "the test party must keep one action slot per ally so the resource sequence is deterministic");
      await route.fulfill({ response, body: oneSlotParty });
    });

    await page.addInitScript(() => {
      localStorage.setItem("astral-atelier-save-v1", JSON.stringify({
        schemaVersion: 2, gems: 3200, dust: 0, legendPity: 0, epicPity: 0,
        owned: { luna: 1, sol: 1, pippin: 1 }, freeUsed: true, campaignClears: []
      }));
      localStorage.setItem("astral-atelier-party-v1", JSON.stringify(["luna", "sol", "pippin"]));
      Math.random = () => 0;
    });

    await page.goto(BASE_URL + "/combat.html?encounter=null-signal", { waitUntil: "networkidle" });
    const lunaThreadByTurn = ["l1", "l3", "l1", "le"];
    const allyThreads = { sol: "s1", pippin: "p2" };

    for (let turn = 0; turn < 4; turn += 1) {
      const slots = await page.locator("#dashboard [data-slot]")
        .evaluateAll(nodes => nodes.map(node => node.dataset.slot));
      assert.equal(slots.length, 3, "the controlled party should expose exactly one slot per ally");

      for (const slotId of slots) {
        const unitId = slotId.split("-slot-")[0];
        const threadId = unitId === "luna" ? lunaThreadByTurn[turn] : allyThreads[unitId];
        assert.ok(threadId, "each ally must receive a planned THREAD");
        await page.locator('#dashboard [data-slot="' + slotId + '"]').click();
        const thread = page.locator('#dashboard [data-actor-unit="' + unitId + '"][data-actor-thread="' + threadId + '"]');
        assert.equal(await thread.isEnabled(), true, unitId + "/" + threadId + " must be available");
        await thread.click();
        await page.locator("#targetList [data-target]").first().click();
      }

      assert.equal(await page.locator("#commitBtn").isEnabled(), true,
        "all party actions must be explicitly assigned before Commit");
      if (turn === 3) {
        const reserves = await page.locator("#resources").textContent();
        assert.match(reserves, /LUMEN 2/);
        assert.match(reserves, /PRISM 1/);
        assert.equal(await page.locator('#dashboard [data-actor-unit="luna"][data-actor-thread="le"]').isEnabled(), true);
      }

      await page.locator("#commitBtn").click();
      if (turn === 3) {
        await page.waitForFunction(() => document.querySelector("#egoCinematic")?.getAttribute("aria-hidden") === "false",
          null, { timeout: 15000 });
        assert.equal((await page.locator("#egoCineTitle").textContent()).trim(), "THE LAST VERDICT");
        await page.waitForFunction(() => document.querySelector("#egoCinematic")?.getAttribute("aria-hidden") === "true",
          null, { timeout: 15000 });
      } else {
        const nextTurn = turn + 2;
        await page.waitForFunction(label => document.querySelector("#turnLabel")?.textContent?.startsWith(label),
          "TURN " + String(nextTurn).padStart(2, "0") + " · PLANNING", { timeout: 20000 });
      }
    }

    await page.waitForFunction(() => document.querySelector("#turnLabel")?.textContent?.startsWith("TURN 05 · PLANNING"),
      null, { timeout: 20000 });
    const reservesAfterEgo = await page.locator("#resources").textContent();
    assert.match(reservesAfterEgo, /LUMEN 0/);
    assert.match(reservesAfterEgo, /PRISM 0/);
    assert.match(await page.locator('#allyField [data-unit="luna"] .fighter-tags').textContent(), /CORR 10/);
    assert.deepEqual(errors, []);
  } finally {
    await browser?.close();
    if (server.exitCode === null) server.kill("SIGTERM");
  }
});


test("replaying a cleared encounter does not grant another first-clear reward", { timeout: 60000 }, async () => {
  const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], {
    cwd: process.cwd(), stdio: "ignore"
  });
  let browser;
  try {
    await waitForServer(server);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.route("**/combat.html*", async route => {
      const response = await route.fetch();
      const source = await response.text();
      const replayFixture = source
        .replace("hp:115,maxHp:115,maxSlots:2,speedRange:[2,6],corruzione:50,offense:27,defense:26",
          "hp:1,maxHp:1,maxSlots:1,speedRange:[1,1],corruzione:50,offense:0,defense:0")
        .replaceAll("basePower:4,bits:[{coinPower:2},{coinPower:2}]", "basePower:0,bits:[{coinPower:0}]")
        .replaceAll("basePower:3,bits:[{coinPower:3},{coinPower:3},{coinPower:3}]", "basePower:0,bits:[{coinPower:0}]");
      await route.fulfill({ response, body: replayFixture });
    });
    await page.addInitScript(() => {
      localStorage.setItem("astral-atelier-save-v1", JSON.stringify({
        schemaVersion: 2, gems: 3360, dust: 0, legendPity: 0, epicPity: 0,
        owned: { luna: 1, sol: 1, pippin: 1 }, freeUsed: true, campaignClears: ["null-signal"]
      }));
      localStorage.setItem("astral-atelier-party-v1", JSON.stringify(["luna", "sol", "pippin"]));
      Math.random = () => 0;
    });
    await page.goto(BASE_URL + "/combat.html?encounter=null-signal", { waitUntil: "networkidle" });
    const threadByUnit = { luna: "l1", sol: "s1", pippin: "p2" };
    const slots = await page.locator("#dashboard [data-slot]").evaluateAll(nodes => nodes.map(node => node.dataset.slot));
    for (const slotId of slots) {
      const unitId = slotId.split("-slot-")[0];
      await page.locator('#dashboard [data-slot="' + slotId + '"]').click();
      await page.locator('#dashboard [data-actor-unit="' + unitId + '"][data-actor-thread="' + threadByUnit[unitId] + '"]').click();
      await page.locator("#enemyField .fighter:not(.dead)").first().click();
    }
    await page.locator("#commitBtn").click();
    await page.locator("#encounterResult").waitFor({ state: "visible", timeout: 15000 });
    assert.equal((await page.locator("#encounterResultTitle").textContent()).trim(), "ENCOUNTER CLEARED");
    assert.match(await page.locator("#encounterReward").textContent(), /REPLAY · NO REPEAT REWARD/);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("astral-atelier-save-v1")));
    assert.equal(saved.gems, 3360);
    assert.deepEqual(saved.campaignClears, ["null-signal"]);
  } finally {
    await browser?.close();
    if (server.exitCode === null) server.kill("SIGTERM");
  }
});

test("campaign victory with rejected storage writes grants no reward", { timeout: 60000 }, async () => {
  const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], {
    cwd: process.cwd(), stdio: "ignore"
  });
  let browser;
  try {
    await waitForServer(server);
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.route("**/combat.html*", async route => {
      const response = await route.fetch();
      const source = await response.text();
      const saveFailureFixture = source
        .replace("hp:115,maxHp:115,maxSlots:2,speedRange:[2,6],corruzione:50,offense:27,defense:26",
          "hp:1,maxHp:1,maxSlots:1,speedRange:[1,1],corruzione:50,offense:0,defense:0")
        .replaceAll("basePower:4,bits:[{coinPower:2},{coinPower:2}]", "basePower:0,bits:[{coinPower:0}]")
        .replaceAll("basePower:3,bits:[{coinPower:3},{coinPower:3},{coinPower:3}]", "basePower:0,bits:[{coinPower:0}]");
      await route.fulfill({ response, body: saveFailureFixture });
    });
    await page.addInitScript(() => {
      const nativeSetItem = Storage.prototype.setItem;
      nativeSetItem.call(localStorage, "astral-atelier-save-v1", JSON.stringify({
        schemaVersion: 2, gems: 3200, dust: 0, legendPity: 0, epicPity: 0,
        owned: { luna: 1, sol: 1, pippin: 1 }, freeUsed: true, campaignClears: []
      }));
      nativeSetItem.call(localStorage, "astral-atelier-party-v1", JSON.stringify(["luna", "sol", "pippin"]));
      Storage.prototype.setItem = function(key, value) {
        if (key === "astral-atelier-save-v1" || key === "astral-atelier-save-v1:backup") {
          throw new Error("simulated storage write rejection");
        }
        return nativeSetItem.call(this, key, value);
      };
      Math.random = () => 0;
    });
    await page.goto(BASE_URL + "/combat.html?encounter=null-signal", { waitUntil: "networkidle" });
    const threadByUnit = { luna: "l1", sol: "s1", pippin: "p2" };
    const slots = await page.locator("#dashboard [data-slot]").evaluateAll(nodes => nodes.map(node => node.dataset.slot));
    for (const slotId of slots) {
      const unitId = slotId.split("-slot-")[0];
      await page.locator('#dashboard [data-slot="' + slotId + '"]').click();
      await page.locator('#dashboard [data-actor-unit="' + unitId + '"][data-actor-thread="' + threadByUnit[unitId] + '"]').click();
      await page.locator("#enemyField .fighter:not(.dead)").first().click();
    }
    await page.locator("#commitBtn").click();
    await page.locator("#encounterResult").waitFor({ state: "visible", timeout: 15000 });
    assert.equal((await page.locator("#encounterResultTitle").textContent()).trim(), "VICTORY · SAVE BLOCKED");
    assert.match(await page.locator("#encounterReward").textContent(), /NO REWARD SAVED/);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("astral-atelier-save-v1")));
    assert.equal(saved.gems, 3200);
    assert.deepEqual(saved.campaignClears, []);
  } finally {
    await browser?.close();
    if (server.exitCode === null) server.kill("SIGTERM");
  }
});
