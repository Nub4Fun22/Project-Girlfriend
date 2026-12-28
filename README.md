# 🐴 Project-Girlfriend — Cozy Pasture (v0.6)

A special interactive desktop wallpaper surprise made for my girlfriend for December 28th! :D

## ✨ About the Project
**Cozy Pasture** is a silent, relaxing, 2D procedural interactive meadow wallpaper featuring a customizable herd of **1 to 5 realistic horses** that roam, graze, trot, gallop, look curiously toward you, and happily eat treats right on your desktop.

Designed to work directly with **Lively Wallpaper** (and **Wallpaper Engine**), completely offline with zero build steps or dependencies.

## 🚀 Features
* **Realistic Procedural Horses & Gaits:** Anatomically proportioned 2D horses with smooth speed-driven transitions between **Idle/Grazing**, **Walk (4-beat)**, **Trot (2-beat)**, and **Gallop (3-beat + suspension)**, flowing manes and tails, and expressive 3/4 faces that turn warmly toward you.
* **Direct Desktop Controls:**
  * **Click any horse** to select it and use the steady bottom-center control bar (`Idle`, `Walk`, `Trot`, `Gallop`, `Flip`, `Pet`, `Style`, or `Pair`), while a soft golden ring and name badge highlight your chosen horse.
  * **Pair 2 Horses to Interact:** Click **Pair** on a selected horse's bar and click a 2nd horse (or click **Nearest Friend**, or `Shift+Click` a 2nd horse) to open the Pair Interaction Bar and trigger interactions on demand. Clicking empty meadow while paired calls both horses over together.
  * **Click empty meadow** to gently call your selected (or nearest) horse over to that spot.
  * **Give a Treat (🥕 / 🍎 / 🍬):** Open **Treat** mode from the bottom-right toolbar to hand-feed a carrot, apple, or sugar cube right from your cursor, or click the meadow to drop treats for the herd to trot over, take bites, and lift their heads to chew happily.
* **Living Herd Social Interactions (6 Behaviors):** Horses interact both on demand (when paired) and naturally on their own:
  * **Greet** (gentle nose-to-nose greeting with perked ears & hearts)
  * **Nuzzle** (cozy mutual neck grooming with closed-eye smiles)
  * **Graze** (peaceful side-by-side meadow grazing)
  * **Play** (alternating proud arched-neck prances & foreleg paws)
  * **Chase** (joyful tag across the meadow, swapping leader & chaser roles)
  * **Race** (synchronized side-by-side gallop neck-and-neck across the screen)
* **Custom Herd (1–5 Horses):** Add or remove up to 5 horses, **rename each horse** (via typing, randomizer, or one-click name ideas), and customize **Coat**, **Mane**, **Tail**, **Hooves**, **Eyes**, **Face Markings** (Star, Stripe, Blaze, Snip), **Leg Markings** (Coronets, Socks, Stockings), **Coat Patterns** (Solid, Dapples, Pinto, Appaloosa), and **Size** — using curated realistic/fantasy presets or a click-friendly inline color picker.
* **Cozy Scenery & Moods:** Switch between **Sunny Meadow**, **Golden Hour**, **Starry Night** (with fireflies), **Cozy Winter** (gentle snowfall), and **Pastel Blossom**, or customize the sky, horizon, and meadow colors freely.
* **Fully Customizable Horse Equipment, Accessories & Big Eyes:** Equip and individually customize **Saddles** (`English` / `Western`, Leather, Pad, Trim & `Gold`/`Silver`/`Rose Gold` hardware), **Bridles** (`Classic Bridle` / `Pasture Halter`, Straps, Reins, Jewel & hardware), **Leg Wraps** (`Polo Wraps` / `Splint Boots`, `All 4`/`Front`/`Hind`, Wrap & Strap colors), **Cozy Blankets** (`Plaid`/`Solid`/`Hearts`/`Stars`/`Stripes`, Fabric, Pattern & Fleece Trim), **Crowns** (`Daisies` / `Roses` / `Golden Tiara`), and **Ribbons** (`Satin Bows` / `Show Braids`, `Mane & Tail`/`Mane`/`Tail`). Plus customize the cursor-tracking **Big Eyes** meme mode (**Normal / Huge / MEGA**, **Classic / Bloodshot / Hearts / Googly**, and custom **Pupil/Iris** color!).
* **Bond & Golden Carrots:** Build each horse's **Bond** (`♥`) by petting and feeding treats, and watch for rare shimmering **Golden Carrots**.
* **Interactive Meadow & Wildlife:** Click the **Apple Tree** to shake ripe apples onto the grass, enjoy all **6 cozy moods** (including **Cozy Rain** with after-rain **rainbows**), enable **Real Clock Sky** (live time-of-day sync), and watch for meadow **butterflies landing on noses**, fence **songbirds**, and distant **bird flocks**.
* **Hidden Name Secrets, Romantic Fireworks & Polaroid Photo Slideshow:** Try naming horses special words (including `Unicorn`, `Pegasus`, `Rainbow`, and personal surprises!) to unlock hidden visuals, romantic sky lanterns, glowing calligraphy, heart-shaped fireworks, and a **Polaroid photo slideshow** that picks **5 random photos** per celebration from your local `Photos/` folder (using a no-repeat shuffled deck that adapts cleanly to portrait and landscape photos).
* **Built-In Quick Guide (`?`):** Tap the **`?`** button on the bottom-right toolbar anytime to open an in-wallpaper guide explaining horse controls, pairing, treats, and customization.
* **Auto-Save, Taskbar-Safe & Wallpaper-Friendly:** Automatically saves your custom herd and scene locally, keeps all bottom controls (Treat bar, horse/pair bars, toolbar, and drawer) cleanly above the Windows taskbar in Lively Wallpaper, and pauses rendering when hidden or when fullscreen apps/games run.

## 🛠️ Running as a Live Wallpaper

### Option 1: Lively Wallpaper (Recommended, Free)
1. Clone or download this repository:
   ```bash
   git clone https://github.com/Nub4Fun22/Project-Girlfriend
   ```
2. Open **Lively Wallpaper** and click **+ Add Wallpaper**.
3. Browse and select **`index.html`** directly from this repository folder.
4. Make sure mouse interaction is enabled in Lively (**Settings → Wallpaper → Mouse input: On**), and enjoy interacting directly on your desktop!

### Option 2: Wallpaper Engine
1. Open **Wallpaper Engine** → **Wallpaper Editor** (or **Open Wallpaper** → **Open Offline Wallpaper**).
2. Select `project.json` (or `index.html`) from this repository folder and apply it to your desktop.

### Option 3: Quick Browser Preview
Simply open `index.html` directly in any modern browser (Edge, Chrome, Firefox) — no server or build step needed.

## 📸 Adding Custom Photos (Optional)
1. Drop as many photos as you want (`.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.bmp`, any filenames) into the **`Photos/`** folder.
2. Double-click **`update_photos.bat`** to update `Photos/manifest.js`.
3. Reload the wallpaper in Lively Wallpaper (if already imported in Lively, right-click Cozy Pasture → **Open File Location**, add your photos & run `update_photos.bat` there, then re-select the wallpaper).

`Photos/` image files stay private and local-only via `.gitignore`. See **`README.txt`** for full details.
