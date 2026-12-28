# Mobile Service & Outcall Gallery Assets

The JPEG photographs currently stored in `src/assets/` and `src/assets/gallery/` are **starter illustrative photos** prepared for the initial build of the MAPERU Auto Mechanic Repair website.

## Replacing with Real MAPERU Outcall Photos

When real photography from mobile service call-outs and repairs is ready:

1. Replace the matching `.jpg` files in **both**:
   - `src/assets/<filename>.jpg` (used on hero, home, services, and about sections)
   - `src/assets/gallery/<filename>.jpg` (used in the interactive gallery and lightbox)
2. Keep the same filenames, or update the static ES imports in `src/data/gallery.ts` and the corresponding page/section imports.
3. Prefer bright, sharp, landscape images:
   - Hero / wide bay scenes (`hero-mechanic.jpg`, `bay-overview.jpg`): **16:9** (e.g. `1600×900` or higher)
   - Service & detail cards (`tools-piston.jpg`, `service-*.jpg`): **4:3** (e.g. `1200×900` or higher)
4. Update the `title`, `caption`, and `alt` fields in `src/data/gallery.ts` to accurately describe each real photo (avoiding unverified dates, prices, or personal vehicle licence plates).
5. Rebuild the site (`npm run build`) so Astro re-optimizes the updated images automatically.

> Note: Do **not** alter, recolor, crop, or replace `src/assets/maperu-logo.png` unless providing a new official logo file from the business owner.
