================================================================================
  COZY PASTURE - CUSTOM PHOTOS GUIDE (README.txt)
================================================================================

HOW THE CUSTOM PHOTOS FEATURE WORKS
-----------------------------------
During the special couple Kiss celebration in Cozy Pasture, the wallpaper can
display a romantic Polaroid slideshow right beneath the sky message, framed by
fireworks and floating lanterns.

Instead of always showing the exact same fixed photos, you can drop AS MANY
PHOTOS AS YOU WANT into the "Photos" folder, and every time the celebration
triggers, the wallpaper automatically picks 5 RANDOM PHOTOS from your folder!


HOW TO ADD OR CHANGE PHOTOS (EASY WAY - RECOMMENDED)
----------------------------------------------------
1. Create (or open) the folder named "Photos" right next to index.html.
2. Drop in as many photos as you want!
   - Supported formats: .jpg, .jpeg, .png, .webp, .gif, .bmp
   - Any filenames work (spaces, phone names like IMG_1234.jpg, WhatsApp
     names, etc. - no renaming needed!).
   - Both portrait (vertical) and landscape (horizontal) photos are framed
     automatically without cropping faces.
3. Double-click "update_photos.bat" (in this same folder).
   - It scans the "Photos" folder and automatically updates "Photos\manifest.js"
     with all of your image files.
4. Reload the wallpaper in Lively Wallpaper (or refresh index.html).


ADDING PHOTOS LATER INSIDE LIVELY WALLPAPER (IMPORTANT!)
--------------------------------------------------------
When you add index.html to Lively Wallpaper, Lively creates its own copy of
this folder inside its Library. Because of that, to add new photos later
without re-importing the whole wallpaper:
1. Open Lively Wallpaper, right-click Cozy Pasture -> "Open File Location".
2. Drop your new photos into the "Photos" folder inside that window.
3. Double-click "update_photos.bat" inside that same folder.
4. Reload the wallpaper in Lively (switch briefly to another wallpaper, or
   right-click -> "Close Wallpapers", then click Cozy Pasture again).

(If you updated the wallpaper's code/version instead, right-click the old
entry in Lively -> "Delete", then click "+" -> Browse -> select index.html.)


ZERO-SCRIPT ALTERNATIVE (IF YOU DON'T RUN update_photos.bat)
------------------------------------------------------------
If "Photos\manifest.js" does not exist, the wallpaper automatically looks for
numbered photos inside "Photos\":
  photo_1.jpeg, photo_2.jpeg, photo_3.jpeg, ... (also supports .jpg/.png/.webp)
and adds all found photos into the random pool automatically.


HOW THE RANDOM 5-PHOTO PICKER WORKS
-----------------------------------
- Every celebration picks up to 5 distinct random photos from your pool.
- It uses a smart "shuffled deck" (bag shuffle):
  * You will never see the same photo twice in one slideshow.
  * If you have more than 5 photos (for example, 20 or 50 photos), it shows
    fresh, unseen memories on each celebration until you've cycled through
    your whole collection, then reshuffles!
  * It also avoids starting a new slideshow with the exact photo that just
    finished the previous one.
- To keep memory usage low even if you add 100+ photos, the wallpaper only
  preloads the upcoming 5 photos in the background.
- If the "Photos" folder is empty or missing, the celebration still plays
  smoothly with the sky message, lanterns, and fireworks (no broken images).


PRIVACY & SHARING TO ANOTHER PC (LIVELY WALLPAPER)
--------------------------------------------------
- The "Photos/" folder is listed in ".gitignore" so your personal photos and
  "Photos/manifest.js" stay 100% PRIVATE on your computer and are NEVER
  uploaded to GitHub.
- To install the complete wallpaper (with your photos) on another PC:
  1. Copy or ZIP the entire project folder (including the "Photos" folder)
     after running "update_photos.bat".
  2. Unzip it on the target PC.
  3. In Lively Wallpaper, click "+" (Add Wallpaper) -> Browse -> select
     "index.html".
================================================================================
