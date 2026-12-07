import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';

const PORT = '43127';
const BASE = `http://127.0.0.1:${PORT}`;

const credentials = {
  publisher: {
    user: 'dnyf_test_publisher',
    password: 'test-publisher-password-32chars'
  },
  viewer: {
    user: 'dnyf_test_viewer',
    password: 'test-viewer-password-32chars'
  }
};

let server;

before(async () => {
  server = spawn(process.execPath, ['src/server.js'], {
    cwd: process.cwd(),
    stdio: 'ignore',
    env: {
      ...process.env,
      NODE_ENV: 'test',
      PORT,
      SUPABASE_URL: '',
      SUPABASE_SECRET_KEY: '',
      MEDIA_AUTH_ENABLED: 'true',
      MEDIA_PUBLISH_USER: credentials.publisher.user,
      MEDIA_PUBLISH_PASSWORD: credentials.publisher.password,
      MEDIA_READ_USER: credentials.viewer.user,
      MEDIA_READ_PASSWORD: credentials.viewer.password,
      FRONTEND_ORIGINS: 'http://localhost:8080'
    }
  });

  let ready = false;

  for (let i = 0; i < 40; i++) {
    if (server.exitCode !== null) {
      throw new Error(`Test server exited with code ${server.exitCode}`);
    }

    try {
      const response = await fetch(`${BASE}/health`);
      if (response.ok) {
        ready = true;
        break;
      }
    } catch {}

    await new Promise(resolve => setTimeout(resolve, 250));
  }

  if (!ready) {
    server.kill('SIGTERM');
    throw new Error('Test server did not become ready');
  }
});

after(() => {
  if (server && server.exitCode === null) {
    server.kill('SIGTERM');
  }
});

async function request(path, body) {
  return fetch(`${BASE}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined
      ? {}
      : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
}

test('health endpoint reports API operational', async () => {
  const response = await request('/health');
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.status, 'ok');
  assert.equal(data.service, 'dnyf-facer-api');
  assert.equal(data.supabaseConfigured, false);
});

test('readiness reports missing Supabase configuration', async () => {
  const response = await request('/health/ready');
  const data = await response.json();

  assert.equal(response.status, 503);
  assert.equal(data.status, 'awaiting-configuration');
});

test('API discovery reports media gateway', async () => {
  const response = await request('/api/v1');
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.mediaGateway.provider, 'MediaMTX');
  assert.equal(data.mediaGateway.authentication, 'enabled');
});

test('valid publisher can publish', async () => {
  const response = await request('/api/v1/media/auth', {
    action: 'publish',
    path: 'live/test-stream',
    user: credentials.publisher.user,
    password: credentials.publisher.password
  });

  assert.equal(response.status, 200);
});

test('valid viewer can read', async () => {
  const response = await request('/api/v1/media/auth', {
    action: 'read',
    path: 'live/test-stream',
    user: credentials.viewer.user,
    password: credentials.viewer.password
  });

  assert.equal(response.status, 200);
});

test('viewer cannot publish', async () => {
  const response = await request('/api/v1/media/auth', {
    action: 'publish',
    path: 'live/test-stream',
    user: credentials.viewer.user,
    password: credentials.viewer.password
  });

  assert.equal(response.status, 401);
});

test('publisher cannot read', async () => {
  const response = await request('/api/v1/media/auth', {
    action: 'read',
    path: 'live/test-stream',
    user: credentials.publisher.user,
    password: credentials.publisher.password
  });

  assert.equal(response.status, 401);
});

test('incorrect password is rejected', async () => {
  const response = await request('/api/v1/media/auth', {
    action: 'publish',
    path: 'live/test-stream',
    user: credentials.publisher.user,
    password: 'incorrect-password'
  });

  assert.equal(response.status, 401);
});

test('invalid stream path is rejected', async () => {
  const response = await request('/api/v1/media/auth', {
    action: 'publish',
    path: '../private',
    user: credentials.publisher.user,
    password: credentials.publisher.password
  });

  assert.equal(response.status, 403);
});

test('missing credentials are rejected', async () => {
  const response = await request('/api/v1/media/auth', {
    action: 'read',
    path: 'live/test-stream'
  });

  assert.equal(response.status, 401);
});

test('unknown endpoint returns structured 404', async () => {
  const response = await request('/api/not-real');
  const data = await response.json();

  assert.equal(response.status, 404);
  assert.equal(data.error, 'NOT_FOUND');
});

test('security headers are enabled and Express signature is hidden', async () => {
  const response = await request('/health');

  assert.equal(response.headers.get('x-powered-by'), null);
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.ok(response.headers.get('content-security-policy'));
});

test('approved frontend origin receives CORS permission', async () => {
  const response = await fetch(`${BASE}/health`, {
    headers: { Origin: 'http://localhost:8080' }
  });

  assert.equal(
    response.headers.get('access-control-allow-origin'),
    'http://localhost:8080'
  );
});

test('unapproved frontend origin receives no CORS permission', async () => {
  const response = await fetch(`${BASE}/health`, {
    headers: { Origin: 'https://untrusted.example' }
  });

  assert.equal(response.headers.get('access-control-allow-origin'), null);
});

test('malformed JSON request is rejected', async () => {
  const response = await fetch(`${BASE}/api/v1/media/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"action":'
  });

  assert.equal(response.status, 400);
  const data = await response.json();
  assert.equal(data.error, 'INTERNAL_ERROR');
});

