# Observing app review — December 14, 2026

Reviewed the current Canadian App Store metadata, feature descriptions and published screenshots, plus the Sky Tonight and Sky Guide product pages. Ratings are this region's listing snapshots, not Android ratings or an accuracy benchmark. The native paid apps were not installed or field-tested.

| App | Canadian App Store snapshot | Relevant documented patterns | Barker After Dark response |
| --- | --- | --- | --- |
| [Sky Tonight](https://apps.apple.com/ca/app/sky-tonight-astronomy-guide/id1570594940) | 4.707/5, 3,778 ratings | Visible Tonight, objects and events in search, astronomy calendar, weather and observing index, time controls | Keep forecast and real-night targets together; add meteor events to the existing object search and a seasonal highlight with local viewing details. |
| [Sky Guide](https://apps.apple.com/ca/app/sky-guide/id576588894) | 4.756/5, 21,664 ratings | Point-to-identify sky, searchable meteor showers, location-filtered calendar, time controls, offline use | Show place and observing time on event details; retain the existing live sky and include annual-event data in offline preparation. |
| [Stellarium Mobile](https://apps.apple.com/ca/app/stellarium-mobile-star-map/id1458716890) | 4.802/5, 6,397 ratings | Minimal map-first interface, any time/location, red night mode, observing/transit tools, offline data | Preserve the live sky, shared night mode and worldwide positions; keep optional tools expandable and allow direct event browsing without setup. |

Additional official product references: [Sky Tonight](https://vitotechnology.com/apps/sky-tonight), [Sky Guide](https://www.fifthstarlabs.com/sky-guide). Listing metadata came from Apple's public Lookup/Search API; screenshots were reviewed for navigation and information hierarchy. No competitor artwork, screenshots or code is included in this app.

## Keep the features developed for this telescope

The review informs information order and clarity. It does not remove the custom five-day and hourly forecasts, worldwide saved locations, real target photographs, the user's three-eyepiece kit and Barlow recommendations, tours/Night Missions, seen-it records, backup/restore, beginner setup, one- or two-reference alignment, handheld and mounted guidance, sensor error handling, vibration controls, screen-awake tools, red mode, aurora/ISS tools or the original Barker After Dark identity.

This pass groups green-light target recommendations with the forecast, surfaces active meteor seasons and makes meteor events searchable. Broader transient-event feeds and notifications would need their own maintained, dated sources rather than a hard-coded claim about future observing opportunities.

## Sky-first observatory — December 15

The opening view now takes the documented map-first pattern from Stellarium/Sky Guide and the search/Visible Tonight pattern from Sky Tonight: a current-location planetarium under a compact weather strip, a search on that same map, and a four-button dock. Tonight's feature precedes the chronological target shortlist in the Tonight sheet. Layers, legend, location and optional telescope tools are grouped into closable sheets; the existing Forecast and Navigator screens remain intact.

Reviewed the current [Stellarium Mobile Plus comparison](https://www.stellarium-labs.com/stellarium-mobile-plus/) and [Android listing](https://play.google.com/store/apps/details?id=com.noctuasoftware.stellarium_plus&hl=en_CA). Useful additions implemented here are coordinate grids, the ecliptic, constellation boundaries, a magnitude limit, and a timed selected-object path. They use Astronomy Engine with the app's existing sky catalogue, not licensed competitor data. Bundled catalogue: 2,851 bright and 22,872 fainter plotted stars plus the existing 237 searchable observing objects and 13 annual meteor showers. This does not reproduce a paid billion-object catalogue, ocular simulation, subscription imagery, native AR or motorized telescope control. The manual Dobsonian still uses checked sensor alignment and the existing guidance flow.

Phone view uses real absolute DeviceOrientation or AbsoluteOrientationSensor readings; WebKit compass-heading events are accepted only with complete tilt values and a valid reported bearing. Relative-only yaw cannot supply north. Fresh camera and top-edge vectors retain roll and remain valid at zenith, where a numeric bearing is deliberately suppressed. North is the device's supplied reference; no unknown magnetic declination or accuracy is invented. Physical guidance still requires alignment and does not inherit browsing coordinates or the visual preview as a sensor measurement.

While online, precise location is requested on ordinary opening and after returning to a visible app following a minute away. The preference can be switched off. Failure keeps the selected site and reports the reason. Offline automatic opening keeps the preselected site and its downloaded forecast; Phone location can still request satellite GPS explicitly. Explicitly choosing another place overrides GPS for that visit; backup review and a shared remote mission link retain their specified place on opening. Small fresh GPS movements within 100 metres preserve an existing same-site alignment; larger changes suspend guidance. A bundled timezone lookup supplies a local clock before weather/network access; the existing Alberta time rule remains active.

Hourly weather is an accordion. Home's strip opens seven rows (6 PM through next-day midnight); a second tap closes it. Forecast day cards behave the same way and only one day opens. Both retain an explicit full-screen reader. Cloud, temperature, wind and wind chill retain their own sources and unknown values. The optional reference images and all personal data remain available.

Third-party additions: `tz-lookup` 6.1.25 (CC0), for offline coordinate timezones, and D3-Celestial constellation-boundary GeoJSON (BSD 3-clause, Olaf Frohn). Original licences are bundled in `prototype/vendor/`. The shell caches these additions for offline use. No competitor images or code are copied.
