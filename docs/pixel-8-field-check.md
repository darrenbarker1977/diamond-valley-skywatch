> Current workflow (2026-10-27): one positively identified target starts basic
> guidance; a second refines it; a third check is optional. Older three-object
> instructions below remain useful for the optional full check. The compass now
> has a separate persistent session. See docs/beyond-forecast.md in the repository
> for the current behavior and limits. No physical field accuracy is implied.

# First outdoor check: Pixel 8 and Skywatch Navigator

Open the permanent Diamond Valley Skywatch website directly in Chrome on your
Pixel. From Home, choose Point my phone / telescope. The private preview remains
available separately for staging. Sensors require HTTPS; they stay opt-in.

## Start in your hand

1. Set the actual observing location on Home (Use precise location, place search or coordinates). You must physically be at that site to use sensor guidance. Wait until
   after dusk and choose a clear patch of sky. Lower the phone brightness.
2. On Home, choose **Point my phone / telescope** (or open the Navigator’s **Pointing** tab), choose **In my hand**, and tap **Enable sensors**.
   If Chrome asks, allow motion/orientation sensors. If it reports no usable
   readings, stop here and keep the error message for troubleshooting.
3. The guide suggests an easy object for the current sky. Use its directions
   and identification hints. If you cannot confidently identify it, choose
   another option. The Moon is often easiest when it is up and bright enough;
   Venus and Polaris are offered only when suitable. Clouds are not detected.
4. Optionally tap **Show rear-camera aiming view** and allow camera access.
   Centre the identified object on the crosshair. The rear camera points toward
   the object; the top of the phone is not the handheld aiming direction.
   No photo or video is recorded. If the camera cannot show the star clearly,
   choose a brighter object or another night rather than guess.
5. Hold still, tick the confirmation, and record. Follow the guide for a
   second object in another part of the sky, then a third object to check it.
   The guide keeps arrows off until all three steps succeed.
6. Use **Objects** to search for an easy target, then move slowly. A compact guidance line remains visible there while sensors are active. Check that the directions
   agree with the actual sky. “Within 3°” is a rough area, not a promise of
   centering. Try several parts of the sky. Stop if the directions disagree.

## Then try the telescope straps

1. Stop sensors. Choose **Strapped to my 250P**. Use a stable base.
2. Strap the phone along the outside of the tube, screen outward. Its physical
   top edge, opposite the charging port, must point toward the tube opening;
   the phone's long edges must run parallel to the tube. Arbitrary angles are
   not supported. Check it cannot slide or rotate and that the telescope can
   move freely. Keep magnetic cases/accessories away.
3. Confirm placement and enable sensors. All previous alignment is discarded.
   Centre each suggested object in your low-power eyepiece, then record it.
   For the Moon, centre the middle of the disk. Complete two objects and the
   independent third-object check as instructed.
4. Use the finder first, then a low-power eyepiece, when following arrows.
   If the phone slips or a direction looks wrong, stop and align again.
   The steel tube may prevent reliable compass readings even with tight straps.
   A failed check means guidance is unavailable, not that you should force it.

## What to report

Record the Chrome/Android version, handheld or strapped mode, date/time,
objects used, fit residual and third-object check error, and whether directions
agreed with additional objects elsewhere in the sky. Record the exact error
message if a permission, sensor or camera step failed. Do not publish raw
sensor streams or precise personal location information to diagnose this.

A passing three-object check is only one local check. Real Pixel 8 / telescope
performance remains unverified until these outdoor checks succeed. Use your finder and low-power eyepiece to finish locating targets.


## Prepare for no cell service

While online on the Pixel, choose your destination and wait for offline-page
readiness. Open Forecast to download its weather. The last site is remembered
on that browser. Then test an offline reload before leaving: sky calculations
should still work, while weather is explicitly cached and may be stale. A
failed GPS request or place search leaves the saved site unchanged. Do not
expect new weather or new place-name searches without a connection.

## Opening observatory check

1. Open Home in Chrome/PWA with precise location allowed. Confirm the place pill and accuracy in Location; deny GPS once and confirm the saved site is retained. Choose another place and verify GPS does not overwrite that choice during the visit.
2. With motion already allowed, rotate, tilt and roll the phone: the Home sky should follow the rear camera without opening the compass. Point straight up; sky movement continues but the bearing is marked undefined. On a browser requiring a gesture, tap Enable phone view. Waiting/stale/denied states must stay explicit.
3. Search Saturn/M31/a bright star on Home. Choose a result; remain on Home with its photograph and current altitude/direction, or an explicit below-horizon label. Tap the sky object to identify it; View target opens the full guide. Use phone tilt returns to live orientation.
4. In Tonight, confirm the seasonal feature is first and the target shortlist follows it in chronological order. In Layers, check the legend, grid, ecliptic and boundaries. These are map overlays, not telescope encoders.
5. Tap the weather strip twice: expand, then collapse. On Forecast, tap one day, then another; the first hourly panel closes. Full screen opens the separate reader; X and Android Back return to the forecast.
6. Check real one-object handheld and mounted alignment outdoors. Map-only tests do not establish pointing accuracy. Verify arrows and the browser-supported haptic test separately; Android hardware feedback cannot be certified by synthetic browser events.
