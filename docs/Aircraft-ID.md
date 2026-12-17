# Aircraft ID: personal test

Open **Aircraft** on Home's sky toolbar. In **Private connection**, enter your own Aviationstack API key, then choose **Connect for this session**. Enter a flight number such as `WS108`, or an ICAO callsign such as `WJA108`, and select **Look up flight**.

**Find a nearby callsign** opens ADS-B.lol's public map at the app's selected observing location. Select an aircraft there and use its numbered callsign for the lookup. This pilot does not identify aircraft by phone pointing and does not add moving aircraft to the sky renderer.

The key is held only in a module closure in the current tab. It is never written to localStorage, sessionStorage, the app URL, backup files or repository files. The password field is cleared after connection. Reloading or leaving the page forgets the key; **Forget key** also clears the session's results. The request goes directly over HTTPS to `api.aviationstack.com`, using no cookies, no referrer and no browser response cache. A server or shared API credential is not deployed.

Connecting, opening, closing, Back, Forward and phone movement do not call the API. Only a manual valid flight lookup does. The same flight is reused from a five-minute, in-memory session cache. There is no automatic refresh, retry or background scan. Closing a pending lookup aborts it. Aviationstack may count an already-sent request even if the browser cancels it.

The Free plan advertises 100 monthly requests for personal, noncommercial use. This allowance is shared by all devices/apps using the account, not granted per visitor. Check the provider dashboard for the real account total; this app cannot see requests made elsewhere. A quota response stops lookups in the current session. The app does not buy a subscription or request an upgrade.

Only matching, provider-reported active flight records are shown. Readable airport names and codes, airline, aircraft type if supplied, registration, date and status are displayed. Missing fields stay unknown. No route is inferred from direction. Delayed or missing records, codeshares and reused flight numbers can prevent or confuse matching: check the date and callsign. These records are not real-time telescope or phone guidance. Aircraft type expansions are a small factual ICAO-code table; unrecognised codes are retained.

## Validation and limits

Browser tests use clearly synthetic credentials and fixture records. They cover one-request lookup, full airport names, no secret persistence, session caching, quota/missing data, cancellation, Back/Forward, dim red colours and narrow phones. A keyless live request confirmed that the HTTPS API returns cross-origin permission for browser clients. No authenticated request with the owner's real key was made during development. Actual account entitlement and local flight coverage must be verified by the owner on their device.

Sources: [Aviationstack Free plan](https://aviationstack.com/product), [API documentation](https://docs.apilayer.com/aviationstack/docs/api-documentation), [ADS-B.lol API and public map](https://www.adsb.lol/). The separate ADSBdb route database is not used.
