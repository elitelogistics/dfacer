# DNYF Facer Backend

Version 1.0.0

Express REST API and MediaMTX authorization service for DNYF Facer.

## 1. Architecture

DNYF Facer uses a local-first architecture.

  -----------------------------------------------------------------------
  Component                           Responsibility
  ----------------------------------- -----------------------------------
  Frontend                            Face analysis, geometry, appearance
                                      tools and user interface

  Express                             REST API, health checks and media
                                      authorization

  Supabase                            Server-side database integration
                                      and technical session metadata

  MediaMTX                            Real-time media ingest and
                                      distribution

  FFmpeg                              Media encoding and stream testing
  -----------------------------------------------------------------------

Face processing remains local by default. The backend does not
automatically upload facial images.

There is no user account system in this initial release.

## 2. Requirements

-   Node.js 20 or later
-   npm
-   Ubuntu or another supported Linux environment for MediaMTX
-   Supabase project for database integration
-   FFmpeg for synthetic media testing

The current development environment uses Termux on Android with Ubuntu
ARM64 through proot-distro.

## 3. Installation

From the backend directory:

``` bash
npm install
cp .env.example .env
```

Edit `.env` locally with your actual configuration.

Never commit `.env` or share its secret values.

Validate and start the API:

``` bash
npm run check
npm test
npm start
```

The default API address is:

``` text
http://127.0.0.1:3000
```

## 4. Environment configuration

  Variable                 Purpose
  ------------------------ -------------------------------------------
  NODE_ENV                 Runtime environment
  PORT                     Express listening port
  TRUST_PROXY_HOPS         Number of trusted reverse-proxy hops
  FRONTEND_ORIGINS         Comma-separated permitted browser origins
  SUPABASE_URL             Supabase project URL
  SUPABASE_SECRET_KEY      Server-side Supabase secret key
  MEDIA_AUTH_ENABLED       Enable or disable MediaMTX authorization
  MEDIA_PUBLISH_USER       Stream publisher username
  MEDIA_PUBLISH_PASSWORD   Stream publisher password
  MEDIA_READ_USER          Stream viewer username
  MEDIA_READ_PASSWORD      Stream viewer password

### Security requirements

-   Keep Supabase secret keys exclusively on the backend.
-   Do not use a Supabase secret key in frontend JavaScript.
-   Keep media authentication enabled before exposing a gateway.
-   Use different publisher and viewer usernames.
-   Use strong, unique media passwords of at least 16 characters.
-   Keep `TRUST_PROXY_HOPS=0` for direct local development.
-   Only configure trusted proxy hops when the API is actually behind a
    known reverse proxy.
-   Configure `FRONTEND_ORIGINS` with the exact frontend origins that
    should be permitted.

When media authentication is enabled, all four media credentials must be
configured.

## 5. REST API

### Health

``` http
GET /health
GET /health/ready
```

`/health` reports API status and configuration information.

`/health/ready` checks whether the Supabase client is configured. It
does not independently verify database connectivity.

### API discovery

``` http
GET /api/v1
```

Returns API information, configured media gateway capabilities and
endpoint discovery.

### Media authorization

``` http
POST /api/v1/media/auth
Content-Type: application/json
```

MediaMTX sends authorization requests to this endpoint.

Supported authorization actions:

-   `publish`
-   `read`
-   `playback`

Permitted stream path formats:

``` text
live/{streamName}
processed/{streamName}
```

Publisher credentials authorize publishing only. Viewer credentials
authorize reading and playback only.

Authorization returns HTTP 200 when permitted. Invalid credentials
return HTTP 401. Invalid paths return HTTP 403. If media authorization
is disabled, the endpoint returns HTTP 503.

## 6. MediaMTX gateway

MediaMTX is the media server. Express makes authorization decisions.

The supplied configuration is:

``` text
config/mediamtx.yml
```

Configured protocols:

  Protocol               Port Purpose
  ------------ -------------- ------------------------------------
  RTSP               8554 TCP Stream ingest and playback
  RTMP               1935 TCP OBS and encoder ingest
  HLS                8888 TCP HTTP playlist and segment playback
  WebRTC             8889 TCP Browser-oriented real-time media
  WebRTC ICE     8189 UDP/TCP Media connectivity
  SRT                8890 UDP Reliable media transport

