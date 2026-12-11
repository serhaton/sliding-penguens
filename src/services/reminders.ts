/**
 * Günlük bulmaca hatırlatmaları: cihazda kurulan yerel bildirimler (sunucu yok,
 * push yok). Plan game/reminderPlan.ts'te; burası yalnızca sistemle konuşur.
 *
 *   reminders.enable()   — oyuncu istedi: izin sorulur, açılırsa plan kurulur.
 *   reminders.disable()  — Ayarlar'dan kapatıldı: bekleyen bildirimler silinir.
 *   startReminders()     — açılışta bir kez: planı tazeler, bildirime dokununca
 *                          günlük bulmacayı açar.
 *
 * Plan; açılışta, uygulama öne her geldiğinde, bulmaca çözüldüğünde ve dil
 * değişince baştan kurulur. İzin geri alındıysa sessizce hiçbir şey kurulmaz.
 * Hiçbir işlev hata fırlatmaz: bildirim oyunu asla bozmamalı.
 */
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { router } from 'expo-router';
import { AppState, Linking, Platform } from 'react-native';

import { wallet } from '@/economy/wallet';
import { planReminders, type PlannedReminder } from '@/game/reminderPlan';
import { t } from '@/i18n';
import { useSettings } from '@/store/settings';

const CHANNEL_ID = 'daily-puzzle';
/** Bildirime dokununca açılan ekran. */
const DAILY_ROUTE = '/daily/puzzle';

let started = false;
let pending: ReturnType<typeof setTimeout> | null = null;

/** Android: bildirimler bir kanala bağlıdır ve kanal izin sorulmadan önce var olmalıdır. */
async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: t('settings.reminders'),
    importance: AndroidImportance.DEFAULT,
  });
}

function contentFor(reminder: PlannedReminder): Notifications.NotificationContentInput {
  const data = { url: DAILY_ROUTE };
  switch (reminder.kind) {
    case 'streak':
      return {
        title: t('reminder.streakTitle', { n: reminder.streak }),
        body: t('reminder.streakBody'),
        data,
      };
    case 'puzzle':
      return { title: t('reminder.puzzleTitle'), body: t('reminder.puzzleBody'), data };
    case 'comeback':
      return { title: t('reminder.comebackTitle'), body: t('reminder.comebackBody'), data };
  }
}

/** Bekleyen hatırlatmaları siler ve (açıksa, izin varsa) planı yeniden kurar. */
async function resync(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!useSettings.getState().reminders) return;
    const permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) return;
    await ensureChannel();
    const plan = planReminders(wallet().getSnapshot().state.dailyClaims, new Date());
    for (const reminder of plan) {
      await Notifications.scheduleNotificationAsync({
        content: contentFor(reminder),
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: reminder.at,
          channelId: CHANNEL_ID,
        },
      });
    }
  } catch {
    // Bildirim kurulamadı: oyun etkilenmez, bir sonraki açılışta yeniden denenir.
  }
}

/** Art arda gelen değişiklikleri (cüzdan eşitlemesi gibi) tek bir kuruluşta toplar. */
function scheduleResync(): void {
  if (pending) clearTimeout(pending);
  pending = setTimeout(() => {
    pending = null;
    void resync();
  }, 400);
}

function openFrom(response: Notifications.NotificationResponse | null | undefined): void {
  const url = response?.notification.request.content.data?.url;
  if (typeof url !== 'string') return;
  // Kök gezgin hazır olsun diye bir an beklenir (soğuk açılış).
  setTimeout(() => {
    try {
      router.push(url as typeof DAILY_ROUTE);
    } catch {
      // Gezgin hazır değilse oyuncu ana ekranda kalır.
    }
  }, 300);
  void Notifications.clearLastNotificationResponseAsync().catch(() => {});
}

export const reminders = {
  /**
   * Oyuncu hatırlatma istedi. Sistem izni sorulur; verilirse ayar açılır ve
   * plan kurulur. İzin daha önce reddedilmiş ve bir daha sorulamıyorsa sistem
   * ayarları açılır. İzin alındıysa `true`.
   */
  async enable(): Promise<boolean> {
    try {
      await ensureChannel();
      let permission = await Notifications.getPermissionsAsync();
      if (!permission.granted && permission.canAskAgain) {
        permission = await Notifications.requestPermissionsAsync({
          ios: { allowAlert: true, allowSound: true, allowBadge: false },
        });
      }
      if (!permission.granted) {
        if (!permission.canAskAgain) void Linking.openSettings().catch(() => {});
        return false;
      }
      useSettings.getState().setReminders(true);
      await resync();
      return true;
    } catch {
      return false;
    }
  },

  disable(): void {
    useSettings.getState().setReminders(false);
    void Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
  },
};

/** Uygulama açılışında bir kez çağrılır (kök yerleşimden). */
export function startReminders(): void {
  if (started) return;
  started = true;
  try {
    // Uygulama açıkken gelen hatırlatma gösterilmez: oyuncu zaten burada.
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: false,
        shouldShowList: false,
        shouldPlaySound: false,
        shouldSetBadge: false,
      }),
    });
    Notifications.addNotificationResponseReceivedListener(openFrom);
    void Notifications.getLastNotificationResponseAsync()
      .then(openFrom)
      .catch(() => {});
  } catch {
    // Bildirim modülü yoksa (eski derleme) hatırlatma da yoktur.
    return;
  }

  scheduleResync();
  AppState.addEventListener('change', (state) => {
    if (state === 'active') scheduleResync();
  });

  // Bulmaca çözülünce (ya da başka cihazdan eşitlenince) plan değişir.
  let claims = wallet().getSnapshot().state.dailyClaims;
  wallet().subscribe(() => {
    const next = wallet().getSnapshot().state.dailyClaims;
    if (next === claims) return;
    claims = next;
    scheduleResync();
  });

  // Dil değişince metinler, ayar değişince plan yenilenir.
  useSettings.subscribe((state, previous) => {
    if (state.language !== previous.language || state.reminders !== previous.reminders) scheduleResync();
  });
}
