import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const b = await chromium.launch({executablePath:"/opt/pw-browsers/chromium"});
const urls = process.argv.slice(2);
for (const vp of [{width:1280,height:800},{width:412,height:839}]) for (const u of urls) {
const ctx = await b.newContext({viewport:vp}); const p = await ctx.newPage();
await p.route(/openfoodfacts\.org/, r => r.abort());
await p.goto("http://localhost:5199"+u);
const d = p.getByRole("button",{name:"Show the details"}); if (await d.count()) await d.click(); await p.waitForTimeout(1500);
const r = await new AxeBuilder({page:p}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"]).analyze();
for (const v of r.violations) { console.log("==", u, vp.width, v.impact, v.id, v.tags.join(",")); for (const n of v.nodes.slice(0,20)) console.log("   ", n.target.join(" "), "|", (n.any[0]?.message||n.failureSummary||"").slice(0,220)); }
await ctx.close();
}
await b.close();
