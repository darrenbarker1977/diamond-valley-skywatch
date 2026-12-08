# Target reference photographs

All 237 catalogue objects have their own self-hosted reference photograph. The ISS tool has a separate real exterior photograph. These are identification and discovery references, not predictions of the view through an eyepiece. Surprise mode keeps the photographs visible while hiding appearance descriptions.

Solar System images come from NASA/JPL and other NASA mission collections. Fixed-coordinate targets use actual DSS2 colour survey images centred on the catalogue's ICRS coordinates, supplied by CDS HiPS2FITS. Stellar targets show photographed star fields rather than invented surface portraits. Each image's title, source URL, credit, coordinates where relevant, dimensions, byte count and SHA-256 are recorded in `reference-photos.json`; the detail card links to its source.

The source files live in `assets/reference/`. `prototype/object-photos-data.js` supplies the shared renderer. The service worker prepares the complete library for offline use alongside the existing app shell. Failed images report “Photo unavailable” rather than substituting an unrelated image or icon.

To rebuild, run `python scripts/fetch-reference-photos.py` with network access, or dispatch the “Build reference photo library” workflow on the development branch. The script validates existing files before reusing them, rejects non-photographic NASA selections, and records source metadata. Review any changed image and its attribution before merging. If the manifest gains a target, update the explicit service-worker file list and cache version as well.

Verification: `node tests/reference-photos.test.mjs` checks catalogue coverage, coordinate matching, file integrity and offline inclusion. `tests/reference-photos.spec.js` checks the main photo surfaces, hidden eyepiece descriptions, failure handling and an unvisited target's offline photo.
