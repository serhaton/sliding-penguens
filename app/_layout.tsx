/**
 * Kök yerleşim: bütün ekranları saran yığın (stack) gezgini.
 *
 * Açılışta yükleme beklemesi yok: yazı tipleri uygulamaya gömülü, ayarlar
 * MMKV'den senkron okunuyor. Yalnızca kısa açılış animasyonu (IntroSplash) oynar. Ekranlardan bağımsız servisler burada başlatılır (cüzdan ve
 * iCloud birleştirme, satın alma dinleyicisi; ileride Game Center girişi).
 */
import { Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ReducedMotionConfig, ReduceMotion } from 'react-native-reanimated';

import { startWallet } from '@/economy/wallet';
import { AchievementToast } from '@/components/hud/AchievementToast';
import { AdNoticeToast } from '@/components/hud/AdNoticeToast';
import { IntroSplash } from '@/components/intro/IntroSplash';
import { usePlayerBiomeSync } from '@/game/biome';
import { stampGateExemption } from '@/game/progress';
import { startAchievements } from '@/services/achievementSync';
import { trackScreen } from '@/services/analytics';
import { startAnalytics } from '@/services/analytics.firebase';
import { startDevRemote } from '@/services/devRemote';
import { music } from '@/services/music';
import { startReminders } from '@/services/reminders';
import { startStore } from '@/services/store';
import { useSettings } from '@/store/settings';
import { motion, useTheme } from '@/theme';

/**
 * Ana ekran her zaman yığının altında durur: oyun bir bağlantıyla doğrudan bir
 * ekrana açılsa da (App Store in-app event → Günlük, hatırlatma bildirimi →
 * bulmaca) geri düğmesi ve Android geri tuşu ana ekrana döner.
 */
export const unstable_settings = {
  anchor: 'index',
};

/** Açılış animasyonu bitene kadar müzik beklenir (ms). */
const MUSIC_DELAY_MS = 2600;

export default function RootLayout() {
  const { colors, isNight, biome } = useTheme();
  // Oyuncunun bulunduğu kıtaya göre görünüm (buz / çöl).
  usePlayerBiomeSync();
  // Menü müziği de kıtaya göre: çölde vaha teması.
  useEffect(() => music.setHome(biome === 'desert' ? 'oasis' : 'home'), [biome]);

  // Ekranlardan bağımsız servisler: uygulama açılır açılmaz başlar.
  useEffect(() => {
    startWallet();
    // Ölçüm: adsız oyun olayları Firebase Analytics'e gider.
    startAnalytics();
    // Yıldız kapıları: bu sürümden önce ulaşılan bölümler kapıdan muaf tutulur.
    stampGateExemption();
    // Mağaza: yarım kalan satın alımlar teslim edilir, sahiplik yenilenir.
    void startStore();
    // Başarımlar ve Game Center skorları: durum değiştikçe eşitlenir.
    startAchievements();
    // Günlük bulmaca hatırlatmaları: plan tazelenir, bildirime dokununca bulmaca açılır.
    startReminders();
    // Yalnızca geliştirme: ekran görüntüsü otomasyonu için uzaktan kumanda.
    startDevRemote();
    // Fon müziği: açılış animasyonunun harf sesleri bittikten sonra ana tema başlar.
    const musicTimer = setTimeout(() => music.start(), MUSIC_DELAY_MS);
    // Başlangıç paketi teklifinin süresi ilk açılıştan sayılır.
    useSettings.getState().stampFirstRun(Date.now());
    return () => clearTimeout(musicTimer);
  }, []);

  // Ekran görüntülemeleri: bölüm kimliği ekran adına girmez.
  const pathname = usePathname();
  useEffect(() => {
    const parts = pathname.split('/').filter(Boolean);
    trackScreen(parts[0] === 'level' ? 'level' : parts.join('_') || 'home');
  }, [pathname]);

  // Ekran geçişlerinde arkadan beyaz bir zemin görünmesin.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.bgBottom).catch(() => {});
  }, [colors.bgBottom]);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: colors.bgBottom }}>
      {/*
        Oyunun animasyonları sistemin "animasyonları kapat / hareketi azalt"
        ayarından bağımsız oynar. O ayar açıkken Reanimated giriş animasyonlarını
        atlıyor ama görünümü opaklık 0'da bırakıyor: bölüm sonu kartı, teklif
        penceresi vb. açılıyor ama görünmüyordu (Android'de animasyon ölçeği 0).
        İlk sırada durmalı: etkisi diğer bileşenlerin animasyonlarından önce çalışsın.
      */}
      <ReducedMotionConfig mode={ReduceMotion.Never} />
      <StatusBar style={isNight ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          // Kenardan kaydırarak geri dönme kapalı: oyuncular penguenleri kaydırmayı
          // deneyince ekran bir öncekine dönüyordu. Her ekranda geri düğmesi var.
          gestureEnabled: false,
          animation: 'fade_from_bottom',
          animationDuration: motion.base,
          contentStyle: { backgroundColor: colors.bgBottom },
        }}
      />
      {/* Yeni başarım notu: hangi ekranda olunursa olsun üstte belirir. */}
      <AchievementToast />
      {/* Ödüllü video açılamadıysa (ör. bağlantı koptu) kısa bir not. */}
      <AdNoticeToast />
      {/* Açılış animasyonu: ad harf harf gelir, sonra perde açılır. */}
      <IntroSplash />
    </GestureHandlerRootView>
  );
}
