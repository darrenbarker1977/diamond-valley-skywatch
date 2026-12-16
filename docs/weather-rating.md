# Forecast reliability and nightly weather rating

The 15 December 2026 Diamond Valley diagnostic found a real early-clearing disagreement. At the default point (50.68, −114.25), Canadian GEM returned 0% cloud from 7 PM. Open-Meteo best-match returned 100% at 7 PM and 5% at 8 PM. Environment Canada's evening product warned of flurries ending followed by clearing, with partly cloudy at 9 PM, a few clouds at 10 PM and clear at 11 PM. Neither model's “current” output is a ground cloud observation. The nearby Black Diamond observation did not contain a cloud condition, so no observed percentage is inferred.

The repository's official point forecast had last been downloaded at 12:57 UTC, over thirteen hours before the report. The client correctly rejected that file after its three-hour freshness limit, but could then present the clearer numerical-model fallback too confidently. The old green rule also needed only a two-hour clear spell, which was too easy to interpret as an all-evening go-ahead.

## Changed behaviour

- Keep Canadian GEM and best-match cloud values together at matching local timestamps. Display differing hourly estimates as a range and label their sources. A range is model disagreement, not an observed cloud measurement.
- Include matching official hourly/night-wide conditions in qualification and scoring. A low percentage cannot silently contradict an adverse official condition. Preserve real nightly gusts stated in the official text.
- A green forecast needs a qualifying consecutive window, evening cloud average no higher than 25%, a rating of at least 8, and confidence above Low. Short clear spells can still be shown as a **possible** later window without a green recommendation.
- Home, each day card and its reading view consume the same rating. The whole six-hour evening is rated. A fresh model download does not make an unavailable official source fresh, and distant official areas are not substituted.
- Refresh the public default-site official cache with weather-code deployments as well as its scheduled job. Keep source age and degraded-source warnings when the scheduled feed is late. This does not claim GitHub scheduling is guaranteed.

## The score

This is an app-specific planning index, not an official standard or a probability. Each verified hour starts with 70% cloud suitability, 15% wind suitability and 15% precipitation suitability. The cloudier available model estimate is used for caution. Adverse official conditions/hazards cap hourly scores; missing fields and genuinely old forecasts cap the nightly score. Too few valid cloud values produce **Rating unavailable**, never a made-up number.

Conflicting cloud estimates, incomplete data, an unavailable expected local official product, old source issues, or several days of forecast lead time reduce confidence. A recently downloaded offline forecast is still valid forecast data, but remains labelled downloaded. For the maintained Diamond Valley point, an unavailable official product limits the rating to 5 and prevents green. Other places use their own available forecast data and location/timezone; Diamond Valley's official data are never reused worldwide.

Seeing, darkness, Moon glare and human comfort remain separate checks. A 9/10 weather forecast cannot establish that a particular object is visible, and no forecast can override an actually cloudy sky. No qualitative condition is converted into a measured cloud percentage. Telescope guidance and sensor alignment are unchanged.