The configuration also enables the MediaMTX MoQ listeners using their
default ports.

These are configured capabilities, not a claim that every protocol has
passed end-to-end testing.

### Starting the Express API

In a Termux terminal:

``` bash
cd "$HOME/dfacer/backend"
npm start
```

Keep the API process running.

### Starting MediaMTX in Ubuntu

Open another terminal and enter Ubuntu:

``` bash
proot-distro login ubuntu
```

Then run:

``` bash
CFG="/data/data/com.termux/files/home/dfacer/backend/config/mediamtx.yml"
MTX="/root/.local/bin/mediamtx"

"$MTX" "$CFG"
```

Keep MediaMTX running while testing streams.

MediaMTX uses the Express authorization callback:

``` text
http://127.0.0.1:3000/api/v1/media/auth
```

The local development configuration does not enable MediaMTX's
management API, metrics or profiling endpoints.

### Example stream paths

Publisher:

``` text
live/my-stream
```

Processed output:

``` text
processed/my-stream
```

Example RTMP publishing URL:

``` text
rtmp://127.0.0.1:1935/live/my-stream
```

Use the configured publisher credentials with the publishing client. Do
not place real passwords in shared screenshots, logs or public
documentation.

## 7. Testing

Run the automated API tests:

``` bash
npm test
```

Run the package syntax check:

``` bash
npm run check
```

To check all backend JavaScript files:

``` bash
find src test -type f -name '*.js' -print0 |
while IFS= read -r -d '' file; do
  node --check "$file" || exit 1
  echo "PASS: $file"
done
```

### Verified development tests

The current automated suite contains 20 passing tests covering:

-   Health and readiness endpoints
-   API discovery
-   Publisher and viewer authorization
-   Playback authorization
-   Token-based credentials
-   Invalid credentials and stream paths
-   Role separation
-   Unknown authorization actions
-   Structured 404 responses
-   Security headers
-   CORS behavior
-   Malformed JSON
-   Oversized JSON requests

### Verified media integration

The following local integration test has passed:

-   Synthetic video and audio generated with FFmpeg
-   Authenticated RTMP publishing
-   Express-to-MediaMTX authorization callback
-   Authenticated HLS playback
-   Valid HLS playlist returned with HTTP 200

Real camera ingest, OBS integration, WebRTC playback and
external-network access remain to be tested.

## 8. Database

The initial database migration is located at:

``` text
supabase/migrations/202612060001_create_analysis_sessions.sql
```

It defines a private `analysis_sessions` table for technical session
metadata.

The migration has not yet been confirmed as applied to the Supabase
project.

The table does not store raw facial images or raw biometric data.

The `expires_at` column records the intended expiry time. Automatic
deletion requires a separate cleanup process.

## 9. Privacy and security

-   Facial analysis is local-first.
-   No automatic facial image uploads.
-   Future image uploads require explicit user consent.
-   Supabase secret credentials remain server-side.
-   Publisher and viewer access are separated.
-   Media paths are validated before authorization.
-   API requests are rate-limited.
-   Browser origins are restricted by configuration.
-   MediaMTX management and diagnostic endpoints are disabled in the
    supplied configuration.

The local development configuration is not a production security
deployment.

Before public deployment, configure HTTPS/TLS, secure network access,
strong credentials, firewall rules, trusted proxy settings and
production monitoring.

Do not expose the local Android development gateway directly to the
public internet.

## 10. Current limitations

-   No user registration or account management.
-   No production VPS deployment.
-   No confirmed database migration application.
-   No automatic expired-session cleanup.
-   No verified public streaming endpoint.
-   No completed real-camera or OBS interoperability test.
-   No completed end-to-end WebRTC or SRT interoperability test.

## 11. Project structure

``` text
backend/
├── config/
│   └── mediamtx.yml
├── src/
│   ├── config/
│   │   └── env.js
│   ├── lib/
│   │   └── supabaseAdmin.js
│   ├── routes/
│   │   ├── health.js
│   │   ├── media.js
│   │   └── v1.js
│   ├── app.js
│   └── server.js
├── supabase/
│   └── migrations/
│       └── 202612060001_create_analysis_sessions.sql
├── test/
│   └── api.test.js
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

------------------------------------------------------------------------

DNYF Facer Backend\
DNYFTECH
