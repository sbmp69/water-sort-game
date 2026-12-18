# Pour Craft: Water Sort — Game Design Brief

**Package ID:** `com.conneural.pourcraft`  
**Platform:** Android (Capacitor) & Web (HTML5 Canvas + TypeScript)  
**Genre:** Hybrid-Casual Logic Puzzle  
**Visual Direction:** Clean Minimalist Light Mode  

---

## 1. High Concept
**Pour Craft: Water Sort** is a tactile, minimalist liquid-sorting puzzle game. Players pour vibrant, colorblind-accessible liquids between glass vials until every non-empty vial holds 4 identical layers and seals with a satisfying cork drop.

## 2. Core Gameplay Loop
1. **Select Source:** Tap a vial to lift it smoothly with a soft white/blue glow.
2. **Select Destination:** Tap a second vial to pour.
3. **Pour Rule:** A pour is valid only if:
   - The destination vial is **empty**, OR
   - Its **top liquid layer matches** the source vial's top color **AND** it has at least 1 free layer slot (capacity = 4).
   - All contiguous matching top layers pour together in one fluid action up to the destination's remaining capacity.
4. **Completion & Win:** When a vial contains 4 identical layers, a cork/cap drops onto its rim with a marimba chime and subtle confetti burst. The level is won when every non-empty vial is sealed.
5. **Deadlock Detection:** After every move, the engine checks if any valid pour remains. If none exist, an **"Out of Moves"** modal appears offering:
   - `Undo` (reverts last move)
   - `+1 Tube` (adds an empty helper vial via booster or rewarded ad)
   - `Restart` (resets the current level)

## 3. Signature Twists & Progression
- **1,000+ Deterministic Levels:** Seeded reverse-shuffle generator scales from 2 colors (Level 1) up to 12 colors (Level 150+), always guaranteeing solvability.
- **Mystery Layers (`?`):** Starting at Level 25+, lower liquid layers are hidden as `?` until exposed by pouring off the layer above them.
- **Unlockable Themes:** Players earn coins on level completion to unlock:
  - **Tube Shapes:** Classic Round, Lab Flask, Crystal Hex
  - **Backgrounds:** Warm Alabaster, Morning Mist, Soft Sage, Sandbar

## 4. Hybrid-Casual Monetization Hooks
- **Rewarded Ads (`showRewardedAd`):**
  - `+1 Empty Tube` when out of moves or mid-level
  - `Extra Undo` (+5 undo charges)
  - `2x Coins` on the Level Complete modal
- **Interstitials (`showInterstitialIfDue`):** Paced every 3–4 completed levels (respecting `Remove Ads` state).
- **IAP (`purchaseRemoveAds`):** Non-intrusive `Remove Ads` option in Settings.
