// Browser-Tests für qc.html gegen einen nachgebauten HomeServer (Demo-Visu, keine echte Anlage).
// Aufruf:  node test/run-tests.js      (benötigt: npm i playwright  &&  npx playwright install chromium)
// Die erwarteten Befehle stammen aus Mitschnitten des Original-QuadClients (siehe docs/protokoll.md).
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), T = f => fs.readFileSync(path.join(__dirname, f));
const UHR = "2000000001";
let addinMode = "ok", addinGets = [];
let fails = 0, camPics = 0, proxyPics = [], publicHits = 0, s, picFetch = [], archFetch = [];
// v0.9.89: Auf GitHub erscheinen gescheiterte Prüfungen und Abbrüche zusätzlich als Anmerkung am Lauf (ohne Anmeldung lesbar).
const GH = !!process.env.GITHUB_ACTIONS, ghErr = t => { if (GH) console.log("::error title=Tests::" + String(t).replace(/%/g, "%25").replace(/\r?\n/g, "%0A").slice(0, 1500)); };
process.on("unhandledRejection", e => { console.error(e); ghErr("Abbruch: " + (e && e.stack || e)); process.exit(1); });
const ok = (name, cond, info = "") => { console.log((cond ? "  ✓ " : "  ✗ ") + name + (cond ? "" : "  → " + info)); if (!cond) { fails++; ghErr(name + " → " + info); } };

