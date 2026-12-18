# Point at a plane

On Home, tap **Aircraft** and aim the phone’s rear camera at a plane. The existing sky map follows actual absolute phone sensors and shows fresh ADS-B candidates within 15° of the aim. This works by day or night with current physical location confirmed. It does not use telescope alignment or practice time. Compass accuracy and feed coverage vary: these are possible matches, not confirmed visual identities.

Tap a candidate for reported aircraft type, airline, and departure/destination with readable airport names. Missing routes stay unknown. Details are requested only on selection and cached, rather than on every sensor reading. No external aircraft map or API-key entry is needed by visitors.

The shared connector stores the owner’s ADS-B.lol and Aviationstack keys encrypted on the server. `/setup` is owner-only after sign-in; public read APIs never return keys. Keys are absent from the static repository, browser storage and personal backups. The owner alone renews an expiring anonymous ADS-B.lol key. Source attribution: ADS-B.lol under ODbL 1.0; Aviationstack for flight details.

Scans stop after one minute, when hidden, on navigation, or after any connection/quota error. Rescan is explicit. Reported age includes server snapshot age, aircraft age and monotonic client elapsed time; records older than 12 seconds and stale phone readings are excluded. WGS84 geometry includes observer height and Earth curvature. A short projection uses reported speed/track/vertical rate only. No missing direction, position or route is invented.

The connector caps position requests at 450/day and flight-detail requests at 90 per rolling 31 days, with shared caches. These are free-tier limits across all visitors. No paid subscription or provider message was sent. Route details are not guaranteed for private aircraft or every flight.

Automated tests use synthetic sensor/aircraft fixtures to verify geometry, freshness, motion matching, shared detail calls, Back navigation, quota pauses and compact phone layout. They do not establish physical Pixel compass accuracy or real visual identification. Test on the phone outdoors before relying on matches. Never point an unfiltered telescope near the Sun.