test('oversized JSON request is rejected', async () => {
  const response = await fetch(`${BASE}/api/v1/media/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ payload: 'x'.repeat(34 * 1024) })
  });

  assert.equal(response.status, 413);
});

test('valid viewer can use playback authorization', async () => {
  const response = await request('/api/v1/media/auth', {
    action: 'playback',
    path: 'live/test-stream',
    user: credentials.viewer.user,
    password: credentials.viewer.password
  });

  assert.equal(response.status, 200);
});

test('viewer can authenticate using token credentials', async () => {
  const response = await request('/api/v1/media/auth', {
    action: 'read',
    path: 'processed/test-stream',
    token: `${credentials.viewer.user}:${credentials.viewer.password}`
  });

  assert.equal(response.status, 200);
});

test('unknown media authorization action is rejected', async () => {
  const response = await request('/api/v1/media/auth', {
    action: 'admin',
    path: 'live/test-stream',
    user: credentials.publisher.user,
    password: credentials.publisher.password
  });

  assert.equal(response.status, 401);
});

test('invalid processed stream path is rejected', async () => {
  const response = await request('/api/v1/media/auth', {
    action: 'read',
    path: 'processed/private/extra',
    user: credentials.viewer.user,
    password: credentials.viewer.password
  });

  assert.equal(response.status, 403);
});

test('auth identity endpoint rejects a missing access token', async () => {
  const response = await request('/api/v1/auth/me');

  assert.equal(response.status, 401);
  const data = await response.json();
  assert.equal(data.error, 'UNAUTHORIZED');
});

test('auth identity endpoint requires configured Supabase', async () => {
  const response = await fetch(`${BASE}/api/v1/auth/me`, {
    headers: { Authorization: 'Bearer test.invalid.token' }
  });

  assert.equal(response.status, 503);
  const data = await response.json();
  assert.equal(data.error, 'AUTH_UNAVAILABLE');
});


test('session listing requires authentication', async () => {
  const response = await request('/api/v1/sessions');
  const data = await response.json();

  assert.equal(response.status, 401);
  assert.equal(data.error, 'UNAUTHORIZED');
});

test('session creation requires authentication', async () => {
  const response = await request('/api/v1/sessions', {
    processing_mode: 'local'
  });
  const data = await response.json();

  assert.equal(response.status, 401);
  assert.equal(data.error, 'UNAUTHORIZED');
});

test('session retrieval rejects an invalid UUID', async () => {
  const response = await request('/api/v1/sessions/not-a-uuid');
  const data = await response.json();

  assert.equal(response.status, 401);
  assert.equal(data.error, 'UNAUTHORIZED');
});

test('API discovery reports protected session endpoint', async () => {
  const response = await request('/api/v1');
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.authentication, 'supabase-access-token');
  assert.equal(data.endpoints.sessions, '/api/v1/sessions');
});
