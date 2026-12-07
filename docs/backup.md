# Moving Barker After Dark to another phone

The website and its source remain on GitHub. Personal records live in the browser used on each device; ChatGPT login does not copy them.

On the old phone, open the app as usual, choose Home, expand **Backup & move to a new phone**, check the inventory, and press **Download full backup**. The file is named `barker-after-dark-full-YYYY-MM-DD.json`. Keep a copy outside the old phone (for example Google Drive, a computer, or Quick Share to the new phone).

On the new phone, open the same website in Chrome, expand the same panel, choose the file, review the inventory and press **Restore & reopen app**. Verify the restored sightings, kit and location before clearing the old phone. Install the app from Chrome's Add to Home screen / Install menu.

The full backup includes all saved sightings with their existing weather and eyepiece details, telescope focal length, eyepieces, Barlows, saved observing location, and supported viewing preferences. Sightings merge by record ID; identical duplicates are skipped and conflicts are rejected. Equipment, location and preferences are replaced only after the explicit restore action. Files are checked on the device and are not uploaded. Coordinates are included, so keep the file private.

Live sensor readings, alignment, GPS presence confirmation, the currently fitted eyepiece, browser permissions, navigation history and weather caches are not transferred. Confirm the observing site, allow permissions as needed, select the actual fitted eyepiece and align again. Fetch fresh weather before going offline.

The separate **Things I’ve seen → Backup & restore** export still handles sightings-only files and recovery copies of unreadable sightings. A full backup refuses unreadable personal data rather than silently exporting an empty replacement. Restore validates the entire file before any writes, preserves existing sightings, verifies storage writes, and attempts rollback on storage errors. A failed rollback is reported explicitly; keep the original file and old phone.

The backup file is user data, not an executable or an app installer. The permanent website address remains https://darrenbarker1977.github.io/diamond-valley-skywatch/ .
