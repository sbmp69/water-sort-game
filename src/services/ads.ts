export type RewardedPlacement = 'extra_tube' | 'extra_undo' | 'double_coins';

let levelsSinceInterstitial = 0;

/**
 * Swappable AdMob / Google Play Billing service interface.
 * Replace these stubs with @capacitor-community/admob and billing plugins for production.
 */
export async function showRewardedAd(placement: RewardedPlacement): Promise<boolean> {
  console.info(`[AdsStub] Rewarded ad requested for: ${placement}`);
  return new Promise((resolve) => {
    setTimeout(() => resolve(true), 350);
  });
}

export async function showInterstitialIfDue(adsRemoved: boolean): Promise<void> {
  if (adsRemoved) return;
  levelsSinceInterstitial++;
  if (levelsSinceInterstitial >= 3) {
    levelsSinceInterstitial = 0;
    console.info('[AdsStub] Interstitial ad shown');
  }
}

export async function purchaseRemoveAds(): Promise<boolean> {
  console.info('[BillingStub] Remove Ads IAP triggered');
  return new Promise((resolve) => {
    setTimeout(() => resolve(true), 300);
  });
}
