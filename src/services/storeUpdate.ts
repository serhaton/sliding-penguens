/**
 * Mağazada daha yeni bir sürüm var mı? Açılışta bir kez bakılır; kurallar
 * game/updatePolicy.ts'te, pencere components/hud/UpdatePrompt.tsx'te.
 *
 *  - iOS: Apple'ın herkese açık iTunes sorgusu (bundle kimliğiyle). Yeni sürüm
 *    bu cihazın iOS sürümünü desteklemiyorsa sorulmaz. Sorgu, onaydan sonra
 *    birkaç saat eski sürümü dönebilir; zararı yok, pencere biraz geç çıkar.
 *  - Android: Google Play'in kendi güncelleme bilgisi (yerel modül, Play Core).
 *    Play cihaz uyumluluğunu ve kademeli yayını kendisi hesaba katar.
 *
 * Bağlantı yoksa ya da sorgu başarısızsa sessizce vazgeçilir; oyun etkilenmez.
 * "Güncelle" mağazadaki sayfayı açar; güncelleme oyunun içinden yapılmaz.
 */
import Constants from 'expo-constants';
import { getLocales } from 'expo-localization';
import { Platform } from 'react-native';

import { compareVersions, shouldPromptUpdate, type UpdatePromptRecord } from '@/game/updatePolicy';

import native from '../../modules/game-center/src/PenguinGameCenterModule';
import { devFlags } from './devFlags';
import { links, openFirst } from './links';
import { kv } from './storage';

const RECORD_KEY = 'update.prompt';
const BUNDLE_ID = 'com.serhatonal.pengoloGame';
const TIMEOUT_MS = 8000;

/** Sorulacak güncelleme: kayıt anahtarı ve ekranda gösterilecek sürüm (Android'de yok). */
export interface PendingUpdate {
  storeVersion: string;
  label: string | null;
}

let pending: Promise<PendingUpdate | null> | null = null;

/** Açılışta bir kez sorgular; sonraki çağrılar aynı sonucu döner. */
export function checkForUpdate(): Promise<PendingUpdate | null> {
  pending ??= find().catch(() => null);
  return pending;
}

async function find(): Promise<PendingUpdate | null> {
  if (__DEV__ || devFlags.quiet) return null;
  const found = Platform.OS === 'ios' ? await findIos() : Platform.OS === 'android' ? await findAndroid() : null;
  if (!found) return null;
  const record = readRecord();
  return shouldPromptUpdate({ ...found, record, now: Date.now() })
    ? { storeVersion: found.storeVersion, label: found.label }
    : null;
}

async function findIos(): Promise<(PendingUpdate & { newer: boolean }) | null> {
  const installed = Constants.expoConfig?.version;
  if (!installed) return null;
  const country = getLocales()[0]?.regionCode?.toLowerCase();
  // Önce oyuncunun mağaza bölgesi; orada sonuç yoksa varsayılan (ABD) mağaza.
  const result = (country && (await lookup(country))) || (await lookup(null));
  if (!result?.version) return null;
  // Yeni sürüm bu cihazın iOS'unda çalışmıyorsa güncellemeye çağırmanın anlamı yok.
  if (result.minimumOsVersion && compareVersions(String(Platform.Version), result.minimumOsVersion) < 0) return null;
  return {
    storeVersion: result.version,
    label: result.version,
    newer: compareVersions(result.version, installed) > 0,
  };
}

async function lookup(country: string | null): Promise<{ version?: string; minimumOsVersion?: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const url =
      `https://itunes.apple.com/lookup?bundleId=${BUNDLE_ID}` + (country ? `&country=${country}` : '') + `&t=${Date.now()}`;
    const response = await fetch(url, { signal: controller.signal });
    const json = (await response.json()) as { results?: { version?: string; minimumOsVersion?: string }[] };
    return json.results?.[0] ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function findAndroid(): Promise<(PendingUpdate & { newer: boolean }) | null> {
  const info = await native?.playUpdateInfo?.();
  if (!info) return null;
  const installed = Number(Constants.expoConfig?.android?.versionCode ?? 0);
  return {
    storeVersion: `android-${info.versionCode}`,
    label: null,
    newer: info.available && info.versionCode > installed,
  };
}

function readRecord(): UpdatePromptRecord | null {
  try {
    const raw = kv.getString(RECORD_KEY);
    return raw ? (JSON.parse(raw) as UpdatePromptRecord) : null;
  } catch {
    return null;
  }
}

export const storeUpdate = {
  /** Pencere gösterildi: aynı sürüm için sayaç artar. */
  markShown(update: PendingUpdate): void {
    const record = readRecord();
    const shown = record?.version === update.storeVersion ? record.shown + 1 : 1;
    kv.set(RECORD_KEY, JSON.stringify({ version: update.storeVersion, shown, lastAt: Date.now() }));
  },
  /** Mağazadaki oyun sayfasını açar. */
  openStore(): Promise<boolean> {
    return openFirst(links.store);
  },
};
