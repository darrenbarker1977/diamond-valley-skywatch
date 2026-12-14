# Meteor showers in Barker After Dark

The home screen features an annual shower when its activity season includes the real local observing night. This is independent of weather: cloud adds a caution rather than hiding an event. The feature sits above the target summary. A locally accessible shower takes priority over one whose radiant stays too low. The main Navigator search accepts shower names, abbreviations, meteor showers and shooting stars. Beyond the forecast provides the complete searchable list, directions and planning controls. Showers remain separate from the 237 telescope objects and do not enter eyepiece recommendations, alignment or telescope pointing.

The list covers Quadrantids, Lyrids, Eta Aquariids, Southern Delta Aquariids, Alpha Capricornids, Perseids, Draconids, Orionids, Southern and Northern Taurids, Leonids, Geminids and Ursids. These are recurring seasons, not a live outburst feed or an exhaustive calendar of eclipses, conjunctions or comets.

## Sources and calculations

- [International Meteor Organization 2026 Meteor Shower Calendar](https://www.imo.net/files/meteor-shower/cal2026.pdf), Table 5 (activity and near-maximum J2000 radiants), Table 6 (seasonal radiant drift). Retrieved December 14, 2026. Dates shown in the app are typical multi-day peak guides, not exact yearly maximum times. Activity bounds follow the IMO working list; other organisations can use narrower bounds (NASA's 2026 Geminids page, for example, lists December 4–17 while IMO lists December 4–20).
- [IMO annual calendars](https://www.imo.net/resources/calendar/) for subsequent revisions and special yearly activity. Keep the conservative approximate labels if no new year's calendar has been reviewed; never extrapolate a specific outburst, exact maximum time or expected local count.
- [NASA Geminids viewing guidance](https://science.nasa.gov/solar-system/meteors-meteorites/geminids/), retrieved December 14, 2026: naked-eye, wide-sky viewing away from local lights, with time for dark adaptation. Gemini identifies the shower's apparent origin, not the only place to see a meteor.

Radiant RA/Dec interpolate the IMO drift samples during the season. They are rotated from J2000 to equator of date using the existing Astronomy Engine, then converted to local altitude and azimuth for the entered latitude, longitude, height and time. Positions are approximate landmarks; the app rounds display heights to 5 degrees. Draconids use the tabulated constant reference. Outside the season, directions use the peak reference and explicitly do not imply active meteors.

The remaining local evening into morning is sampled every 30 minutes, extending to 8 a.m. but requiring the Sun at least 12 degrees below the horizon and the radiant at least 10 degrees above it. Full astronomical darkness, a higher radiant, less moonlight and the matching downloaded forecast improve a suggested time. Sampled viewing windows are opportunity estimates, not predicted shower maxima. The broad watching suggestion stays 40–80 degrees from the radiant and favours separation from an above-horizon Moon. Terrain, lights, transparency and actual meteors are not measured.

Forecasts must match the observing coordinates and existing validity rules. Unknown weather remains unknown; foreign-location or expired forecasts are ignored. Morning hours retain the previous local night when it is still dark. Planned times apply only to the event panel; Home continues using the real night. No sensor permission, alignment or camera is requested for these tools. All new modules and styles are included in the offline shell.

## Home placement

When Forecast's validated home panel reports a fresh green light, tonight's existing six-target summary moves beneath the forecast and any active Tonight’s Feature, retaining photo thumbnails, earliest-first times and equipment recommendations. It spans the desktop width and remains collapsible. A loading, saved, maybe, unavailable or skip outlook restores the original placement below the live sky; those planning targets are retained. The meteor highlight is a separate collapsible section, so an active shower can remain visible during poor weather. Existing Barker After Dark branding, artwork, app icon, URL and personal data are unchanged.

Verification covers annual boundaries, published radiant samples, north/south location changes, dark-sky windows, polar twilight, unknown or mismatched weather, search-to-detail navigation without setup, planned versus real night, green-light placement, offline availability and night mode.


## Linked sky maps

Both the Home sky and Navigator atlas draw calculated shower radiants for the map’s local night. Rings and outward ticks are labelled radiants, not individual meteors or telescope targets. Tapping a radiant opens the corresponding event details. A selected out-of-season radiant is explicitly labelled as a reference; a below-horizon radiant is not drawn as visible. All positions use the map clock, selected coordinates and the same seasonal drift as the event tools. Map failures suppress event markers as well.

Home’s Sky map button centres the current Home sky on the featured radiant, switching the map to manual preview while leaving the compass sensors available. Event details can show the current/planned radiant or preview the suggested viewing window; previews use the existing planned-time controls and never manufacture an alignment. Home remains a real-time view.

Tonight’s target cards open the Navigator map centred on the selected object now. The guide and equipment recommendations remain available, and a context strip offers an explicit preview at the card’s recommended time. Below-horizon objects are identified as such instead of being presented as visible. Selecting another object clears the old time recommendation. Viewing-time previews pause physical pointing according to the existing planner rules.
