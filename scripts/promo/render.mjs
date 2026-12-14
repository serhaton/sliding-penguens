#!/usr/bin/env node
/**
 * Tanıtım videosunun karelerini Chrome'da çizer (geliştirici aracı; Chrome gerekir).
 *
 *   node scripts/promo/render.mjs --lang tr --assets <çalışma-klasörü> --out <kare-klasörü> [--times 0.3,1.2] [--fps 30]
 *
 * --times verilirse yalnızca o anlar çizilir (örnek kareler: t-0.30.png);
 * verilmezse bütün video 30 kare/sn çizilir (0001.png, 0002.png …).
 */
import { Buffer } from 'node:buffer';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
// PROMO_PORT: aynı anda birden çok çizim çalışacaksa her birine ayrı port.
const PORT = Number(process.env.PROMO_PORT || 9333);

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : fallback;
};
const lang = arg('lang', 'en');
const stores = arg('stores', 'soon');
const video = arg('video', 'world');
const assets = resolve(arg('assets'));
const out = resolve(arg('out'));
const fps = Number(arg('fps', '30'));
const times = arg('times')?.split(',').map(Number);
mkdirSync(out, { recursive: true });

const chrome = spawn(CHROME, [
  '--headless=new', `--remote-debugging-port=${PORT}`, '--allow-file-access-from-files',
  '--hide-scrollbars', '--force-device-scale-factor=1', '--user-data-dir=' + join(out, '.chrome'),
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(200);
  try {
    const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
    target = list.find((t) => t.type === 'page');
  } catch {}
}
if (!target) throw new Error('Chrome açılmadı');

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let seq = 0;
const waiting = new Map();
ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && waiting.has(msg.id)) {
    const { ok, fail } = waiting.get(msg.id);
    waiting.delete(msg.id);
    if (msg.error) fail(new Error(JSON.stringify(msg.error)));
    else ok(msg.result);
  }
});
const send = (method, params = {}) =>
  new Promise((ok, fail) => {
    const id = ++seq;
    waiting.set(id, { ok, fail });
    ws.send(JSON.stringify({ id, method, params }));
  });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
  return r.result.value;
};

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
const url = `${pathToFileURL(join(HERE, 'scene.html')).href}?lang=${lang}&video=${video}&stores=${stores}&assets=${encodeURIComponent(pathToFileURL(assets).href)}`;
await send('Page.navigate', { url });
for (let i = 0; i < 100; i++) {
  await sleep(100);
  if (await evaluate('typeof window.loadPromo === "function" && document.readyState === "complete"').catch(() => false)) break;
}
await evaluate('window.loadPromo()');
const total = await evaluate('window.PROMO.T.total');

const shots = times ?? Array.from({ length: Math.round(total * fps) }, (_, i) => i / fps);
const started = Date.now();
for (let i = 0; i < shots.length; i++) {
  const t = shots[i];
  await evaluate(`window.render(${t})`);
  const { data } = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1080, height: 1920, scale: 1 } });
  const name = times ? `t-${t.toFixed(2)}.png` : `${String(i + 1).padStart(4, '0')}.png`;
  writeFileSync(join(out, name), Buffer.from(data, 'base64'));
  if (!times && i % 60 === 0) console.log(`${i}/${shots.length} (${((Date.now() - started) / 1000).toFixed(0)} sn)`);
}
console.log(`${shots.length} kare → ${out}`);
ws.close();
chrome.kill();
process.exit(0);
