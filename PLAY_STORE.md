# Publishing K-26 to Google Play Store

K-26 is fully prepped as an installable, landscape-locked **PWA / Trusted Web Activity (TWA)**.

## Step 1: Create the Android Package (`.aab`) with PWABuilder (Free, ~5 min)
1. Go to [pwabuilder.com](https://www.pwabuilder.com)
2. Enter: `https://k-26.onrender.com/`
3. Verify it detects `manifest.json`, `sw.js`, `icon-192.png`, and `icon-512.png`.
4. Click **Package for Stores → Android → Generate Package**.
5. Save the downloaded **`.aab`** file (and back up your **signing keystore** file + password somewhere safe!).

## Step 2: Upload to Google Play Console (`$25` one-time developer account)
1. Sign up at [play.google.com/console](https://play.google.com/console)
2. Click **Create app**:
   - **App name:** `K-26`
   - **Type:** Game
   - **Free / Paid:** Free
3. Fill in the **Store Listing** using the copy below.
4. Set **Privacy Policy URL:** `https://k-26.onrender.com/privacy.html`
5. Upload **App Icon:** `icon-512.png` (512×512 PNG)
6. Upload **Feature Graphic (1024×500):** crop/resize `og-banner.jpg`
7. Upload **2–4 landscape screenshots** taken from your phone.
8. Upload your **`.aab`** under **Production** (or **Closed Testing** first) and submit for review!

---

## Ready-to-Use Store Listing Copy

- **Title:** `K-26`
- **Short Description (80 chars):**
  `Survive pitch-black flooded halls. Sonar finds them. Light burns them.`
- **Full Description:**
  > Trapped on the night shift inside Sector 09—a half-flooded, pitch-black quarantine complex—your only goal is to survive 10:00 until dawn.
  >
  > • **Light Is Your Weapon:** True raycasted flashlight shadows stop at walls and doors. Catch horrors in your beam to burn and slow them down.
  > • **Sonar Ping:** Pulse through walls and murky water to tag hidden monsters before they ambush you.
  > • **Blackouts & Boss Horrors:** When the power dies, outrun the unkillable Stalker and flip the relocated Breaker Box. Survive mini-bosses every 2:30.
  > • **30 Skins & 6 Rarity Tiers:** Earn Credits and Account XP across Standard (Easy/Medium/Hard), Hardcore, and Endless biomes.
  > • **Tech Lab, Daily Missions & Global Leaderboard:** Upgrade permanent perks and compete worldwide by Callsign!
- **Category:** Action / Survival
- **Content Rating:** Mild Horror / Stylized Action (Teen / 12+)
