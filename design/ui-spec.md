# Pour Craft: Water Sort — UI & Visual Specification

## 1. Visual Direction (Clean Minimalist Light Mode)
- **Canvas Background:** Soft warm-white `#F7F9FC` (default) with subtle radial ambient light.
- **Glass Vials:** Translucent white-tinted body, crisp `1.5px` border (`rgba(148, 163, 184, 0.55)`), vertical specular highlight (`rgba(255, 255, 255, 0.65)`), and soft drop shadow (`rgba(15, 23, 42, 0.08)`).
- **Typography:** Clean geometric sans-serif (`Inter` / system-ui fallback), high-contrast slate `#0F172A` primary text, `#64748B` secondary text.

## 2. Colorblind-Accessible 12-Color Palette
| ID | Name | Hex |
|----|------|-----|
| 0 | Coral | `#F43F5E` |
| 1 | Cobalt | `#2563EB` |
| 2 | Emerald | `#10B981` |
| 3 | Amber | `#F59E0B` |
| 4 | Violet | `#8B5CF6` |
| 5 | Teal | `#14B8A6` |
| 6 | Rose | `#EC4899` |
| 7 | Indigo | `#4F46E5` |
| 8 | Lime | `#84CC16` |
| 9 | Tangerine | `#F97316` |
| 10 | Sky | `#0EA5E9` |
| 11 | Plum | `#9333EA` |

## 3. Screen Architecture
1. **Home Screen:**
   - App title & animated minimalist glass tube emblem
   - Primary `Play (Level X)` CTA
   - Secondary buttons: `Levels`, `Themes`, `Settings`
2. **Level Select Grid:**
   - Paginated / scrollable grid of 1,000+ levels showing completed checkmarks, current level highlight, and locked/unlocked state.
3. **Gameplay Screen:**
   - **Top HUD:** `Level X` badge, `Coins` pill, `Restart` icon button, `Settings` icon button.
   - **Center Stage:** Responsive HTML5 Canvas (`boardCanvas.ts`) with automatic 1-row (≤5 tubes) or 2-row (6–14 tubes) layout.
   - **Bottom Action Bar:** `Undo` (with remaining count badge), `+1 Tube` (with badge / ad icon), `Sound & Haptics` quick toggle.
4. **Modals:**
   - **Level Complete:** Confetti, coins earned, `2x Coins (Ad)` button, `Next Level` primary CTA.
   - **Out of Moves (Deadlock):** `Undo`, `+1 Tube`, `Restart`.
   - **Themes Shop:** Tube shape selector (Classic Round, Flask, Crystal Hex) & background selector.
   - **Settings:** Sound toggle, Haptics toggle, `Remove Ads` IAP stub, version info.
