const request = require('supertest');
const app = require('../src/app');
const oauthService = require('../src/services/oauthService');

describe('OAuth connection status', () => {
  it('GET /api/accounts/connect/status reports configured state per platform', async () => {
    const res = await request(app).get('/api/accounts/connect/status');
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('facebook');
    expect(res.body).toHaveProperty('instagram');
    expect(res.body).toHaveProperty('twitter');
  });
});

describe('OAuth connect flow — unconfigured platform', () => {
  it('GET /api/accounts/connect/facebook returns 400 when credentials are missing', async () => {
    delete process.env.FACEBOOK_APP_ID;
    delete process.env.FACEBOOK_APP_SECRET;
    const res = await request(app).get('/api/accounts/connect/facebook');
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/FACEBOOK_APP_ID/);
  });

  it('GET /api/accounts/connect/unknownplatform returns 400', async () => {
    const res = await request(app).get('/api/accounts/connect/myspace');
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/not supported/);
  });
});

describe('OAuth connect flow — configured platform', () => {
  const ORIGINAL_ENV = { ...process.env };

  beforeEach(() => {
    process.env.FACEBOOK_APP_ID = 'test-app-id';
    process.env.FACEBOOK_APP_SECRET = 'test-app-secret';
    process.env.TWITTER_CLIENT_ID = 'test-client-id';
    process.env.TWITTER_CLIENT_SECRET = 'test-client-secret';
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    jest.restoreAllMocks();
  });

  it('GET /api/accounts/connect/facebook redirects to the Facebook authorization URL', async () => {
    const res = await request(app).get('/api/accounts/connect/facebook');
    expect(res.statusCode).toBe(302);
    const location = new URL(res.headers.location);
    expect(location.origin + location.pathname).toBe('https://www.facebook.com/v19.0/dialog/oauth');
    expect(location.searchParams.get('client_id')).toBe('test-app-id');
    expect(location.searchParams.get('state')).toBeTruthy();
  });

  it('GET /api/accounts/connect/twitter includes PKCE code_challenge (uses PKCE)', async () => {
    const res = await request(app).get('/api/accounts/connect/twitter');
    expect(res.statusCode).toBe(302);
    const location = new URL(res.headers.location);
    expect(location.searchParams.get('code_challenge')).toBeTruthy();
    expect(location.searchParams.get('code_challenge_method')).toBe('S256');
  });

  it('callback rejects an invalid/unknown state', async () => {
    const res = await request(app).get('/api/accounts/connect/facebook/callback?code=abc&state=bogus-state');
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/Invalid or expired OAuth state/);
  });

  it('completes a full Facebook OAuth handshake and connects the discovered Page', async () => {
    const startRes = await request(app).get('/api/accounts/connect/facebook');
    const state = new URL(startRes.headers.location).searchParams.get('state');

    jest.spyOn(global, 'fetch').mockImplementation(async (url) => {
      const urlStr = url.toString();
      if (urlStr.includes('/oauth/access_token') && urlStr.includes('grant_type=authorization_code')) {
        return {
          ok: true,
          json: async () => ({ access_token: 'short-lived-user-token' }),
        };
      }
      if (urlStr.includes('/oauth/access_token') && urlStr.includes('fb_exchange_token')) {
        return {
          ok: true,
          json: async () => ({ access_token: 'long-lived-user-token' }),
        };
      }
      if (urlStr.includes('/me/accounts')) {
        return {
          ok: true,
          json: async () => ({
            data: [{ id: 'page1', name: 'Test Page', access_token: 'page-scoped-token' }],
          }),
        };
      }
      throw new Error(`Unexpected fetch call: ${urlStr}`);
    });

    const callbackRes = await request(app).get(
      `/api/accounts/connect/facebook/callback?code=auth-code&state=${state}`
    );
    expect(callbackRes.statusCode).toBe(302);
    expect(callbackRes.headers.location).toMatch(/connected=1&platform=facebook/);

    const accountsRes = await request(app).get('/api/accounts');
    const created = accountsRes.body.find((a) => a.accountName === 'Test Page' && a.platform === 'facebook');
    expect(created).toBeTruthy();
    expect(created.accessToken).toBeUndefined();
  });
});

describe('oauthService.buildAuthorizationUrl', () => {
  afterEach(() => {
    delete process.env.LINKEDIN_CLIENT_ID;
    delete process.env.LINKEDIN_CLIENT_SECRET;
  });

  it('throws a clear error when credentials are missing', () => {
    expect(() => oauthService.buildAuthorizationUrl('linkedin', 'http://localhost/cb')).toThrow(
      /LinkedIn OAuth is not configured/
    );
  });

  it('builds a valid URL once credentials are set', () => {
    process.env.LINKEDIN_CLIENT_ID = 'li-id';
    process.env.LINKEDIN_CLIENT_SECRET = 'li-secret';
    const url = oauthService.buildAuthorizationUrl('linkedin', 'http://localhost/cb');
    expect(url).toContain('https://www.linkedin.com/oauth/v2/authorization');
    expect(url).toContain('client_id=li-id');
  });
});
