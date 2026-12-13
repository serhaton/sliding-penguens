#!/usr/bin/env node
/**
 * Karakterli mağaza ekran görüntülerini Chrome'da çizer (geliştirici aracı; Chrome gerekir).
 *
 *   node scripts/promo/render-shots.mjs --assets <tanıtım-çalışma-klasörü> --out <klasör>
 *        [--shots duel,daily,wheel] [--langs tr,en] [--size 1320x2868]
 *
 * Ekranlar: <assets>/shots-raw/<dil>-<shot>.png (oyun kaydından alınmış tam boy kare).
 * Çıktı: <out>/<dil>/<shot>.png
 *
 * Önizleme videosu başlıkları (saydam PNG):
 *   node scripts/promo/render-shots.mjs --assets <…> --out <klasör> --captions <liste.json> --size 886x1920
 *   --prefix android-: ekranlar shots-raw/android-<dil>-<shot>.png (iOS durum çubuğu kırpılmış, Play için).
 *   liste.json: [{ "name": "tr-1", "text": "Dokun, kaysın!", "y": 0.19 }, …] → <out>/<name>.png
 */
import { Buffer } from 'node:buffer';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9334;

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : fallback;
};
const assets = resolve(arg('assets'));
const out = resolve(arg('out'));
const shots = arg('shots', 'duel,daily,wheel').split(',');
const langs = arg('langs', 'tr,en').split(',');
const [w, h] = arg('size', '1320x2868').split('x').map(Number);
const screenPrefix = arg('prefix', '');
const captions = arg('captions') ? JSON.parse(readFileSync(resolve(arg('captions')), 'utf8')) : null;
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

async function draw(q) {
  await send('Page.navigate', { url: `${pathToFileURL(join(HERE, 'shots.html')).href}?${q}` });
  for (let i = 0; i < 100; i++) {
    await sleep(100);
    if (await evaluate('typeof window.renderShot === "function" && document.readyState === "complete"').catch(() => false)) break;
  }
  const data = await evaluate('window.renderShot()');
  return Buffer.from(data.split(',')[1], 'base64');
}

for (const cap of captions ?? []) {
  const q = new URLSearchParams({ shot: 'caption', w, h, text: cap.text, y: cap.y ?? 0.19, size: cap.size ?? 74, assets: pathToFileURL(assets).href });
  writeFileSync(join(out, `${cap.name}.png`), await draw(q));
  console.log(`${cap.name}.png`);
}
for (const lang of captions ? [] : langs) {
  for (const shot of shots) {
    // iPad ekranları shots-raw/ipad-<dil>-<shot>.png.
    const prefix = screenPrefix || (w / h > 0.6 ? 'ipad-' : '');
    const screen = pathToFileURL(join(assets, 'shots-raw', `${prefix}${lang}-${shot}.png`)).href;
    const q = new URLSearchParams({ shot, lang, w, h, screen, assets: pathToFileURL(assets).href });
    mkdirSync(join(out, lang), { recursive: true });
    writeFileSync(join(out, lang, `${shot}.png`), await draw(q));
    console.log(`${lang}/${shot}.png`);
  }
}
ws.close();
chrome.kill();
process.exit(0);
