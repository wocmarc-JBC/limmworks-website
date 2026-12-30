import {chromium, devices} from "@playwright/test";
import assert from "node:assert/strict";
const origin="http://127.0.0.1:3215";
const gclid="GoogleClickId_abcdefghijklmnopqrstuvwxyz123";
const browser=await chromium.launch({executablePath:"/usr/bin/chromium",headless:true,args:["--no-sandbox"]});
try {
 for (const [label,device] of [["desktop",devices["Desktop Chrome"]],["mobile",devices["iPhone 13"]]]) {
  const context=await browser.newContext({...device});
  // Do not contact actual WhatsApp or Google services in QA.
  await context.route("https://**/*", async route=>route.fulfill({status:200,body:"synthetic external destination intercepted"}));
  let relay=0, finalWa=0, navUrl;
  context.on("request", req=>{ if(req.url().startsWith(origin+"/api/website-whatsapp?")) {relay++; navUrl=req.url();} if(req.url().startsWith("https://wa.me/6589898278")) finalWa++; });
  const page=await context.newPage();
  await page.goto(origin+"/landed-renovation?gclid="+gclid,{waitUntil:"domcontentloaded",timeout:60000});
  await page.waitForFunction(()=>sessionStorage.getItem("limm-website-enquiry-attribution")?.includes("GoogleClickId_"),{timeout:20000});
  const anchor=page.getByRole("link",{name:"WhatsApp Us",exact:true}).first();
  await anchor.waitFor({state:"visible"});
  assert.equal(await anchor.getAttribute("target"),"_blank");
  const [newPage]=await Promise.all([context.waitForEvent("page"),anchor.click()]);
  await newPage.waitForLoadState("domcontentloaded");
  assert.equal(relay,1,label+" one relay");
  assert.ok(navUrl.includes(gclid),label+" preserved click context");
  assert.equal(new URL(newPage.url()).origin,"https://wa.me");
  assert.equal(new URL(newPage.url()).pathname,"/6589898278");
  assert.equal(finalWa,1,label+" one WhatsApp destination");
  assert.ok(!newPage.url().includes(gclid));
  assert.ok(!newPage.url().includes("LIMM-WA-")); // dev never stores token
  console.log("PASS "+label+": one native new-tab click, relay then same WhatsApp destination, no identifier/test token externalised");
  await context.close();
 }
 const context=await browser.newContext();
 await context.route("https://**/*",r=>r.fulfill({status:200,body:"synthetic intercepted"}));
 let relay=0; context.on("request",req=>{if(req.url().startsWith(origin+"/api/website-whatsapp?"))relay++;});
 const p=await context.newPage();
 await p.goto(origin+"/landed-renovation?gclid="+gclid,{waitUntil:"domcontentloaded"});
 await p.waitForFunction(()=>sessionStorage.getItem("limm-website-enquiry-attribution")?.includes("GoogleClickId_"));
 await p.evaluate(()=>{window.dataLayer=[["consent","update",{ad_storage:"denied"}]];});
 const [pop]=await Promise.all([context.waitForEvent("page"),p.getByRole("link",{name:"WhatsApp Us",exact:true}).first().click()]);
 await pop.waitForLoadState("domcontentloaded");
 assert.equal(relay,0);
 assert.equal(new URL(pop.url()).origin,"https://wa.me");
 console.log("PASS consent-denied: direct WhatsApp only, no capture");
 await context.close();
} finally {await browser.close();}
