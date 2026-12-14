/**
 * "Yeni sürüm var" penceresinin kuralları (saf mantık; servis ve ekran bilmez).
 *
 *  - Mağazadaki sürüm yüklü olandan gerçekten YENİ olmalı. Eşit ya da eski
 *    (App Review'daki inceleyici yayımlanmamış yeni sürümü dener; mağaza ona
 *    eskisini döner) hiçbir zaman pencere açmaz.
 *  - Aynı mağaza sürümü için en çok iki kez, aralarında en az üç gün sorulur.
 *    Oyuncu "Sonra" derse oyun normal sürer; zorunlu güncelleme yok.
 */

/** Aynı mağaza sürümü için en çok kaç kez sorulur. */
export const UPDATE_PROMPT_MAX = 2;
/** İki soru arasındaki en kısa süre. */
export const UPDATE_PROMPT_GAP_MS = 3 * 24 * 60 * 60 * 1000;

/** "1.3.10" ile "1.3.9" gibi sürümleri sayı sayı karşılaştırır: a > b ise 1, eşitse 0, küçükse -1. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d > 0 ? 1 : -1;
  }
  return 0;
}

/** Cihazda tutulan kayıt: en son hangi mağaza sürümü için, kaç kez, ne zaman soruldu. */
export interface UpdatePromptRecord {
  version: string;
  shown: number;
  lastAt: number;
}

export function shouldPromptUpdate(input: {
  /** Mağazadaki sürümün kimliği (iOS: "1.3.2", Android: sürüm kodu). */
  storeVersion: string;
  /** Mağazadaki sürüm yüklü olandan yeni mi? */
  newer: boolean;
  record: UpdatePromptRecord | null;
  now: number;
}): boolean {
  const { storeVersion, newer, record, now } = input;
  if (!newer) return false;
  if (!record || record.version !== storeVersion) return true;
  return record.shown < UPDATE_PROMPT_MAX && now - record.lastAt >= UPDATE_PROMPT_GAP_MS;
}
