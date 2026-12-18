/**
 * Düello tahtası üretici (geliştirici aracı). Rastgele (simetrik olmayan)
 * adaylar üretir, Zor'a karşı Zor maçlarla ölçer ve iki tarafın da %50'ye yakın
 * kazandığı, kilitlenmeyen tahtaları src/data/duel/ altına yazar.
 *
 *   npm run duel:generate                 # rapor (dosyaya yazmaz)
 *   npm run duel:generate -- --write      # 30 tahtayı yaz (boards.json; uzun sürer)
 *   npm run duel:generate -- --desert --write   # çöl tahtaları (desert-boards.json)
 *   npm run duel:generate -- --seed 7 --count 30
 *
 * Üç aşamalı eleme: önce iki takımın tek başına çözüm uzunlukları karşılaştırılır
 * (ucuz), sonra az maçla kaba eleme, kalanlar çok maçla doğrulanır. Maçların
 * yarısını alttaki, yarısını üstteki takım başlatır. Aynı tohum aynı tahtaları verir.
 * Ölçütler: src/generator/duel.ts → DUEL_CRITERIA
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { simulateFairness, type FairnessStats } from '../src/ai/simulate';
import type { LevelDef } from '../src/engine';
import { createRng, DUEL_CRITERIA, duelLayoutKey, generateDuelBoard, passesDuelCriteria, soloPar } from '../src/generator';

const args = process.argv.slice(2);
const option = (name: string, fallback: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1]! : fallback;
};
const seed = Number(option('seed', '2026'));
const count = Number(option('count', '30'));
const maxTries = Number(option('tries', '30000000'));
const write = args.includes('--write');
/** Çöl tahtaları: her tahtada bataklık kum, rüzgâr ya da yılan çiftlerinden en az biri bulunur. */
const desert = args.includes('--desert');

const rng = createRng(seed);

/** Çöl tahtasının karışımı: türler sırayla öne çıkar ki havuz tek türe yığılmasın. */
function desertParams(n: number) {
  switch (n % 4) {
    case 0:
      return { quicksand: rng.int(1, 3) };
    case 1:
      return { wind: rng.int(1, 2) };
    case 2:
      return { snakes: 1, quicksand: rng.int(0, 1) };
    default:
      return { quicksand: rng.int(1, 2), wind: 1 };
  }
}
const started = Date.now();
const boards: { board: LevelDef; stats: FairnessStats }[] = [];
const seen = new Set<string>();
let made = 0;
let screened = 0;

console.log('tahta  boyut  alt  üst  berabere  alt-pay  ilk-pay  ort.hamle  en-kısa  sınıra-takılan');
for (let i = 0; i < maxTries && boards.length < count; i++) {
  const width = rng.pick([5, 6]);
  const height = rng.pick([6, 7, 8]);
  const board = generateDuelBoard(rng, {
    width,
    height,
    penguins: 3,
    rocks: rng.int(0, 6),
    water: rng.int(0, 2),
    ...(desert ? desertParams(i) : {}),
  });
  if (!board) continue;
  made++;
  const layout = duelLayoutKey(board);
  if (seen.has(layout)) continue;

  // 0. aşama: iki takımın tek başına yolu aşağı yukarı aynı uzunlukta olmalı.
  const solo0 = soloPar(board, 0);
  const solo1 = soloPar(board, 1);
  if (solo0 === null || solo1 === null || Math.abs(solo0 - solo1) > DUEL_CRITERIA.maxSoloGap) continue;

  // 1. aşama: kaba eleme (az maç, gevşek ölçüt).
  const play = { players: ['hard', 'hard'], randomOpening: DUEL_CRITERIA.randomOpening } as const;
  const quick = simulateFairness(board, createRng(seed * 100_003 + i), DUEL_CRITERIA.screenGames, play);
  if (!passesDuelCriteria(quick, 'screen')) continue;
  screened++;

  // 2. aşama: doğrulama (çok maç, asıl ölçüt).
  const stats = simulateFairness(board, createRng(seed * 200_003 + i), DUEL_CRITERIA.verifyGames, play);
  if (!passesDuelCriteria(stats, 'verify')) continue;

  seen.add(layout);
  const id = `${desert ? 'desert-duel' : 'duel'}-${boards.length + 1}`;
  boards.push({ board: { ...board, id }, stats });
  console.log(
    [
      id.padStart(7),
      `${width}x${height}`.padStart(5),
      String(stats.teamWins[0]).padStart(4),
      String(stats.teamWins[1]).padStart(5),
      String(stats.draws).padStart(9),
      `${Math.round(stats.teamShare * 100)}%`.padStart(8),
      `${Math.round(stats.firstWinShare * 100)}%`.padStart(8),
      stats.averageMoves.toFixed(1).padStart(10),
      String(stats.shortestGame).padStart(8),
      `${Math.round(stats.limitRate * 100)}%`.padStart(15),
    ].join(''),
  );
}

const total = boards.reduce(
  (sum, { stats }) => ({
    bottom: sum.bottom + stats.teamWins[0],
    top: sum.top + stats.teamWins[1],
    draws: sum.draws + stats.draws,
    first: sum.first + stats.firstWinShare,
    moves: sum.moves + stats.averageMoves,
  }),
  { bottom: 0, top: 0, draws: 0, first: 0, moves: 0 },
);
const decided = total.bottom + total.top;
console.log(
  `\n${boards.length}/${count} tahta · ${made} aday · ${screened} ön elemeyi geçti · ` +
    `${Math.round((Date.now() - started) / 1000)} sn`,
);
if (boards.length > 0) {
  console.log(
    `Toplam: alttaki %${Math.round((total.bottom / Math.max(1, decided)) * 100)} · ` +
      `ilk oynayan %${Math.round((total.first / boards.length) * 100)} · ` +
      `berabere %${Math.round((total.draws / (decided + total.draws)) * 100)} · ` +
      `ortalama ${(total.moves / boards.length).toFixed(1)} hamle`,
  );
}

if (write) {
  if (boards.length < count) {
    console.error(`Yalnızca ${boards.length} tahta bulundu; dosya yazılmadı. --tries değerini artır.`);
    process.exit(1);
  }
  const path = join(__dirname, `../src/data/duel/${desert ? 'desert-boards' : 'boards'}.json`);
  writeFileSync(path, `${JSON.stringify(boards.map(({ board }) => board), null, 2)}\n`);
  console.log(`Yazıldı: ${path}`);
}
