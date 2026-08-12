/**
 * Generic OAuth 2.0 (authorization code) service used by every platform's
 * "Connect via OAuth" flow. Facebook/Instagram additionally use
 * metaConnector.js after token exchange to discover Pages & linked
 * Instagram Business accounts.
 */

const crypto = require('crypto');
const oauthPlatforms = require('../config/oauthPlatforms');

// In-memory store of pending OAuth handshakes, keyed by the `state` value.
// Holds the PKCE code_verifier (when applicable) and expires quickly to
// limit the CSRF/replay window. Not persisted — fine for a single-process
// dev server; use a shared store (Redis, DB) for multi-instance deployments.
const pendingStates = new Map();
const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes

function cleanupExpiredStates() {
  const now = Date.now();
  for (const [state, data] of pendingStates) {
    if (now - data.createdAt > STATE_TTL_MS) pendingStates.delete(state);
  }
}

function base64url(buffer) {
  return buffer.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function getPlatformConfig(platform) {
  const config = oauthPlatforms[platform];
  if (!config) {
    throw new Error(`OAuth is not supported for platform: ${platform}`);
  }
  return config;
}

function isPlatformConfigured(platform) {
  const config = oauthPlatforms[platform];
  if (!config) return false;
  return Boolean(process.env[config.clientIdEnv] && process.env[config.clientSecretEnv]);
}

/**
 * Build the provider authorization URL the user should be redirected to,
 * and register the state (+ PKCE verifier) so the callback can validate it.
 */
function buildAuthorizationUrl(platform, redirectUri) {
  const config = getPlatformConfig(platform);
  if (!isPlatformConfigured(platform)) {
    throw new Error(
      `${config.displayName} OAuth is not configured. Set ${config.clientIdEnv} and ${config.clientSecretEnv} ` +
        `in your .env file (see .env.example) and restart the server.`
    );
  }

  cleanupExpiredStates();

  const state = base64url(crypto.randomBytes(24));
  const stateData = { platform, redirectUri, createdAt: Date.now() };

  const params = new URLSearchParams({
    [config.clientIdParam || 'client_id']: process.env[config.clientIdEnv],
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: config.scope.join(' '),
    state,
  });

  if (config.usesPKCE) {
    const codeVerifier = base64url(crypto.randomBytes(32));
    const codeChallenge = base64url(crypto.createHash('sha256').update(codeVerifier).digest());
    stateData.codeVerifier = codeVerifier;
    params.set('code_challenge', codeChallenge);
    params.set('code_challenge_method', 'S256');
  }

  for (const [key, value] of Object.entries(config.extraAuthParams || {})) {
    params.set(key, value);
  }

  pendingStates.set(state, stateData);
  return `${config.authorizeUrl}?${params.toString()}`;
}

/** Validate + consume a `state` value returned by the OAuth callback. */
function consumeState(state) {
  if (!state) return null;
  const data = pendingStates.get(state);
  if (!data) return null;
  pendingStates.delete(state);
  if (Date.now() - data.createdAt > STATE_TTL_MS) return null;
  return data;
}

/** Exchange an authorization `code` for an access token. */
async function exchangeCodeForToken(platform, code, redirectUri, codeVerifier) {
  const config = getPlatformConfig(platform);
  const clientId = process.env[config.clientIdEnv];
  const clientSecret = process.env[config.clientSecretEnv];

  const params = new URLSearchParams({
    [config.clientIdParam || 'client_id']: clientId,
    client_secret: clientSecret,
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
    ...(codeVerifier ? { code_verifier: codeVerifier } : {}),
  });

  const method = config.tokenMethod || 'POST';
  const res =
    method === 'GET'
      ? await fetch(`${config.tokenUrl}?${params.toString()}`)
      : await fetch(config.tokenUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
          body: params,
        });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      `Token exchange failed for ${config.displayName}: ${data.error_description || data.error?.message || data.error || res.statusText}`
    );
  }
  return data;
}

/** Fetch a basic identity (display name / external id) for the connected account. */
async function fetchIdentity(platform, accessToken) {
  const config = getPlatformConfig(platform);
  if (!config.identityUrl) return {};

  const url = `${config.identityUrl}${config.identityUrl.includes('?') ? '&' : '?'}access_token=${encodeURIComponent(accessToken)}`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: 'application/json' },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      `Failed to fetch account identity for ${config.displayName}: ${data.error?.message || data.error_description || res.statusText}`
    );
  }
  return config.identityMap ? config.identityMap(data) : data;
}

module.exports = {
  platforms: oauthPlatforms,
  isPlatformConfigured,
  buildAuthorizationUrl,
  consumeState,
  exchangeCodeForToken,
  fetchIdentity,
};
