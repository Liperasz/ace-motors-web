# 02 — Expose `Retry-After` in CORS

**Status:** Proposed

## Today
`CorsConfig` exposes only `Location`. After 5 wrong passwords the API answers `429` with `Retry-After`,
but the browser hides that header from JavaScript.

## Why the frontend needs it
The login screen should say exactly when the user can try again (a countdown) instead of a vague message.

## Suggested change
`config/security/CorsConfig.java`:
`configuration.setExposedHeaders(List.of(HttpHeaders.LOCATION, HttpHeaders.RETRY_AFTER));`
