# DNYF Facer v3 — Interface & @Thinking Refactor

This is a single-file frontend build based on the supplied DNYF Facer v2 source. The refactor replaces the compact mobile-only layout with a responsive workspace interface, desktop sidebar, mobile navigation, structured live analysis panels, analytics dashboard, simulation lab, configuration cards, activity log, and a dedicated `@Thinking` module.

## Preserved capabilities
- Camera capture and MediaPipe Face Landmarker runtime
- Blendshape and head-pose measurements
- Adaptive skin-colour tracking fallback
- Kalman filtering and optical-flow fusion
- Temporal blink and visible-pattern analysis
- Motion simulator and session JSON export
- Optional WebSocket telemetry contract
- Developer model-adapter registration API

## @Thinking module
`window.FaceAI.thinking` is an explainable deterministic signal-synthesis layer. It describes available face-tracking measurements, blendshape signals and temporal events, and provides a small evidence ledger. It does not infer private thoughts, intentions, personality, identity or true emotional state. The confidence value describes technical signal quality only.

## Run
Serve `index.html` from HTTPS or localhost to use camera access. MediaPipe model assets are loaded from the configured CDN/model URL and therefore require network access. The built-in colour-based tracker remains an approximate fallback.

## Validation
The inline JavaScript is syntax-checked with Node. Browser camera permissions, GPU/CPU model loading, mobile performance, actual backend connectivity and tracking quality still require runtime testing on the target device.
