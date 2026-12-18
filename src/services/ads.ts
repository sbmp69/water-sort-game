import {
  AdMob,
  BannerAdPosition,
  BannerAdSize,
  type BannerAdOptions,
  type AdOptions,
  type RewardAdOptions
} from '@capacitor-community/admob';
import { Capacitor } from '@capacitor/core';

export type RewardedPlacement = 'extra_tube' | 'extra_undo' | 'double_coins';

// Debug/APK builds use test ads; Release/AAB builds set VITE_ADMOB_TESTING=false for paid ads.
const IS_TESTING = import.meta.env.VITE_ADMOB_TESTING !== 'false';

// Official Google AdMob Android Test Ad Unit IDs
const TEST_IDS = {
  banner: 'ca-app-pub-3940256099942544/6300978111',
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
  rewarded: 'ca-app-pub-3940256099942544/5224354917'
};

// Production Ad Unit IDs (replace placeholders or pass via VITE_ADMOB_* env vars)
const PROD_IDS = {
  banner: import.meta.env.VITE_ADMOB_BANNER_ID || 'ca-app-pub-XXXXXXXXXXXXXXXX/BANNER_ID',
  interstitial:
    import.meta.env.VITE_ADMOB_INTERSTITIAL_ID || 'ca-app-pub-XXXXXXXXXXXXXXXX/INTERSTITIAL_ID',
  rewarded: import.meta.env.VITE_ADMOB_REWARDED_ID || 'ca-app-pub-XXXXXXXXXXXXXXXX/REWARDED_ID'
};

const AD_UNITS = IS_TESTING ? TEST_IDS : PROD_IDS;

let initialized = false;
let levelsSinceInterstitial = 0;

function setBannerOffset(px: number): void {
  if (typeof document !== 'undefined') {
    document.documentElement.style.setProperty('--banner-offset', `${px}px`);
  }
}

export async function initAds(adsRemoved: boolean): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    setBannerOffset(0);
    return;
  }

  try {
    if (!initialized) {
      await AdMob.initialize({
        initializeForTesting: IS_TESTING
      });
      initialized = true;
    }

    if (!adsRemoved) {
      await showBannerAd();
    } else {
      await hideBannerAd();
    }
  } catch (err) {
    console.warn('[AdMob] Init failed:', err);
  }
}

export async function showBannerAd(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const options: BannerAdOptions = {
      adId: AD_UNITS.banner,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting: IS_TESTING
    };
    await AdMob.showBanner(options);
    setBannerOffset(62);
  } catch (err) {
    console.warn('[AdMob] Banner failed:', err);
    setBannerOffset(0);
  }
}

export async function hideBannerAd(): Promise<void> {
  setBannerOffset(0);
  if (!Capacitor.isNativePlatform()) return;
  try {
    await AdMob.removeBanner();
  } catch {
    // Ignore if no banner is active
  }
}

export async function showRewardedAd(placement: RewardedPlacement): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    console.info(`[AdMob Web Fallback] Rewarded ad for: ${placement}`);
    return new Promise((resolve) => setTimeout(() => resolve(true), 300));
  }

  try {
    const options: RewardAdOptions = {
      adId: AD_UNITS.rewarded,
      isTesting: IS_TESTING
    };
    await AdMob.prepareRewardVideoAd(options);
    const reward = await AdMob.showRewardVideoAd();
    return Boolean(reward);
  } catch (err) {
    console.warn(`[AdMob] Rewarded ad (${placement}) failed:`, err);
    return false;
  }
}

export async function showInterstitialIfDue(adsRemoved: boolean): Promise<void> {
  if (adsRemoved) return;
  levelsSinceInterstitial++;
  if (levelsSinceInterstitial < 2) return;
  levelsSinceInterstitial = 0;

  if (!Capacitor.isNativePlatform()) {
    console.info('[AdMob Web Fallback] Interstitial ad shown (every 2 levels)');
    return;
  }

  try {
    const options: AdOptions = {
      adId: AD_UNITS.interstitial,
      isTesting: IS_TESTING
    };
    await AdMob.prepareInterstitial(options);
    await AdMob.showInterstitial();
  } catch (err) {
    console.warn('[AdMob] Interstitial failed:', err);
  }
}

export async function purchaseRemoveAds(): Promise<boolean> {
  console.info('[BillingStub] Remove Ads IAP triggered');
  await hideBannerAd();
  return new Promise((resolve) => {
    setTimeout(() => resolve(true), 300);
  });
}
