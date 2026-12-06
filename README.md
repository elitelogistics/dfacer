# DNYF Facer V4.0 — Face Geometry & Appearance Studio

## New in V4.0
- Image-based facial landmark analysis using MediaPipe Face Landmarker in IMAGE mode.
- Normalized facial geometry measurements: face aspect ratio, inter-eye span, eye opening, nose length, mouth width/opening, jaw width, and lower-face proportion.
- Weighted comparison of two visible facial geometry profiles. The score is a geometric similarity indicator, not a probability or identity match.
- Whole-image appearance preview filters: hue, saturation, brightness, contrast, blur, and sharpening. These are not skin-only segmentation or biological skin measurements.
- Geometry-guided synthetic vector avatar with a feature-based explanation. It is a stylized template, not an exact face reconstruction.
- Image resizing and JPEG/WebP/PNG encoding with output size reporting.

## Existing capabilities retained
- Live camera tracking and optional MediaPipe landmarks/blendshapes.
- Kalman filtering, optical-flow fusion, temporal blink/action-signal analysis, and session telemetry.
- Explainable `@Thinking` evidence synthesis and local session export.

## Run
Serve `index.html` from HTTPS or localhost. Camera access requires a secure context and user permission. The V4.0 image landmark model loads from the MediaPipe CDN and Google model storage, so first-time model loading requires network access.

## Privacy and limitations
- The V4.0 image studio processes selected images locally in the browser; it does not send them to a DNYF backend.
- Geometry comparisons describe visible proportions only. Do not use this feature for identity verification, authentication, screening, or consequential decisions.
- Image pose, expression, lighting, camera optics, occlusion, and image quality affect measurements.
- Appearance filters modify rendered pixels; they do not infer a person's natural skin properties.
- The avatar is a generic synthetic vector illustration guided by measured ratios, not a biometric reconstruction.
- The system does not infer sexuality, personality, private thoughts, intent, health, or other hidden traits from facial appearance.

## Validation
The inline JavaScript is syntax-checked with Node. Runtime checks of model download, browser camera permission, GPU/CPU fallback, mobile memory use, and real image quality are still required on the target Android device.