// v0.9.66: Die Einstellungen liegen im System-Blatt – öffnen, wählen, schließen.
const openSys = p => p.evaluate(() => { const d = document.getElementById("sysdlg"); if (!d.open) d.showModal(); });
async function sel(p, s, v) { await openSys(p); await p.selectOption(s, v); await p.evaluate(() => { const d = document.getElementById("sysdlg"); if (d.open) d.close(); }); }
// v0.9.69: ra = { origin, key } – derselbe nachgebaute HomeServer hinter einer erfundenen Fernzugriffs-Adresse; ohne passenden Schlüssel 403.
let raReq = [];
async function start(b, user, extra = [], ra = null) {
  const pg = await b.newPage({ viewport: { width: 1200, height: 900 } }), org = ra ? ra.origin : "https://hs.test";
  await pg.route(org + "/**", r => {
    const u = r.request().url(), n = u.split("/").pop().split("?")[0];
    if (ra) { const x = new URL(u), k = x.searchParams.get("sdaAKey"); raReq.push({ p: x.pathname, ok: k === ra.key }); if (k !== ra.key) return r.fulfill({ status: 403, body: "" }); }
    if (n === "qc.html") return r.fulfill({ status: 200, contentType: "text/html", body: T("../qc.html") });
    if (n === "seite.html") return r.fulfill({ status: 200, contentType: "text/html", body: '<body style="margin:0"><div style="position:absolute;top:300px;height:200px;width:200px">fest positioniert</div></body>' });
    if (u.includes("/quad/camarch/list/71?")) return r.fulfill({ status: 200, contentType: "text/xml", body: '<camarch count="3"><pic date="20261108101500" id="5"/><pic date="20261109183012" id="7"/><pic date="20261109090000" id="6"/></camarch>' });
    if (u.includes("/kamera/list?")) return r.fulfill({ status: u.includes("k=K1") ? 200 : 401, contentType: "application/json", body: '{"version":"0.3","cams":["garten","hof"]}' });
    if (u.includes("/kamera/garten.mjpg")) { proxyPics.push(u.split("/kamera/")[1]); return r.fulfill({ status: 200, contentType: "multipart/x-mixed-replace; boundary=myboundary", body: Buffer.from("LS1teWJvdW5kYXJ5DQpDb250ZW50LVR5cGU6IGltYWdlL2pwZWcNCkNvbnRlbnQtTGVuZ3RoOiA2MzMNCg0K/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAIAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDzuiiivBP1k//ZDQotLW15Ym91bmRhcnkNCkNvbnRlbnQtVHlwZTogaW1hZ2UvanBlZw0KDQr/2P/gABBKRklGAAEBAAABAAEAAP/bAEMACAYGBwYFCAcHBwkJCAoMFA0MCwsMGRITDxQdGh8eHRocHCAkLicgIiwjHBwoNyksMDE0NDQfJzk9ODI8LjM0Mv/bAEMBCQkJDAsMGA0NGDIhHCEyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMv/AABEIAAgACAMBIgACEQEDEQH/xAAfAAABBQEBAQEBAQAAAAAAAAAAAQIDBAUGBwgJCgv/xAC1EAACAQMDAgQDBQUEBAAAAX0BAgMABBEFEiExQQYTUWEHInEUMoGRoQgjQrHBFVLR8CQzYnKCCQoWFxgZGiUmJygpKjQ1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4eLj5OXm5+jp6vHy8/T19vf4+fr/xAAfAQADAQEBAQEBAQEBAAAAAAAAAQIDBAUGBwgJCgv/xAC1EQACAQIEBAMEBwUEBAABAncAAQIDEQQFITEGEkFRB2FxEyIygQgUQpGhscEJIzNS8BVictEKFiQ04SXxFxgZGiYnKCkqNTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqCg4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2dri4+Tl5ufo6ery8/T19vf4+fr/2gAMAwEAAhEDEQA/AKlFFFfCH5of/9kNCi0tbXlib3VuZGFyeQ0KQ29udGVudC1UeXBlOiBpbWFnZS9qcGVnDQpDb250ZW50LUxlbmd0aDogNjMzDQoNCv/Y/+AAEEpGSUYAAQEAAAEAAQAA/9sAQwAIBgYHBgUIBwcHCQkICgwUDQwLCwwZEhMPFB0aHx4dGhwcICQuJyAiLCMcHCg3KSwwMTQ0NB8nOT04MjwuMzQy/9sAQwEJCQkMCwwYDQ0YMiEcITIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIy/8AAEQgACAAIAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBCBRCkaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/aAAwDAQACEQMRAD8A8Wooor9ZOE//2Q0K", "base64") }); }
    if (u.includes("/kamera/garten.")) { proxyPics.push(u.split("/kamera/")[1]); return r.fulfill({ status: 200, contentType: "image/png", body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") }); }
    if (u.includes("/endpoints/call?key=CP@CAM")) { camPics++; return r.fulfill({ status: 200, contentType: "image/png", body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") }); }
    if (u.includes("/quad/arch/")) { const q = u.split("/quad/arch/")[1].split("?")[0].split("/"); archFetch.push(q);
      const n = +q[3], rows = []; for (let i = 0; i < n; i++) rows.push(i === 5 ? '<row count="0" sum="0" min="0" max="0"/>' : `<row count="2" sum="${40 + i % 10}" min="${i % 7}" max="${50 + i % 20}"/>`);
      return r.fulfill({ status: 200, contentType: "text/xml", body: `<arch>${rows.join("")}</arch>` }); }
    if (u.includes("/quad/msg/81/1000?")) return r.fulfill({ status: 200, contentType: "text/xml", body: Buffer.from('<msgarch count="3"><msg date="20261107080000" text="Pumpe Störung"/><msg date="20261109120500" text="Fenster Bad offen &amp; Regen"/><msg date="20261108200000" text="Pumpe wieder OK"/></msgarch>', "latin1") });
    if (u.includes("/quad/camarch/list/72?")) return r.fulfill({ status: 200, contentType: "text/xml", body: '<camarch count="0"></camarch>' });
    if (u.includes("/quad/camarch/pic/")) { picFetch.push(u.split("/quad/camarch/pic/")[1].split("?")[0]); return r.fulfill({ status: 200, contentType: "image/png", body: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64") }); }
    if (u.includes("/opt/hsfsweb/widgets/")) { addinGets.push(u.split("/opt/hsfsweb/widgets/")[1]);
      return r.fulfill({ status: 200, contentType: "text/html", body: addinMode === "stumm" ? "<body>stumm</body>" : T("demo_addin.html") }); }
    if (u.includes("/opt/hsfsweb/icons/demo_icon.svg")) return r.fulfill({ status: 200, contentType: "image/svg+xml", body: '<svg viewBox="0 0 4 4"><path d="M0 0h4"/></svg>', headers: { "access-control-allow-origin": "*" } });
    if (n === "quad_plugin.json") return r.fulfill({ status: 200, contentType: "application/json", body: T("demo_quad_plugin.json") });
    if (n === "demo.addin.wetter_907.json") return addinMode === "ohne" ? r.fulfill({ status: 404, body: "" }) : r.fulfill({ status: 200, contentType: "application/json", body: Buffer.concat([Buffer.from([0xEF, 0xBB, 0xBF]), T("demo_addin_907.json")]) });
    if (u.includes("/quad/load/ADDINS/SETTINGS907.JSON?SID")) return r.fulfill({ status: 200, contentType: "application/json", body: '{"ort":"Demostadt"}' });
    const f = { "client_project.xml": "demo_project.xml", "client_templates.xml": "demo_templates.xml", "client_language.xml": "demo_language.xml",
      "quad_plugin.xml": "demo_plugin.xml", "1-2_900.xml": "demo_1-2_900.xml", "1-25_902.xml": "demo_1-25_902.xml", "0-7_903.xml": "demo_0-7_903.xml", "0-4_904.xml": "demo_0-4_904.xml", "0-3_905.xml": "demo_0-3_905.xml", "1-16_906.xml": "demo_1-16_906.xml", "0-2_901.xml": "demo_0-2_901.xml", "1-3_907.xml": "demo_1-3_907.xml", "1-2_908.xml": "demo_1-2_908.xml", "99-2_909.xml": "demo_99-2_909.xml", "50-1_950.xml": "demo_50-1_950.xml", "1-15_951.xml": "demo_1-15_951.xml", "1-21_952.xml": "demo_1-21_952.xml", "180-1_953.xml": "demo_180-1_953.xml", "99-3_954.xml": "demo_99-3_954.xml" }[n];
    if (n === "client_design.xml") return r.fulfill({ status: 200, contentType: "text/xml", body: T("demo_design.xml") });
    if (u.includes("/quad/public/design_4/public_templates.xml")) return r.fulfill({ status: 200, contentType: "text/xml", body: T("demo_public_templates.xml") });
    if (u.includes("/quad/public/public_language.xml")) return r.fulfill({ status: 200, contentType: "text/xml", body: T("demo_public_language.xml") });
    if (u.includes("/quad/plugins/design_0/icons/1-2_icons.xaml.zip")) return r.fulfill({ status: 200, contentType: "application/zip", body: T("demo_plugin_1-2_icons.xaml.zip") });
    if (u.includes("/quad/public/design_0/public_icons.xaml.zip")) { publicHits++; return r.fulfill({ status: 404, body: "" }); }
    if (n === "client_icons.xaml.zip") return r.fulfill({ status: u.includes("/quad/client/design_0/") ? 200 : 404, contentType: "application/zip", body: T("demo_icons.xaml.zip") });
    if (n === "1-2_900.xml" && !u.includes("/quad/plugins/project/")) return r.fulfill({ status: 404, body: "" });
    if (n === "client_templates.xml" && !u.includes("/design_4/")) return r.fulfill({ status: 403, body: "" });
    let body = f ? T(f).toString() : ""; if (n === "client_project.xml") body = body.replace("https://example.org/", "https://hs.test/seite.html");
    r.fulfill({ status: f ? 200 : 404, body, headers: { "access-control-allow-origin": "*" } });
  });
  await pg.addInitScript(([uhr, extra]) => {
    window.SENT = [];
    window.WebSocket = class {
      constructor(u) { this.readyState = 1; const me = this; window.WSI = me; window.WSN = (window.WSN || 0) + 1; window.WSURL = u;
        setTimeout(() => { me.onmessage({ data: "93|SID|PROJ" });
          [...extra, `10|${uhr}|0|0|0`].forEach(l => me.onmessage({ data: l })); me.onmessage({ data: "95||" }); }, 20); }
      send(s) { SENT.push(s); const p = s.split("|"), me = this;      // HS bestätigt wie das Original
        if (p[0] === "80" && !window.WS_MUTE) setTimeout(() => me.onmessage && me.onmessage({ data: "81|0|" }), 20);   // Lebenszeichen
        if (p[0] === "1") setTimeout(() => me.onmessage({ data: `1|${p[1]}|${p[2]}|0` }), 20);
        if (p[0] === "13" && p[2] === "2") setTimeout(() => me.onmessage({ data: `13|2|${p[1]}|1|${p[4]}` }), 20);
        if (p[0] === "12") setTimeout(() => me.onmessage({ data: `12|${p[1]}|${p[2]}|1|1` }), 20); }
      close() {} };
  }, [UHR, extra]);
  await pg.goto(org + "/opt/hs-client/qc.html" + (ra ? "?sdaAKey=" + encodeURIComponent(ra.key) : ""));
  if (!ra) await pg.fill("#lhost", "hs.test");
  await pg.fill("#luser", user); await pg.fill("#lpass", "x"); await pg.click("button[type=submit]");
  await pg.waitForTimeout(800);
  return pg;
}
const sent = async pg => { await pg.waitForTimeout(150); return pg.evaluate(() => { const s = SENT.filter(x => !x.startsWith("80|") && !x.startsWith("94|")); SENT = []; return s; }); };
const ko = (pg, name, slot) => pg.evaluate(([n, s]) => Object.values(P_.els).find(e => e.name === n).kos[s], [name, slot]);
const card = (pg, n) => pg.locator(".card", { hasText: n }).first();

(async () => {
  const b = await chromium.launch();
  // v0.9.87: Alle Testseiten laufen mit deutscher Gerätesprache (die Voreinstellung der Sprache folgt sonst dem Test-Browser).
  // QC_I18N=<Datei>: zusätzlich alle Texte sammeln, die der Übersetzer sieht („+“ steht in der Tabelle, „-“ nicht).
  { const np = b.newPage.bind(b), seen = new Set();
    b.newPage = async (o = {}) => { const p = await np({ locale: "de-DE", reducedMotion: "reduce", ...o });
      if (process.env.QC_I18N) { await p.addInitScript(() => { window.QC_I18N_PROBE = 1; }); p.on("console", m => { const t = m.text(); if (t.startsWith("I18N|")) seen.add(t.slice(5)); }); }
      return p; };
    if (process.env.QC_I18N) process.on("exit", () => fs.writeFileSync(process.env.QC_I18N, [...seen].sort().join("\n"))); }
  // Startwerte: PIN 1234, Sollwert 20, Müll fällig
  const demo = await b.newPage(); await demo.close();
  let pg = await start(b, "Demo");
  const pin = await ko(pg, "Gartentor", "slot_pin"), val = await ko(pg, "Sollwert Pool", "slot_value"), mu = await ko(pg, "Restmüll", "muell_val");
  await pg.close();
  pg = await start(b, "Demo", [`2|${pin}|1234|1`, `2|${val}|20.0|0`, `2|${mu}|1.0|0`, "2|9001|8450.0|0", "2|9002|47503.779|0", "2|9003|6554.0|0",
    "2|9113|0.0|0", "2|9201|21.48|0", "2|9301|123.44|0", "2|9116|Testband|0", "2|9117|Testlied|0", "2|9118|1.0|0", "2|9115|25.0|0", "2|9112|1.0|0"]);

  console.log("Symbole aus der QC-Visu");
  ok("XAML-Symbol im Menü (ZIP64 wie vom HS)", await pg.locator('#grid .mcard:has-text("Wohnen") svg.qci').count() === 1);
  ok("Menü-LED in der Farbe aus dem Projekt (Aus = grün)", await pg.evaluate(() => { const c = [...document.querySelectorAll("#grid .mcard")].find(x => x.textContent.includes("Alarm scharf"));
    const l = c && c.querySelector(".mled"); return !!l && /190, 220, 0|BEDC00/i.test(l.style.background); }));
  ok("XAML: Line, Polyline/Polygon, PathFigure mit Segmenten, GeometryGroup werden umgesetzt", await pg.evaluate(() => {
    const X = b => `<Canvas xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation" Width="48" Height="48">${b}</Canvas>`;
    const a = xamlToSvg(X('<Line X1="4" Y1="4" X2="40" Y2="40" Stroke="#FFFFFFFF" StrokeThickness="2"/><Polygon Points="4,40 20,44 30,40" Fill="#FFFFFFFF"/>'));
    const b = xamlToSvg(X('<Path Fill="#FFFFFFFF"><Path.Data><GeometryGroup><EllipseGeometry Center="10,10" RadiusX="6" RadiusY="6"/><PathGeometry><PathFigure StartPoint="20,20"><LineSegment Point="40,20"/><ArcSegment Point="40,40" Size="10,10"/></PathFigure></PathGeometry></GeometryGroup></Path.Data></Path>'));
    return a && /M4 4L40 40/.test(a.b) && /L20 44L30 40Z/.test(a.b) && b && /A6 6/.test(b.b) && /M20 20L40 20A10 10/.test(b.b); }));
  ok("helle Grautöne folgen dem Farbschema, Farben bleiben", await pg.evaluate(() => { const h = document.querySelector("#grid svg.qci").innerHTML; return h.includes('fill="currentColor"') && h.includes("#DC3C3C"); }));
  ok("fehlende Symbole werden auch in importierten Symbolpaketen (public) gesucht", publicHits >= 1, String(publicHits));
  ok("ohne passendes Symbol: eigenes Ersatzsymbol", await pg.locator('#grid .mcard:has-text("Küche") svg.qci').count() === 0 && await pg.locator('#grid .mcard:has-text("Küche") .ic svg').count() === 1);
  console.log("Menü");
  ok("Startseite ist das Menü", (await pg.textContent("#title")) === "Menü");
  ok("Eintrag nur für Gruppe 1 sichtbar (Garten)", await pg.locator("#grid .mcard", { hasText: "Garten" }).count() === 1);
  await pg.click('#grid .mcard:has-text("Erdgeschoss")'); ok("Etage zeigt Räume", await pg.locator("#grid .mcard").count() === 4);
  await pg.click('nav button[data-v="m:0"]'); await pg.click('#grid .mcard:has-text("Wetter")'); await pg.waitForTimeout(600);
  { const fh = parseInt(await pg.evaluate(() => getComputedStyle(fifr).height)), vh = await pg.evaluate(() => innerHeight);
    ok("Webseite eingebettet, mindestens Bildschirmhöhe (v0.9.5)", fh >= vh - 120 && fh <= vh + 50, fh + " bei Fenster " + vh); }
  ok("Adresse nicht angezeigt", !(await pg.textContent("#frame .fbar")).includes("http"));
  console.log("Plugin Wertanzeige (1-2)");

  await pg.click('#grid .mcard:has-text("Zähler")'); await pg.waitForTimeout(300);
  ok("Wertanzeige öffnet, Webseite zu", await pg.isVisible("#plug") && !(await pg.isVisible("#frame")));
  await pg.waitForTimeout(400); ok("Kachel-Symbol aus dem Symbolpaket des Plugins (/quad/plugins/design_0/icons/1-2_icons.xaml.zip)", await pg.evaluate(() => QCI.has("1-2_strom")));
  ok("Werte formatiert", (await pg.textContent("#pbody")).includes("8.450kWh") && (await pg.textContent("#pbody")).includes("47.503,78kWh"), await pg.textContent("#pbody"));
  { const rowB = () => pg.locator('#pbody .row:has-text("Wechselrichter") b').textContent(), rowT = () => pg.locator('#pbody .row:has-text("Meldung") b').textContent();
    const b0 = await rowB();
    await pg.evaluate(() => { WSI.onmessage({ data: "1|9421|1|0" }); WSI.onmessage({ data: "1|9422|Alles gut|0" }); }); await pg.waitForTimeout(200);
    const b1 = await rowB(), t1 = await rowT();
    await pg.evaluate(() => WSI.onmessage({ data: "1|9421|0.0|0" })); await pg.waitForTimeout(200);
    ok("Wertanzeige Format BOOLEAN: nur der passende Text aus „wahr/unwahr“, ohne Zahl (v0.9.45)", b0 === "–" && b1 === "ONLINE" && await rowB() === "OFFLINE", [b0, b1, await rowB()].join(" | "));
    ok("Wertanzeige Format TEXT: Text des KOs, Einheit bleibt weg (v0.9.45)", t1 === "Alles gut", t1); }
  await pg.evaluate(() => WSI.onmessage({ data: "1|9003|6600.0|0" })); await pg.waitForTimeout(50);
  ok("Wert aktualisiert sich live", (await pg.textContent("#pbody")).includes("6.600kWh"));
  await pg.click("#pclose"); ok("Schließen", !(await pg.isVisible("#plug")));
  console.log("Plugin Kamera (0-2)");
  await pg.route("http://10.9.9.9/**", r => r.abort());
  await pg.click('#grid .mcard:has-text("Kamera")'); await pg.waitForTimeout(600);
  ok("Bild über den HS wird geladen", camPics >= 1 && await pg.locator('#pbody img[data-cam="0"]').count() === 1, String(camPics));
  ok("nicht erreichbare Kamera: Hinweis statt kaputtem Bild", (await pg.textContent("#pbody")).includes("Garten") && (await pg.locator("#pbody .cerr").count()) === 1, await pg.textContent("#pbody"));
  const html = await pg.content(), logTxt = await pg.textContent("#log");
  ok("Kamera-Passwort nirgends auf der Seite", !html.includes("GeheimesKameraPasswort") && !logTxt.includes("GeheimesKameraPasswort"));
  ok("Kamera-Adressen nicht im Log", !logTxt.includes("endpoints/call") && !logTxt.includes("10.9.9.9"));
  await pg.click('#pbody [data-pa="sel"][data-i="0"]'); await pg.waitForTimeout(200);
  { const c0 = camPics; await pg.waitForTimeout(1200); const n = camPics - c0;
    ok("Endpunkt-Kamera in der Einzelansicht fast live (3–8 Bilder in 1,2 s)", n >= 3 && n <= 8, String(n));
    ok("Anzeige Bilder/s", /Bilder\/s/.test(await pg.textContent("#pbody .camfps")));
    ok("kein Knopf „einmal anmelden“ mehr", !(await pg.textContent("#pbody")).includes("einmal öffnen")); }
  await pg.click('#pbody [data-pa="cmd"]'); s = await sent(pg); ok("Licht-Knopf (toggle) sendet 1", s[0] === "1|9401|1", JSON.stringify(s));
  await pg.click('#pbody [data-pa="cmd"]'); s = await sent(pg); ok("nochmal → 0", s[0] === "1|9401|0", JSON.stringify(s));
  await pg.click("#pclose");
  console.log("Kamera-Proxy (Baustein 14783)");
  await openSys(pg); await pg.click("#cpbtn"); ok("Einstellung vorbelegt mit https://<HS>/kamera/", (await pg.inputValue("#cpurl")) === "https://hs.test/kamera/");
  await pg.fill("#cpkey", "falsch"); await pg.click("#cpok"); await pg.waitForTimeout(300);
  ok("falscher Schlüssel wird gemeldet", (await pg.textContent("#cperr")).includes("Schlüssel falsch") && await pg.isVisible("#cpdlg"));
  await pg.fill("#cpkey", "K1"); await pg.click("#cpok"); await pg.waitForTimeout(300);
  ok("gespeichert, Navigation zeigt „eingerichtet“", !(await pg.isVisible("#cpdlg")) && (await pg.textContent("#cpbtn")).includes("eingerichtet"));
  await pg.click('#grid .mcard:has-text("Kamera")'); await pg.waitForTimeout(600);
  ok("Kamera „Garten“ läuft über den Proxy (kein Hinweis mehr)", proxyPics.some(x => x.startsWith("garten.jpg?k=K1")) && (await pg.locator("#pbody .cerr").count()) === 0, JSON.stringify(proxyPics));
  ok("Kamera ohne Proxy-Namen bleibt am Endpunkt", await pg.evaluate(() => document.querySelector('#pbody img[data-cam="0"]').src.includes("endpoints/call")));
  await pg.click('#pbody [data-pa="sel"][data-i="1"]'); await pg.waitForTimeout(300);
  ok("Einzelansicht: Live-Strom (MJPEG) über den Proxy", proxyPics.some(x => x.startsWith("garten.mjpg?k=K1")) && await pg.evaluate(() => document.querySelector('#pbody img[data-cam="1"]').dataset.live === "1"));
  ok("Live-Strom vom HS liest der Client selbst: 3 Einzelbilder als Blob (mit und ohne Content-Length)", await pg.evaluate(() => { const im = document.querySelector('#pbody img[data-cam="1"]');
    return im.src.startsWith("blob:") && !!im.dataset.mjpg && camM(im).tot === 3; }), await pg.evaluate(() => camM(document.querySelector('#pbody img[data-cam="1"]')).tot));
  ok("Schlüssel nicht im Log", !(await pg.textContent("#log")).includes("K1"));
  await pg.click("#pclose");
  await openSys(pg); await pg.click("#cpbtn"); await pg.click("#cpdel"); ok("Proxy entfernen", (await pg.textContent("#cpbtn")).includes("aus"));
  console.log("Plugin Wetter (1-3, Open-Meteo + Wertanzeige als Station)");
  { const om = [];
    await pg.route("https://api.open-meteo.com/**", r => { om.push(r.request().url()); const t = new Date(), D = i => { const x = new Date(t); x.setDate(t.getDate() + i); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };   // Ortszeit: mit toISOString (UTC) fehlte kurz nach Mitternacht der Tag „Heute“
      const days = [0, 1, 2, 3, 4, 5, 6];
      r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({
        current: { temperature_2m: 5.2, relative_humidity_2m: 80, weather_code: 3, wind_speed_10m: 12, wind_direction_10m: 90, precipitation: 0, is_day: 1 },
        daily: { time: days.map(D), weather_code: [2, 3, 61, 71, 95, 45, 0], temperature_2m_max: [8, 8, 9, 4, 6, 7, 10], temperature_2m_min: [-3, -2, 4, 0, 1, 2, 3],
          precipitation_sum: [0, 2, 5, 1, 0, 0, 0], precipitation_probability_max: [0, 66, 100, 40, 10, 5, 0], wind_speed_10m_max: [15, 15, 23, 10, 8, 9, 7], wind_direction_10m_dominant: [90, 180, 250, 0, 45, 300, 200] } }) }); });
    await pg.route("https://geocoding-api.open-meteo.com/**", r => { om.push(r.request().url()); r.fulfill({ status: 200, contentType: "application/json", headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify({ results: [{ name: "Nürnberg", latitude: 49.45421, longitude: 11.07752, admin1: "Bayern", country: "Deutschland", postcodes: ["90402"] }] }) }); });
    await pg.evaluate(() => { WSI.onmessage({ data: "2|9401|3.4|0" }); WSI.onmessage({ data: "2|9402|71|0" }); WSI.onmessage({ data: "2|9403|7.5|0" }); WSI.onmessage({ data: "2|9404|270|0" }); WSI.onmessage({ data: "2|9405|1|0" }); openPlugin("Wetter", "907"); });
    await pg.waitForTimeout(500);
    ok("ohne Ort: Einstellungen mit Ortssuche", await pg.isVisible('#pbody input[data-pa="wxq"]'));
    ok("Vorlage Wetterstation (99-4) im Projekt automatisch als Station gewählt", await pg.evaluate(() => document.querySelector('#pbody select[data-pa="wxst"]').value === "e:1091" && /Temperatur: ✓/.test(document.querySelector("#pbody .wxset").textContent)));
    await pg.selectOption('#pbody select[data-pa="wxst"]', "908"); await pg.waitForTimeout(300);
    ok("Wertanzeige als Station wählbar, Werte an der Bezeichnung erkannt", await pg.evaluate(() => { const t = document.querySelector("#pbody .wxset").textContent;
      return document.querySelector('#pbody select[data-pa="wxst"]').value === "908" && /Temperatur: Temperatur/.test(t) && /Windrichtung: Richtung/.test(t) && /Wind: Geschwindigkeit/.test(t) && /Luftfeuchte: Feuchte/.test(t); }));
    await pg.fill('#pbody input[data-pa="wxq"]', "Nürnberg"); await pg.press('#pbody input[data-pa="wxq"]', "Enter"); await pg.waitForTimeout(300);
    ok("Ortssuche (Enter) zeigt Treffer", (await pg.textContent("#pbody .hits")).includes("90402"));
    await pg.click('#pbody [data-pa="wxpick"]'); await pg.waitForTimeout(500);
    const tx = await pg.textContent("#pbody");
    ok("Vorhersage: 7 Tage ab Heute", await pg.locator("#pbody .wxd").count() === 7 && tx.includes("Heute") && tx.includes("Morgen"), tx.slice(0, 200));
    ok("Jetzt: Werte der Station (3,4°, 71 %, 7,5 km/h W, Regen)", /3,4°/.test(tx) && tx.includes("71 %") && /8 km\/h/.test(tx) && tx.includes(" W") && tx.includes("Regen"), tx.slice(0, 300));
    ok("Abfrage mit Einheiten aus der Plugin-Einstellung, ohne Portal-Kennung", om.some(u => u.includes("wind_speed_unit=kmh") && u.includes("latitude=49.454")) && !om.some(u => u.includes("GEHEIM")));
    await pg.evaluate(() => WSI.onmessage({ data: "1|9401|4.6|0" })); await pg.waitForTimeout(80);
    ok("Stationswert aktualisiert sich live", /4,6°/.test(await pg.textContent("#pbody .wxnow")));
    ok("Ort wird je Gerät gespeichert", await pg.evaluate(() => (store.get("wx.hs.test.907", {}) || {}).name === "Nürnberg"));
    ok("Klassisch: Jetzt + 4 Tage, blättern", await pg.evaluate(() => { const d = HOSTS[0].plug.data, h = PLUGIN_TYPES["1-3"].htmlClassic(d); return (h.match(/class="cl-wxd"/g) || []).length === 4 && h.includes('data-pa="wxpg"') && h.includes("cl-wxn"); }));
    ok("Vorlage Wetterstation (99-4) als Quelle: Werte aus ihren Slots", await pg.evaluate(async () => {
      const d = HOSTS[0].plug.data; d.set = { ...d.set, st: "e:1091" }; d.stv = null; await PLUGIN_TYPES["1-3"].station(d); renderHost(HOSTS[0]);
      const t = document.querySelector("#pbody .wxnow").textContent, src = document.querySelector("#pbody .wxsrc").textContent;
      return d.stId === "e:1091" && /4,6°/.test(t) && t.includes("Regen") && t.includes(" W") && src.includes("Wetterstation"); }));
    await pg.click("#pclose");
  }
  console.log("Plugin Sonos (1-25, Sendewerte aus dem Original-Plugin)");
  await pg.click('#grid .mcard:has-text("Musik")'); await pg.waitForTimeout(300);
  ok("Titel und Interpret", (await pg.textContent("#pbody")).includes("Testlied") && (await pg.textContent("#pbody")).includes("Testband"));
  ok("Weiter gesperrt (CanNext = 0)", await pg.isDisabled('#pbody [data-pa="next"]'));
  const sonos = [["play", "1|9101|1"], ["prev", "1|9104|0"], ["vup", "1|9105|1"], ["vdn", "1|9105|0"], ["stop", "1|9103|1"], ["mute", "1|9106|1"]];
  for (const [a, exp] of sonos) { await pg.click(`#pbody [data-pa="${a}"]`); s = await sent(pg); ok(a + " sendet " + exp, s[0] === exp, JSON.stringify(s)); }
  await pg.evaluate(() => WSI.onmessage({ data: "1|9110|1.0|0" })); await pg.waitForTimeout(50);
  await pg.click('#pbody [data-pa="play"]'); s = await sent(pg); ok("spielt → Knopf sendet Pause", s[0] === "1|9102|1", JSON.stringify(s));
  await pg.click("#pclose");
  console.log("Plugin Kamera-Archiv (0-7)");
  await pg.click('#grid .mcard:has-text("Klingelbilder")'); await pg.waitForTimeout(400);
  ok("neuestes Bild zuerst", picFetch.at(-1) === "71/7", JSON.stringify(picFetch));
  ok("Zeitstempel lesbar", (await pg.textContent('#pbody select option:checked')).includes("09.11.2026") && (await pg.textContent('#pbody select option:checked')).includes("18:30:12"));
  await pg.click('#pbody [data-pa="older"]'); await pg.waitForTimeout(200); ok("älter → Bild 6", picFetch.at(-1) === "71/6", JSON.stringify(picFetch));
  ok("Bild 2 von 3", (await pg.textContent("#pbody")).includes("Bild 2 von 3"));
  await pg.selectOption('#pbody select[data-pa="pick"]', "2"); await pg.waitForTimeout(200); ok("Auswahl → ältestes Bild 5", picFetch.at(-1) === "71/5");
  await pg.click('#pbody [data-pa="cam"][data-i="1"]'); await pg.waitForTimeout(300);
  ok("zweite Kamera: leeres Archiv", (await pg.textContent("#pbody")).includes("Keine Bilder"));
  await pg.click("#pclose");
  console.log("Plugin Meldungsarchiv (0-4)");
  await pg.click('#grid .mcard:has-text("Meldungen")'); await pg.waitForTimeout(400);
  const rows = await pg.locator("#pbody .mrow span").allTextContents();
  ok("neueste zuerst, Sonderzeichen korrekt", rows[0] === "Fenster Bad offen & Regen" && rows.length === 3, JSON.stringify(rows));
  ok("Datum lesbar", (await pg.textContent("#pbody .mrow time")).includes("09.11.2026, 12:05:00"));
  ok("Umlaute aus ISO-8859-1 ohne Angabe im Kopf (v0.9.46)", rows[2] === "Pumpe Störung", JSON.stringify(rows));
  ok("Kodierung: UTF-8 bleibt, Angabe im XML-Kopf gilt", await pg.evaluate(() => {
    const u = new TextEncoder().encode('<a t="Tür – Größe"/>'), l = Uint8Array.from('<?xml version="1.0" encoding="ISO-8859-1"?><a t="T\u00fcr"/>', c => c.charCodeAt(0));
    return hsText(u.buffer) === '<a t="Tür – Größe"/>' && hsText(l.buffer).includes('t="Tür"'); }));
  await pg.fill('#pbody input[data-pa="q"]', "pumpe"); await pg.waitForTimeout(100);
  ok("Suche filtert", (await pg.locator("#pbody .mrow").count()) === 2 && (await pg.textContent("#pbody")).includes("2 von 3"));
  ok("Suchfeld behält Fokus", await pg.evaluate(() => document.activeElement.matches('#pbody input[data-pa="q"]')));
  await pg.click("#pclose");
  console.log("Plugin Diagramm (0-3, Regeln aus dem Original-Plugin)");
  archFetch.length = 0;
  await pg.click('#grid .mcard:has-text("Klima")'); await pg.waitForTimeout(500);
  const exp = await pg.evaluate(() => { const d = new Date(); d.setHours(d.getHours() - 23, 0, 0, 0); return yymm(d); });
  ok("Tag: Abruf wie Original", JSON.stringify(archFetch.map(a => a.join("/")).sort()) === JSON.stringify([`502/${exp}/10/144/1`, `602/${exp}/10/144/0`]), JSON.stringify(archFetch));
  ok("zwei Achsen = zwei Diagramme", (await pg.locator("#pbody svg[data-chart]").count()) === 2);
  const v = await pg.evaluate(() => PLUG.data.vals);
  ok("Mittelwert (calc 2) = sum/count", v[0][0] === 20 && v[0][1] === 20.5, JSON.stringify(v[0].slice(0, 3)));
  ok("Maximum (calc 3)", v[1][0] === 50 && v[1][2] === 52);
  ok("Block ohne Werte = Lücke", v[0][5] === null && v[1][5] === null);
  ok("aktueller Wert in der Legende", (await pg.textContent("#pbody .clegend")).includes("21,5 °C"), await pg.textContent("#pbody .clegend"));
  const box = await pg.locator('#pbody svg[data-chart="0"]').boundingBox();
  await pg.mouse.move(box.x + 44 + 2, box.y + 60); await pg.waitForTimeout(50);
  ok("Fadenkreuz zeigt Werte", (await pg.textContent("#pbody .ctip")).includes("Temperatur: 20,0 °C"), await pg.textContent("#pbody .ctip"));
  archFetch.length = 0; await pg.click('#pbody [data-pa="rg"][data-k="week"]'); await pg.waitForTimeout(400);
  const expW = await pg.evaluate(() => { const d = new Date(); d.setDate(d.getDate() - 6); d.setHours(0, 0, 0, 0); return yymm(d); });
  ok("Woche: 45 min × 224 ab 00:00", archFetch.some(a => a.join("/") === `503/${expW}/45/224/1`), JSON.stringify(archFetch));
  await pg.click("#pclose");
  console.log("Plugin Balkendiagramme (1-16, Regeln aus dem Original)");
  await pg.click('#grid .mcard:has-text("Verbrauch")'); await pg.waitForTimeout(300);
  ok("Übersicht mit aktuellem Wert", (await pg.textContent("#pbody")).includes("123,4l"), await pg.textContent("#pbody"));
  archFetch.length = 0; await pg.click('#pbody [data-pa="open"][data-i="0"]'); await pg.waitForTimeout(400);
  const e7 = await pg.evaluate(() => { const d = new Date(); d.setDate(d.getDate() - 6); d.setHours(0, 0, 0, 0); return yymm(d); });
  ok("7 Tage: 1440 × 7, Genauigkeit 2", archFetch.length === 1 && archFetch[0].join("/") === `701/${e7}/1440/7/2`, JSON.stringify(archFetch));
  ok("„Maximum“ = max", JSON.stringify((await pg.evaluate(() => PLUG.data.vals))[0].slice(0, 3)) === "[50,51,52]");
  ok("28 Tage ausgeblendet (use_chart_28d=False)", (await pg.locator('#pbody [data-pa="rg"][data-k="28d"]').count()) === 0);
  ok("Statistik", (await pg.textContent("#pbody")).includes("Minimum") && (await pg.textContent("#pbody")).includes("Summe"));
  archFetch.length = 0; await pg.click('#pbody [data-pa="rg"][data-k="24h"]'); await pg.waitForTimeout(400);
  const e24 = await pg.evaluate(() => { const d = new Date(); d.setMinutes(0, 0, 0); d.setDate(d.getDate() - 1); return yymm(d); });
  ok("24 h: 60 × 24 ab volle Stunde − 1 Tag", archFetch[0] && archFetch[0].join("/") === `701/${e24}/60/24/2`, JSON.stringify(archFetch));
  archFetch.length = 0; await pg.click('#pbody [data-pa="rg"][data-k="52w"]'); await pg.waitForTimeout(400);
  const w = await pg.evaluate(() => { const n = 51 * 7 + (new Date().getDay() + 6) % 7, d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (n - 1)); return [n, yymm(d)]; });
  ok("52 Wochen: Tageswerte, Anzahl wie Original", archFetch[0] && archFetch[0].join("/") === `701/${w[1]}/1440/${w[0]}/2`, JSON.stringify(archFetch));
  const wv = await pg.evaluate(() => PLUG.data.vals[0]);
  ok("51 volle Wochen, Wochensumme", wv.length === 51 && wv[0] === [0, 1, 2, 3, 4, 5, 6].reduce((a, i) => a + (i === 5 ? 0 : 50 + i % 20), 0), JSON.stringify(wv.slice(0, 2)));
  await pg.click('#pbody [data-pa="back"]'); await pg.waitForTimeout(100);
  archFetch.length = 0; await pg.click('#pbody [data-pa="open"][data-i="1"]'); await pg.waitForTimeout(400);
  const dv = await pg.evaluate(() => PLUG.data.vals);
  ok("Zwei Reihen: AVERAGE = sum/count, MIN = min, Block ohne Werte = 0", dv.length === 2 && dv[0][0] === 20 && dv[1][1] === 1 && dv[0][5] === 0, JSON.stringify(dv.map(v => v.slice(0, 6))));
  await pg.click("#pclose");

  console.log("Taster (1-118, Mitschnitt flows3/flows4)");
  await pg.click('nav button:has-text("Flur")'); await pg.waitForTimeout(200);
  for (const [n, exp] of [["Taster Flanke 1", ["1"]], ["Taster Flanke 0", ["0"]], ["Taster Impuls 1", ["1", "0"]], ["Taster Impuls 0", ["0", "1"]]]) {
    const k = await ko(pg, n, "slot_switch"); await card(pg, n).locator("[data-press]").hover();
    await pg.mouse.down(); await pg.waitForTimeout(200); await pg.mouse.up();
    const s = await sent(pg); ok(n + " sendet " + exp.join(", "), JSON.stringify(s) === JSON.stringify(exp.map(v => `1|${k}|${v}`)), JSON.stringify(s));
  }
  console.log("PIN (1-106)");
  const sw = await ko(pg, "Gartentor", "switch");
  await card(pg, "Gartentor").locator(".tog").click(); await pg.fill("#dinput", "0000"); await pg.click("#dok"); await pg.waitForTimeout(100);
  ok("falsche PIN abgelehnt", (await pg.textContent("#derr")) === "PIN falsch");
  await pg.fill("#dinput", "1234"); await pg.click("#dok"); s = await sent(pg); ok("richtige PIN schaltet", s[0] === `1|${sw}|1`, JSON.stringify(s));
  console.log("Müll (0-7)");
  await pg.click('nav button:has-text("Garten")'); await pg.waitForTimeout(200);
  await card(pg, "Restmüll").locator('[data-act="waste"]').click(); s = await sent(pg); ok("Erledigt sendet 0", s[0] === `1|${mu}|0`, JSON.stringify(s));
  console.log("Wert (1-125)");
  await card(pg, "Sollwert Pool").locator('[data-act="vplus"]').click(); s = await sent(pg); ok("Plus sendet absoluten Wert 20.5", s[0] === `1|${val}|20.5`, JSON.stringify(s));
  await card(pg, "Sollwert Pool").locator('[data-act="vedit"]').click(); await pg.fill("#dinput", "50"); await pg.click("#dok"); await pg.waitForTimeout(100);
  ok("Eingabe über Max abgelehnt", (await pg.textContent("#derr")).includes("35"));
  await pg.fill("#dinput", "30"); await pg.click("#dok"); s = await sent(pg); ok("Eingabe 30 gesendet", s[0] === `1|${val}|30`, JSON.stringify(s));
  console.log("Szene (1-109)");
  await pg.click('nav button:has-text("Wohnen")'); await pg.waitForTimeout(200);
  const sk = await ko(pg, "Lichtszenen", "slot_scene"), sb = card(pg, "Lichtszenen").locator("[data-press]").first();
  await sb.hover(); await pg.mouse.down(); await pg.mouse.up(); s = await sent(pg); ok("kurz = Szene 5", s[0] === `1|${sk}|5`, JSON.stringify(s));
  await sb.hover(); await pg.mouse.down(); await pg.waitForTimeout(1200); await pg.mouse.up(); await pg.click("#dok"); s = await sent(pg);
  ok("halten + OK = 133 (lernen)", s[0] === `1|${sk}|133`, JSON.stringify(s));
  console.log("Schaltuhr (Mitschnitt flows5–8)");
  await pg.click('nav button:has-text("Flur")'); await pg.waitForTimeout(200);
  await card(pg, "Taster Flanke 0").hover(); await card(pg, "Taster Flanke 0").locator(".tbtn").click(); await pg.waitForTimeout(500);
  await pg.click("#tactive"); s = await sent(pg); ok("Uhr ein = 12|uhr|1", s[0] === `12|${UHR}|1`, JSON.stringify(s));
  await pg.click('#tbody [data-t="new"]'); await pg.fill("#ttime", "07:15"); await pg.click('#tbody [data-t="save"]'); s = await sent(pg);
  ok("neuer Punkt 07:15 Mo–Fr Ein = wie Original", s[0] === `13|${UHR}|2|0|11111100000000107150000001`, JSON.stringify(s));
  const conv = await pg.evaluate(() => [
    tpBuild("111111110000001060000000001", { days: "1111111", astro: false, mode: 1, t1: "0601", t2: "0000", filter: 0, action: 1 }),
    tpBuild(null, { days: "1111111", astro: true, mode: 1, t1: "0010", t2: "0000", filter: 0, action: 1 }),
    tpBuild(null, { days: "1111111", astro: true, mode: 0, t1: "0020", t2: "0000", filter: 0, action: 2 }),
    tpBuild(null, { days: "1111111", astro: false, mode: 2, t1: "0015", t2: "0500", filter: 0, action: 2 }),
    tpBuild("11010100000001300300000102", { days: "1010100", astro: true, mode: 3, t1: "0030", t2: "0000", filter: 3, action: 2 })]);
  ok("alter Punkt wird umgeschrieben wie Original", conv[0] === "11111111000000106010000001", conv[0]);
  ok("SA + 00:10", conv[1] === "11111111000001100100000001", conv[1]);
  ok("SA − 00:20", conv[2] === "11111111000001000200000002", conv[2]);
  ok("Zufall 00:15 / 05:00", conv[3] === "11111111000000200150500002", conv[3]);
  ok("SU + 00:30, Mo Mi Fr, Nur Urlaubstage", conv[4] === "11010100000001300300000302", conv[4]);
  console.log("Verbindung");
  await pg.evaluate(() => { tdlg.close(); WSI.onclose({ code: 1006 }); }); await pg.waitForTimeout(100);
  ok("Hinweis mit Countdown und Knopf", (await pg.textContent("#btxt")).includes("neuer Versuch in") && await pg.isVisible("#bnow"));
  const n0 = await pg.evaluate(() => WSN); await pg.click("#bnow"); await pg.waitForTimeout(300);
  ok("„Jetzt verbinden“ verbindet sofort", (await pg.evaluate(() => WSN)) === n0 + 1);
  ok("nach Verbindung kein Hinweis", !(await pg.isVisible("#banner")));
  await pg.close();
  console.log("Ansicht Klassisch (Vorlagen-Übersetzer)");
  pg = await start(b, "Demo", ["2|111|1.0|0", "2|116|42.0|0", "2|190|0.0|0", "2|191|4711|0"]);
  await sel(pg, "#uisel", "classic"); await pg.waitForTimeout(700);
  ok("klassische Ansicht sichtbar, moderne versteckt", await pg.isVisible("#classic") && !(await pg.isVisible("#app main")));
  ok("Menü mit 3 Spalten", (await pg.locator("#cl-left .cl-mt").count()) > 5 && (await pg.textContent("#cl-title")) === "Menü");
  await pg.click('#cl-left .cl-mt:has-text("Wohnen")'); await pg.waitForTimeout(300);
  const rowTxt = n => pg.locator(`#cl-left .cl-row:has(.cl-name:text-is("${n}"))`);
  ok("Raumzeile aus der Vorlage: Texte, logic, group", (await rowTxt("Deckenlicht").textContent()).replace(/\s+/g, "").includes("EINAUSANeinzeln"), await rowTxt("Deckenlicht").textContent());
  ok("Wertanzeige aus value_slot mit Einheit", (await rowTxt("Leselampe").textContent()).includes("42%"), await rowTxt("Leselampe").textContent());
  await pg.evaluate(() => go("r:14")); await pg.waitForTimeout(300);
  ok("Zeitschaltuhr: Uhr-Symbol nur in der Zeile mit Uhr (v0.9.46)", (await rowTxt("Taster Flanke 0").locator(".cl-uhr").count()) === 1 && (await pg.locator("#cl-left .cl-uhr").count()) === 1);
  await rowTxt("Taster Flanke 0").locator(".cl-uhr").click(); await pg.waitForTimeout(400);
  ok("Uhr-Symbol steht in der dritten Spalte (v0.9.47)", await rowTxt("Taster Flanke 0").locator(".cl-uhr.p3").count() === 1);
  ok("Uhr-Symbol öffnet die Zeitschaltuhr", await pg.evaluate(() => tdlg.open && ttitle.textContent.includes("Taster Flanke 0")));
  await pg.evaluate(u => WSI.onmessage({ data: "12|" + u + "|1" }), UHR); await pg.waitForTimeout(100);
  ok("Uhr aktiv färbt das Symbol", await rowTxt("Taster Flanke 0").locator(".cl-uhr.on").count() === 1);
  ok("Uhr-Symbol dezent: 18 px, kleiner als das Status-Symbol, Tippfläche bleibt groß (v0.9.72)", await pg.evaluate(() => { const u = document.querySelector("#cl-left .cl-uhr.p3"), s = u.querySelector("svg").getBoundingClientRect(), r = u.getBoundingClientRect(), k = (r.width / u.offsetWidth) || 1;
    return Math.round(s.width / k) === 18 && u.offsetWidth >= 100 && u.offsetHeight >= 36; }));
  if (process.env.QC_SHOT) await pg.locator("#cl-left").screenshot({ path: process.env.QC_SHOT + "/uhr-dezent.png" });
  await pg.setViewportSize({ width: 400, height: 420 }); await pg.waitForTimeout(250); await pg.evaluate(() => clRender()); await pg.waitForTimeout(100);
  const uph = await pg.evaluate(() => { const u = document.querySelector("#cl-left .cl-uhr.p3"); return { ph: document.getElementById("classic").classList.contains("cl-phone"), w: u.offsetWidth, l: u.offsetLeft, t: u.offsetTop, h: u.offsetHeight }; });
  ok("am Handy: Uhr nur ein schmaler Streifen am rechten Rand der zweiten Zeile (v0.9.74)", uph.ph && uph.w === 44 && uph.l + uph.w === 453 && uph.t === 41 && uph.h >= 36, JSON.stringify(uph));
  if (process.env.QC_SHOT) await pg.screenshot({ path: process.env.QC_SHOT + "/uhr-handy.png" });
  // v0.9.85: quer „1 Fenster, volle Breite“ – eine Funktion je Zeile, die Uhr als eigene Spalte ganz rechts
  await pg.setViewportSize({ width: 860, height: 410 }); await pg.waitForTimeout(300);
  await pg.evaluate(() => { const b = document.querySelector('#cl-sys [data-sysa="land"]'); b.click(); b.click(); }); await pg.waitForTimeout(300);
  const uw = await pg.evaluate(() => { const row = [...document.querySelectorAll("#cl-scr .cl-row[data-ref]")].find(e => e.textContent.includes("Taster Flanke 0")), u = row.querySelector("button.cl-uhr.p3"), ps = [...row.querySelectorAll(".cl-p")].map(e => e.offsetLeft), nm = row.querySelector(".cl-name");
    return { lw: document.getElementById("classic").classList.contains("cl-lw"), rw: row.offsetWidth, r1: row.classList.contains("r1"), ul: u && u.offsetLeft, uwd: u && u.offsetWidth, uh: u && u.offsetHeight, mini: row.querySelectorAll(".cl-umini").length, pmin: Math.min(...ps), pmax: Math.max(...ps), nr: nm.offsetLeft + nm.offsetWidth,
      lefts: new Set([...document.querySelectorAll("#cl-scr .cl-row[data-ref]")].map(e => e.offsetLeft + "/" + e.parentElement.id)).size, lbl: document.querySelector('#cl-sys [data-sysa="land"]').textContent, st: localStorage.getItem("hsc.clland") }; });
  ok("quer „1 Fenster, volle Breite“: eine Funktion je Zeile über 906, Felder in der rechten Hälfte, Name davor", uw.lw && uw.rw === 906 && uw.r1 && uw.lefts === 1 && uw.pmin >= 466 && uw.pmax <= 686 && uw.nr <= 466 && /volle Breite/.test(uw.lbl) && /3/.test(uw.st || ""), JSON.stringify(uw));
  ok("volle Breite: die Uhr ist eine eigene Spalte ganz rechts (110 breit, zeilenhoch) statt der Mini-Uhr", uw.ul === 796 && uw.uwd === 110 && uw.uh >= 50 && uw.mini === 0, JSON.stringify(uw));
  await pg.evaluate(() => { if (tdlg.open) tdlg.close(); }); await pg.evaluate(() => [...document.querySelectorAll("#cl-scr .cl-row[data-ref]")].find(e => e.textContent.includes("Taster Flanke 0")).querySelector("button.cl-uhr").click()); await pg.waitForTimeout(400);
  ok("volle Breite: Tipp auf die Uhr-Spalte öffnet die Zeitschaltuhr", await pg.evaluate(() => tdlg.open && ttitle.textContent.includes("Taster Flanke 0")));
  if (process.env.QC_SHOT) { await pg.evaluate(() => tdlg.close()); await pg.screenshot({ path: process.env.QC_SHOT + "/handy-quer-voll.png" }); }
  await pg.evaluate(() => { if (tdlg.open) tdlg.close(); document.querySelector('#cl-sys [data-sysa="land"]').click(); }); await pg.waitForTimeout(200);
  ok("weiter getippt: wieder „2 Fenster“", await pg.evaluate(() => /2 Fenster/.test(document.querySelector('#cl-sys [data-sysa="land"]').textContent) && !document.getElementById("classic").classList.contains("cl-l1")));
  await pg.setViewportSize({ width: 400, height: 420 }); await pg.waitForTimeout(250); await pg.evaluate(() => clRender()); await pg.waitForTimeout(100);
  // v0.9.76: Am Handy rollt die Liste frei (alle Zeilen im Rollbereich), statt zeilenweise zu blättern
  const scr = await pg.evaluate(async () => { const sc = document.getElementById("cl-scr"), L = document.getElementById("cl-left"), B = c => L.querySelector('.cl-bar [data-cl="' + c + '"]');
    const res = { has: !!sc, oy: sc && getComputedStyle(sc).overflowY, rows: sc ? sc.querySelectorAll(".cl-row[data-ref]").length : 0, long: sc && sc.scrollHeight > sc.clientHeight + 40, up0: B("up").disabled, dn0: B("dn").disabled };
    sc.scrollTop = 57; await new Promise(r => setTimeout(r, 80)); res.up1 = B("up").disabled; clRender(); res.same = document.getElementById("cl-scr") === sc; res.keep = Math.round(sc.scrollTop);
    B("dn").click(); await new Promise(r => setTimeout(r, 900)); res.dn = Math.round(sc.scrollTop);
    sc.scrollTop = 0; await new Promise(r => setTimeout(r, 80)); res.back = CL.scr[cur]; return res; });
  ok("am Handy rollt die Liste frei: alle Zeilen im Rollbereich, beliebiger Stand (57 px) bleibt beim Neuzeichnen stehen (v0.9.76)", scr.has && scr.oy === "auto" && scr.long && scr.rows >= 5 && scr.same && scr.keep === 57, JSON.stringify(scr));
  ok("Pfeile der Leiste rollen eine Zeile weiter und sind am Anfang bzw. Ende gesperrt", scr.up0 && !scr.dn0 && !scr.up1 && scr.dn === 169 && scr.back === 0, JSON.stringify(scr));
  // v0.9.75: Handy einzeilig – Name und Bedienung in einer Zeile, umschaltbar im System-Menü; v0.9.76: Mini-Uhr in der Ecke
  const usz = await pg.evaluate(() => { const u = document.querySelector("#cl-left .cl-uhr.p3"), sv = u.querySelector("svg").getBoundingClientRect(), k = (u.getBoundingClientRect().width / u.offsetWidth) || 1; return { sv: Math.round(sv.width / k), ref: u.closest(".cl-row").dataset.ref, on: u.classList.contains("on") }; });
  await pg.evaluate(() => { CL.top = {}; document.querySelector('#cl-sys [data-sysa="rows"]').click(); }); await pg.waitForTimeout(150);
  const one = await pg.evaluate(ref => { const row = [...document.querySelectorAll("#cl-left .cl-row[data-ref]")].find(r => r.dataset.ref === ref), nm = row.querySelector(".cl-name"), ps = [...row.querySelectorAll(".cl-p")], m = row.querySelector(".cl-umini");
    return { r1: row.classList.contains("r1"), h: row.offsetHeight, nr: nm.offsetLeft + nm.offsetWidth, pl: Math.min(...ps.map(p => p.offsetLeft)), pr: Math.max(...ps.map(p => p.offsetLeft + p.offsetWidth)), pt9: ps.every(p => p.offsetTop === 9),
      btn: !!row.querySelector(".cl-uhr"), mw: m ? m.offsetWidth : 0, mr: m ? m.offsetLeft + m.offsetWidth : 0, mt: m ? m.offsetTop : -1, mc: m ? getComputedStyle(m).color : "", mon: m ? m.classList.contains("on") : null,
      lab: document.querySelector('#cl-sys [data-sysa="rows"]').textContent, st: localStorage.getItem("hsc.clrow1"), over: document.documentElement.scrollWidth - window.innerWidth }; }, usz.ref);
  ok("am Handy einzeilig: Zeile 56 hoch (v0.9.78), Name links, Felder daneben bis an den rechten Rand – nichts überlappt (v0.9.75)", one.r1 && one.h === 56 && one.nr <= one.pl && one.pt9 && one.pr <= 453 && (one.pr === -Infinity || one.pr >= 440) && one.over <= 0, JSON.stringify(one));
  ok("einzeilig: statt der Uhr-Taste eine Mini-Uhr in der Ecke rechts oben, grün = aktiv, rot = aus (v0.9.76)", !one.btn && one.mw === 13 && one.mr >= 448 && one.mt <= 3 && one.mon === usz.on && one.mc === (usz.on ? "rgb(158, 196, 0)" : "rgb(224, 72, 72)"), JSON.stringify(one));
  ok("Uhr-Taste am Handy so groß wie das Status-Symbol (24 px); Menüpunkt zeigt „einzeilig“ und merkt es sich", usz.sv === 24 && /einzeilig/.test(one.lab) && /1/.test(one.st || ""), JSON.stringify([usz, one]));
  if (process.env.QC_SHOT) { await pg.addStyleTag({ content: "dialog{visibility:hidden!important}dialog::backdrop{display:none}" }).then(async st => { await pg.screenshot({ path: process.env.QC_SHOT + "/handy-einzeilig.png" }); await st.evaluate(e => e.remove()); }); }
  // v0.9.79: ein einzelner Text auf einer Fläche steht mittig (Stil „Modern“), sonst bleibt die Lage der Vorlage
  const mid = await pg.evaluate(() => { const X = { cond: () => true, raw: () => "", par: v => v, txt: v => v, enabled: () => true, eq: () => false, range: () => false };
    const run = xml => { CL.lay.__t = { bg: { left: 0, top: 0, width: 110, height: 40 }, t1: { left: 0, top: 3, width: 110, font_id: "604", align: 1 }, t2: { left: 0, top: 22, width: 110, font_id: "604", align: 1 } };
      try { const d = document.createElement("div"); d.innerHTML = clPanel({}, new DOMParser().parseFromString(xml, "text/xml").documentElement, X); return [...d.querySelectorAll(".cl-t")].map(e => [e.textContent, parseFloat(e.style.top)]); } finally { delete CL.lay.__t; } };
    const one = '<panel pos="1" layout="__t" click="0"><icon cell="bg" ico="tpl_demo_grey_bg"/><text cell="t1" value="AUS"/></panel>', two = '<panel pos="1" layout="__t" click="0"><icon cell="bg" ico="tpl_demo_grey_bg"/><text cell="t1" value="AUS"/><text cell="t2" value="50 %"/></panel>';
    const out = { one: run(one), two: run(two) }, keep = CLSTYLE; CLSTYLE = "gira"; out.gira = run(one); CLSTYLE = keep;
    const p = document.querySelector("#cl-scr .cl-row.r1 .cl-p:not(.cl-open)"); if (p) { const b = getComputedStyle(p, "::before"); out.line = [b.width, b.left, b.content !== "none"]; } return out; });
  ok("ein einzelner Text auf einer Fläche („AUS“) steht mittig (12 statt 3), zwei Texte und der Stil „Gira“ behalten die Lage der Vorlage (v0.9.79)",
    mid.one.length === 1 && mid.one[0][1] === 12 && mid.two.length === 2 && mid.two[0][1] === 3 && mid.two[1][1] === 22 && mid.gira[0][1] === 3, JSON.stringify(mid));
  ok("einzeilig: dezente Linie am linken Rand jedes Felds (v0.9.79)", !mid.line || (mid.line[0] === "1px" && mid.line[1] === "0px" && mid.line[2]), JSON.stringify(mid.line || "kein Feld auf der Demo-Seite"));
  // v0.9.83: Verbindungs-Anzeige bei gemerkter Anmeldung – vier pulsierende Felder statt der Anmeldeseite mit Adresse und Benutzer
  const spl = await pg.evaluate(async () => { const e = document.getElementById("lsplash"), o = { h0: e.classList.contains("hidden") };
    splash(true); const q = [...e.querySelectorAll(".lsq i")], r = e.getBoundingClientRect();
    Object.assign(o, { on: !e.classList.contains("hidden"), n: q.length, an: getComputedStyle(q[1]).animationName, c0: getComputedStyle(q[0]).backgroundColor, full: r.width >= innerWidth - 1 && r.height >= innerHeight - 1, tx: e.textContent,
      top: +getComputedStyle(e).zIndex > +getComputedStyle(document.getElementById("classic")).zIndex && getComputedStyle(e).position === "fixed", leak: [cfg.host, cfg.user].filter(Boolean).some(v => e.textContent.includes(v)) });
    e.click(); o.tap = e.classList.contains("hidden"); splash(true); showApp(); o.app = e.classList.contains("hidden"); o.init = /cfg\.pass\)[^\n]*splash\(true\)[^\n]*requestSubmit/.test(document.scripts[document.scripts.length - 1].textContent); return o; });
  ok("gemerkte Anmeldung: Verbindungs-Anzeige mit vier pulsierenden Feldern deckt die Anmeldeseite ab, nennt weder Adresse noch Benutzer, weicht auf Antippen und sobald die Visu steht (v0.9.83)",
    spl.h0 && spl.on && spl.n === 4 && spl.an === "lsq" && spl.c0 === "rgb(232, 134, 47)" && spl.full && spl.top && !spl.leak && /Verbinde/.test(spl.tx) && spl.tap && spl.app && spl.init, JSON.stringify(spl));
  // v0.9.83: Android-App meldet eine Seite, die das Einbetten verbietet – Hinweis statt Fehlerseite, App öffnet sie als eigene Seite
  const frb = await pg.evaluate(() => { const U = "https://sperrt.example.invalid/start", out = {}, keepT = document.getElementById("cl-title").textContent;
    clFrame("Fremd", U); qcFrameBlocked(U); out.noShell = !!document.querySelector("#cl-left iframe") && !localStorage.getItem("hsc.frblk");   // ohne App: nichts ändert sich
    window.__op = []; window.QCShell = { openPage: u => window.__op.push(u) };
    qcFrameBlocked("https://anders.example.invalid/x"); out.other = !!document.querySelector("#cl-left iframe") && !window.__op.length;      // fremde Herkunft: nichts
    qcFrameBlocked(U); out.panel = !document.querySelector("#cl-left iframe") && !!document.querySelector("#cl-left .cl-fblk [data-fopen]"); out.op1 = window.__op.slice();
    out.st = /sperrt\.example\.invalid/.test(localStorage.getItem("hsc.frblk") || ""); out.bar = !!document.querySelector("#cl-left .cl-bar");
    window.__op = []; clFrame("Fremd", U); out.direct = !document.querySelector("#cl-left iframe") && window.__op.length === 1;
    window.__op = []; document.querySelector("#cl-left [data-fopen]").click(); out.btn = window.__op[0];
    delete window.QCShell; localStorage.removeItem("hsc.frblk"); document.getElementById("cl-title").textContent = keepT; clRender(); return out; });
  ok("Android-App: gesperrte Einbettung wird zum Hinweis mit „Seite öffnen“, die App bekommt die Adresse, beim nächsten Mal gleich so; ohne App und bei fremder Herkunft ändert sich nichts (v0.9.83)",
    frb.noShell && frb.other && frb.panel && frb.op1.length === 1 && frb.op1[0] === "https://sperrt.example.invalid/start" && frb.st && frb.bar && frb.direct && frb.btn === "https://sperrt.example.invalid/start", JSON.stringify(frb));
  // v0.9.82: Szenen-Tasten einzeilig ohne Zwischenraum – die Linie am linken Rand steht mittig zwischen zwei Tasten
  const scn = await pg.evaluate(() => { const X = { cond: () => true, enabled: () => true, par: () => "", txt: v => v || "", raw: () => "", eq: () => false, range: () => false };
    const T = new DOMParser().parseFromString('<t><panel pos="1"><action_down click="1"/><action_down click="2"/></panel><panel pos="2"><action_down click="1"/><action_down click="2"/></panel></t>', "text/xml").documentElement;
    const keep = CL.big; CL.big = false; const d = document.createElement("div"); d.innerHTML = clScenes("x", {}, T, X); CL.big = keep;
    return { m: CL_ROWM, b: [...d.querySelectorAll(".cl-scn")].map(e => [parseFloat(e.style.left), parseFloat(e.style.width)]) }; });
  ok("einzeilig: vier Szenen-Tasten schließen lückenlos an (189 … 449), die Trennlinie steht mittig (v0.9.82)", scn.m === 1 && scn.b.length === 4 && scn.b[0][0] === 189 && scn.b.every((b, k) => b[1] === 65 && (!k || b[0] === scn.b[k - 1][0] + 65)), JSON.stringify(scn));
  // v0.9.80: Linien vor den Feldern einstellbar – aus, dezent, deutlich
  const lin = await pg.evaluate(async () => { const b = document.querySelector('#cl-sys [data-sysa="lines"]'), c = document.getElementById("classic"), out = [];
    const d = document.createElement("div"); d.className = "cl-row r1"; d.innerHTML = '<div class="cl-p"></div>'; document.getElementById("cl-scr").appendChild(d);
    for (let k = 0; k < 3; k++) { const s = getComputedStyle(d.firstChild, "::before"); out.push([b.textContent.split(": ")[1], s.display, s.backgroundColor, ["cl-ln0", "cl-ln1", "cl-ln2"].filter(x => c.classList.contains(x)).join()]); b.click(); await new Promise(r => setTimeout(r, 30)); }
    d.remove(); return { out, st: localStorage.getItem("hsc.clline"), back: b.textContent }; });
  ok("Linien am Handy einstellbar: dezent → deutlich (kräftiger) → aus (keine Linie) → wieder dezent (v0.9.80)",
    lin.out[0][0] === "dezent" && lin.out[0][1] !== "none" && lin.out[0][3] === "cl-ln1" && lin.out[1][0] === "deutlich" && lin.out[1][2] !== lin.out[0][2] && lin.out[2][0] === "aus" && lin.out[2][1] === "none" && /dezent/.test(lin.back), JSON.stringify(lin));
  // v0.9.78: lange Namen je Zeile – abschneiden, Lauftext oder kleiner; kurze Namen behalten 22 px
  const nms = await pg.evaluate(async () => { const W = ms => new Promise(r => setTimeout(r, ms)), b = document.querySelector('#cl-sys [data-sysa="names"]'), out = { lab: [] };
    const sp = () => [...document.querySelectorAll("#cl-scr .cl-row.r1 .cl-name > span")], fs = s => parseFloat(getComputedStyle(s).fontSize);
    for (let k = 0; k < 3; k++) { clRender(); await W(60); const s = sp()[0], m = CL_NAME; out.lab.push(b.textContent);
      s.className = ""; s.style.fontSize = ""; s.textContent = "Ein wirklich sehr langer Funktionsname zum Testen der Zeile"; clNames();   // wie beim Zeichnen: clNames() sieht den zu langen Namen
      const oth = sp().slice(1).filter(x => !/cut|two|run/.test(x.className) && !x.style.fontSize).every(x => fs(x) === 22);
      if (m === 2) out.fit = { f: fs(s), two: s.classList.contains("two"), h: s.offsetHeight <= 55, oth, n: sp().length };
      if (m === 0) out.cut = { c: s.classList.contains("cut"), e: getComputedStyle(s).textOverflow, f: fs(s) };
      if (m === 1) out.run = { r: s.classList.contains("run"), a: getComputedStyle(s.firstElementChild).animationName, d: s.firstElementChild.style.getPropertyValue("--d"), f: fs(s) };
      b.click(); await W(60); }
    out.st = localStorage.getItem("hsc.clname"); clRender(); await W(60); out.clean = !sp().some(x => x.textContent.startsWith("Ein wirklich")); return out; });
  ok("einzeilig: zu langer Name wird je nach Wahl kleiner (nur diese Zeile), abgeschnitten mit … oder läuft als Lauftext; die übrigen Namen bleiben 22 px (v0.9.78)",
    nms.fit && nms.fit.f < 22 && nms.fit.f >= 14 && nms.fit.h && nms.fit.oth && nms.fit.n > 1 && nms.cut && nms.cut.c && nms.cut.e === "ellipsis" && nms.cut.f === 22 && nms.run && nms.run.r && nms.run.a === "clrun" && /^-\d/.test(nms.run.d) && nms.run.f === 22 && nms.lab.length === 3 && /kleiner/.test(nms.lab[0]) && /abschneiden/.test(nms.lab[1]) && /Lauftext/.test(nms.lab[2]) && nms.clean, JSON.stringify(nms));
  // v0.9.76: einzeilig – Tipp auf den Namen klappt genau diese Zeile groß auf, noch einmal klappt sie zu
  const expd = await pg.evaluate(async () => { const W = ms => new Promise(r => setTimeout(r, ms)), rows = () => [...document.querySelectorAll("#cl-scr .cl-row[data-ref]")];
    const i = rows().findIndex(r => r.querySelector(".cl-p:not(.cl-scn):not(.cl-open)")), ref = rows()[i].dataset.ref, row = () => rows().find(r => r.dataset.ref === ref), res = { pop0: !!document.querySelector("dialog[open]") };
    row().querySelector(".cl-name").click(); await W(120);
    const r = row(), p = r.querySelector(".cl-p:not(.cl-scn):not(.cl-open)").getBoundingClientRect(), k = CL.s || 1, nx = rows()[i + 1];
    res.exp = r.classList.contains("exp") && r.classList.contains("r3"); res.h = r.offsetHeight; res.pw = Math.round(p.width / k); res.others = rows().filter(x => x !== r).every(x => x.classList.contains("r1") && x.offsetHeight === 56);
    res.next = nx ? nx.offsetTop === r.offsetTop + r.offsetHeight : true; res.more = !!r.querySelector(".cl-more[data-open]"); res.pop1 = !!document.querySelector("dialog[open]");
    row().querySelector(".cl-name").click(); await W(120); res.back = row().classList.contains("r1") && row().offsetHeight === 56; return res; });
  ok("einzeilig: Tipp auf den Namen klappt nur diese Zeile groß auf (Felder 220 breit), die anderen bleiben einzeilig und rücken nach (v0.9.76)", expd.exp && expd.h >= 126 && expd.pw === 220 && expd.others && expd.next && expd.pop1 === expd.pop0, JSON.stringify(expd));
  ok("aufgeklappt gibt es „⋯“ für „Alle Einstellungen“; noch ein Tipp auf den Namen klappt wieder zu", expd.more && expd.back, JSON.stringify(expd));
  // v0.9.76: Stufe „groß“ – Felder doppelt so groß unter dem Namen; Rollen wahlweise rastend
  await pg.evaluate(() => document.querySelector('#cl-sys [data-sysa="rows"]').click()); await pg.waitForTimeout(150);
  const big = await pg.evaluate(() => { const rows = [...document.querySelectorAll("#cl-scr .cl-row[data-ref]")], row = rows.find(r => r.querySelector(".cl-p:not(.cl-scn):not(.cl-open)")) || rows[0], p = row.querySelector(".cl-p:not(.cl-scn):not(.cl-open)"), k = CL.s || 1;
    const pr = p ? p.getBoundingClientRect() : null, rr = row.getBoundingClientRect(), nm = row.querySelector(".cl-name").getBoundingClientRect();
    const tops = rows.map(r => r.offsetTop), hs = rows.map(r => r.offsetHeight);
    return { r3: row.classList.contains("r3"), h: row.offsetHeight, pw: pr ? Math.round(pr.width / k) : 0, ph: pr ? Math.round(pr.height / k) : 0, below: pr ? pr.top >= nm.bottom - 2 : false, inside: pr ? pr.right <= rr.right + 1 && pr.bottom <= rr.bottom + 1 : false,
      stack: tops.every((t, i) => i === 0 || t === tops[i - 1] + hs[i - 1]), fs: Math.round(parseFloat(getComputedStyle(row.querySelector(".cl-name")).fontSize)), lab: document.querySelector('#cl-sys [data-sysa="rows"]').textContent,
      over: document.documentElement.scrollWidth - window.innerWidth }; });
  ok("Stufe „groß“: Felder doppelt so groß (220 × 78) unter dem Namen, in der Zeile, Zeilen lückenlos gestapelt (v0.9.76)", big.r3 && big.h >= 126 && big.pw === 220 && big.ph === 78 && big.below && big.inside && big.stack && big.fs >= 24 && /groß/.test(big.lab) && big.over <= 0, JSON.stringify(big));
  if (process.env.QC_SHOT) { await pg.addStyleTag({ content: "dialog{visibility:hidden!important}dialog::backdrop{display:none}" }).then(async st => { await pg.screenshot({ path: process.env.QC_SHOT + "/handy-gross.png" }); await st.evaluate(e => e.remove()); }); }
  const snp = await pg.evaluate(() => { const b = document.querySelector('#cl-sys [data-sysa="snap"]'), sc = document.getElementById("cl-scr"), r = { a: getComputedStyle(sc).scrollSnapType, la: b.textContent }; b.click();
    r.b = getComputedStyle(document.getElementById("cl-scr")).scrollSnapType; r.lb = b.textContent; r.al = getComputedStyle(sc.querySelector(".cl-row[data-ref]")).scrollSnapAlign; b.click(); r.c = getComputedStyle(sc).scrollSnapType; return r; });
  ok("Rollen am Handy: frei oder rastend umschaltbar (rastend = Zeilen rasten am oberen Rand ein)", snp.a === "none" && /frei/.test(snp.la) && /y mandatory/.test(snp.b) && /rastend/.test(snp.lb) && /start/.test(snp.al) && snp.c === "none", JSON.stringify(snp));
  await pg.evaluate(() => document.querySelector('#cl-sys [data-sysa="rows"]').click()); await pg.waitForTimeout(150);
  /* v0.9.77: Ein neuer Wert vom HomeServer (clKo) darf Rollbereich und Leiste nicht ersetzen */
  const kor = await pg.evaluate(async () => { const sc = document.getElementById("cl-scr"); sc.scrollTop = 57; await new Promise(r => setTimeout(r, 80));
    const refs = [...sc.querySelectorAll(".cl-row[data-ref]")].map(r => r.dataset.ref); let ko = null; for (const [k, rs] of KOIX) if ([...rs].some(r => refs.includes(r))) { ko = k; break; }
    if (ko == null) return { ko };
    clKo(ko); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const s2 = document.getElementById("cl-scr"), b = document.querySelector("#cl-barh .cl-bar"); const o = { ko, same: s2 === sc, top: s2 ? s2.scrollTop : -1, bar: !!b, stray: document.querySelectorAll("#cl-left > .cl-row").length, had: sc.scrollHeight > sc.clientHeight + 57 };
    if (s2) s2.scrollTop = 0; return o; });
  ok("Handy: neuer Wert vom HomeServer lässt Rollbereich, Rollstand und Leiste stehen", kor.ko != null && kor.same && kor.had && Math.abs(kor.top - 57) <= 1 && kor.bar && kor.stray === 0, JSON.stringify(kor));
  await pg.waitForTimeout(100);
  ok("zurück auf zweizeilig: Zeile wieder zweizeilig (seit v0.9.90 112 hoch)", await pg.evaluate(() => { const r = document.querySelector("#cl-left .cl-uhr.p3").closest(".cl-row"); return r.classList.contains("r2") && r.offsetHeight === 112 && /0/.test(localStorage.getItem("hsc.clrow1") || ""); }));
  await pg.waitForTimeout(400);
  await pg.setViewportSize({ width: 1200, height: 900 }); await pg.waitForTimeout(250); await pg.evaluate(() => clRender()); await pg.waitForTimeout(100);
  ok("Uhr aktiv ist auch in der dritten Spalte grün, nicht rot (v0.9.64)", await pg.evaluate(() => getComputedStyle(document.querySelector("#cl-left .cl-uhr.p3.on")).color === "rgb(143, 176, 0)"));
  await pg.evaluate(u => { WSI.onmessage({ data: "12|" + u + "|0" }); tdlg.close(); }, UHR); await pg.waitForTimeout(100);
  console.log("Vorlagen-Aktionen navigation und plugin (v0.9.47)");
  ok("Projekt-Zwischenspeicher unter neuem Schlüssel, alter entfernt", await pg.evaluate(() => !!store.get("proj5.hs.test", null) && store.get("proj4.hs.test", null) === null && !!Object.values(P_.els).find(e => e.tpl === "90-1").ids.slot_room));
  await rowTxt("Zu den Meldungen").locator('.cl-p[data-pos="1"] .cl-z').click(); await pg.waitForTimeout(500);
  ok("Klassisch: Aktion plugin öffnet das Plugin im Quadranten, kein Einstellungsfenster", await pg.evaluate(() => !clcard.open && [1, 2].some(q => CL.hosts[q].plug && CL.hosts[q].plug.id === "904")));
  await rowTxt("Zum Wohnen").locator('.cl-p[data-pos="2"] .cl-z').click(); await pg.waitForTimeout(400);
  ok("Klassisch: Aktion navigation springt in den Raum, kein Einstellungsfenster", await pg.evaluate(() => cur === "r:12" && !clcard.open) && (await pg.textContent("#cl-title")).includes("Wohnen"), await pg.textContent("#cl-title"));
  await pg.evaluate(() => { clSetUi("modern"); go("r:14"); }); await pg.waitForTimeout(400);
  ok("Modern: Kachel zeigt je Sprungziel einen Knopf mit dem Namen", (await card(pg, "Zum Wohnen").locator('[data-act="cljump"]').allTextContents()).join("|") === "Wohnen" && (await card(pg, "Zu den Meldungen").locator('[data-act="cljump"]').allTextContents()).join("|") === "Meldungen");
  await card(pg, "Zu den Meldungen").locator('[data-act="cljump"]').click(); await pg.waitForTimeout(400);
  ok("Modern: Knopf öffnet das Plugin", await pg.evaluate(() => HOSTS[0].plug && HOSTS[0].plug.id === "904"));
  await pg.click("#pclose"); await card(pg, "Zum Wohnen").locator('[data-act="cljump"]').click(); await pg.waitForTimeout(300);
  ok("Modern: Knopf springt in den Raum", await pg.evaluate(() => cur === "r:12"));
  await pg.evaluate(() => clSetUi("classic")); await pg.waitForTimeout(500);
  await sent(pg);
  await rowTxt("Deckenlicht").locator('.cl-p[data-pos="1"] .cl-z[data-z="3"]').click(); s = await sent(pg);
  ok("Klick rechts = AUS (action_up click 3)", s[0] === "1|110|0", JSON.stringify(s));
  const zb = await rowTxt("Leselampe").locator('.cl-p[data-pos="1"] .cl-z[data-z="2"]').boundingBox();
  await pg.mouse.move(zb.x + 5, zb.y + 5); await pg.mouse.down(); await pg.waitForTimeout(80); await pg.mouse.up(); s = await sent(pg);
  ok("kurz (≤ 500 ms) = Aus", JSON.stringify(s) === JSON.stringify(["1|115|0"]), JSON.stringify(s));
  await pg.mouse.down(); await pg.waitForTimeout(700); await pg.mouse.up(); s = await sent(pg);
  ok("halten (> 500 ms) = dimmen, loslassen = stopp", JSON.stringify(s) === JSON.stringify(["1|117|1", "1|117|0"]), JSON.stringify(s));
  await rowTxt("Leselampe").locator('.cl-p[data-pos="2"] .cl-z').click(); await pg.waitForTimeout(200);
  ok("Popup der Vorlage -> Einstellungsfenster (Popup mit „Ablauf/Szene“-Teilen bzw. fehlend)", await pg.isVisible("#clcard") && (await pg.textContent("#clcardg")).includes("Leselampe"));
  await pg.click("#clcardx");
  await sent(pg); await rowTxt("Rollladen").locator('.cl-p[data-pos="1"] .cl-z[data-z="3"]').click(); s = await sent(pg);
  ok("Pfeiltaste in einer Gruppe (Jalousie ohne Sperre) sendet", JSON.stringify(s) === JSON.stringify(["1|113|1"]), JSON.stringify(s));
  await rowTxt("Heizung").locator('.cl-p[data-pos="2"] .cl-z').click(); await pg.waitForTimeout(250);
  ok("Gira-Vorlage: unterstütztes Popup erscheint im Original-Stil statt Einstellungsfenster", await pg.isVisible("#clpop") && !(await pg.isVisible("#clcard")) && /Soll/.test(await pg.textContent("#clpop")));
  await sent(pg); await pg.locator('#clpop .clp-b:has-text("+")').click(); s = await sent(pg);
  ok("Popup-Taste + (action_repeat) sendet sofort", s.length === 1 && /^1\|\d+\|/.test(s[0]), JSON.stringify(s));
  await pg.locator('#clpop .clp-b:has-text("OK")').click(); await pg.waitForTimeout(150);
  ok("importierte Vorlage aus public: Feld zeigt Text", (await rowTxt("Lamellen").textContent()).replace(/\s+/g, "").includes("LRLinks") && !(await rowTxt("Lamellen").textContent()).includes("XX"), await rowTxt("Lamellen").textContent());
  await rowTxt("Lamellen").locator('.cl-p[data-pos="1"] .cl-z').click(); await pg.waitForTimeout(200);
  ok("PIN-Abfrage vor dem Popup", await pg.isVisible("#dlg") && !(await pg.isVisible("#clpop")));
  await pg.fill("#dinput", "4711"); await pg.press("#dinput", "Enter"); await pg.waitForTimeout(200);
  ok("Popup im Original-Stil mit Überschrift und Knöpfen", await pg.isVisible("#clpop") && /Lamellen/.test(await pg.textContent("#clpop")) && (await pg.locator("#clpop .clp-b").count()) === 4);
  ok("Text im Raster mit Layoutzelle (links/rechts)", await pg.evaluate(() => { const t = [...document.querySelectorAll("#clpop .cl-t")]; const a = t.find(x => x.textContent === "Info"), b = t.find(x => x.textContent === "0");
    return a && b && a.style.left === b.style.left && a.style.textAlign === "left" && b.style.textAlign === "right"; }));
  ok("Knopf des aktuellen Werts markiert", (await pg.locator("#clpop .clp-b.sel").textContent()).includes("Links"));
  await sent(pg); await pg.locator('#clpop .clp-b:has-text("Mitte")').click(); s = await sent(pg);
  ok("Popup-Knopf sendet Wert (action_down set), unverbundener Slot wird übersprungen", JSON.stringify(s) === JSON.stringify(["1|190|2"]) && !(await pg.isVisible("#clcard")), JSON.stringify(s));
  await pg.evaluate(() => window.WSI.onmessage({ data: "1|190|2.0|0" })); await pg.waitForTimeout(150);
  ok("Markierung folgt dem KO", (await pg.locator("#clpop .clp-b.sel").textContent()).includes("Mitte"));
  await pg.locator('#clpop .clp-b:has-text("Max")').click(); s = await sent(pg);
  ok("Knopf über layout=Raster+Layout, step_up mit border", JSON.stringify(s) === JSON.stringify(["1|190|4"]), JSON.stringify(s));
  await pg.waitForTimeout(150); const slb = await pg.locator("#clpop .clp-s").boundingBox();
  await pg.mouse.move(slb.x + slb.width / 2, slb.y + slb.height - 2); await pg.mouse.down(); await pg.mouse.move(slb.x + slb.width / 2, slb.y + slb.height * 0.45, { steps: 4 }); await pg.mouse.up(); s = await sent(pg);
  ok("Schieberegler (senkrecht) sendet beim Loslassen", JSON.stringify(s) === JSON.stringify(["1|190|2"]), JSON.stringify(s));
  ok("kein „kann der Client noch nicht“", !(await pg.textContent("#clpop")).includes("noch nicht"));
  await pg.locator('#clpop .clp-b:has-text("OK")').click(); await pg.waitForTimeout(150);
  ok("OK schließt das Popup (action_up close)", !(await pg.isVisible("#clpop")));
  await pg.click('#cl-nav [data-sys]'); await pg.waitForTimeout(150); await pg.selectOption("#uisel", "modern"); await pg.waitForTimeout(200);
  ok("zurück auf Modern", !(await pg.isVisible("#classic")) && await pg.isVisible("#app main"));
  ok("KO-Telegramm zeichnet nur den Anzeigeort neu, dessen Plugin das KO benutzt (v0.9.38)", await pg.evaluate(() => {
    let n = { a: 0, b: 0 }; PLUGIN_TYPES.__t = { html: d => "<i>" + (++n[d.k]) + "</i>" };
    const mk = (k, tag) => ({ body: document.createElement("div"), plug: { id: k, cls: "__t", data: { k }, tags: new Set([tag]) } });
    const A = mk("a", "99991"), B = mk("b", "99992"); HOSTS.push(A, B);
    WSI.onmessage({ data: "1|99991|1|0" }); WSI.onmessage({ data: "1|99991|2|0" });
    HOSTS.splice(HOSTS.indexOf(A), 2); delete PLUGIN_TYPES.__t;
    return n.a === 2 && n.b === 0; }));
  await pg.close();
  console.log("Klassisch auf dem Handy: ein Plugin in voller Größe (v0.9.40)");
  {
    const p3 = await start(b, "Demo"); await sel(p3, "#uisel", "classic"); await p3.waitForTimeout(500);
    await p3.evaluate(() => { PLUGS["900"].quad = "1"; PLUGS["905"].quad = "1"; PLUGS["901"].quad = "2"; clRender(); });
    await p3.waitForTimeout(600);
    ok("breit: zwei Quadranten mit je einem Plugin", await p3.evaluate(() => !!CL.hosts[1].plug && !!CL.hosts[2].plug && CL.hosts[1].classic === true));
    await p3.setViewportSize({ width: 400, height: 860 }); await p3.waitForTimeout(400);
    ok("Handy, Menü-Seite: kein Plugin läuft", await p3.evaluate(() => !CL.hosts[1].plug && !CL.hosts[2].plug));
    await p3.click("#cl-nav button[data-pg]"); await p3.waitForTimeout(800);
    const st = () => p3.evaluate(() => { const b = document.getElementById("cl-q1b").getBoundingClientRect(), q2 = document.getElementById("cl-q2b"), nav = document.getElementById("cl-nav").getBoundingClientRect(), sel = document.querySelector(".cl-psel");
      const el = document.querySelector("#cl-q1b *"); return { w: Math.round(b.width), top: Math.round(b.top), bottom: Math.round(b.bottom), nav: Math.round(nav.top), q2: q2.getClientRects().length, sel: sel && sel.textContent, title: document.getElementById("cl-title").textContent,
        id: CL.hosts[1].plug && CL.hosts[1].plug.id, h2: !!CL.hosts[2].plug, raw: document.getElementById("cl-q1b").classList.contains("cl-raw"), fs: el ? parseFloat(getComputedStyle(el).fontSize) * el.getBoundingClientRect().width / (el.offsetWidth || 1) : 0 }; });
    let r = await st();
    ok("ein Plugin über die ganze Breite, zweiter Quadrant weg", r.w >= 398 && r.w <= 401 && r.q2 === 0 && !r.h2 && r.id === "900", JSON.stringify(r));
    ok("Inhalt reicht bis zur unteren Leiste", Math.abs(r.bottom - r.nav) <= 3 && r.bottom - r.top > 500, JSON.stringify(r));
    ok("Auswahlzeile und Titel nennen das Plugin", r.sel === r.title && r.sel.length > 0, JSON.stringify(r));
    ok("Inhalt in normaler Schriftgröße (nicht verkleinert), bewegliche Darstellung", r.fs >= 12 && !r.raw, JSON.stringify(r));
    if (process.env.QC_SHOT) await p3.screenshot({ path: process.env.QC_SHOT + "1.png" });
    await p3.click('button[data-pnav="1"]'); await p3.waitForTimeout(800); r = await st();
    ok("› blättert zum nächsten Plugin (Diagramm)", r.id === "905" && r.sel === r.title, JSON.stringify(r));
    ok("Darstellung ohne CSS-zoom (ältere WebViews rechnen darunter anders)", await p3.evaluate(() => { const c = getComputedStyle(document.getElementById("cl-q1b")); return (c.zoom === "1" || c.zoom === "normal" || c.zoom === undefined) && c.transform !== "none"; }));
    { const bx = await p3.locator("#cl-q1b svg[data-chart]").first().boundingBox(), hov = async f => { await p3.mouse.move(bx.x + 44 + (bx.width - 54) * f, bx.y + bx.height / 2); await p3.waitForTimeout(150); return p3.evaluate(() => CL.hosts[1].plug.data.hover); };
      const a = await hov(0.25), c = await hov(0.75), n = await p3.evaluate(() => CHART_RANGES.find(r => r.k === CL.hosts[1].plug.data.cur).count);
      ok("Fadenkreuz im Diagramm trifft die Stelle unter dem Zeiger (¼ und ¾ der Breite)", Math.abs(a - n * 0.25) <= 1 && Math.abs(c - n * 0.75) <= 1, JSON.stringify({ a, c, n, bx })); }
    if (process.env.QC_SHOT) await p3.screenshot({ path: process.env.QC_SHOT + "2.png" });
    await p3.click('button[data-pnav="1"]'); await p3.waitForTimeout(800); r = await st();
    ok("› blättert weiter in die Plugins des zweiten Quadranten (Kamera), dann Ende", r.id === "901" && await p3.isDisabled('button[data-pnav="1"]'), JSON.stringify(r));
    // v0.9.81: waagerecht wischen blättert durch die Plugins, senkrecht nicht
    const sw = (dx, dy) => p3.evaluate(([dx, dy]) => { const el = document.querySelector("#cl-q1c .cl-psel"), b = el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
      const T = (x, y) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y }), ev = (t, ts, ch) => el.dispatchEvent(new TouchEvent(t, { bubbles: true, cancelable: true, touches: ts, changedTouches: ch || ts }));
      ev("touchstart", [T(x, y)]); ev("touchmove", [T(x + dx / 2, y + dy / 2)]); ev("touchmove", [T(x + dx, y + dy)]); ev("touchend", [], [T(x + dx, y + dy)]); }, [dx, dy]);
    await sw(150, 10); await p3.waitForTimeout(600); const s1 = (await st()).id;
    await sw(10, 150); await p3.waitForTimeout(300); const s2 = (await st()).id;
    await sw(-150, 10); await p3.waitForTimeout(600); const s3 = (await st()).id;
    await sw(-150, 10); await p3.waitForTimeout(300); const s4 = (await st()).id;
    ok("Handy, Plugin-Seite: Wisch nach rechts = voriges Plugin, nach links = nächstes, senkrecht und am Ende nichts (v0.9.81)", s1 !== "901" && s2 === s1 && s3 === "901" && s4 === "901", JSON.stringify([s1, s2, s3, s4]));
    if (process.env.QC_SHOT) await p3.screenshot({ path: process.env.QC_SHOT + "3.png" });
    await p3.click('#cl-nav button[data-nav="m:0"]'); await p3.waitForTimeout(300);
    ok("zurück im Menü: Plugin beendet", await p3.evaluate(() => !CL.hosts[1].plug));
    // v0.9.85: Handy quer – das Plugin läuft rechts neben dem Menü, ohne die Seite zu wechseln
    await p3.setViewportSize({ width: 860, height: 410 }); await p3.waitForTimeout(900);
    const lq = () => p3.evaluate(() => { const l = document.getElementById("cl-left").getBoundingClientRect(), b = document.getElementById("cl-q1b").getBoundingClientRect(), nav = document.getElementById("cl-nav").getBoundingClientRect();
      return { land: document.getElementById("classic").classList.contains("cl-land"), page: CL.page, id: CL.hosts[1].plug && CL.hosts[1].plug.id, h2: !!CL.hosts[2].plug, cls: CL.hosts[1].classic, menu: document.querySelectorAll("#cl-left .cl-mt").length, lr: Math.round(l.right), bl: Math.round(b.left), br: Math.round(b.right), bb: Math.round(b.bottom), nt: Math.round(nav.top),
        sel: document.querySelector("#cl-q1c .cl-psel").textContent, title: document.getElementById("cl-title").textContent }; });
    let lr = await lq();
    ok("Handy quer: links das Menü, rechts läuft ein Plugin in beweglicher Darstellung, Titel bleibt beim Menü", lr.land && lr.page === "left" && lr.menu > 0 && !!lr.id && !lr.h2 && lr.cls === false && lr.bl >= lr.lr - 2 && lr.br <= 861 && lr.bb <= lr.nt + 3 && lr.sel.length > 0 && lr.title !== lr.sel, JSON.stringify(lr));
    if (process.env.QC_SHOT) await p3.screenshot({ path: process.env.QC_SHOT + "/handy-quer.png" });
    const id0 = lr.id; await p3.click(`#cl-q1c [data-pnav="${id0 === "901" ? -1 : 1}"]`); await p3.waitForTimeout(800); lr = await lq();
    ok("quer: Pfeil blättert das Plugin, das Menü links bleibt stehen", lr.id && lr.id !== id0 && lr.menu > 0 && lr.page === "left", JSON.stringify(lr));
    const id1 = lr.id; await sw(id1 === "900" ? -150 : 150, 10); await p3.waitForTimeout(700); lr = await lq();
    ok("quer: waagerecht wischen blättert das Plugin auch von der Menü-Seite aus", lr.id && lr.id !== id1, JSON.stringify(lr));
    await p3.setViewportSize({ width: 1200, height: 900 }); await p3.waitForTimeout(900);
    ok("wieder breit: beide Quadranten laufen in der klassischen Darstellung", await p3.evaluate(() => !!CL.hosts[1].plug && !!CL.hosts[2].plug && CL.hosts[1].classic && CL.hosts[2].classic && document.getElementById("cl-q2b").getClientRects().length > 0));
    await p3.close();
  }
  console.log("Sichtbarkeit im Raum (visible_slot, v0.9.45)");
  {
    const pv = await start(b, "Demo", []);
    await pv.click('nav button:has-text("Bad")'); await pv.waitForTimeout(300);
    const has = async () => await pv.locator('#grid .card:has-text("Nur wenn an")').count();
    const h0 = await has(), n0 = await pv.locator("#grid .card").count();
    await pv.evaluate(() => WSI.onmessage({ data: "1|9420|1|0" })); await pv.waitForTimeout(400);
    const h1 = await has();
    await pv.evaluate(() => WSI.onmessage({ data: "1|9420|0|0" })); await pv.waitForTimeout(400);
    ok("Element mit Sichtbarkeits-KO: ohne Wert und bei 0 verborgen, bei 1 sichtbar; übrige Elemente bleiben", h0 === 0 && h1 === 1 && await has() === 0 && n0 === 3 && await pv.locator("#grid .card").count() === 3, [h0, h1, n0].join(" "));
    await sel(pv, "#uisel", "classic"); await pv.waitForTimeout(400);
    const rows = async () => await pv.locator('#cl-left .cl-row[data-ref]').count();
    const r0 = await rows();
    await pv.evaluate(() => WSI.onmessage({ data: "2|9420|1|0" })); await pv.waitForTimeout(500);
    const r1 = await rows(), tx = await pv.textContent("#cl-left");
    ok("Klassisch: Zeile erscheint mit dem Sichtbarkeits-KO (auch beim Anfangswert)", r1 === r0 + 1 && tx.includes("Nur wenn an"), r0 + " " + r1);
    await pv.close();
  }
  console.log("Eigenes Kamera-Plugin 99-2 (v0.9.43)");
  {
    const pk = await start(b, "Demo", []); await pk.route("https://10.9.9.9/**", r => r.abort());
    const c0 = camPics; await pk.evaluate(() => openPlugin("RTSP/ONVIF/MJPG", "909")); await pk.waitForTimeout(900);
    const tx = await pk.textContent("#pbody");
    ok("99-2: Standbild über den HS wird geladen, drei Kameras", camPics > c0 && await pk.locator("#pbody .camtile").count() === 3, tx);
    ok("99-2: Kacheln mit kurzem Hinweis (Anmeldung, nur RTSP)", tx.includes("Anmeldung nötig") && tx.includes("Nur RTSP"), tx);
    await pk.click('#pbody [data-pa="sel"][data-i="1"]'); await pk.waitForTimeout(300);
    const tx1 = await pk.textContent("#pbody");
    ok("99-2: Kachel antippen → ganzer Hinweis auf den Kamera-Proxy", tx1.includes("verlangt eine Anmeldung") && tx1.includes("14783") && tx1.includes("Windows-QuadClient"), tx1);
    await pk.click('#pbody [data-pa="all"]'); await pk.waitForTimeout(300);
    const hk = await pk.content();
    ok("99-2: Passwort und RTSP-Adresse nirgends auf der Seite", !hk.includes("GeheimesKameraPasswort") && !hk.includes("rtsp://"));
    await pk.click('#pbody [data-pa="sel"][data-i="0"]'); await pk.waitForTimeout(300);
    ok("99-2: Einzelansicht", await pk.locator('#pbody .carch img[data-cam="0"]').count() === 1);
    await pk.evaluate(() => WSI.onmessage({ data: "1|9410|1|0" })); await pk.waitForTimeout(300);
    ok("99-2: KO „show“ schaltet auf die Kamera um", (await pk.textContent("#pbody")).includes("Garten") && await pk.locator("#pbody .camtile").count() === 0, await pk.textContent("#pbody"));
    await sel(pk, "#uisel", "classic"); await pk.waitForTimeout(300);
    await pk.evaluate(() => { PLUGS["909"].quad = "1"; PLUGS["909"].vis = "1"; const l = clQuadList(1); CL.qsel[1] = l.findIndex(p => p.id === "909"); CL.hosts[1].plug = null; clRender(); }); await pk.waitForTimeout(700);
    ok("99-2: Klassisch im Quadranten statt „kann der Client noch nicht“", await pk.locator("#cl-q1b img[data-cam]").count() >= 1 && !(await pk.textContent("#cl-q1b")).includes("noch nicht"), await pk.textContent("#cl-q1b"));
    await pk.click('#cl-nav [data-sys]'); await pk.waitForTimeout(150);
    const st0 = await pk.textContent('#cl-sys [data-sysa="camproxy"]');
    await pk.click('#cpbtn'); await pk.waitForTimeout(200);
    const dlgOpen = await pk.evaluate(() => document.getElementById("cpdlg").open);
    await pk.fill("#cpurl", "https://hs.test/kamera/"); await pk.fill("#cpkey", "K1"); await pk.click('#cpform button[type="submit"], #cpform button:not([type])'); await pk.waitForTimeout(700);
    ok("Klassisch: System-Menü zeigt die Versionsnummer (v0.9.47)", await pk.evaluate(() => document.getElementById("cl-ver").textContent === "QC-Client v" + VERSION));
    ok("Klassisch: System → Kamera-Proxy öffnet die Einstellung, Zustand steht im Menü (v0.9.44)", st0 === "Kamera-Proxy: aus" && dlgOpen && await pk.textContent('#cl-sys [data-sysa="camproxy"]') === "Kamera-Proxy: eingerichtet", st0 + " " + dlgOpen);
    await pk.close();
  }
  console.log("Gira-Addins im iframe (v0.9.42, Mini-Addin der Tests)");
  {
    const pa = await start(b, "Demo", ["2|9401|3.4|0", "2|9402|71|0"]);
    const frame = () => pa.frames().find(f => f.url().includes("/opt/hsfsweb/widgets/"));
    await pa.evaluate(() => openPlugin("Wetter", "907")); await pa.waitForTimeout(500);
    ok("Schalter aus (Standard): eigenes Wetter-Plugin, kein Addin geladen", await pa.locator("#pbody iframe").count() === 0 && await pa.isVisible('#pbody input[data-pa="wxq"]') && addinGets.length === 0, String(addinGets));
    await sel(pa, "#addinsel", "1"); await pa.waitForTimeout(900);
    const fr = await pa.evaluate(() => { const f = document.querySelector("#pbody iframe"); return f && { src: f.src, sb: f.getAttribute("sandbox") }; });
    ok("Schalter ein: Addin der Klasse im iframe, Adresse mit Version und Sprache", !!fr && fr.src === "https://hs.test/opt/hsfsweb/widgets/demo.addin.wetter/index.html?cache=1.2.3&culture=de", JSON.stringify(fr));
    ok("iframe ohne allow-same-origin (Addin kommt nicht an Seite und Speicher)", !!fr && fr.sb === "allow-scripts", JSON.stringify(fr));
    const cfg = await frame().evaluate(() => CFG);
    ok("get-configuration: Einstellungen, KO-Werte, Auswahl mit Unterpunkt, Wiederholgruppe", !!cfg && cfg.datapoints.password === "DEMO" && cfg.datapoints.intervall === "60" && cfg.datapoints.aussen === 3.4
      && cfg.datapoints.quelle === "station" && cfg.datapoints["quelle.station.feuchte"] === 71 && cfg.datapoints.tag === 2 && cfg.datapoints["tag.0.name"] === "heute" && cfg.datapoints["tag.1.wind"] === "", JSON.stringify(cfg && cfg.datapoints));
    ok("get-configuration: Ansicht, Benutzerkennung ohne Namen, Darstellung, eigenes Stylesheet", cfg.view === "hs-app" && /^qc.+/.test(cfg.host.userId) && !cfg.host.userId.includes("Demo") && cfg.viewMode === "widget" && cfg.connection === 1 && /^(light|dark)$/.test(cfg.theme) && cfg.styleSheet.includes("--c0") && cfg.culture === "de", JSON.stringify(cfg).slice(0, 200));
    ok("Addin erfährt, dass die Verbindung steht", await frame().evaluate(() => GOT.some(g => g.type === "connection-status-changed" && g.data === 1)));
    await pa.evaluate(() => { WSI.onmessage({ data: "1|9401|5.5|0" }); WSI.onmessage({ data: "1|9403|12|0" }); WSI.onmessage({ data: "1|9999|1|0" }); }); await pa.waitForTimeout(200);
    const vc = await frame().evaluate(() => GOT.filter(g => g.type === "value-changed").map(g => g.data));
    ok("KO-Telegramm → value-changed mit Namen des Addins, altem und neuem Wert; fremde KOs nicht", vc.length === 2 && vc[0].id === "aussen" && vc[0].newValue === 5.5 && vc[0].oldValue === 3.4 && vc[1].id === "tag.1.wind" && vc[1].newValue === 12, JSON.stringify(vc));
    await sent(pa); await frame().evaluate(() => setDp("aussen", 7));
    ok("set-datapoint → Telegramm an das zugehörige KO", (await sent(pa)).includes("1|9401|7"));
    const sto = await frame().evaluate(async () => { const a = await ask("storage-set", { scope: "Device", key: "ort", value: "Musterdorf" });
      return [a, await ask("storage-get", { scope: "Device", key: "ort" }), await ask("storage-get", { scope: "Global", key: "x" }), await ask("storage-set", { scope: "Global", key: "x", value: "{}" }), await ask("get-icon", { name: "demo_icon" }), await ask("get-icon", { name: "../../quad/x" }), await ask("ping")]; });
    ok("Speicher „Device“ je Gerät und Instanz", sto[0] === true && sto[1] === "Musterdorf" && await pa.evaluate(() => store.get("addin.hs.test.907.ort") === "Musterdorf"), JSON.stringify(sto));
    ok("Speicher „Global“: lesen vom HS, schreiben (noch) abgelehnt", sto[2] === '{"ort":"Demostadt"}' && sto[3] === false, JSON.stringify(sto));
    ok("get-icon liefert das SVG, fremde Pfade nicht", sto[4].includes("<svg") && sto[5] === "", JSON.stringify(sto.slice(4)));
    await sel(pa, "#addinsel", "0"); await pa.waitForTimeout(500);
    ok("Schalter wieder aus: eigenes Plugin zurück", await pa.locator("#pbody iframe").count() === 0 && await pa.isVisible('#pbody input[data-pa="wxq"]'));
    addinMode = "ohne"; await sel(pa, "#addinsel", "1"); await pa.waitForTimeout(600);
    ok("Instanz ohne Addin-Einstellungen: eigenes Plugin", await pa.locator("#pbody iframe").count() === 0 && await pa.isVisible('#pbody input[data-pa="wxq"]'));
    addinMode = "stumm"; await sel(pa, "#addinsel", "0"); await sel(pa, "#addinsel", "1"); await pa.waitForTimeout(600);
    const before = await pa.locator("#pbody iframe").count(); await pa.waitForTimeout(11000);
    ok("Addin antwortet nicht: nach 10 s eigenes Plugin", before === 1 && await pa.locator("#pbody iframe").count() === 0 && await pa.isVisible('#pbody input[data-pa="wxq"]'), String(before));
    addinMode = "ok"; await sel(pa, "#addinsel", "0"); await sel(pa, "#uisel", "classic"); await pa.waitForTimeout(400);
    await pa.evaluate(() => { PLUGS["907"].quad = "1"; clRender(); }); await sel(pa, "#addinsel", "1").catch(() => pa.evaluate(() => addinSwitch(true)));
    await pa.evaluate(() => { const l = clQuadList(1); CL.qsel[1] = l.findIndex(p => p.id === "907"); CL.hosts[1].plug = null; clRender(); }); await pa.waitForTimeout(900);
    const qf = await pa.$("#cl-q1b iframe"), cv = qf ? await (await qf.contentFrame()).evaluate(() => CFG && CFG.view) : null;
    ok("Klassisch: Addin im Quadranten mit Ansicht hs-c19-quad", cv === "hs-c19-quad" && await pa.locator("#cl-q1b iframe.addin-ifr").count() === 1, String(cv));
    await pa.close();
  }
  console.log("Anmeldung gescheitert: Meldung und Diagnose (v0.9.39)");
  for (const [fall, up] of [["abgelehnt", true], ["nicht erreichbar", false]]) {
    const p2 = await b.newPage();
    await p2.route("https://hs.test/**", r => { const u = r.request().url();
      if (u.includes("qc.html")) return r.fulfill({ status: 200, contentType: "text/html", body: T("../qc.html") });
      return up ? r.fulfill({ status: 200, body: "ok" }) : r.abort(); });
    await p2.addInitScript(() => { window.WebSocket = class { constructor() { this.readyState = 3; setTimeout(() => this.onclose && this.onclose({ code: 1006, reason: "", wasClean: false }), 30); } send() {} close() {} }; });
    await p2.goto("https://hs.test/opt/hs-client/qc.html");
    await p2.fill("#lhost", "hs.test"); await p2.fill("#luser", "GeheimerBenutzer"); await p2.fill("#lpass", "GeheimesPasswort"); await p2.check("#lremember"); await p2.click("button[type=submit]");
    await p2.waitForTimeout(700);
    const m = await p2.textContent("#lmsg"), d = await p2.textContent("#ldiag");
    ok("Fall „" + fall + "“: passende Meldung", up ? m.includes("hat die Anmeldung aber abgelehnt") : m.includes("nicht erreichbar"), m);
    ok("Fall „" + fall + "“: Diagnose mit Version, Code und HTTPS-Ergebnis", await p2.isVisible("#ldiagbox") && d.includes("QC-Client 0.9.") && d.includes("Code 1006") && d.includes(up ? "HTTPS-Abruf: erreichbar" : "HTTPS-Abruf: NICHT erreichbar"), d);
    ok("Fall „" + fall + "“: Diagnose ohne Adresse, Benutzer und Passwort", !d.includes("hs.test") && !d.includes("GeheimerBenutzer") && !d.includes("GeheimesPasswort"), d);
    ok("Fall „" + fall + "“: gemerktes Passwort verworfen (kein Selbst-Anmelden beim Neuladen)", await p2.evaluate(() => !JSON.stringify(localStorage).includes("GeheimesPasswort")));
    await p2.close();
  }
  console.log("Rechte");
  console.log("Plugin Ressourcen 50-1 (v0.9.49, erfundene Einstellungen)");
  { const pr = await start(b, "Demo", ["2|9501|1500.0|0", "2|9502|-300.0|0", "2|9503|200.0|0", "2|9504|64.0|0"]); const errs = []; pr.on("pageerror", e => errs.push(e.message));
    await pr.evaluate(() => openPlugin("Ressourcen", "950")); await pr.waitForTimeout(900);
    const tx = (await pr.textContent("#pbody")).replace(/\s+/g, " ");
    ok("Bilanz: Erzeugung, Einspeisung bei negativem Netzwert (Betrag), Speicher", tx.includes("Erzeugung1500 W") && tx.includes("Netz-Einspeisung300 W") && tx.includes("Speicher-Bezug200 W"), tx.slice(0, 300));
    ok("Instrument mit Wert und Grenzen, Wertanzeige mit Beschriftung", (await pr.locator("#pbody svg.rgauge").count()) === 1 && tx.includes("64%0100") && tx.includes("PV1500 W"), tx.slice(0, 300));
    ok("unbekannte Art wird übersprungen und im Protokoll genannt", await pr.evaluate(() => document.getElementById("log").textContent.includes("unbekannte Art „Unbekannt“")));
    await pr.evaluate(() => WSI.onmessage({ data: "1|9502|450.0|0" })); await pr.waitForTimeout(300);
    ok("KO-Telegramm: Netz wechselt auf Bezug", (await pr.textContent("#pbody")).replace(/\s+/g, " ").includes("Netz-Bezug450 W"));
    { const tz = async () => (await pr.textContent("#pbody")).replace(/\s+/g, " "), t0 = await tz();                // v0.9.56: Zufallswerte, nur Anzeige
      const nSent = await pr.evaluate(() => { window.__zs = 0; const o = WSI.send; WSI.send = function (m) { if (!/^80/.test(m)) window.__zs++; return o && o.apply(this, arguments); }; return 0; });
      await sel(pr, "#reszsel", "1"); await pr.waitForTimeout(300); const t1 = await tz();
      ok("Zufallswerte: eingeschaltet, gekennzeichnet, Anzeige ändert sich", t1.includes("Zufallswerte (Test)") && t1.replace(/Zufallswerte[^E]*/, "") !== t0, t1.slice(0, 200));
      await pr.evaluate(() => resDemoTick()); await pr.waitForTimeout(100); const t2 = await tz();
      ok("Zufallswerte: nächster Wechsel bringt neue Werte, Takt 5 s", t2 !== t1 && await pr.evaluate(() => RES_DEMO_MS === 5000 && RES_DEMO !== null), t2.slice(0, 200));
      ok("Zufallswerte: echte Werte unberührt, nichts gesendet", await pr.evaluate(() => V.get("9501") === "1500.0" && V.get("9502") === "450.0" && window.__zs === 0) && nSent === 0);
      await sel(pr, "#reszsel", "0"); await pr.waitForTimeout(300); const t3 = await tz();
      ok("Zufallswerte aus: wieder die echten Werte, Kennzeichnung weg", t3 === t0 && !t3.includes("Zufallswerte"), t3.slice(0, 200)); }
    await pr.evaluate(() => { PLUGS["950"].quad = "1"; PLUGS["950"].vis = "1"; }); await sel(pr, "#uisel", "classic"); await pr.waitForTimeout(600);
    await pr.evaluate(() => clPlugin("950")); await pr.waitForTimeout(900);
    ok("Klassisch: Kacheln im Quadranten", (await pr.textContent("#cl-q1b")).includes("Netz-Bezug") && (await pr.locator("#cl-q1b svg.rgauge").count()) === 1, await pr.textContent("#cl-q1b"));
    ok("Klassisch (v0.9.52): Werteliste der Bilanz beginnt unter dem Titel", await pr.evaluate(() => { const t = document.querySelector("#cl-q1b .res-tile:has(.list)"); return t.querySelector(".list .row").getBoundingClientRect().top >= t.querySelector(".cap").getBoundingClientRect().bottom - 1; }));
    await pr.evaluate(() => document.querySelector('#cl-sys [data-sysa="resdemo"]').click()); await pr.waitForTimeout(300);
    ok("Klassisch (v0.9.56): Zufallswerte über das System-Menü, Kennzeichnung in der Blätterleiste", (await pr.locator("#cl-q1b .cl-pgb .res-demo").count()) === 1 && (await pr.textContent('#cl-sys [data-sysa="resdemo"]')) === "Zufallswerte: ein" && !(await pr.textContent("#cl-q1b")).includes("Netz-Bezug450 W"), await pr.textContent("#cl-q1b"));
    await pr.evaluate(() => resDemo(false)); await pr.waitForTimeout(200);
    await pr.evaluate(() => { const d = HOSTS.find(h => h.plug && h.plug.cls === "50-1" && h.plug.data).plug.data; window.__k0 = d.tiles[0].kos.slice(); d.tiles[0].kos = ["9501", "9501", "9501", ""]; resDemo(true); }); await pr.waitForTimeout(200);
    ok("v0.9.57: Zeilen am selben KO bekommen eigene Zufallswerte", await pr.evaluate(() => { const r = [...document.querySelectorAll("#cl-q1b .res-tile")][0].querySelectorAll(".row b"); return r.length === 3 && new Set([...r].map(x => x.textContent)).size >= 2; }), await pr.textContent("#cl-q1b"));
    await pr.evaluate(() => { resDemo(false); const d = HOSTS.find(h => h.plug && h.plug.cls === "50-1" && h.plug.data).plug.data; window.__k1 = d.tiles[0].kos.join(); d.tiles[0].kos = window.__k0; resDemo(false); }); await pr.waitForTimeout(200);
    ok("v0.9.57: nach dem Ausschalten hängen die Zeilen wieder an ihren KOs", await pr.evaluate(() => window.__k1 === "9501,9501,9501," && HOSTS.every(h => !h.plug || !h.plug.data || !h.plug.data.tiles || h.plug.data.tiles.every(t => !t.zk))));
    ok("Klassisch: nach dem Ausschalten wieder echte Werte", (await pr.textContent("#cl-q1b")).replace(/\s+/g, " ").includes("Netz-Bezug450 W") && (await pr.locator("#cl-q1b .res-demo").count()) === 0);
    ok("keine Seitenfehler", errs.length === 0, JSON.stringify(errs)); await pr.close(); }

  console.log("Plugin Energiefluss 180-1 (v0.9.58, erfundene Einstellungen)");
  { const pe = await start(b, "Demo", ["2|9801|4200.0|0", "2|9802|800.0|0", "2|9803|1900.0|0", "2|9804|1500.0|0", "2|9805|71.0|0", "2|9806|12.3|0", "2|9807|68.0|0", "2|9808|81.0|0", "2|9809|16.2|0", "2|9810|3.1|0", "2|9811|17.5|0", "2|9812|1.0|0"]);
    const errs = []; pe.on("pageerror", e => errs.push(e.message));
    await pe.evaluate(() => openPlugin("Energiefluss", "953")); await pe.waitForTimeout(900);
    const nt = async k => (await pe.textContent(`#pbody [data-ef="${k}"]`)).replace(/\s+/g, " "), on = async k => pe.locator(`#pbody .ef-l.on[data-ef="${k}"]`).count();
    ok("vier Kreise: Titel, Wert, Einheit, Zusatzzeile (v0.9.59 wie im QuadClient)", (await nt("pv")).includes("PV-ANLAGE4200W17.5 kWh") && (await nt("haus")).includes("HAUS1900W12.3 kWh") && (await nt("bat")).includes("SPEICHER800W lädt71 %") && (await nt("netz")).includes("NETZ1500WEinspeisung"), [await nt("pv"), await nt("haus"), await nt("bat"), await nt("netz")].join(" | "));
    ok("Fußzeile: Eigenver., Autarkie, Einspeisung, Netzbezug, Live", (await nt("evpct")).includes("EIGENVER.68%") && (await nt("autpct")).includes("81%") && (await nt("einsp")).includes("16.2kWh") && (await nt("bezug")).includes("3.1kWh") && (await pe.textContent("#pbody svg.ef")).includes("Live"), await nt("einsp"));
    ok("Einspeisung und Laden: Linien PV–Haus, PV–Netz, Speicher–Haus (rückwärts); Netz–Haus fehlt", await on("pvHaus") === 1 && await on("pvNetz") === 1 && await pe.locator('#pbody .ef-l.rev[data-ef="batHaus"]').count() === 1 && await on("netzHaus") === 0 && await pe.locator("#pbody .ef-l").count() === 3);
    await pe.evaluate(() => { WSI.onmessage({ data: "1|9804|-650.0|0" }); WSI.onmessage({ data: "1|9812|2.0|0" }); }); await pe.waitForTimeout(300);
    ok("Netz negativ = Bezug (Betrag), Speicher entlädt: Linien Netz→Haus und Speicher→Haus", (await nt("netz")).includes("650WBezug") && (await nt("bat")).includes("W entlädt") && await on("netzHaus") === 1 && await on("batHaus") === 1 && await pe.locator("#pbody .ef-l.rev").count() === 0 && await on("pvNetz") === 0, await nt("netz"));
    await pe.evaluate(() => WSI.onmessage({ data: "1|9812|3.0|0" })); await pe.waitForTimeout(300);
    ok("Speicher-Status 3 = Ruhe: nur „W“, keine Speicher-Linie", (await nt("bat")).includes("800W71 %") && await on("batHaus") === 0 && await pe.locator("#pbody .ef-l").count() === 2, await nt("bat"));
    await pe.evaluate(() => { WSI.onmessage({ data: "1|9812|1.0|0" }); }); await pe.emulateMedia({ reducedMotion: "reduce" }); await pe.waitForTimeout(300);
    ok("v0.9.60: Linien laufen auch bei „Animationen reduzieren“, beim Laden rückwärts", await pe.evaluate(() => { const a = getComputedStyle(document.querySelector('#pbody .ef-l[data-ef="pvHaus"]')), r = getComputedStyle(document.querySelector('#pbody .ef-l[data-ef="batHaus"]'));
      return a.animationName === "efrun" && a.animationDirection === "normal" && r.animationName === "efrun" && r.animationDirection === "reverse"; }));
    await pe.emulateMedia({ reducedMotion: null }); await pe.evaluate(() => { WSI.onmessage({ data: "1|9812|3.0|0" }); }); await pe.waitForTimeout(200);
    ok("Einstellungen auch als Unterelemente lesbar, ohne KO „Warte auf Daten“", await pe.evaluate(() => { const T = PLUGIN_TYPES["180-1"], P = s => new DOMParser().parseFromString(s, "text/xml");
      const a = T.read(P('<project><settings><pv>77</pv><netz ko="78"/></settings></project>')), e = T.read(P("<project/>"));
      return a.ko.pv === "77" && a.ko.netz === "78" && a.ko.haus === "" && T.html(e).includes("Warte auf Daten") && T.tags(e).filter(Boolean).length === 0; }));
    await pe.evaluate(() => { PLUGS["953"].quad = "1"; PLUGS["953"].vis = "1"; }); await sel(pe, "#uisel", "classic"); await pe.waitForTimeout(600);
    await pe.evaluate(() => clPlugin("953")); await pe.waitForTimeout(900);
    ok("Klassisch: Zeichnung füllt den Quadranten, ohne überzustehen", await pe.evaluate(() => { const q = document.querySelector("#cl-q1b"), s = q.querySelector("svg.ef"); if (!s) return false; const a = q.getBoundingClientRect(), r = s.getBoundingClientRect(); return r.height > 200 && r.bottom <= a.bottom + 1 && r.right <= a.right + 1 && r.left >= a.left - 1; }));
    ok("keine Seitenfehler", errs.length === 0, JSON.stringify(errs)); await pe.close(); }

  console.log("Energiefluss mit Verbrauchern 99-3 und Zufallswerte (v0.9.61, erfundene Einstellungen)");
  { const pv = await start(b, "Demo", ["2|9821|5000.0|0", "2|9822|600.0|0", "2|9823|9000.0|0", "2|9824|-4600.0|0", "2|9825|55.0|0", "2|9826|2.0|0", "2|9841|7400.0|0", "2|9842|0.0|0", "2|9843|900.0|0", "2|9844|-40.0|0", "2|9851|3000.0|0", "2|9852|1500.0|0", "2|9853|600.0|0",
      "2|9801|4200.0|0", "2|9803|1900.0|0", "2|9804|1500.0|0", "2|9812|1.0|0"]);
    const errs = []; pv.on("pageerror", e => errs.push(e.message));
    await pv.evaluate(() => openPlugin("Energiefluss Verbraucher", "954")); await pv.waitForTimeout(900); await sent(pv);
    const nt = async k => (await pv.textContent(`#pbody [data-ef="${k}"]`)).replace(/\s+/g, " "), cls = k => pv.getAttribute(`#pbody [data-ef="${k}"]`, "class");
    ok("Grundwerte aus <ko id tag>: PV, Haus, Netz-Bezug, Speicher entlädt", (await nt("pv")).includes("PV-ANLAGE5000W") && (await nt("haus")).includes("HAUS9000W") && (await nt("netz")).includes("4600WBezug") && (await nt("bat")).includes("600W entlädt55 %"), await nt("bat"));
    ok("vier Verbraucher, der ohne KO fehlt", await pv.locator("#pbody .ef-vb").count() === 4 && await pv.locator('#pbody [data-ef="vb:wb2"]').count() === 0);
    ok("Verbraucher: Name, Leistung, Vorgabe-Name ohne Angabe", (await nt("vb:wb1")).includes("Wallbox Garage") && (await nt("vb:wb1")).includes("7400 W") && (await nt("vb:wm")).includes("Waschmaschine") && (await nt("vb:wm")).includes("0 W"), await nt("vb:wb1") + "|" + await nt("vb:wm"));
    ok("Anschlusspunkt: Haus als Vorgabe, PV und Speicher wählbar; unbekanntes Symbol fällt auf die Vorgabe", await pv.evaluate(() => { const a = k => document.querySelector(`#pbody [data-ef="vb:${k}"]`).dataset.an, d = HOSTS.find(h => h.plug && h.plug.cls === "99-3").plug.data;
      const l = k => document.querySelector(`#pbody [data-ef="vbl:${k}"]`).getAttribute("d");
      return a("wb1") === "haus" && a("wm") === "haus" && a("s1") === "pv" && a("s2") === "bat" && l("wb1").startsWith("M253 197L") && l("s1").startsWith("M253 44L") && l("s2").startsWith("M95 120L") && d.vb.find(q => q.id === "s2").icon === "steckdose" && d.vb.find(q => q.id === "wm").icon === "wasch"; }));
    ok("Linien: mit Leistung fließend, ohne Leistung dünner Strich, negativ rückwärts", (await cls("vbl:wb1")) === "ef-l on" && (await cls("vbl:wm")) === "ef-l0" && (await cls("vbl:s2")) === "ef-l on rev", await cls("vbl:s2"));
    await pv.evaluate(() => { WSI.onmessage({ data: "1|9842|12800.0|0" }); WSI.onmessage({ data: "1|9841|0.0|0" }); }); await pv.waitForTimeout(300);
    ok("KO-Telegramm: Verbraucher wechselt, ab 10 kW in kW", (await nt("vb:wm")).includes("12.8 kW") && (await cls("vbl:wm")) === "ef-l on" && (await cls("vbl:wb1")) === "ef-l0", await nt("vb:wm"));
    ok("Plätze: bis zehn am Haus eine Reihe mit Namen, darüber zwei Reihen ohne; höchstens 17", await pv.evaluate(() => { const mk = (n, an) => Array.from({ length: n }, (_, i) => ({ id: an + i, name: "V", icon: "sonst", an, ko: "" }));
      const a = efPlace(mk(10, "haus")), c = efPlace(mk(13, "haus").concat(mk(2, "pv"), mk(1, "bat"), mk(1, "netz"))), uniq = l => new Set(l.map(p => p.s.x + "," + p.s.y)).size === l.length;
      const T = PLUGIN_TYPES["99-3"], x = new DOMParser().parseFromString("<project>" + Array.from({ length: 20 }, (_, i) => `<vb id="s${i}" tag="${7000 + i}"/>`).join("") + "</project>", "text/xml");
      return a.length === 10 && uniq(a) && a.every(p => p.s.nm && p.s.y === 199) && c.length === 17 && uniq(c) && c.filter(p => p.q.an === "haus").every(p => !p.s.nm && p.s.y > 150) && c.filter(p => p.q.an !== "haus").every(p => p.s.y === 24) && T.read(x).vb.length === 17 && T.tags(T.read(x)).filter(Boolean).length === 17; }));
    // v0.9.63 Einzelwerte hinter einem Hauptkreis (<teil an name tag>)
    ok("Einzelwerte: PV und Speicher sind antippbar und zeigen die Anzahl, Haus und Netz nicht; der ohne KO zählt nicht", await pv.evaluate(() => { const g = k => document.querySelector(`#pbody [data-ef="${k}"]`), d = HOSTS.find(h => h.plug && h.plug.cls === "99-3").plug.data;
      return g("pv").dataset.pa === "eft" && g("pv").querySelector(".ef-tb").textContent === "2" && g("bat").querySelector(".ef-tb").textContent === "1" && !g("haus").dataset.pa && !g("netz").querySelector(".ef-tb") && d.teil.length === 3 && !document.querySelector("#pbody .ef-tp"); }));
    await sel(pv, "#efartsel", "tech");                                             // v0.9.64: das Feld gibt es in der Darstellung „Technisch“
    await pv.click('#pbody [data-ef="pv"]'); await pv.waitForTimeout(300);
    const tp = async () => (await pv.locator("#pbody .ef-tp").count()) ? (await pv.textContent("#pbody .ef-tp")).replace(/\s+/g, " ") : "";
    ok("Tipp auf PV: Einzelwerte mit Namen (Vorgabe „Wechselrichter 2“), Leistung und Summe", (await tp()).includes("PV-ANLAGE – EINZELWERTE") && (await tp()).includes("Wechselrichter Süd3000 W") && (await tp()).includes("Wechselrichter 21500 W") && (await tp()).includes("Summe4500 W") && !(await tp()).includes("ohne KO"), await tp());
    await pv.evaluate(() => WSI.onmessage({ data: "1|9852|2000.0|0" })); await pv.waitForTimeout(300);
    ok("KO-Telegramm ändert den Einzelwert, die Einblendung bleibt offen", (await tp()).includes("Wechselrichter 22000 W") && (await tp()).includes("Summe5000 W"), await tp());
    await pv.click("#pbody .ef-tp", { position: { x: 5, y: 5 } }); await pv.waitForTimeout(300);
    ok("Tipp auf die Einblendung schließt sie; nichts gesendet", (await tp()) === "" && (await sent(pv)).length === 0);
    ok("höchstens acht Einzelwerte je Kreis, unbekannter Kreis wird übersprungen", await pv.evaluate(() => { const T = PLUGIN_TYPES["99-3"], x = new DOMParser().parseFromString("<project>" + Array.from({ length: 10 }, (_, i) => `<teil an="pv" tag="${7100 + i}"/>`).join("") + '<teil an="dach" tag="7200"/><teil an="netz" tag="7201"/></project>', "text/xml"), r = T.read(x);
      return r.teil.filter(q => q.an === "pv").length === 8 && r.teil.length === 9 && r.teil[8].name === "Zähler 1" && T.tags(r).filter(Boolean).length === 9; }));
    const real = (await pv.textContent("#pbody")).replace(/\s+/g, " ");
    await sel(pv, "#reszsel", "1"); await pv.waitForTimeout(300); const z1 = (await pv.textContent("#pbody")).replace(/\s+/g, " ");
    ok("Zufallswerte: gekennzeichnet, eigene Verbraucher bleiben, Werte ändern sich", z1.includes("ZUFALLSWERTE") && await pv.locator("#pbody .ef-vb").count() === 4 && z1.includes("Wallbox Garage") && z1.replace("ZUFALLSWERTE", "") !== real, z1.slice(0, 200));
    await pv.evaluate(() => { openPlugin("Energiefluss", "953"); }); await pv.waitForTimeout(900); await pv.evaluate(() => efDemoTick()); await pv.waitForTimeout(200);
    const z2 = (await pv.textContent("#pbody")).replace(/\s+/g, " ");
    ok("Zufallswerte im Plugin 180-1: neun Beispiel-Verbraucher an Haus, PV und Speicher", z2.includes("ZUFALLSWERTE") && await pv.locator("#pbody .ef-vb").count() === 9 && await pv.locator('#pbody .ef-vb[data-an="pv"]').count() === 1 && await pv.locator('#pbody .ef-vb[data-an="bat"]').count() === 1 && z2.includes("Wärmepumpe"), z2.slice(0, 200));
    ok("Zufallswerte: Haus mindestens so groß wie seine Verbraucher, Netz = Bilanz", await pv.evaluate(() => HOSTS.filter(h => h.plug && h.plug.data && h.plug.data.fake).every(h => { const f = h.plug.data.fake, s = f.vb.filter(q => q.an === "haus").reduce((a, q) => a + q.val, 0);
      return f.haus >= s && Math.abs(f.netz - (f.pv - f.haus - (f.batstate === 1 ? f.bat : -f.bat))) <= 1; })));
    await pv.click('#pbody [data-ef="pv"]'); await pv.waitForTimeout(300); const z4 = (await pv.textContent("#pbody .ef-tp")).replace(/\s+/g, " ");
    ok("Zufallswerte im Plugin 180-1: drei Beispiel-Wechselrichter hinter PV, zusammen die PV-Leistung", z4.includes("Wechselrichter Süd") && z4.includes("Wechselrichter West") && await pv.evaluate(() => { const f = HOSTS.find(h => h.plug && h.plug.cls === "180-1").plug.data.fake, t = f.teil.filter(q => q.an === "pv");
      return t.length === 3 && Math.abs(t.reduce((a, q) => a + q.val, 0) - f.pv) <= 3; }), z4);
    await sel(pv, "#reszsel", "0"); await pv.waitForTimeout(300); const z3 = (await pv.textContent("#pbody")).replace(/\s+/g, " ");
    ok("Zufallswerte aus: echte Werte, keine Beispiel-Verbraucher, nichts gesendet", !z3.includes("ZUFALLSWERTE") && !z3.includes("EINZELWERTE") && z3.includes("PV-ANLAGE4200W") && await pv.locator("#pbody .ef-vb").count() === 0 && (await sent(pv)).length === 0 && await pv.evaluate(() => V.get("9801") === "4200.0"), z3.slice(0, 200));
    // v0.9.64 Darstellung „Verspielt“: Kreis teilt sich in Kugeln, Sammelkugeln am Haus
    await sel(pv, "#efartsel", "spiel"); await pv.evaluate(() => openPlugin("Energiefluss Verbraucher", "954")); await pv.waitForTimeout(900);
    const ld = k => pv.getAttribute(`#pbody [data-ef="${k}"]`, "d");
    ok("Verspielt ist gespeichert; zugeklappt wie bisher: Kreis mit Anzahl, Heizstab auf dem inneren Platz", await pv.evaluate(() => store.get("efart", "") === "spiel" && EF_ART === "spiel") && (await ld("vbl:s1")).endsWith("L312 24") && await pv.locator("#pbody .ef-tk").count() === 0);
    await pv.click('#pbody [data-ef="pv"]'); await pv.waitForTimeout(600);
    ok("Verspielt: Tipp auf PV teilt den Kreis in zwei Kugeln mit Wert und Name, kein Feld", await pv.locator("#pbody .ef-tk").count() === 2 && await pv.locator("#pbody .ef-tp").count() === 0 && await pv.locator('#pbody [data-ef="pv"]').count() === 0
      && (await nt("teil:pv:0")).includes("3000W") && (await nt("teil:pv:0")).includes("Wechselrichter Süd") && (await nt("teil:pv:1")).includes("2000W"), await nt("teil:pv:0"));
    ok("jede Teilkugel mit Leistung hat ihre eigene Linie zum Haus; der Heizstab weicht nach außen aus", await pv.locator('#pbody path[data-ef^="pvHaus"]').count() === 2 && (await ld("pvHaus")).startsWith("M22") && (await ld("vbl:s1")).endsWith("L352 24"), await ld("pvHaus") + " | " + await ld("vbl:s1"));
    await pv.evaluate(() => WSI.onmessage({ data: "1|9852|0.0|0" })); await pv.waitForTimeout(300);
    ok("KO-Telegramm: Teilkugel ohne Leistung verliert ihre Linie, bleibt aber stehen", await pv.locator('#pbody path[data-ef^="pvHaus"]').count() === 1 && (await nt("teil:pv:1")).includes("0W") && await pv.locator("#pbody .ef-tk").count() === 2);
    await pv.click('#pbody [data-ef="teil:pv:1"]'); await pv.waitForTimeout(400);
    ok("Tipp auf eine Teilkugel fügt den Kreis wieder zusammen", await pv.locator("#pbody .ef-tk").count() === 0 && (await nt("pv")).includes("PV-ANLAGE5000W") && (await ld("vbl:s1")).endsWith("L312 24") && (await ld("pvHaus")) === "M253 84L253 157");
    ok("eine Wallbox und ein Verbraucher am Haus: keine Sammelkugel", await pv.locator('#pbody [data-ef^="vb:g:"]').count() === 0 && await pv.locator("#pbody .ef-vb").count() === 4);
    await sel(pv, "#reszsel", "1"); await pv.evaluate(() => { openPlugin("Energiefluss", "953"); }); await pv.waitForTimeout(900); await pv.evaluate(() => efDemoTick()); await pv.waitForTimeout(200);
    ok("Sammelkugeln: zwei Wallboxen und fünf Verbraucher je als eine Kugel mit Anzahl und Summe", await pv.locator("#pbody .ef-vb").count() === 4 && (await nt("vb:g:wb")).includes("Wallboxen") && await pv.evaluate(() => { const f = HOSTS.find(h => h.plug && h.plug.cls === "180-1").plug.data.fake, g = k => document.querySelector(`#pbody [data-ef="vb:g:${k}"]`);
      const sum = f.vb.filter(q => q.an === "haus" && efIsWb(q)).reduce((a, q) => a + q.val, 0);
      return g("wb").querySelector(".ef-tb").textContent === "2" && g("vb").querySelector(".ef-tb").textContent === "5" && g("wb").querySelector(".ef-vv").textContent === efW(sum) && +g("wb").querySelector("circle").getAttribute("cx") > 253 && +g("vb").querySelector("circle").getAttribute("cx") < 253; }), await nt("vb:g:wb"));
    await pv.click('#pbody [data-ef="vb:g:vb"]'); await pv.waitForTimeout(600);
    ok("Tipp auf „Verbraucher“ teilt die Kugel in die fünf einzelnen, alle links; die Wallboxen bleiben zusammen", await pv.locator("#pbody .ef-vb").count() === 8 && await pv.locator('#pbody [data-ef="vb:g:vb"]').count() === 0 && await pv.locator('#pbody [data-ef="vb:g:wb"]').count() === 1
      && await pv.evaluate(() => ["wm", "sm", "tr", "s1", "s2"].every(k => +document.querySelector(`#pbody [data-ef="vb:${k}"] circle`).getAttribute("cx") < 253)));
    await pv.click('#pbody [data-ef="vb:sm"]'); await pv.waitForTimeout(400);
    ok("Tipp auf einen der einzelnen fügt sie wieder zusammen", await pv.locator("#pbody .ef-vb").count() === 4 && await pv.locator('#pbody [data-ef="vb:g:vb"]').count() === 1);
    await pv.click('#pbody [data-ef="vb:g:wb"]'); await pv.waitForTimeout(300); await sel(pv, "#efartsel", "tech"); await pv.waitForTimeout(300);
    ok("Umschalten auf „Technisch“: alle neun einzeln, nichts aufgeklappt, gespeichert", await pv.locator("#pbody .ef-vb").count() === 9 && await pv.locator('#pbody [data-ef^="vb:g:"]').count() === 0 && await pv.evaluate(() => store.get("efart", "") === "tech" && HOSTS.every(h => !h.plug || !h.plug.data || !h.plug.data.open)));
    await sel(pv, "#efartsel", "spiel"); await sel(pv, "#reszsel", "0"); await pv.waitForTimeout(300);
    ok("Verspielt: nichts gesendet", (await sent(pv)).length === 0);
    ok("keine Seitenfehler", errs.length === 0, JSON.stringify(errs)); await pv.close(); }

  console.log("Klassisch am Handy größer (v0.9.62)");
  { const ph = await start(b, "Demo", ["2|111|1.0|0", "2|116|42.0|0"]); const errs = []; ph.on("pageerror", e => errs.push(e.message));
    await sel(ph, "#uisel", "classic"); await ph.waitForTimeout(500); await ph.setViewportSize({ width: 400, height: 860 }); await ph.waitForTimeout(500);
    const m = await ph.evaluate(() => { const t = [...document.querySelectorAll("#cl-left .cl-mt")].map(e => e.getBoundingClientRect()); return { s: CL.s, n: t.length, w: Math.round(t[0].width), cols: new Set(t.map(r => Math.round(r.left))).size, max: Math.max(...t.map(r => r.right)), zoom: getComputedStyle(document.querySelector("#cl-left .cl-mt")).zoom }; });
    ok("Bühne 453 breit: Maßstab rund 0,88 statt 0,59; Menü zwei Spalten ohne CSS-zoom, nichts steht über", Math.abs(m.s - 400 / 453) < 0.01 && m.cols === 2 && m.max <= 401 && m.w > 180 && (m.zoom === "1" || m.zoom === "normal" || m.zoom === undefined), JSON.stringify(m));
    await ph.click('#cl-left .cl-mt:has-text("Wohnen")'); await ph.waitForTimeout(400);
    const r = await ph.evaluate(() => { const row = [...document.querySelectorAll("#cl-left .cl-row[data-ref]")].find(e => e.querySelector(".cl-name") && e.querySelector(".cl-name").textContent === "Deckenlicht"), nm = row.querySelector(".cl-name"), rb = row.getBoundingClientRect(), nb = nm.getBoundingClientRect();
      const ps = [...row.querySelectorAll(".cl-p")].map(e => e.getBoundingClientRect()).filter(q => q.width > 0);
      return { r2: row.classList.contains("r2"), h: row.offsetHeight, fs: parseFloat(getComputedStyle(nm).fontSize) * CL.s, below: ps.length > 0 && ps.every(q => q.top >= nb.top + 30 * CL.s && q.bottom <= rb.bottom + 1 && q.left >= -1 && q.right <= 401),
        n: ps.length, over: document.documentElement.scrollWidth - window.innerWidth, rows: document.querySelectorAll("#cl-left .cl-row[data-ref]").length, cap: Math.floor(CL.rows / 2) }; });
    ok("Funktionszeile zweizeilig (seit v0.9.90 112 hoch), Name mindestens 17 px groß", r.r2 && r.h === 112 && r.fs >= 17, JSON.stringify(r));
    { // v0.9.90: zweizeilig nutzt die ganze Breite, Werte und Tastentexte sind größer, kein schwarzer Rest unter der Leiste
      const g = await ph.evaluate(() => { const rows = [...document.querySelectorAll("#cl-left .cl-row[data-ref]")], by = n => rows.find(e => e.querySelector(".cl-name").textContent === n), R = e => e.getBoundingClientRect();
        const a = by("Deckenlicht"), p1 = R(a.querySelector('.cl-p[data-pos="1"]')), p2 = R(a.querySelector('.cl-p[data-pos="2"]')), t = a.querySelector(".cl-p .cl-t"), nav = R(document.getElementById("cl-nav"));
        const h = by("Heizung"), hp = [...h.querySelectorAll(".cl-p")].map(R);
        return { w2: a.classList.contains("w2"), l1: Math.round(p1.left / CL.s), r2: Math.round(p2.right / CL.s), pw: Math.round(p2.width / CL.s), fs: t ? Math.round(parseFloat(getComputedStyle(t).fontSize) * R(t).width / t.offsetWidth * 10) / 10 : 0,
          f0: t ? parseFloat(getComputedStyle(t).fontSize) * CL.s : 0, cut: hp.every(q => q.bottom <= R(h).bottom + 1 && q.right <= window.innerWidth + 1), rest: Math.round(window.innerHeight - nav.bottom) }; });
      ok("zweizeilig ohne drittes Feld: zwei Felder 1,75-fach über die Breite (8 … 400 von 453), Schrift der Felder entsprechend größer", g.w2 && g.l1 === 8 && g.r2 >= 398 && g.r2 <= 401 && g.pw === 193 && g.fs > g.f0 * 1.7 && g.cut, JSON.stringify(g));
      ok("Leiste „Menü … System“ schließt unten mit dem Bildschirm ab (kein schwarzer Rest)", g.rest >= 0 && g.rest <= 1, JSON.stringify(g));
      const e1 = await ph.evaluate(async () => { CL_ROWM = 1; clRender(); await new Promise(r => setTimeout(r, 80));
        const ts = [...document.querySelectorAll("#cl-scr .cl-row.r1 .cl-p:not(.cl-open) > .cl-t")], fs = ts.map(t => parseFloat(t.style.fontSize));
        const r = { n: ts.length, min: Math.min(...fs), max: Math.max(...fs), cut: ts.filter(t => t.scrollWidth > t.clientWidth + 1 && parseFloat(t.style.fontSize) > 12).length };
        CL_ROWM = 0; clRender(); await new Promise(r => setTimeout(r, 80)); return r; });
      ok("einzeilig: Werte und Tastentexte der Felder größer (bis 16 statt 12 px), nichts wird dadurch abgeschnitten", e1.n > 4 && e1.max === 16 && e1.min >= 12 && e1.cut === 0, JSON.stringify(e1)); }
    ok("Felder der Vorlage stehen in der zweiten Zeile und bleiben im Bild, kein waagrechter Überlauf", r.below && r.over <= 0, JSON.stringify(r));
    ok("alle Funktionszeilen der Seite liegen im Rollbereich (v0.9.76, vorher halb so viele je Seite)", r.rows >= 1 && r.cap >= 5 && await ph.evaluate(() => !!document.querySelector("#cl-scr .cl-row[data-ref]")), JSON.stringify(r));
    // v0.9.85: Handy quer – links Funktionen, rechts Plugins
    await ph.setViewportSize({ width: 860, height: 410 }); await ph.waitForTimeout(600);
    const q = await ph.evaluate(() => { const C = document.getElementById("classic"), l = document.getElementById("cl-left").getBoundingClientRect(), qd = document.querySelector("#classic .cl-quad"), qr = qd.getBoundingClientRect(), nv = document.getElementById("cl-nav").getBoundingClientRect();
      return { land: C.classList.contains("cl-land"), ph: C.classList.contains("cl-phone"), pg: C.classList.contains("pg-plug"), lw: Math.round(l.width), ll: Math.round(l.left), ql: Math.round(qr.left), qrr: Math.round(qr.right), vis: getComputedStyle(qd).visibility, lshow: l.height > 100,
        rows: document.querySelectorAll("#cl-scr .cl-row[data-ref]").length, sel: (document.querySelector("#cl-q1c .cl-psel") || {}).textContent || "", body: document.getElementById("cl-q1b").children.length, pgbtn: getComputedStyle(document.querySelector("#cl-nav button[data-pg]")).display,
        nb: Math.round(nv.bottom), over: document.documentElement.scrollWidth - window.innerWidth, s: CL.s, n: CL.rows }; });
    ok("Handy quer (860 × 410): zwei Spalten – links die Funktionen, rechts daneben die Plugin-Spalte, beide sichtbar", q.ph && q.land && !q.pg && q.lshow && q.rows >= 1 && q.vis === "visible" && q.ql >= q.ll + q.lw - 2 && q.body > 0, JSON.stringify(q));
    ok("quer: Bühne füllt die Breite, die Leiste unten bleibt im Bild, „Plugins“ in der Leiste entfällt", q.qrr <= 861 && q.qrr >= 840 && q.nb <= 411 && q.over <= 0 && q.pgbtn === "none" && q.n >= 5, JSON.stringify(q));
    // System → „Quer am Handy: 1 Fenster“: die Liste über die volle Breite, Plugins wieder als eigene Seite
    const land = () => ph.evaluate(() => document.querySelector('#cl-sys [data-sysa="land"]').click());
    await land(); await ph.waitForTimeout(500);
    const o = await ph.evaluate(() => { const C = document.getElementById("classic"), l = document.getElementById("cl-left").getBoundingClientRect(), rs = [...document.querySelectorAll("#cl-scr .cl-row[data-ref]")].map(e => e.getBoundingClientRect());
      return { l1: C.classList.contains("cl-l1"), land: C.classList.contains("cl-land"), lw: Math.round(l.width), n: rs.length, cols: new Set(rs.map(r => Math.round(r.left))).size, sameTop: rs.some(a => rs.some(b => b.left > a.left + 100 && Math.abs(a.top - b.top) < 2)), max: Math.round(Math.max(...rs.map(r => r.right))),
        vis: getComputedStyle(document.querySelector("#classic .cl-quad")).visibility, pgbtn: getComputedStyle(document.querySelector("#cl-nav button[data-pg]")).display, lbl: document.querySelector('#cl-sys [data-sysa="land"]').textContent, st: localStorage.getItem("hsc.clland"), over: document.documentElement.scrollWidth - window.innerWidth }; });
    ok("quer „1 Fenster“: Liste über die volle Breite, Funktionszeilen in zwei Spalten nebeneinander, Plugin-Spalte weg, „Plugins“ wieder in der Leiste", o.l1 && o.land && o.lw >= 855 && o.n === q.rows && o.cols === 2 && o.sameTop && o.max <= 861 && o.vis === "hidden" && o.pgbtn !== "none" && o.over <= 0, JSON.stringify(o));
    ok("Einstellung steht im System-Menü und wird gemerkt", /1 Fenster/.test(o.lbl) && /1/.test(o.st || ""), JSON.stringify(o));
    if (process.env.QC_SHOT) await ph.screenshot({ path: process.env.QC_SHOT + "/handy-quer-1.png" });
    await ph.click('#cl-nav button[data-nav="m:0"]'); await ph.waitForTimeout(400);
    const o2 = await ph.evaluate(() => { const t = [...document.querySelectorAll("#cl-left .cl-mt")].map(e => e.getBoundingClientRect()); return { n: t.length, cols: new Set(t.map(r => Math.round(r.left))).size, max: Math.round(Math.max(...t.map(r => r.right))) }; });
    ok("quer „1 Fenster“: Menü-Kacheln in vier Spalten, nichts steht über", o2.cols === 4 && o2.max <= 861, JSON.stringify(o2));
    if (process.env.QC_SHOT) await ph.screenshot({ path: process.env.QC_SHOT + "/handy-quer-1-menue.png" });
    await ph.click("#cl-nav button[data-pg]"); await ph.waitForTimeout(500);
    const o3 = await ph.evaluate(() => { const qd = document.querySelector("#classic .cl-quad"), r = qd.getBoundingClientRect(); return { pg: document.getElementById("classic").classList.contains("pg-plug"), vis: getComputedStyle(qd).visibility, l: Math.round(r.left), w: Math.round(r.width), left: document.getElementById("cl-left").getClientRects().length }; });
    ok("quer „1 Fenster“: „Plugins“ öffnet die Plugin-Seite über die volle Breite", o3.pg && o3.vis === "visible" && o3.l <= 1 && o3.w >= 855 && o3.left === 0, JSON.stringify(o3));
    await ph.click('#cl-nav button[data-nav="m:0"]'); await ph.waitForTimeout(300); await land(); await ph.waitForTimeout(400);
    const o4 = await ph.evaluate(() => { const t = [...document.querySelectorAll("#cl-left .cl-mt")].map(e => e.getBoundingClientRect()); return { lw: document.getElementById("classic").classList.contains("cl-lw"), cols: new Set(t.map(r => Math.round(r.left))).size, pgbtn: getComputedStyle(document.querySelector("#cl-nav button[data-pg]")).display }; });
    ok("dritte Stufe „1 Fenster, volle Breite“: Menü weiter in vier Spalten, „Plugins“ in der Leiste", o4.lw && o4.cols === 4 && o4.pgbtn !== "none", JSON.stringify(o4));
    await ph.click('#cl-left .cl-mt:has-text("Wohnen")'); await ph.waitForTimeout(400);
    const o5 = await ph.evaluate(() => { const rs = [...document.querySelectorAll("#cl-scr .cl-row[data-ref]")].map(e => e.getBoundingClientRect()); return { n: rs.length, cols: new Set(rs.map(r => Math.round(r.left))).size, w: Math.round(rs[0].width), tops: new Set(rs.map(r => Math.round(r.top))).size, over: document.documentElement.scrollWidth - window.innerWidth }; });
    ok("volle Breite: jede Funktion eine eigene Zeile über die ganze Breite, kein Überlauf", o5.n === q.rows && o5.cols === 1 && o5.tops === o5.n && o5.w >= 855 && o5.over <= 0, JSON.stringify(o5));
    if (process.env.QC_SHOT) await ph.screenshot({ path: process.env.QC_SHOT + "/handy-quer-voll-raum.png" });
    await ph.click('#cl-nav button[data-nav="m:0"]'); await ph.waitForTimeout(300); await land(); await ph.waitForTimeout(400);
    ok("zurück auf „2 Fenster“: wieder zwei Spalten mit Plugins rechts", await ph.evaluate(() => { const C = document.getElementById("classic"); return C.classList.contains("cl-land") && !C.classList.contains("cl-l1") && getComputedStyle(document.querySelector("#classic .cl-quad")).visibility === "visible" && Math.round(document.getElementById("cl-left").getBoundingClientRect().width) < 440; }));
    await ph.click('#cl-left .cl-mt:has-text("Wohnen")'); await ph.waitForTimeout(400);
    await ph.setViewportSize({ width: 400, height: 860 }); await ph.waitForTimeout(500);
    const q3 = await ph.evaluate(() => { const C = document.getElementById("classic"); return { land: C.classList.contains("cl-land"), ph: C.classList.contains("cl-phone"), vis: getComputedStyle(document.querySelector("#classic .cl-quad")).visibility, pgbtn: getComputedStyle(document.querySelector("#cl-nav button[data-pg]")).display, s: CL.s }; });
    ok("wieder hochkant: eine Spalte wie bisher, Plugins als eigene Seite über die Leiste", q3.ph && !q3.land && q3.vis === "hidden" && q3.pgbtn !== "none" && Math.abs(q3.s - 400 / 453) < 0.01, JSON.stringify(q3));
    await ph.setViewportSize({ width: 1366, height: 768 }); await ph.waitForTimeout(500);
    ok("breit unverändert: Zeile 40 hoch, einzeilig", await ph.evaluate(() => { const row = document.querySelector("#cl-left .cl-row[data-ref]"); return !!row && !row.classList.contains("r2") && row.offsetHeight === 40; }));
    ok("keine Seitenfehler", errs.length === 0, JSON.stringify(errs)); await ph.close(); }

  console.log("Plugin Meldeanlage 1-15, nur Anzeige (v0.9.51, erfundene Einstellungen)");
  { const pm = await start(b, "Demo", ["2|9601|1.0|0", "2|9603|0.0|0", "2|9604|0.0|0", "2|9611|1.0|0", "2|9613|1.0|0", "2|9614|0.0|0",
      "2|9621|Anlage bereit|0", "2|9622|Zeile zwei|0", "2|9631|Fenster Bad|0", "2|9632|Tuer Keller|0", "2|9640|2.0|0", "2|9650|0.0|0"]);
    const errs = []; pm.on("pageerror", e => errs.push(e.message));
    await pm.evaluate(() => openPlugin("Meldeanlage", "951")); await pm.waitForTimeout(900); await sent(pm);
    const tx = async () => (await pm.textContent("#pbody")).replace(/\s+/g, " ");
    let x = await tx();
    ok("Bereiche: Extern scharfschaltbereit, Intern scharf", x.includes("ExternScharfschaltbereit") && x.includes("InternScharf"), x.slice(0, 300));
    ok("Statusanzeige zeigt die belegten Textzeilen", x.includes("Anlage bereit") && x.includes("Zeile zwei"), x.slice(0, 300));
    ok("Melderliste: Anzahl und Einträge", x.includes("fehlend oder offen2") && x.includes("Fenster Bad") && x.includes("Tuer Keller"), x.slice(0, 400));
    ok("Ereignisspeicher aus dem Meldungsarchiv, neueste zuerst, Umlaute richtig", x.includes("Pumpe Störung") && x.indexOf("Fenster Bad offen") < x.indexOf("Pumpe wieder OK"), x.slice(0, 600));
    ok("Feuer-Alarm nur bei aktivem Alarm", await pm.locator("#pbody .ma-fire").count() === 0);
    await pm.evaluate(() => { WSI.onmessage({ data: "1|9650|1.0|0" }); WSI.onmessage({ data: "1|9604|1.0|0" }); WSI.onmessage({ data: "1|9613|0.0|0" }); WSI.onmessage({ data: "1|9611|0.0|0" }); }); await pm.waitForTimeout(300);
    x = await tx();
    ok("KO-Telegramme: Feuer-Alarm erscheint, Extern meldet Alarm, Intern nicht bereit", await pm.locator("#pbody .ma-fire").count() === 1 && x.includes("ExternAlarm") && x.includes("InternNicht bereit zum Scharfschalten"), x.slice(0, 300));
    ok("Bereiche mit Knopf zum Scharfschalten, Quittung erst bei Alarm, Hinweis steht da", await pm.locator("#pbody .ma-area .ma-arm").count() === 2 && await pm.locator("#pbody .ma-ack").count() === 1 && x.includes("gedrückt halten"), x.slice(-200));
    await pm.evaluate(() => document.querySelectorAll("#pbody .pval").forEach(e => e.click())); const s1 = await sent(pm);
    ok("Antippen der Kacheln sendet nichts an den HomeServer", s1.length === 0, JSON.stringify(s1));
    ok("unbekannte Art wird übersprungen und im Protokoll genannt", await pm.evaluate(() => document.getElementById("log").textContent.includes("Meldeanlage: unbekannte Art „Unbekannt“")));
    await pm.evaluate(() => { PLUGS["951"].quad = "1"; PLUGS["951"].vis = "1"; }); await sel(pm, "#uisel", "classic"); await pm.waitForTimeout(600);
    await pm.evaluate(() => clPlugin("951")); await pm.waitForTimeout(900);
    const mq = pm.locator("#cl-q1b"), mt = async () => (await mq.textContent()).replace(/\s+/g, " ");
    ok("Klassisch: Kacheln in zwei Spalten ohne Rollen, Quittung bei Alarm da", await mq.locator(".cl-vgrid .cl-vt").count() === 6 && await mq.locator(".ma-ack").count() === 1
      && await mq.locator(".cl-vgrid").evaluate(e => e.scrollHeight <= e.clientHeight + 1 && getComputedStyle(e).gridTemplateColumns.trim().split(/\s+/).length === 2), await mt());
    ok("Klassisch: Zustand der Bereiche und Statuszeilen in der Kachel", (await mt()).includes("ExternAlarm") && (await mt()).includes("InternNicht bereit") && (await mt()).includes("Anlage bereit"), await mt());
    ok("Klassisch: Melderliste zeigt die Anzahl groß", (await mq.locator(".ma-det .big").textContent()).trim() === "2");
    await mq.locator('[data-pa="pg"][data-d="1"]').click(); await pm.waitForTimeout(200);
    ok("Klassisch: zweite Seite mit dem Überfall-Alarm und Halteknopf", (await mt()).includes("Überfall") && await mq.locator(".ma-raid .ma-hold").count() === 1, await mt());
    await mq.locator('[data-pa="pg"][data-d="-1"]').click(); await pm.waitForTimeout(200);
    await mq.locator(".ma-det").click(); await pm.waitForTimeout(200);
    ok("Klassisch: Melderliste öffnet die Unteransicht mit den Einträgen", (await mt()).includes("Fenster Bad") && (await mt()).includes("Tuer Keller") && await mq.locator('[data-pa="back"]').count() === 1, await mt());
    await mq.locator('[data-pa="back"]').click(); await pm.waitForTimeout(200); await mq.locator(".ma-msg").click(); await pm.waitForTimeout(200);
    ok("Klassisch: Ereignisspeicher öffnet die Meldungen", (await mt()).includes("Pumpe Störung"), await mt());
    await mq.locator('[data-pa="back"]').click(); await pm.waitForTimeout(200); const s2 = await sent(pm);
    ok("Klassisch: auch hier wird nichts an den HomeServer gesendet", s2.length === 0, JSON.stringify(s2));
    ok("keine Seitenfehler", errs.length === 0, JSON.stringify(errs)); await pm.close(); }
  console.log("Plugin KNX-Alarmzentrale 1-21, nur Anzeige (v0.9.52, erfundene Einstellungen)");
  { const pz = await start(b, "Demo", ["2|9701|1.0|0", "2|9703|0.0|0", "2|9704|0.0|0", "2|9706|0.0|0", "2|9711|0.0|0", "2|9713|0.0|0", "2|9714|0.0|0", "2|9716|1.0|0", "2|9721|Zentrale ok|0", "2|9750|0.0|0", "2|9761|0.0|0"]);
    const errs = []; pz.on("pageerror", e => errs.push(e.message));
    await pz.evaluate(() => openPlugin("Alarmzentrale", "952")); await pz.waitForTimeout(700); await sent(pz);
    let x = (await pz.textContent("#pbody")).replace(/\s+/g, " ");
    ok("Bereiche: scharfschaltbereit und „Unscharf nach Alarm“, Statuszeile", x.includes("SB ExternScharfschaltbereit") && x.includes("SB InternUnscharf nach Alarm") && x.includes("Zentrale ok"), x.slice(0, 300));
    ok("Feuer-Kachel steht bei der Alarmzentrale immer da (v0.9.53), ohne Alarm „Kein Alarm“", x.includes("FeuerKein Alarm") && !(await pz.textContent("#pbody .ma-raid")).includes("Überfall-Alarm"), x.slice(0, 300));
    await pz.evaluate(() => { WSI.onmessage({ data: "1|9761|1.0|0" }); WSI.onmessage({ data: "1|9750|1.0|0" }); }); await pz.waitForTimeout(300);
    ok("Überfall-Alarm empfangen und Feuer-Alarm erscheinen bei Alarm", (await pz.textContent("#pbody .ma-raid")).includes("Überfall-Alarm") && (await pz.textContent("#pbody .ma-fire")).includes("Feuer-Alarm"));
    { const hb = pz.locator("#pbody .ma-hold"); await hb.dispatchEvent("pointerdown"); await pz.waitForTimeout(600); await hb.dispatchEvent("pointerup"); await pz.waitForTimeout(1800);
      const k = await sent(pz); ok("Überfall-Alarm (v0.9.53): kurzes Drücken sendet nichts", k.length === 0, JSON.stringify(k));
      await pz.locator("#pbody .ma-hold").dispatchEvent("pointerdown"); await pz.waitForTimeout(2300); const g = await sent(pz);
      ok("Überfall-Alarm: nach 2 s Halten wird einmal 1 auf „senden“ geschickt", g.length === 1 && /^1\|9760\|1(\.0)?$/.test(g[0]), JSON.stringify(g));
      await pz.locator("#pbody .ma-hold").dispatchEvent("pointerup"); }
    await pz.evaluate(() => { PLUGS["952"].quad = "1"; PLUGS["952"].vis = "1"; }); await sel(pz, "#uisel", "classic"); await pz.waitForTimeout(600);
    await pz.evaluate(() => clPlugin("952")); await pz.waitForTimeout(700);
    ok("Klassisch: fünf Kacheln in zwei Spalten", await pz.locator("#cl-q1b .cl-vgrid .cl-vt").count() === 5, await pz.textContent("#cl-q1b"));
    await pz.evaluate(() => document.querySelectorAll("#cl-q1b .cl-vt").forEach(e => e.click())); const s3 = await sent(pz);
    ok("nur Anzeige: nichts wird gesendet", s3.length === 0, JSON.stringify(s3));
    ok("keine Seitenfehler", errs.length === 0, JSON.stringify(errs)); await pz.close(); }

  console.log("Meldeanlage: Scharf-/Unscharfschalten und Quittieren mit Geräte-PIN (v0.9.54)");
  { const pa = await start(b, "Demo", ["2|9601|1.0|0", "2|9603|0.0|0", "2|9604|0.0|0", "2|9611|0.0|0", "2|9613|0.0|0", "2|9614|0.0|0", "2|9650|0.0|0"]);
    const errs = []; pa.on("pageerror", e => errs.push(e.message));
    await pa.evaluate(() => openPlugin("Meldeanlage", "951")); await pa.waitForTimeout(700); await sent(pa);
    const arm = () => pa.locator("#pbody .ma-area .ma-arm").first(), pin = async v => { await pa.fill("#dinput", v); await pa.click("#dok"); await pa.waitForTimeout(250); };
    ok("Knopf zeigt „scharf schalten“, Quittung ohne Alarm nicht da", (await arm().textContent()).trim() === "scharf schalten" && await pa.locator("#pbody .ma-ack").count() === 0);
    await arm().click(); await pa.waitForTimeout(200);
    ok("erstes Bedienen: PIN festlegen", (await pa.textContent("#dtitle")).includes("PIN festlegen"));
    await pin("12"); ok("PIN braucht vier Ziffern", (await pa.textContent("#derr")).includes("vier Ziffern"));
    await pin("4711"); ok("PIN wird wiederholt abgefragt", (await pa.textContent("#dtitle")).includes("wiederholen"));
    await pin("4711"); let k = await sent(pa);
    ok("danach wird scharf geschaltet: 1 auf den Scharfschalt-Eingang", k.length === 1 && /^1\|9602\|1(\.0)?$/.test(k[0]), JSON.stringify(k));
    ok("gespeichert wird nur ein Hashwert, nicht die PIN", await pa.evaluate(() => { const v = Object.entries(localStorage).filter(([n]) => n.includes("mapin.")); return v.length === 1 && !v[0][1].includes("4711") && v[0][1].length > 30; }));
    await pa.evaluate(() => WSI.onmessage({ data: "1|9603|1.0|0" })); await pa.waitForTimeout(300);
    ok("bei scharfem Bereich heißt der Knopf „unscharf schalten“", (await arm().textContent()).trim() === "unscharf schalten");
    await arm().click(); await pa.waitForTimeout(200); await pin("0000"); k = await sent(pa);
    ok("falsche PIN sendet nichts und fragt erneut", k.length === 0 && (await pa.textContent("#dtext")).includes("PIN falsch"), JSON.stringify(k));
    await pin("4711"); k = await sent(pa);
    ok("richtige PIN schaltet unscharf: 0", k.length === 1 && /^1\|9602\|0(\.0)?$/.test(k[0]), JSON.stringify(k));
    await arm().click(); await pa.waitForTimeout(200); await pa.click("#dcancel"); await pa.waitForTimeout(200); k = await sent(pa);
    ok("Abbrechen sendet nichts", k.length === 0, JSON.stringify(k));
    await pa.evaluate(() => WSI.onmessage({ data: "1|9604|1.0|0" })); await pa.waitForTimeout(300);
    ok("bei Alarm erscheint die Quittung", await pa.locator("#pbody .ma-ack .ma-ackb").count() === 1);
    await pa.locator("#pbody .ma-ackb").click(); await pa.waitForTimeout(200); await pin("4711"); k = await sent(pa);
    ok("Quittieren sendet 1 auf das Quittungs-KO", k.length === 1 && /^1\|9625\|1(\.0)?$/.test(k[0]), JSON.stringify(k));
    await pa.evaluate(() => { PLUGS["951"].quad = "1"; PLUGS["951"].vis = "1"; }); await sel(pa, "#uisel", "classic"); await pa.waitForTimeout(600);
    await pa.evaluate(() => clPlugin("951")); await pa.waitForTimeout(700);
    await pa.locator("#cl-q1b .ma-area .ma-arm").first().click(); await pa.waitForTimeout(200); await pin("4711"); k = await sent(pa);
    ok("Klassisch: Knopf in der Kachel schaltet nach PIN", k.length === 1 && /^1\|9602\|0(\.0)?$/.test(k[0]), JSON.stringify(k));
    ok("keine Seitenfehler", errs.length === 0, JSON.stringify(errs)); await pa.close(); }

  console.log("Meldeanlage/Alarmzentrale mit eigenen Symbolen, Anordnung wie im QuadClient (v0.9.55)");
  { const pi = await start(b, "Demo", ["2|9601|1.0|0", "2|9603|0.0|0", "2|9604|0.0|0", "2|9611|0.0|0", "2|9613|1.0|0", "2|9614|0.0|0", "2|9650|0.0|0", "2|9621|Anlage bereit|0", "2|9640|2.0|0"]);
    const errs = []; pi.on("pageerror", e => errs.push(e.message));
    await pi.evaluate(() => { PLUGS["951"].quad = "1"; PLUGS["951"].vis = "1"; }); await sel(pi, "#uisel", "classic"); await pi.waitForTimeout(600);
    await pi.evaluate(() => clPlugin("951")); await pi.waitForTimeout(700);
    const q = pi.locator("#cl-q1b");
    ok("jede Kachel hat links unten ein Symbol", await q.locator(".cl-vt").count() === 6 && await q.locator(".cl-vt .ico svg").count() === 6);
    ok("Zustandsfeld rechts: Extern bereit (grün umrandet), Intern scharf (gefüllt)", await q.locator(".ma-area .ma-sq.ok").count() === 1 && await q.locator(".ma-area .ma-sq.on").count() === 1);
    ok("Symbol unten links, Zustandsfeld rechts in der Kachel, nichts ragt heraus", await q.locator(".ma-area").first().evaluate(t => { const r = t.getBoundingClientRect(), i = t.querySelector(".ico").getBoundingClientRect(), s = t.querySelector(".ma-sq").getBoundingClientRect(), c = t.querySelector(".cap").getBoundingClientRect();
      return i.left - r.left < 30 && i.top > c.bottom - 2 && r.right - s.right < 20 && s.left > i.right && s.top >= r.top && s.bottom <= r.bottom && i.bottom <= r.bottom + 1; }));
    ok("Zustandsfeld ist als Feld erkennbar: Rahmen, „scharf“ gefüllt", await q.locator(".ma-area .ma-sq.ok").evaluate(e => parseFloat(getComputedStyle(e).borderTopWidth) >= 1) && await q.locator(".ma-area .ma-sq.on").evaluate(e => /233, 165, 45/.test(getComputedStyle(e).backgroundColor)));
    ok("Zustand steht zusätzlich als Text da", (await q.locator(".ma-area .ma-stt").first().textContent()).trim() === "Scharfschaltbereit");
    await pi.evaluate(() => WSI.onmessage({ data: "1|9604|1.0|0" })); await pi.waitForTimeout(300);
    ok("Alarm: rotes Feld mit Warndreieck, Quittung mit eigenem Feld", await q.locator(".ma-area .ma-sq.al").count() === 1 && await q.locator(".ma-ack button.ma-sq").count() === 1);
    await q.locator('[data-pa="pg"][data-d="1"]').click(); await pi.waitForTimeout(200);
    ok("Überfall: Haltefeld mit Symbol", await q.locator(".ma-raid button.ma-hold.ma-sq svg").count() === 1);
    ok("keine Seitenfehler", errs.length === 0, JSON.stringify(errs)); await pi.close();
    const pj = await start(b, "Demo", ["2|9601|1.0|0"]); await pj.evaluate(() => openPlugin("Meldeanlage", "951")); await pj.waitForTimeout(700);
    ok("Modern: Symbol vor jedem Kacheltitel", await pj.locator("#pbody .pval .cap .ma-ci svg").count() >= 6, String(await pj.locator("#pbody .pval .cap .ma-ci svg").count())); await pj.close(); }

  console.log("Balkendiagramme klassisch wie im QuadClient (v0.9.52)");
  { const pb = await start(b, "Demo", ["2|9301|123.44|0", "2|9302|7.0|0", "2|9303|68.0|0"]); const errs = []; pb.on("pageerror", e => errs.push(e.message));
    await pb.evaluate(() => { PLUGS["906"].quad = "1"; PLUGS["906"].vis = "1"; }); await sel(pb, "#uisel", "classic"); await pb.waitForTimeout(600);
    await pb.evaluate(() => clPlugin("906")); await pb.waitForTimeout(900);
    const q = pb.locator("#cl-q1b");
    ok("Raster aus den Einstellungen: Grid_1x3 = eine Spalte, drei Zeilen", await q.locator(".cl-vgrid").evaluate(e => getComputedStyle(e).gridTemplateColumns.trim().split(/\s+/).length === 1 && getComputedStyle(e).gridTemplateRows.trim().split(/\s+/).length === 3));
    ok("eine Reihe: Wert groß; zwei Reihen: Liste mit Beschriftung", (await q.locator(".cl-vt").count()) === 2 && (await q.locator(".cl-vt").nth(0).locator(".big").textContent()).replace(/\s+/g, " ").includes("123,4 l")
      && (await q.locator(".cl-vt.multi .row").count()) === 2 && (await q.locator(".cl-vt.multi").textContent()).replace(/\s+/g, " ").includes("Bezug68 kWh"), await q.textContent());
    ok("Blätterleiste vorhanden, bei einer Seite gesperrt", await q.locator(".cl-pgb button:disabled").count() === 2);
    await q.locator(".cl-vt").nth(0).click(); await pb.waitForTimeout(700);
    ok("Antippen öffnet das Diagramm, „Übersicht“ führt zurück", await q.locator("svg[data-bars]").count() === 1 && await q.locator('[data-pa="back"]').count() === 1);
    await q.locator('[data-pa="back"]').click(); await pb.waitForTimeout(300);
    ok("zurück in der Kachelübersicht", await q.locator(".cl-vt").count() === 2);
    ok("keine Seitenfehler", errs.length === 0, JSON.stringify(errs)); await pb.close(); }

  console.log("Menü: Gebäudestruktur anzeigen; Wertanzeige klassisch mit Blättern (v0.9.50)");
  { const pm = await start(b, "Demo");
    const r = await pm.evaluate(() => { const out = {};
      P_.menu.push({ id: "t1", page: "0", t1: "Räume", t2: "", ico: "", group: "0", cmds: [{ type: "1", hierarchic: "False" }] }, { id: "t2", page: "0", t1: "Haus", t2: "", ico: "", group: "0", cmds: [{ type: "1", hierarchic: "True" }] },
        { id: "t3", page: "0", t1: "Neu", t2: "", ico: "", group: "0", cmds: [{ type: "42", foo: "1" }] }, { id: "t4", page: "0", t1: "Leer", t2: "", ico: "", group: "0", cmds: [] });
      menuAct("t1"); out.flat = cur + ":" + viewData(cur).rooms.length + ":" + P_.floors.reduce((n, f) => n + f.rooms.length, 0);
      menuAct("t2"); out.hier = cur + ":" + viewData(cur).rooms.map(x => x.mv).join(",");
      menuAct("t3"); menuAct("t4"); out.log = document.getElementById("log").textContent; return out; });
    const [fc, fn, fa] = r.flat.split(":").slice(1);
    ok("Gebäudestruktur anzeigen: alle Räume in einer Liste", r.flat.startsWith("g:0:") && +fn > 3 && fn === fa, r.flat);
    ok("Strukturierte Liste: erst die Gebäudeteile", r.hier.startsWith("g:1:f:") && r.hier.split(",").length >= 2, r.hier);
    await pm.waitForTimeout(300); await pm.locator('#grid .mcard[data-mv^="f:"]').first().click(); await pm.waitForTimeout(300);
    ok("Gebäudeteil antippen öffnet dessen Räume", await pm.evaluate(() => cur.startsWith("f:") && document.querySelectorAll('#grid .mcard[data-mv^="r:"]').length > 0));
    ok("unbekannter Befehl und Menüpunkt ohne Befehl stehen im Protokoll", r.log.includes("Befehl Art 42 kann der Client noch nicht (foo)") && r.log.includes("„Leer“ hat im Projekt keinen Befehl"));
    const w = await pm.evaluate(() => { const T = PLUGIN_TYPES["1-2"], d = Array.from({ length: 8 }, (_, i) => ({ cap: "Kachel " + i, icon: "", vals: [{ t: "A", ko: "1", d: 0, u: "W", f: "" }, { t: "B", ko: "2", d: 0, u: "W", f: "" }] }));
      const n = h => (h.match(/class="cl-vt/g) || []).length, h0 = T.htmlClassic(d); T.act(d, { dataset: { pa: "pg", d: "1" } }); const h1 = T.htmlClassic(d); T.act(d, { dataset: { pa: "pg", d: "1" } }); T.htmlClassic(d);
      return [n(h0), n(h1), d.page, h0.includes("cl-pgb"), /repeat\(3,1fr\)/.test(h0), h1.includes("Kachel 6") && !h1.includes("Kachel 5")].join(","); });
    ok("Wertanzeige klassisch: 6 Kacheln je Seite in 3 festen Zeilen, Blättern bleibt in den Grenzen", w === "6,2,1,true,true,true", w); await pm.close(); }
  console.log("Kacheltitel vollständig, Einstellungen in der Seitenleiste (v0.9.65)");
  { const pt = await start(b, "Demo");
    const r = await pt.evaluate(() => { const n = document.querySelector("#grid .card .name"), c = n.closest(".card"), h0 = c.offsetHeight;
      n.textContent = "Küche Steckdose links neben dem Kühlschrank unter dem Fenster zur Terrasse hinaus";
      const cs = getComputedStyle(n), lines = Math.round(n.getBoundingClientRect().height / parseFloat(cs.lineHeight));
      document.getElementById("sysdlg").showModal();
      const sels = [...document.querySelectorAll(".startsel select")], ok = sels.filter(x => x.offsetParent).every(x => x.getBoundingClientRect().right <= x.closest(".startsel").parentElement.getBoundingClientRect().right + 0.5);
      return { clamp: cs.webkitLineClamp, fits: n.scrollHeight <= n.clientHeight + 1 && n.scrollWidth <= n.clientWidth + 1, lines, grew: c.offsetHeight >= h0, n: sels.filter(x => x.offsetParent).length, ok }; });
    ok("langer Kacheltitel wird nicht abgeschnitten, er bricht über mehr als zwei Zeilen um", r.clamp === "none" && r.fits && r.lines > 2 && r.grew, JSON.stringify(r));
    ok("Auswahlfelder der Einstellungen bleiben in ihrer Zeile (seit v0.9.66 im System-Blatt)", r.n >= 4 && r.ok, JSON.stringify(r)); await pt.close(); }
  console.log("Neue Gestaltung: Anmeldung, System-Blatt, Farben (v0.9.66)");
  { const pn = await b.newPage({ viewport: { width: 420, height: 900 }, colorScheme: "dark" });
    await pn.route("https://hs.test/**", r => r.request().url().split("?")[0].endsWith("/qc.html") ? r.fulfill({ status: 200, contentType: "text/html", body: T("../qc.html") }) : r.abort());
    await pn.goto("https://hs.test/qc.html");
    ok("v0.9.86 Anmeldung: Adresse aus der Seite vorbelegt, ohne Port bei 443", await pn.inputValue("#lhost") === "hs.test" && await pn.getAttribute("#lcert", "href") === "https://hs.test/");
    { const pp = await b.newPage({ viewport: { width: 420, height: 900 } });           // HomeServer auf einem anderen Port als 443
      await pp.route("https://hs.test:8443/**", r => r.request().url().split("?")[0].endsWith("/qc.html") ? r.fulfill({ status: 200, contentType: "text/html", body: T("../qc.html") }) : r.abort());
      await pp.addInitScript(() => { window.WebSocket = class { constructor(u) { window.WSURL = u; this.readyState = 0; } send() {} close() {} }; });
      await pp.goto("https://hs.test:8443/qc.html");
      const v = await pp.inputValue("#lhost"), c = await pp.getAttribute("#lcert", "href");
      await pp.fill("#luser", "Demo"); await pp.fill("#lpass", "x"); await pp.click("button[type=submit]"); await pp.waitForTimeout(200);
      const w = await pp.evaluate(() => [String(window.WSURL), cfg.host].join("|"));
      ok("v0.9.86 Anmeldung: HomeServer auf anderem Port – Adresse samt Port vorbelegt, WebSocket geht an diesen Port", v === "hs.test:8443" && c === "https://hs.test:8443/" && w.startsWith("wss://hs.test:8443/") && w.endsWith("|hs.test:8443"), [v, c, w].join(" · "));
      await pp.close(); }
    await pn.fill("#lhost", ""); await pn.fill("#lpass", "geheim");
    ok("Anmeldung: Version unten, Feld-leeren nur bei Inhalt", (await pn.textContent("#lver")).startsWith("v0.9.") && !(await pn.isVisible('[data-clr="lhost"]')) && await pn.isVisible('[data-clr="lpass"]'));
    await pn.click("#leye"); const t1 = await pn.getAttribute("#lpass", "type"), a1 = await pn.getAttribute("#leye", "aria-pressed"); await pn.click("#leye");
    ok("Passwort zeigen und wieder verbergen", t1 === "text" && a1 === "true" && (await pn.getAttribute("#lpass", "type")) === "password");
    await pn.click('[data-clr="lpass"]'); ok("Feld leeren", (await pn.inputValue("#lpass")) === "");
    const c = await pn.evaluate(() => { const cs = getComputedStyle(document.documentElement), b = getComputedStyle(document.querySelector("#lform .btn.wide"));
      return [cs.getPropertyValue("--acc").trim(), cs.getPropertyValue("--bg").trim(), b.backgroundColor, document.querySelector(".lfld").getBoundingClientRect().right <= innerWidth].join("|"); });
    ok("dunkel: neutrales Grau, grüner Akzent, Felder passen aufs Handy", c === "#8ab800|#161616|rgb(138, 184, 0)|true", c); await pn.close();
    const ps = await start(b, "Demo");
    ok("Einstellungen stehen nicht mehr in der Seitenleiste", await ps.evaluate(() => !document.querySelector("#nav select") && !document.querySelector("#nav #cpbtn") && !document.getElementById("sysdlg").open));
    await ps.click("#sysbtn");
    ok("Zahnrad öffnet das System-Blatt mit Auswahlfeldern, Kamera-Proxy, Protokoll und Abmelden", await ps.isVisible("#sysdlg #uisel") && await ps.isVisible("#sysdlg #cpbtn") && await ps.isVisible("#logcopy") && await ps.isVisible("#logout") && (await ps.textContent("#sysinfo")).includes("v0.9."));
    await ps.click("#logbtn"); ok("Protokoll anzeigen schließt das Blatt und zeigt das Protokoll", await ps.isVisible("#log") && !(await ps.evaluate(() => document.getElementById("sysdlg").open)));
    await ps.click("#sysbtn"); await ps.click("#sysx"); ok("Schließen-Knopf schließt das Blatt", !(await ps.evaluate(() => document.getElementById("sysdlg").open)));
    await ps.click("#sysbtn"); await ps.click("#logout"); ok("Abmelden aus dem System-Blatt führt zur Anmeldung", await ps.isVisible("#login") && !(await ps.isVisible("#app"))); await ps.close(); }
  console.log("Energiefluss im Hochformat am Handy (v0.9.68)");
  { const pe = await start(b, "Demo"), shot = process.env.QC_SHOT, errs = []; pe.on("pageerror", e => errs.push(e.message));
    const g = () => pe.evaluate(() => { const s = [...document.querySelectorAll("svg.ef")].find(e => e.getBoundingClientRect().width > 0); if (!s) return null;
      const r = s.getBoundingClientRect(), c = s.querySelector('[data-ef="haus"] circle').getBoundingClientRect();
      const out = [...s.querySelectorAll("circle,text")].filter(e => { const q = e.getBoundingClientRect(); return q.width > 0 && (q.left < r.left - 1 || q.right > r.right + 1 || q.bottom > r.bottom + 1 || q.top < r.top - 1); }).map(e => e.textContent.slice(0, 14) || e.tagName);
      const cs = [...s.querySelectorAll(".ef-n > circle:first-of-type")].map(e => e.getBoundingClientRect()), hit = cs.some((x, i) => cs.some((y, j) => j > i && Math.hypot(x.left + x.width / 2 - y.left - y.width / 2, x.top + x.height / 2 - y.top - y.height / 2) < (x.width + y.width) / 2 - 1));
      return { vb: s.getAttribute("viewBox"), hoch: s.classList.contains("ef-hoch"), w: Math.round(r.width), cw: Math.round(c.width), out, hit, vbs: s.querySelectorAll(".ef-vb").length, foot: s.querySelectorAll(".ef-f").length, tk: s.querySelectorAll(".ef-tk").length }; });
    await pe.evaluate(() => openPlugin("Energiefluss Verbraucher", "954")); await pe.waitForTimeout(900); const q0 = await g();
    ok("breit: Querformat wie bisher (507 × 273)", q0 && q0.vb === "0 0 507 273" && !q0.hoch, JSON.stringify(q0));
    await pe.setViewportSize({ width: 412, height: 915 }); await pe.waitForTimeout(500); const h0 = await g();
    ok("Handy-Breite: Hochformat (300 breit), Kreise mindestens 90 px groß statt rund 60", h0 && h0.hoch && /^0 0 300 \d+$/.test(h0.vb) && h0.cw >= 90, JSON.stringify(h0));
    ok("Hochformat: alle Verbraucher und Kennzahlen da, nichts ragt hinaus, kein Kreis überdeckt einen anderen", h0.vbs === q0.vbs && h0.vbs >= 2 && h0.foot === q0.foot && !h0.out.length && !h0.hit, JSON.stringify(h0));
    if (shot) await pe.screenshot({ path: shot + "/ef-hoch-modern.png", fullPage: true });
    await sel(pe, "#reszsel", "1"); await pe.evaluate(() => { openPlugin("Energiefluss", "953"); }); await pe.waitForTimeout(900); await pe.evaluate(() => efDemoTick()); await pe.waitForTimeout(500); const h1 = await g();
    ok("Hochformat mit vielen Verbrauchern (Zufallswerte): weitere Reihen unter dem Haus, nichts ragt hinaus oder überdeckt sich", h1 && h1.hoch && h1.vbs >= 4 && h1.foot === 4 && !h1.out.length && !h1.hit, JSON.stringify(h1));
    if (shot) await pe.screenshot({ path: shot + "/ef-hoch-viele.png", fullPage: true });
    await pe.evaluate(() => { const H = HOSTS.find(h => h.plug && h.plug.data && h.body.isConnected && h.body.querySelector("svg.ef")); H.plug.data.open = "pv"; renderHost(H); }); await pe.waitForTimeout(500); const h2 = await g();
    ok("Hochformat, PV geteilt (verspielt): Teilkugeln bleiben im Bild", h2 && h2.tk >= 2 && !h2.out.length && !h2.hit, JSON.stringify(h2));
    if (shot) await pe.screenshot({ path: shot + "/ef-hoch-geteilt.png", fullPage: true });
    await pe.evaluate(() => { efSetArt("tech"); const H = HOSTS.find(h => h.plug && h.plug.data && h.body.isConnected && h.body.querySelector("svg.ef")); H.plug.data.open = "pv"; renderHost(H); }); await pe.waitForTimeout(300);
    const h3 = await pe.evaluate(() => { const s = [...document.querySelectorAll("svg.ef")].find(e => e.getBoundingClientRect().width > 0), r = s.getBoundingClientRect(), b = s.querySelector(".ef-tp rect + rect"); if (!b) return null; const q = b.getBoundingClientRect(); return q.left >= r.left && q.right <= r.right && q.top >= r.top && q.bottom <= r.bottom; });
    ok("Hochformat, technisch: Feld mit Einzelwerten liegt im Bild", h3 === true, String(h3));
    await pe.evaluate(() => efSetArt("spiel")); await sel(pe, "#reszsel", "0");
    await sel(pe, "#uisel", "classic"); await pe.waitForTimeout(700); await pe.click("#cl-nav button[data-pg]"); await pe.waitForTimeout(500);
    await pe.evaluate(() => { CL.pid = "954"; clRender(); clPhoneOpen(); });
    await pe.waitForTimeout(700); const k = await g(), ps = await pe.evaluate(() => { const e = document.querySelector("#classic .cl-psel"); return { fs: getComputedStyle(e).fontSize, fit: e.scrollWidth <= e.clientWidth + 1, t: e.textContent }; });
    ok("Klassisch am Handy: Plugin-Seite zeigt den Energiefluss im Hochformat über die ganze Breite", k && k.hoch && k.w >= 380 && k.cw >= 95 && !k.out.length, JSON.stringify(k));
    ok("langer Plugin-Titel in der Auswahlzeile kleiner gesetzt und vollständig", ps.t === "Energiefluss Verbraucher" && ps.fs === "20px" && ps.fit, JSON.stringify(ps));
    if (shot) await pe.screenshot({ path: shot + "/ef-hoch-klassisch.png" });
    ok("keine Seitenfehler", errs.length === 0, JSON.stringify(errs)); await pe.close(); }
  console.log("Fernzugriff über Gira S1 – Gira Remote Access API (v0.9.69, erfundene ID und erfundener Schlüssel)");
  { const KEY = "Test+Key/12=3", ORG = "https://192-0-2-10-u8443-gi0123456.httpaccess.net", ENC = encodeURIComponent(KEY); raReq = [];
    const pr = await start(b, "Demo", [], { origin: ORG, key: KEY }), errs = []; pr.on("pageerror", e => errs.push(e.message));
    await pr.evaluate(() => openPlugin("Zähler", "900")); await pr.waitForTimeout(700);
    const st = await pr.evaluate(() => ({ app: !document.getElementById("app").classList.contains("hidden"), host: RA && RA.host, id: RA && RA.id, val: RA && RA.val, cfg: cfg.host, ws: window.WSURL, n: Object.keys(P_.els).length,
      info: document.getElementById("sysinfo").textContent, rabtn: !!document.getElementById("rabtn") }));
    ok("Adresse der Seite erkannt: HomeServer 192.0.2.10:8443, ID und Prüfart; Anmeldung und Projekt laufen", st.app && st.host === "192.0.2.10:8443" && st.cfg === "192.0.2.10:8443" && st.id === "gi0123456" && st.val === "u" && st.n > 5, JSON.stringify({ ...st, ws: "" }));
    const paths = raReq.map(q => q.p);
    ok("jeder Abruf trägt den Schlüssel (Projekt, Vorlagen, Symbole, Plugins)", raReq.length >= 6 && raReq.every(q => q.ok) && paths.some(q => q.endsWith("client_project.xml")) && paths.some(q => q.endsWith("client_icons.xaml.zip")) && paths.some(q => q.endsWith("quad_plugin.xml")) && paths.some(q => q.endsWith("1-2_900.xml")), JSON.stringify(raReq.filter(q => !q.ok)) + " " + raReq.length);
    ok("WebSocket geht an dieselbe Herkunft, der Schlüssel hängt hinter der Anmeldung", String(st.ws).startsWith("wss://192-0-2-10-u8443-gi0123456.httpaccess.net/quad/ws?authorization=") && String(st.ws).endsWith("&sdaAKey=" + ENC));
    await pr.evaluate(() => log("··", "Abruf " + hsU("/quad/test?x=1") + " fertig"));
    const lg = await pr.evaluate(() => document.getElementById("log").textContent);
    ok("Protokoll nennt den Fernzugriff, aber nie den Schlüssel", lg.includes("über Fernzugriff (Gira S1)") && lg.includes("sdaAKey=…") && !lg.includes(KEY) && !lg.includes(ENC), lg.slice(0, 200));
    ok("Schlüssel wird nicht gespeichert; System-Blatt zeigt „Fernzugriff“, kein Link-Knopf", st.info.includes("Fernzugriff (Gira S1)") && !st.rabtn && await pr.evaluate(k => !JSON.stringify(localStorage).includes(k) && !JSON.stringify(sessionStorage).includes(k), KEY));
    const mp = await pr.evaluate(() => [raMap("http://192.168.0.123:4444/bild.jpg?a=1"), raMap("https://192.168.0.7/snap"), raMap("/kamera/hof.jpg"), raMap("https://example.org/x.jpg"), raMap("http://u:p@192.168.0.5/x.jpg")]);
    ok("Kamera-Adressen im Heimnetz werden umgeschrieben, fremde und solche mit Anmeldung nicht", mp[0] === "https://192-168-0-123-h4444-gi0123456.httpaccess.net/bild.jpg?a=1&sdaAKey=" + ENC && mp[1] === "https://192-168-0-7-u-gi0123456.httpaccess.net/snap?sdaAKey=" + ENC
      && mp[2] === ORG + "/kamera/hof.jpg?sdaAKey=" + ENC && mp[3] === "https://example.org/x.jpg" && mp[4] === "http://u:p@192.168.0.5/x.jpg", JSON.stringify(mp).split(ENC).join("…"));
    const lh = await pr.evaluate(() => { const e = document.getElementById("lhost"); return [e.readOnly, e.value, document.getElementById("lra").classList.contains("hidden")].join("|"); });
    ok("Anmeldung: Adresse fest aus der Fernzugriffs-Adresse, Hinweis sichtbar", lh === "true|192.0.2.10:8443|false", lh);
    if (process.env.QC_SHOT) await pr.screenshot({ path: process.env.QC_SHOT + "/verbindung-s1.png", clip: { x: 0, y: 0, width: 1200, height: 120 } });
    ok("keine Seitenfehler", errs.length === 0, JSON.stringify(errs)); await pr.close();
    const pk = await b.newPage(); await pk.route(ORG + "/**", r => r.request().url().split("?")[0].endsWith("/qc.html") ? r.fulfill({ status: 200, contentType: "text/html", body: T("../qc.html") }) : r.abort());
    await pk.goto(ORG + "/opt/hs-client/qc.html");
    ok("ohne Schlüssel in der Adresse: klare Meldung auf der Anmeldeseite", (await pk.textContent("#lmsg")).includes("Authentifizierungsschlüssel")); await pk.close();
    const pl = await start(b, "Demo");
    const ex = await pl.evaluate(() => [RA === null, hsU("/a?b=1"), hsU("/quad/ws", true), raLink("192.168.0.123", "GI-0123456", "AbCdEfG12345XyZ", "/api/v2/uiconfig"), raLink("192.168.0.123:8443", "gi-0123456", "a b", "/x"), raLink("192.168.0.1", "", "k", "/"), raMap("http://192.168.0.9/x.jpg")]);
    ok("lokal unverändert; Adresse nach dem Schema der Gira-Beschreibung (u, Port, ID klein ohne Bindestrich)", ex[0] && ex[1] === "https://hs.test/a?b=1" && ex[2] === "wss://hs.test/quad/ws" && ex[3] === "https://192-168-0-123-u-gi0123456.httpaccess.net/api/v2/uiconfig?sdaAKey=AbCdEfG12345XyZ"
      && ex[4] === "https://192-168-0-123-u8443-gi0123456.httpaccess.net/x?sdaAKey=a%20b" && ex[5] === "" && ex[6] === "http://192.168.0.9/x.jpg", JSON.stringify(ex));
    if (process.env.QC_SHOT) await pl.screenshot({ path: process.env.QC_SHOT + "/verbindung-lokal.png", clip: { x: 0, y: 0, width: 1200, height: 120 } });
    await pl.click("#connic"); ok("Tippen auf das Zeichen öffnet das Blatt „System“", await pl.evaluate(() => document.getElementById("sysdlg").open));
    await pl.click("#rabtn"); await pl.fill("#raid", "GI-0123456"); await pl.fill("#rakey", KEY);
    const ru = await pl.inputValue("#raurl"), rt = await pl.getAttribute("#raurl", "type");
    ok("System-Blatt: „Fernzugriff über Gira S1“ bildet die Adresse für unterwegs, verdeckt angezeigt", ru === "https://hs-test-u-gi0123456.httpaccess.net/opt/hs-client/qc.html?sdaAKey=" + ENC && rt === "password", ru.split(ENC).join("…") + " " + rt);
    await pl.click('#radlg button[value="x"]');
    ok("nach dem Schließen sind die Felder leer, nichts gespeichert", await pl.evaluate(k => !document.getElementById("rakey").value && !document.getElementById("raurl").value && !JSON.stringify(localStorage).includes(k), KEY)); await pl.close(); }
  console.log("Fernzugriff sichtbar: Knopf auf der Willkommen-Seite, in der App die Seite der Hülle (v0.9.70)");
  { const html = T("../qc.html"), mk = async (ua) => { const cx = await b.newContext(ua ? { userAgent: ua, locale: "de-DE" } : { locale: "de-DE" }), p = await cx.newPage(); p.NAV = [];
      await p.route("https://hs.test/**", r => { const u = new URL(r.request().url()); if (u.pathname.endsWith("/qc.html")) return r.fulfill({ status: 200, contentType: "text/html", body: html });
        if (u.pathname === "/qc-app/fernzugriff") { p.NAV.push(u.pathname); return r.fulfill({ status: 204, body: "" }); } return r.abort(); });
      await p.goto("https://hs.test/opt/hs-client/qc.html"); return p; };
    const pb = await mk(null);
    ok("Browser: Knopf „Fernzugriff über Gira S1 …“ sichtbar unter „Verbinden“", await pb.isVisible("#lrabtn") && (await pb.textContent("#lrabtn")).includes("Fernzugriff über Gira S1"));
    ok("Zeichen in beiden Kopfzeilen: lokal (Haus)", await pb.evaluate(() => ["connic", "cl-conn"].every(i => { const e = document.getElementById(i); return e.dataset.c === "lokal" && e.title.includes("lokal") && e.querySelectorAll("path").length === 2; })));
    { const ps = await b.newPage(), O = "https://192-0-2-10-u-gi0123456.httpaccess.net"; await ps.route(O + "/**", r => r.request().url().split("?")[0].endsWith("/qc.html") ? r.fulfill({ status: 200, contentType: "text/html", body: html }) : r.abort());
      await ps.goto(O + "/opt/hs-client/qc.html?sdaAKey=abc");
      ok("über die Fernzugriffs-Adresse: Zeichen „Gira S1“ (Wolke)", await ps.evaluate(() => ["connic", "cl-conn"].every(i => { const e = document.getElementById(i); return e.dataset.c === "s1" && e.title.includes("Gira S1") && e.querySelectorAll("path").length === 1; }))); await ps.close(); }
    await pb.fill("#lhost", ""); await pb.click("#lrabtn");
    ok("ohne Adresse: Hinweis statt Adresse", await pb.evaluate(() => document.getElementById("radlg").open && document.getElementById("raerr").textContent.includes("Adresse des HomeServers")));
    await pb.click('#radlg button[value="x"]'); await pb.fill("#lhost", "192.0.2.10:8443"); await pb.click("#lrabtn"); await pb.fill("#raid", "GI-0123456"); await pb.fill("#rakey", "abc");
    ok("vor der Anmeldung: Adresse für unterwegs aus dem Feld HomeServer", await pb.inputValue("#raurl") === "https://192-0-2-10-u8443-gi0123456.httpaccess.net/opt/hs-client/qc.html?sdaAKey=abc", "");
    await pb.context().close();
    const UA = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36 ";
    const pa = await mk(UA + "QC-Client-Android/3"); await pa.click("#lrabtn"); await pa.waitForTimeout(400);
    ok("Android-App (Hülle a3): Knopf ruft die Seite der App auf, kein Dialog im Client", pa.NAV.length === 1 && await pa.evaluate(() => !document.getElementById("radlg").open && RA_APP)); await pa.context().close();
    const po = await mk(UA + "QC-Client-Android");
    ok("ältere Hülle (kennt die Seite nicht): kein Knopf", !(await po.isVisible("#lrabtn")) && await po.evaluate(() => !RA_BTN)); await po.context().close(); }
  console.log("Fernzugriff: Diagnose, wenn der WebSocket nicht zustande kommt (v0.9.70)");
  { const KEY = "Geheim+Key/9=", O = "https://192-0-2-10-u-gi0123456.httpaccess.net", html = T("../qc.html"), pd = await b.newPage(), seen = [];
    await pd.addInitScript(k => { window.WebSocket = class { constructor() { this.readyState = 0; setTimeout(() => { this.readyState = 3; this.onclose && this.onclose({ code: 1006, reason: "", wasClean: false }); }, 30); } close() {} send() {} };
      window.QCShell = { wsProbe: (pq, v) => "HTTP/1.1 " + (v === "http" ? "101 Switching Protocols" : "403 Forbidden") + " · zu " + location.host + pq }; }, KEY);
    await pd.route(O + "/**", r => { const u = new URL(r.request().url()); if (u.pathname.endsWith("/qc.html")) return r.fulfill({ status: 200, contentType: "text/html", body: html });
      seen.push(u.pathname); return r.fulfill({ status: u.searchParams.get("sdaAKey") === KEY ? (u.pathname === "/quad/ws" ? 400 : 200) : 403, body: "" }); });
    await pd.goto(O + "/opt/hs-client/qc.html?sdaAKey=" + encodeURIComponent(KEY)); await pd.fill("#luser", "Demo"); await pd.fill("#lpass", "PwGeheim1"); await pd.click('#lform button[type="submit"]');
    await pd.waitForSelector("#ldiagbox:not(.hidden)", { timeout: 8000 });
    const dg = await pd.textContent("#ldiag"), lm = await pd.textContent("#lmsg");
    ok("Diagnose nennt den Status mit und ohne Schlüssel und den Abruf der WebSocket-Adresse", dg.includes("Abruf mit Schlüssel: HTTP 200") && dg.includes("Abruf ohne Schlüssel: HTTP 403") && dg.includes("WebSocket-Adresse als gewöhnlicher Abruf: HTTP 400") && dg.includes("Code 1006"), dg.slice(0, 600));
    ok("in der App: vier Aufbau-Versuche der Hülle mit Antwortzeile", (dg.match(/WebSocket-Aufbau durch die App/g) || []).length === 4 && dg.includes("mit Origin: HTTP/1.1 403 Forbidden") && dg.includes("(Prüfart h): HTTP/1.1 101"), dg);
    ok("Diagnose enthält weder Schlüssel noch Passwort, Anmeldung oder Fernzugriffs-Adresse", !dg.includes(KEY) && !dg.includes(encodeURIComponent(KEY)) && !dg.includes("PwGeheim1") && !dg.includes(Buffer.from("Demo:PwGeheim1").toString("base64")) && !dg.includes("gi0123456") && dg.includes("authorization=…"), dg);
    ok("Meldung spricht vom Fernzugriff; Form des Schlüssels grob genannt", lm.includes("Fernzugriff (Gira S1)") && dg.includes("Schlüssel: 12 bis 24 Zeichen, Sonderzeichen ja, Leerzeichen nein · Fernzugriffs-ID: 9 Zeichen"), lm + dg.slice(0, 500)); await pd.close();
    const p4 = await b.newPage(); await p4.addInitScript(() => { window.WebSocket = class { constructor() { setTimeout(() => this.onclose && this.onclose({ code: 1006, reason: "", wasClean: false }), 30); } close() {} send() {} }; });
    await p4.route(O + "/**", r => new URL(r.request().url()).pathname.endsWith("/qc.html") ? r.fulfill({ status: 200, contentType: "text/html", body: html }) : r.fulfill({ status: 401, contentType: "text/plain", body: "19: Authentication required." }));
    await p4.goto(O + "/opt/hs-client/qc.html?sdaAKey=" + encodeURIComponent(KEY)); await p4.fill("#luser", "Demo"); await p4.fill("#lpass", "x"); await p4.click('#lform button[type="submit"]');
    await p4.waitForSelector("#ldiagbox:not(.hidden)", { timeout: 8000 });
    const d4 = await p4.textContent("#ldiag"), m4 = await p4.textContent("#lmsg");
    ok("Dienst antwortet 401: Meldung nennt den abgelehnten Schlüssel und das Geräteportal; Versuch ohne Kodierung steht in der Diagnose", m4.includes("nimmt den Authentifizierungsschlüssel nicht an") && m4.includes("Aktivierungscode") && d4.includes("Abruf mit Schlüssel: HTTP 401") && d4.includes("ohne Kodierung der Sonderzeichen: HTTP 401") && !d4.includes(KEY), m4 + d4.slice(0, 400)); await p4.close(); }
  console.log("Android-App: Anmeldung und Einstellungen gelten für beide Wege – gemeinsamer Speicher der Hülle (v0.9.70)");
  { const html = T("../qc.html"), UA5 = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36 QC-Client-Android/5", shell = {}, bad = [];
    const cx = await b.newContext({ userAgent: UA5, locale: "de-DE" });
    const open = async (org, q) => { const p = await cx.newPage(); await p.addInitScript(() => { window.WebSocket = class { constructor() { setTimeout(() => this.onclose && this.onclose({ code: 1006, reason: "", wasClean: false }), 30); } close() {} send() {} }; });
      await p.route(org + "/**", async r => { const u = new URL(r.request().url()), h = await r.request().allHeaders();
        if (u.pathname.endsWith("/qc.html")) return r.fulfill({ status: 200, contentType: "text/html", body: html });
        if (u.pathname === "/qc-app/store") { if (!String(h["referer"] || "").startsWith(org + "/qc-app/qc.html")) bad.push(h["referer"] ? "fremd" : "fehlt");
          if (h["x-qc-k"]) { const k = decodeURIComponent(h["x-qc-k"]); if (h["x-qc-d"]) delete shell[k]; else shell[k] = decodeURIComponent(h["x-qc-v"]); return r.fulfill({ status: 204, body: "" }); }
          return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(shell) }); }
        return r.abort(); });
      await p.goto(org + "/qc-app/qc.html" + q); return p; };
    const L = "https://192.0.2.10", R = "https://192-0-2-10-u-gi0123456.httpaccess.net";
    const p1 = await open(L, "");
    ok("in der App ist „Passwort merken“ vorgewählt", await p1.isChecked("#lremember"));
    await p1.evaluate(() => { store.set("login", { host: "192.0.2.10", user: "Demo", pass: "PwGeheim1" }); store.set("zoom", 30); store.set("favs", ["a"]); store.del("favs"); store.set("gross", "x".repeat(5000)); });
    await p1.waitForTimeout(300);
    ok("Einträge landen bei der Hülle, Löschen auch; große Zwischenspeicher nicht", shell.login && JSON.parse(shell.login).user === "Demo" && shell.zoom === "30" && !("favs" in shell) && !("gross" in shell), Object.keys(shell).join(","));
    await p1.close();
    const p2 = await open(R, "?sdaAKey=abc"); await p2.waitForTimeout(300);
    const r2 = await p2.evaluate(() => ({ u: document.getElementById("luser").value, pw: document.getElementById("lpass").value.length, z: ZM_P, ls: localStorage.getItem("hsc.zoom") }));
    ok("über die Fernzugriffs-Adresse (andere Herkunft): Benutzer, gemerktes Passwort und Größe sind da", r2.u === "Demo" && r2.pw === 9 && r2.z === 30 && r2.ls === "30", JSON.stringify(r2));
    await p2.waitForSelector("#ldiagbox:not(.hidden)", { timeout: 8000 }); await p2.waitForTimeout(200);
    ok("Fehlversuch ohne erreichbaren HomeServer: gemerktes Passwort bleibt", JSON.parse(shell.login).pass === "PwGeheim1" && await p2.evaluate(() => store.get("login", {}).pass === "PwGeheim1"), shell.login.replace(/PwGeheim1/, "…"));
    ok("Aufrufe an den Speicher nennen die eigene Seite als Referer", bad.length === 0, bad.join(",")); await p2.close(); await cx.close(); }
  console.log("Android-App: Wechsel zwischen direkt und Fernzugriff ohne Neuladen (v0.9.73)");
  { const pw = await start(b, "Demo");
    const r0 = await pw.evaluate(() => ({ ra: RA === null && RA2 === null, c: document.getElementById("connic").dataset.c }));
    ok("im Browser: kein zweiter Weg, Zeichen „lokal“", r0.ra && r0.c === "lokal", JSON.stringify(r0));
    const RAO = "https://hs-test-u-gi0123456.httpaccess.net", alt = []; let raUp = true; pw.on("request", q => { if (q.url().includes("/qc-app/fernzugriff-alt")) alt.push(1); });
    await pw.route(RAO + "/**", r => raUp ? r.fulfill({ status: 500, headers: { "access-control-allow-origin": "*" }, body: "" }) : r.abort());
    await pw.evaluate(() => { window.__mark = 1; go("r:" + P_.floors[0].rooms[0].id); window.__seen = []; const W = window.WebSocket; window.WebSocket = class extends W { constructor(u) { super(u); window.__seen.push(u); } };
      RA2 = { host: location.host, val: "u", id: "gi0123456", key: "Ge+heim/1=", base: "hs-test-u-gi0123456.httpaccess.net" }; lanUp = async () => false; });
    const before = await pw.evaluate(() => cur);
    await pw.evaluate(() => qcNet()); await pw.waitForTimeout(400);
    const r1 = await pw.evaluate(() => ({ u: window.__seen.slice(-1)[0] || "", c: document.getElementById("connic").dataset.c, cl: document.getElementById("cl-conn").dataset.c, mark: window.__mark, cur, ban: document.getElementById("banner").classList.contains("hidden"),
      pr: hsU("/quad/client/client_project.xml?1"), log: document.getElementById("log").textContent }));
    ok("HomeServer antwortet nicht im Netz: WebSocket geht über den Fernzugriff, Schlüssel hängt an", r1.u.startsWith("wss://hs-test-u-gi0123456.httpaccess.net/quad/ws?authorization=") && r1.u.endsWith("&sdaAKey=" + encodeURIComponent("Ge+heim/1=")), r1.u.replace(/=[^&]+/g, "=…"));
    ok("Abrufe gehen an dieselbe Fernzugriffs-Adresse", r1.pr === "https://hs-test-u-gi0123456.httpaccess.net/quad/client/client_project.xml?1&sdaAKey=" + encodeURIComponent("Ge+heim/1="));
    ok("kein Neuladen, dieselbe Seite, kein Hinweis-Balken, Zeichen in beiden Ansichten „s1“", r1.mark === 1 && r1.cur === before && r1.ban && r1.c === "s1" && r1.cl === "s1", JSON.stringify({ m: r1.mark, c: r1.c, cl: r1.cl, ban: r1.ban }));
    ok("Schlüssel steht nicht im Protokoll", !r1.log.includes("Ge+heim") && !r1.log.includes(encodeURIComponent("Ge+heim/1=")) && r1.log.includes("Weg: über den Fernzugriff"));
    await pw.evaluate(() => { lanUp = async () => true; qcNet(); }); await pw.waitForTimeout(400);
    const r2 = await pw.evaluate(() => ({ u: window.__seen.slice(-1)[0] || "", c: document.getElementById("connic").dataset.c, mark: window.__mark, cur }));
    ok("HomeServer antwortet wieder im Netz: zurück auf direkt, weiter ohne Neuladen", r2.u.startsWith("wss://hs.test/quad/ws?") && !r2.u.includes("sdaAKey") && r2.c === "lokal" && r2.mark === 1 && r2.cur === before, r2.u.replace(/=[^&]+/g, "=…"));
    const n = await pw.evaluate(() => window.__seen.length); await pw.evaluate(() => qcNet()); await pw.waitForTimeout(300);
    ok("Weg unverändert und Verbindung steht: keine neue Verbindung", await pw.evaluate(() => window.__seen.length) === n);
    ok("solange Abrufe über den Fernzugriff antworten: kein Rückfall", alt.length === 0);
    raUp = false; await pw.evaluate(() => { lanUp = async () => false; qcNet(); }); await pw.waitForTimeout(900);
    ok("Abrufe über den Fernzugriff scheitern (keine Freigabe): Rückfall – die Hülle soll die Seite über den Fernzugriff laden", alt.length === 1, String(alt.length));
    await pw.close(); }
  console.log("Fernzugriff im Browser eintragen, auch für die lokal geöffnete Datei (v0.9.84)");
  { const pr = await start(b, "Demo"), KEY = "Ge+heim/84=", ENC = encodeURIComponent(KEY), RAO = "https://hs-test-u-gi0123456.httpaccess.net", alt = []; let raUp = true;
    pr.on("request", q => { if (q.url().includes("/qc-app/")) alt.push(q.url()); });
    await pr.route(RAO + "/**", r => raUp ? r.fulfill({ status: 500, headers: { "access-control-allow-origin": "*" }, body: "" }) : r.abort());
    await pr.evaluate(() => { window.__seen = []; const W = window.WebSocket; window.WebSocket = class extends W { constructor(u) { super(u); window.__seen.push(u); } }; });
    const use = async keep => { await openSys(pr); await pr.click("#rabtn"); await pr.fill("#raid", "GI-0123456"); await pr.fill("#rakey", KEY); if (keep) await pr.check("#rakeep"); else await pr.uncheck("#rakeep"); await pr.click("#rause"); };
    await use(false);
    const s1 = await pr.evaluate(k => ({ ra2: RA2 && RA2.base, ses: (sessionStorage.getItem("hsc.ra") || "").includes(k), loc: JSON.stringify(localStorage).includes(k), open: document.getElementById("radlg").open, fld: document.getElementById("rakey").value,
      note: !document.getElementById("lra").classList.contains("hidden"), c: document.getElementById("connic").dataset.c }), KEY);
    ok("„Hier verwenden“ ohne Merken: zweiter Weg eingetragen, Schlüssel nur im Tab, Felder geleert, Verbindung bleibt direkt", s1.ra2 === "hs-test-u-gi0123456.httpaccess.net" && s1.ses && !s1.loc && !s1.open && !s1.fld && s1.note && s1.c === "lokal", JSON.stringify(s1));
    await pr.evaluate(() => { lanUp = async () => false; qcNet(); }); await pr.waitForTimeout(400);
    const s2 = await pr.evaluate(() => ({ u: window.__seen.slice(-1)[0] || "", c: document.getElementById("connic").dataset.c, log: document.getElementById("log").textContent, app: !document.getElementById("app").classList.contains("hidden") }));
    ok("HomeServer antwortet nicht direkt: WebSocket über den Fernzugriff, Zeichen „s1“, Visu bleibt", s2.u.startsWith("wss://hs-test-u-gi0123456.httpaccess.net/quad/ws?authorization=") && s2.u.endsWith("&sdaAKey=" + ENC) && s2.c === "s1" && s2.app, s2.u.replace(/=[^&]+/g, "=…") + " " + s2.c);
    ok("Schlüssel steht nicht im Protokoll", !s2.log.includes("Ge+heim") && !s2.log.includes(ENC));
    ok("Fernzugriffs-Adresse aus dem eingetragenen HomeServer samt Port (nicht aus der Adresse der Seite)", await pr.evaluate(() => { const r = raMake("192.0.2.10:8443", { id: "gi0123456", key: "k" }); return r.base + "|" + r.host; }) === "192-0-2-10-u8443-gi0123456.httpaccess.net|192.0.2.10:8443");
    await use(true);
    const s3 = await pr.evaluate(k => ({ loc: (localStorage.getItem("hsc.ra") || "").includes(k), stat: "" }), KEY);
    await openSys(pr); await pr.click("#rabtn"); const st = await pr.textContent("#rastat"), delVis = await pr.isVisible("#radel");
    ok("mit Merken: im Speicher des Browsers; der Dialog sagt das und bietet „Entfernen“", s3.loc && st.includes("gemerkt") && delVis, st);
    await pr.click("#radel"); await pr.waitForTimeout(400);
    const s4 = await pr.evaluate(k => ({ any: JSON.stringify(localStorage).includes(k) || (sessionStorage.getItem("hsc.ra") || "").includes(k), ra2: RA2, ra: RA, u: window.__seen.slice(-1)[0] || "", c: document.getElementById("connic").dataset.c, note: document.getElementById("lra").classList.contains("hidden") }), KEY);
    ok("„Entfernen“: Schlüssel aus beiden Speichern weg, Verbindung wieder direkt", !s4.any && s4.ra2 === null && s4.ra === null && s4.u.startsWith("wss://hs.test/quad/ws?") && !s4.u.includes("sdaAKey") && s4.c === "lokal" && s4.note, JSON.stringify({ any: s4.any, c: s4.c }));
    await use(false); raUp = false; await pr.evaluate(() => { lanUp = async () => false; qcNet(); }); await pr.waitForTimeout(900);
    const s5 = await pr.evaluate(() => ({ login: !document.getElementById("login").classList.contains("hidden"), msg: document.getElementById("lmsg").textContent, btn: !document.getElementById("lraopen").classList.contains("hidden") }));
    ok("Fernzugriff lässt Abrufe von dieser Seite nicht zu: verständliche Meldung und Knopf zum Laden vom HomeServer, kein Aufruf an eine Hülle", s5.login && s5.msg.includes("Abrufe von dieser Seite") && s5.btn && alt.length === 0 && !s5.msg.includes("Ge+heim"), JSON.stringify(s5) + " " + alt.length);
    await pr.close(); }
  console.log("Nach dem Neuladen weiter auf derselben Seite statt auf der Startseite (v0.9.71)");
  { const pw = await start(b, "Demo");
    await pw.evaluate(() => { store.set("start", "m"); go("m:0"); const r = P_.floors[0].rooms[0].id; go("r:" + r); CL.top[cur] = 2; renderView(); });
    await pw.waitForTimeout(150);
    const want = await pw.evaluate(() => ({ cur, rs: store.get("resume", null) }));
    ok("Seite, Blätter-Stand und Verlauf werden gemerkt", want.rs && want.rs.cur === want.cur && want.rs.top === 2 && want.rs.hist.includes("m:0") && want.cur.startsWith("r:"), JSON.stringify(want.rs));
    await pw.evaluate(() => { const l = store.get("login", {}); l.pass = cfg.pass; store.set("login", l); }); await pw.reload(); await pw.waitForFunction(() => !document.getElementById("app").classList.contains("hidden") && typeof startApplied !== "undefined" && startApplied, null, { timeout: 8000 });
    const got = await pw.evaluate(() => ({ cur, top: CL.top[cur], hist: (CL.hist || []).slice(), start: store.get("start", "m"), log: document.getElementById("log").textContent.includes("weiter auf der zuletzt geöffneten Seite") }));
    ok("nach dem Neuladen: dieselbe Seite, derselbe Stand, „zurück“ führt ins Menü – trotz Startseite „Menü“", got.cur === want.cur && got.top === 2 && got.hist.includes("m:0") && got.start === "m" && got.log, JSON.stringify(got));
    await pw.evaluate(() => { const s = store.get("resume"); s.t = Date.now() - 31 * 60000; resumeLast = JSON.stringify({}); localStorage.setItem("hsc.resume", JSON.stringify(s)); startApplied = false; resumeSave = () => {}; });
    await pw.reload(); await pw.waitForFunction(() => !document.getElementById("app").classList.contains("hidden") && typeof startApplied !== "undefined" && startApplied, null, { timeout: 8000 });
    ok("Stand älter als 30 Minuten: es gilt die eingestellte Startseite", await pw.evaluate(() => cur) === "m:0", await pw.evaluate(() => cur));
    await pw.evaluate(() => { WSI.onclose({ code: 1006, reason: "", wasClean: false }); });
    ok("Protokoll nennt die Dauer bis zum Abbruch", /getrennt, Code 1006 nach \d+ s/.test(await pw.textContent("#log"))); await pw.close(); }
  console.log("Größe der Darstellung: Regler im System-Blatt (v0.9.67)");
  { const pz = await start(b, "Demo"), shot = process.env.QC_SHOT;
    const m = () => pz.evaluate(() => { const d = document.documentElement, r = document.getElementById("sysbtn").getBoundingClientRect();
      return { bw: Math.round(r.width * 10) / 10, nar: d.classList.contains("nar"), one: d.classList.contains("one"), zm: d.style.getPropertyValue("--zm"), over: d.scrollWidth > innerWidth + 1 }; });
    const setz = v => pz.evaluate(v => { const r = document.getElementById("zmsel"); r.value = v; r.dispatchEvent(new Event("input", { bubbles: true })); r.dispatchEvent(new Event("change", { bubbles: true })); }, v);
    const a0 = await m(); await pz.click("#sysbtn");
    ok("Regler „Größe“ steht auf 0 % (Standard, Darstellung unverändert)", (await pz.inputValue("#zmsel")) === "0" && (await pz.textContent("#zm0")) === "0 %" && a0.bw === 40 && a0.zm === "" && !a0.nar, JSON.stringify(a0));
    await setz(50); const t5 = await pz.textContent("#zm0"); await pz.click("#sysx"); const a5 = await m();
    ok("+50 %: alles rund 1,41-mal so groß, nichts ragt über den Rand", t5 === "+50 %" && Math.abs(a5.bw - 56.6) < 0.5 && a5.zm === "1.4142" && !a5.over && !a5.nar, t5 + " " + JSON.stringify(a5));
    await pz.setViewportSize({ width: 400, height: 860 }); await pz.waitForTimeout(300); const h5 = await m();
    ok("Handy-Breite mit +50 %: einspaltig, nichts ragt über den Rand", h5.nar && h5.one && !h5.over, JSON.stringify(h5));
    if (shot) await pz.screenshot({ path: shot + "/groesse-plus50-handy.png" });
    await pz.click("#menubtn"); await pz.waitForTimeout(350);
    const nv = await pz.evaluate(() => { const r = document.getElementById("nav").getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; });
    ok("Seitenleiste klappt am Handy auch vergrößert über die Bildschirmhöhe auf", nv[0] === 0 && nv[1] === 0 && Math.abs(nv[2] - 300) <= 2 && Math.abs(nv[3] - 860) <= 2, nv.join(","));
    if (shot) await pz.screenshot({ path: shot + "/groesse-plus50-leiste.png" });
    await pz.evaluate(() => document.getElementById("nav").classList.remove("open")); await pz.waitForTimeout(300); await pz.click("#sysbtn"); await pz.waitForTimeout(200);
    const sd = await pz.evaluate(() => { const r = document.getElementById("sysdlg").getBoundingClientRect(); return [Math.round(r.left), Math.round(r.width), Math.round(r.bottom), r.top >= 0]; });
    ok("System-Blatt passt vergrößert aufs Handy", sd[0] === 0 && Math.abs(sd[1] - 400) <= 2 && sd[2] <= 861 && sd[3], sd.join(","));
    if (shot) await pz.screenshot({ path: shot + "/groesse-plus50-system.png" });
    await pz.click("#zm0"); const z0 = [await pz.inputValue("#zmsel"), await pz.textContent("#zm0")].join("|"); await pz.click("#sysx"); const b0 = await m();
    ok("Tipp auf die Zahl stellt auf Standard zurück", z0 === "0|0 %" && b0.zm === "" && b0.bw === 40, z0 + " " + JSON.stringify(b0));
    await pz.setViewportSize({ width: 1200, height: 900 }); await pz.waitForTimeout(300); await pz.click("#sysbtn"); await setz(100); await pz.click("#sysx"); const a1 = await m();
    ok("+100 %: doppelte Größe, breites Fenster wechselt in die schmale Aufteilung", a1.bw === 80 && a1.nar && !a1.one && !a1.over, JSON.stringify(a1));
    await pz.click("#sysbtn"); await setz(-100); const tm = await pz.textContent("#zm0"); await pz.click("#sysx"); const am = await m();
    ok("−100 %: halbe Größe", tm === "\u2212100 %" && am.bw === 20 && am.zm === "0.5000" && !am.nar, tm + " " + JSON.stringify(am));
    await pz.reload(); await pz.waitForTimeout(600);
    ok("Größe bleibt nach dem Neuladen erhalten", (await pz.evaluate(() => document.documentElement.style.getPropertyValue("--zm"))) === "0.5000"); await pz.close(); }
  pg = await start(b, "Gast");
  ok("Gast sieht Gruppe-1-Einträge nicht", await pg.locator("#grid .mcard", { hasText: "Garten" }).count() === 0);
  ok("Unterseite Extras sichtbar", await pg.locator("#grid .mcard", { hasText: "Extras" }).count() === 1);
  await pg.close();
  console.log("Englische Beschriftung, umschaltbar (v0.9.87)");
  { // Gerät mit englischer Sprache: Anmeldung englisch, Schalter unten rechts, Wahl wird gemerkt
    const pe = await b.newPage({ viewport: { width: 420, height: 900 }, locale: "en-GB" });
    await pe.route("https://hs.test/**", r => r.request().url().split("?")[0].endsWith("/qc.html") ? r.fulfill({ status: 200, contentType: "text/html", body: T("../qc.html") }) : r.abort());
    await pe.goto("https://hs.test/qc.html");
    const le = () => pe.evaluate(() => [document.documentElement.lang, document.querySelector("#login h1").textContent, document.querySelector('label[for="lpass"]').textContent,
      document.querySelector('[data-clr="lhost"]').getAttribute("aria-label"), document.getElementById("llang").textContent, localStorage.getItem("hsc.lang")].join("|"));
    const e1 = await le(); ok("Gerätesprache Englisch: Anmeldung englisch (Texte und aria-label), nichts gemerkt", e1 === "en|Welcome|Password|Clear HomeServer|Deutsch|", e1);
    if (process.env.QC_SHOT) await pe.screenshot({ path: process.env.QC_SHOT + "/englisch-anmeldung.png" });
    await pe.click("#llang"); const e2 = await le(); ok("Schalter auf der Anmeldung: zurück auf Deutsch, Wahl gemerkt", e2 === 'de|Willkommen|Passwort|HomeServer leeren|English|"de"', e2);
    await pe.reload(); const e3 = await le(); ok("gemerkte Sprache geht vor der Gerätesprache", e3.startsWith("de|Willkommen|"), e3); await pe.close(); }
  { const pl = await start(b, "Demo");                              // Gerätesprache Deutsch: bleibt deutsch, bis im Blatt „System“ umgeschaltet wird
    const nav = () => pl.evaluate(() => [document.documentElement.lang, document.querySelector('#nav button[data-v="fav"]').firstChild.data, document.querySelector('#nav button[data-v="r:13"]').firstChild.data,
      [...document.querySelectorAll("#sysbody label")].map(l => l.firstChild.textContent.trim()).slice(0, 2).join("/"), document.getElementById("menubtn").title].join("|"));
    const d1 = await nav(); ok("Gerätesprache Deutsch: Oberfläche deutsch", d1 === "de|Favoriten|Küche|Startseite/Ansicht|Seitenleiste ein-/ausblenden", d1);
    await sel(pl, "#langsel", "en"); await pl.waitForTimeout(100);
    const d2 = await nav(); ok("System → Sprache: Englisch ohne Neuladen; Raumnamen aus dem Projekt bleiben", d2 === "en|Favourites|Küche|Start page/View|Show/hide sidebar", d2);
    await pl.click('#nav button[data-v="r:13"]'); await pl.waitForTimeout(200);
    const nm = await pl.evaluate(() => [...document.querySelectorAll("#grid .card .name")].map(e => e.textContent).join("|"));
    await sel(pl, "#langsel", "de"); await pl.waitForTimeout(100);
    const nd = await pl.evaluate(() => [...document.querySelectorAll("#grid .card .name")].map(e => e.textContent).join("|"));
    ok("Namen der Funktionen sind in beiden Sprachen gleich", nm.length > 0 && nm === nd, nm + " ≠ " + nd);
    const d3 = await nav(); ok("zurück auf Deutsch: alle Texte wieder wie vorher", d3 === d1, d3);
    await sel(pl, "#langsel", "en"); await openSys(pl); await pl.waitForTimeout(100); if (process.env.QC_SHOT) await pl.screenshot({ path: process.env.QC_SHOT + "/englisch-system.png" });
    await pl.evaluate(() => document.getElementById("sysdlg").close());
    const tr = await pl.evaluate(() => ["Zeilen am Handy: zweizeilig", "Quer am Handy: 1 Fenster, volle Breite", "3 von 5 Meldungen · Stand 09:57 · aktualisiert alle 30 s", "Vorlage 1-106 fehlt", "Temperatur: 20,0 °C",
      "Kamera verlangt eine Anmeldung (Basic). Die Zugangsdaten aus dem Experten kann nur der Windows-QuadClient verwenden – ein Browser darf sich bei einem Kamerabild nicht selbst anmelden. Der eingetragene Kamera-Proxy ist nicht erreichbar (HTTP 401).",
      "Wohnzimmer Decke", "Verbindung unterbrochen – neuer Versuch in 3 s"].map(L));
    ok("zusammengesetzte Texte: Name und Wert, Zähler, mehrere Sätze; Unbekanntes bleibt", tr[0] === "Rows on phone: two lines" && tr[1] === "Landscape on phone: 1 pane, full width"
      && tr[2] === "3 of 5 messages · as of 09:57 · refreshes every 30 s" && tr[3] === "Template 1-106 missing" && tr[4] === "Temperature: 20,0 °C" && tr[5].startsWith("The camera requires a login (Basic). Only the Windows QuadClient")
      && tr[5].endsWith("The configured camera proxy is not reachable (HTTP 401).") && tr[6] === "Wohnzimmer Decke" && tr[7] === "Connection lost – retrying in 3 s", JSON.stringify(tr));
    await sel(pl, "#uisel", "classic"); await pl.waitForTimeout(500);
    const c1 = await pl.evaluate(() => [...document.querySelectorAll("#cl-nav button")].slice(0, 3).map(x => x.textContent).join("/") + "|" + document.querySelector('#cl-sys [data-sysa="lang"]').textContent
      + "|" + document.querySelector('#cl-sys [data-sysa="land"]').textContent + "|" + document.querySelector('#cl-sys [data-sysa="logout"]').textContent);
    ok("Klassisch englisch: Leiste und System-Menü, Sprachschalter im Menü", c1 === "Menu/Plugins/Favourites|Language: English|Landscape on phone: 2 panes|Sign out", c1);
    await pl.click('#cl-nav [data-sys="1"]'); await pl.waitForTimeout(150); if (process.env.QC_SHOT) await pl.screenshot({ path: process.env.QC_SHOT + "/englisch-klassisch.png" });
    await pl.evaluate(() => document.querySelector('#cl-sys [data-sysa="lang"]').click()); await pl.waitForTimeout(200);
    const c2 = await pl.evaluate(() => [...document.querySelectorAll("#cl-nav button")].slice(0, 3).map(x => x.textContent).join("/") + "|" + document.querySelector('#cl-sys [data-sysa="lang"]').textContent
      + "|" + document.querySelector('#cl-sys [data-sysa="land"]').textContent + "|" + localStorage.getItem("hsc.lang"));
    ok("Klassisch: Tipp auf „Language“ schaltet zurück auf Deutsch und merkt es", c2 === 'Menü/Plugins/Favoriten|Sprache: Deutsch|Quer am Handy: 2 Fenster|"de"', c2);
    await pl.close(); }
  console.log("Rückmeldung des ersten Testers (v0.9.91)");
  { const pt = await start(b, "Demo"); await pt.waitForTimeout(300);
    // Zählerfarbe in „Modern“
    const cnt = await pt.evaluate(async () => { WSI.onmessage({ data: "1|902|5|0" }); await new Promise(r => setTimeout(r, 50));
      const h = c => menuTile({ id: "x", t1: "Zähler", t2: "", ico: "", group: "0", cmds: [{ type: "3", room: "1" }], state: { type: "3", tag: "902", cc: c } });
      return { rot: /class="cnt" style="background:#E43B3B;color:#fff"/.test(h("1")), gruen: /class="cnt">5</.test(h("2")), ohne: /class="cnt">5</.test(h(null)) }; });
    ok("Modern: Zähler der Menükachel in der eingestellten Farbe (rot), grün und ohne Angabe wie bisher", cnt.rot && cnt.gruen && cnt.ohne, JSON.stringify(cnt));
    // Zurück der Hülle
    const bk = await pt.evaluate(async () => { const r = {}; go("m:0"); CL.hist = []; r.top = qcBack(); go("r:" + P_.floors[0].rooms[0].id); r.room = cur; r.b1 = qcBack(); r.cur1 = cur; r.b2 = qcBack();
      document.getElementById("sysdlg").showModal(); r.dlg = qcBack(); r.open = document.getElementById("sysdlg").open; r.cur2 = cur; return r; });
    ok("qcBack: im Hauptmenü false (App schließt), im Raum eine Ebene zurück, danach wieder false", bk.top === false && /^r:/.test(bk.room) && bk.b1 === true && bk.cur1 === "m:0" && bk.b2 === false, JSON.stringify(bk));
    ok("qcBack: ein offener Dialog wird zuerst geschlossen, die Seite bleibt", bk.dlg === true && bk.open === false && bk.cur2 === "m:0", JSON.stringify(bk));
    // Lebenszeichen nach der Rückkehr
    const n0 = await pt.evaluate(() => { window.__n = WSN; SENT = []; resumeT = 0; qcResume(); return SENT.filter(x => x.startsWith("80|")).length; });
    await pt.waitForTimeout(3400);
    const n1 = await pt.evaluate(() => WSN - window.__n);
    ok("Rückkehr aus dem Hintergrund: offener Socket bekommt ein Lebenszeichen; antwortet der HS, bleibt die Verbindung", n0 === 1 && n1 === 0, n0 + "/" + n1);
    await pt.evaluate(() => { window.WS_MUTE = true; resumeT = 0; qcResume(); }); await pt.waitForTimeout(3600);
    const n2 = await pt.evaluate(() => ({ n: WSN - window.__n, log: document.getElementById("log").textContent.includes("keine Antwort auf das Lebenszeichen") }));
    ok("bleibt die Antwort 3 s aus, verbindet der Client still neu (statt auf das Betriebssystem zu warten)", n2.n === 1 && n2.log, JSON.stringify(n2));
    await pt.evaluate(() => { window.WS_MUTE = false; });
    // Anmeldung nach einem Abbruch nicht bestätigt: erst zügig wiederholen, nicht gleich 90 s mit „Passwort geändert?“
    const sf = await pt.evaluate(() => { const r = [], T = () => document.getElementById("conn") ? document.getElementById("conn").textContent : document.body.innerText.match(/[^\n]*neuer Versuch in \d+ s/)?.[0] || "";
      resumeT = 0; resumeQuick = true; noHello = 0; r.push(softFail()); r.push(T()); r.push(softFail()); r.push(T()); r.push(softFail()); clearTimeout(retryTimer); clearInterval(tickTimer); noHello = 0; return r; });
    ok("nach einer gelungenen Anmeldung: zwei zügige Neuversuche (5 s, 15 s) mit neutralem Text, erst der dritte wartet lang", sf[0] === true && sf[2] === true && sf[4] === false && /Verbindung wird neu aufgebaut.*5 s/.test(sf[1]) && /Verbindung wird neu aufgebaut.*1[45] s/.test(sf[3]) && !/Passwort/.test(sf[1] + sf[3]), JSON.stringify(sf));
    await pt.evaluate(() => connectNow()); await pt.waitForTimeout(400);
    // zweite, längere Probe, bevor eine direkte Verbindung dem Fernzugriff weicht
    const l2 = await pt.evaluate(async () => { const o = lanUp, c = []; lanUp = async ms => { c.push(ms || 1200); return c.length > 1; }; const a = await lanUp2(), n = c.slice(); c.length = 0; const keep = RA; RA = {}; const b2 = await lanUp2(); RA = keep; lanUp = o; return { a, n, b2, m: c.length }; });
    ok("direkte Verbindung: verfehlt die 1,2-s-Probe, folgt eine zweite mit 2,5 s; über den Fernzugriff bleibt es bei einer", l2.a === true && l2.n.join() === "1200,2500" && l2.b2 === false && l2.m === 1, JSON.stringify(l2));
    // Animation
    await pt.emulateMedia({ reducedMotion: "no-preference" });
    const an = await pt.evaluate(async () => { const g = document.getElementById("grid"), r = {}; go("m:0"); go("r:" + P_.floors[0].rooms[0].id); r.f = g.classList.contains("nv-f"); qcBack(); r.b = g.classList.contains("nv-b");
      document.getElementById("sysdlg").showModal(); const s = document.getElementById("animsel"); r.sel = !!s; s.value = "0"; s.dispatchEvent(new Event("change")); document.getElementById("sysdlg").close();
      g.classList.remove("nv-f", "nv-b"); go("r:" + P_.floors[0].rooms[0].id); r.off = !g.classList.contains("nv-f"); r.st = localStorage.getItem("hsc.anim"); r.lab = document.querySelector('#cl-sys [data-sysa="anim"]').textContent; return r; });
    ok("Ebenenwechsel: hinein und zurück mit kurzem Übergang", an.f && an.b, JSON.stringify(an));
    ok("System → „Animation beim Seitenwechsel: aus“ schaltet ihn ab und merkt es; Klassisch zeigt „Animation: aus“", an.sel && an.off && /0/.test(an.st || "") && an.lab === "Animation: aus", JSON.stringify(an));
    await pt.emulateMedia({ reducedMotion: "reduce" });
    const rm = await pt.evaluate(() => { animSet(true); const g = document.getElementById("grid"); g.classList.remove("nv-f", "nv-b"); go("m:0"); return !g.classList.contains("nv-b") && !g.classList.contains("nv-f"); });
    ok("bei „Bewegung reduzieren“ im System entfällt der Übergang", rm);
    await pt.close(); }
  console.log("Seite „Einstellungen“ für beide Ansichten (v0.9.92, ersetzt das klassische System-Menü aus v0.9.89)");
  { const pm = await start(b, "Demo"); await pm.waitForTimeout(300);
    await pm.click("#sysbtn"); await pm.waitForTimeout(150);
    const m = await pm.evaluate(() => { const d = document.getElementById("sysdlg"); return { open: d.open, t: d.querySelector(".sysh b").textContent, h: [...d.querySelectorAll(".sgh")].filter(e => e.getClientRects().length).map(e => e.textContent),
      cl: [...d.querySelectorAll("[data-sysp]")].filter(e => e.getClientRects().length).length, out: d.querySelector("#logout").textContent }; });
    ok("Modern: „System“ öffnet „Einstellungen“ mit den Abschnitten Darstellung, Verbindung und Daten, Diagnose; die Handy-Punkte von „Klassisch“ fehlen", m.open && m.t === "Einstellungen" && m.h.join("|") === "Darstellung|Verbindung und Daten|Diagnose" && m.cl === 0 && m.out === "Abmelden", JSON.stringify(m));
    await pm.selectOption("#uisel", "classic"); await pm.waitForTimeout(600);
    ok("„Ansicht: Klassisch“ schließt die Seite und schaltet um", await pm.isVisible("#classic") && !(await pm.evaluate(() => document.getElementById("sysdlg").open)));
    await pm.click('#cl-nav [data-sys]'); await pm.waitForTimeout(150);
    const c = await pm.evaluate(() => { const d = document.getElementById("sysdlg"); return { open: d.open, old: document.getElementById("cl-sys").classList.contains("hidden"), h: [...d.querySelectorAll(".sgh")].filter(e => e.getClientRects().length).map(e => e.textContent),
      rows: [...d.querySelectorAll("[data-sysp]")].map(e => e.textContent), ui: document.getElementById("uisel").value }; });
    ok("Klassisch: „System“ öffnet dieselbe Seite (kein Aufklappmenü mehr), zusätzlich mit „Klassisch am Handy“", c.open && c.old && c.h.join("|") === "Darstellung|Klassisch am Handy|Verbindung und Daten|Diagnose" && c.ui === "classic", JSON.stringify(c));
    ok("dort stehen Zeilen, Rollen, lange Namen, Linien und Quer mit ihrem Stand", c.rows.length === 5 && /^Zeilen am Handyzweizeilig$/.test(c.rows[0]) && /^Rollen am Handyfrei$/.test(c.rows[1]) && /^Quer am Handy2 Fenster$/.test(c.rows[4]), JSON.stringify(c.rows));
    await pm.click('#sysdlg [data-sysp="rows"]'); await pm.waitForTimeout(150);
    const r = await pm.evaluate(() => ({ t: document.querySelector('#sysdlg [data-sysp="rows"]').textContent, v: CL_ROWM, st: localStorage.getItem("hsc.clrow1"), open: document.getElementById("sysdlg").open }));
    ok("Tipp schaltet weiter (einzeilig), zeigt den neuen Stand und merkt ihn; die Seite bleibt offen", r.t === "Zeilen am Handyeinzeilig" && r.v === 1 && /1/.test(r.st || "") && r.open, JSON.stringify(r));
    const bk = await pm.evaluate(() => ({ b: qcBack(), open: document.getElementById("sysdlg").open }));
    ok("Zurück der App schließt die Seite", bk.b === true && bk.open === false, JSON.stringify(bk));
    await pm.setViewportSize({ width: 400, height: 800 }); await pm.waitForTimeout(400); await pm.click('#cl-nav [data-sys]'); await pm.waitForTimeout(200);
    const f = await pm.evaluate(() => { const d = document.getElementById("sysdlg"), q = d.getBoundingClientRect(); return { l: Math.round(q.left), t: Math.round(q.top), w: Math.round(q.width), h: Math.round(q.height), roll: d.scrollHeight > d.clientHeight + 1, over: document.documentElement.scrollWidth - window.innerWidth }; });
    ok("am Handy füllt sie den Bildschirm und rollt", f.l === 0 && f.t === 0 && f.w === 400 && f.h === 800 && f.roll && f.over <= 0, JSON.stringify(f));
    if (process.env.QC_SHOT) await pm.screenshot({ path: process.env.QC_SHOT + "/einstellungen-handy.png" });
    await pm.evaluate(() => { document.getElementById("sysdlg").scrollTop = 99999; }); await pm.click("#logbtn"); await pm.waitForTimeout(150);
    ok("Klassisch: „Protokoll anzeigen“ zeigt das Protokoll der klassischen Ansicht", await pm.evaluate(() => !document.getElementById("cl-log").classList.contains("hidden") && !document.getElementById("sysdlg").open));
    await pm.evaluate(() => qcBack()); await pm.click('#cl-nav [data-sys]'); await pm.waitForTimeout(150); await pm.selectOption("#uisel", "modern"); await pm.waitForTimeout(300);
    ok("zurück auf „Modern“ über dieselbe Seite", !(await pm.isVisible("#classic")) && await pm.isVisible("#app main"));
    await pm.close(); }
  console.log("Demo ohne HomeServer (v0.9.88)");
  { // Kein HomeServer, kein Netz: alles außer qc.html wird abgewiesen und gezählt; ein echter WebSocket darf nicht entstehen
    const pd = await b.newPage({ viewport: { width: 1200, height: 900 } }), net = [], errs = []; pd.on("pageerror", e => errs.push(e.message)); pd.on("dialog", d => d.accept());
    await pd.addInitScript(() => { window.WSN = 0; window.WebSocket = class { constructor() { window.WSN++; } close() {} }; });
    await pd.route("**/*", r => { const u = r.request().url(); if (u.split("?")[0].endsWith("/qc.html")) return r.fulfill({ status: 200, contentType: "text/html", body: T("../qc.html") }); net.push(u); r.abort(); });
    await pd.goto("https://hs.test/qc.html");
    ok("Anmeldeseite: Knopf „Demo ansehen“, Hinweis „Demo“ noch nicht zu sehen", (await pd.textContent("#ldemo")) === "Demo ansehen" && await pd.isVisible("#ldemo") && !(await pd.isVisible("#demobadge")));
    await pd.click("#ldemo"); await pd.waitForTimeout(1500);
    const d1 = await pd.evaluate(() => [!document.getElementById("app").classList.contains("hidden"), document.querySelector("#nav .brand b").textContent, document.querySelectorAll("#grid .mcard").length,
      document.getElementById("demobadge").textContent, document.getElementById("logout").textContent, WSN].join("|"));
    ok("Demo startet ohne Zugangsdaten: Menü der erfundenen Visu, als Demo gekennzeichnet", d1 === "true|Demo|17|Demo · Werte simuliert ✕|Demo beenden|0" && await pd.isVisible("#demobadge"), d1);
    ok("kein Abruf ins Netz, kein Fehler", net.length === 0 && errs.length === 0, JSON.stringify([net, errs]));
    if (process.env.QC_SHOT) await pd.screenshot({ path: process.env.QC_SHOT + "/demo-menue.png" });
    await pd.click('#nav button[data-v="r:12"]'); await pd.waitForTimeout(300);
    const l0 = await card(pd, "Deckenlicht").textContent(); await pd.evaluate(() => send("110", 0)); await pd.waitForTimeout(500);
    const l1 = await card(pd, "Deckenlicht").textContent(), rm = await pd.evaluate(() => V.get("111"));
    ok("Bedienung: der gespielte HomeServer meldet den neuen Zustand zurück (Deckenlicht aus)", /EIN/.test(l0) && /AUS/.test(l1) && rm === "0", l0 + " → " + l1 + " / " + rm);
    await pd.evaluate(() => send("113", 1)); await pd.waitForTimeout(500);
    ok("Rollladen ab: Stellung 100 %", /100\s*%/.test(await card(pd, "Rollladen").textContent()), await card(pd, "Rollladen").textContent());
    await pd.evaluate(() => openPlugin("Zähler", "900")); await pd.waitForTimeout(700);
    ok("Plugin Wertanzeige mit Demo-Werten", (await pd.textContent("#pbody")).includes("8.450"), (await pd.textContent("#pbody")).slice(0, 120));
    await pd.evaluate(() => openPlugin("Klima", "905")); await pd.waitForTimeout(900);
    ok("Diagramm aus erfundenen Archivdaten", await pd.evaluate(() => document.querySelectorAll("#pbody svg path, #pbody svg polyline").length > 0 && !/nicht geladen|HTTP 4/.test(document.getElementById("log").textContent)));
    await pd.evaluate(() => openPlugin("Meldungen", "904")); await pd.waitForTimeout(700);
    ok("Meldungsarchiv mit erfundenen Meldungen", (await pd.textContent("#pbody")).includes("Filter bald wechseln"));
    const v0 = await pd.evaluate(() => V.get("9801")); await pd.waitForTimeout(5300); const v1 = await pd.evaluate(() => V.get("9801"));
    ok("Werte bewegen sich (Energiefluss)", v0 !== v1 && Math.abs(+v1 - 4200) <= 500, v0 + " → " + v1);
    await sel(pd, "#uisel", "classic"); await pd.waitForTimeout(800);
    const c1 = await pd.evaluate(() => [document.getElementById("classic") && !document.getElementById("classic").classList.contains("hidden"), /fehlt/.test(document.getElementById("cl-left").textContent),
      document.querySelector('#cl-sys [data-sysa="logout"]').textContent, Object.keys(localStorage).length].join("|"));
    ok("Klassisch in der Demo: Zeilen ohne „Vorlage fehlt“, „Demo beenden“ im System-Menü; nichts auf dem Gerät gespeichert", c1 === "true|false|Demo beenden|0", c1);
    if (process.env.QC_SHOT) await pd.screenshot({ path: process.env.QC_SHOT + "/demo-klassisch.png" });
    await pd.click("#demobadge"); await pd.waitForTimeout(700);
    ok("Demo beenden (Hinweis antippen): zurück zur Anmeldung, Demo-Hinweis weg", await pd.isVisible("#login") && !(await pd.isVisible("#app")) && !(await pd.isVisible("#demobadge")));
    await pd.goto("https://hs.test/qc.html?demo=1"); await pd.waitForTimeout(1500);
    ok("Adresse mit ?demo=1 startet die Demo direkt", await pd.isVisible("#app") && (await pd.textContent("#title")) === "Menü" && await pd.isVisible("#demobadge"));
    await pd.evaluate(() => document.getElementById("logout").click()); await pd.waitForTimeout(700);
    ok("„Demo beenden“ im Blatt System: Seite neu geladen ohne ?demo, Anmeldung", await pd.isVisible("#login") && !pd.url().includes("demo"), pd.url());
    ok("auch danach: kein Abruf ins Netz, kein echter WebSocket", net.length === 0 && await pd.evaluate(() => WSN) === 0 && errs.length === 0, JSON.stringify([net, errs]));
    await pd.close(); }
  await b.close();
  console.log(fails ? `\n${fails} Test(s) fehlgeschlagen` : "\nAlle Tests bestanden");
  process.exit(fails ? 1 : 0);
})();
