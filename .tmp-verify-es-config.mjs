import { chromium } from 'playwright';

const errors = [];
const browser = await chromium.launch({ args: ['--no-sandbox', '--ignore-certificate-errors'] });
const context = await browser.newContext({ ignoreHTTPSErrors: true });
const page = await context.newPage();
page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
page.on('pageerror', err => errors.push('pageerror: ' + err.message));

await page.goto('http://localhost:8081', { waitUntil: 'load', timeout: 30000 });
await page.waitForTimeout(2000);
await page.screenshot({ path: 'C:\\Users\\HARSHA~1.WAN\\AppData\\Local\\Temp\\claude\\d--publishstats\\7d2cc53b-a3ff-4be7-aa7d-10fea96a1f5c\\scratchpad\\00-initial.png', fullPage: true });
console.log('--- initial body text (first 1500 chars) ---');
console.log((await page.textContent('body')).slice(0, 1500));
console.log('--- console/page errors so far ---');
console.log(errors.length ? errors.join('\n') : '(none)');

const configTrigger = page.getByText('Configuration', { exact: false }).first();
await configTrigger.waitFor({ timeout: 15000 });
await configTrigger.click();

await page.getByText('System Configuration', { exact: false }).waitFor({ timeout: 15000 });
await page.screenshot({ path: 'C:\\Users\\HARSHA~1.WAN\\AppData\\Local\\Temp\\claude\\d--publishstats\\7d2cc53b-a3ff-4be7-aa7d-10fea96a1f5c\\scratchpad\\01-config-page.png', fullPage: true });

const esHeader = page.getByText('Elasticsearch Cluster', { exact: false }).first();
await esHeader.waitFor({ timeout: 15000 });
await esHeader.click();

await page.waitForTimeout(1500);
await page.screenshot({ path: 'C:\\Users\\HARSHA~1.WAN\\AppData\\Local\\Temp\\claude\\d--publishstats\\7d2cc53b-a3ff-4be7-aa7d-10fea96a1f5c\\scratchpad\\02-es-section.png', fullPage: true });

const bodyText = await page.textContent('body');
console.log('--- Contains cluster name docker-cluster-znode? ---', bodyText.includes('docker-cluster-znode'));
console.log('--- Contains version 8.6.2? ---', bodyText.includes('8.6.2'));
console.log('--- Contains yellow status? ---', /yellow/i.test(bodyText));
console.log('--- Console/page errors ---');
console.log(errors.length ? errors.join('\n') : '(none)');

await browser.close();
