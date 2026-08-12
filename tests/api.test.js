const request = require('supertest');
const app = require('../src/app');

describe('Health Check', () => {
  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

describe('Accounts API', () => {
  let accountId;

  it('GET /api/accounts/platforms/list returns array', async () => {
    const res = await request(app).get('/api/accounts/platforms/list');
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toContain('facebook');
  });

  it('GET /api/accounts returns empty array initially', async () => {
    const res = await request(app).get('/api/accounts');
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('POST /api/accounts connects a new account', async () => {
    const res = await request(app).post('/api/accounts').send({
      platform: 'facebook',
      accountName: 'Test Page',
      accessToken: 'tok_test',
    });
    expect(res.statusCode).toBe(201);
    expect(res.body.platform).toBe('facebook');
    expect(res.body.accountName).toBe('Test Page');
    expect(res.body.accessToken).toBeUndefined(); // token should not be exposed
    accountId = res.body.id;
  });

  it('POST /api/accounts rejects unknown platform', async () => {
    const res = await request(app).post('/api/accounts').send({
      platform: 'myspace',
      accountName: 'Old',
      accessToken: 'x',
    });
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/Unsupported platform/);
  });

  it('GET /api/accounts/:id returns account', async () => {
    const res = await request(app).get(`/api/accounts/${accountId}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.id).toBe(accountId);
  });

  it('DELETE /api/accounts/:id disconnects account', async () => {
    const res = await request(app).delete(`/api/accounts/${accountId}`);
    expect(res.statusCode).toBe(200);
    const check = await request(app).get(`/api/accounts/${accountId}`);
    expect(check.statusCode).toBe(404);
  });
});

describe('Content API', () => {
  let contentId;
  let accountId;

  beforeAll(async () => {
    const acc = await request(app).post('/api/accounts').send({
      platform: 'instagram',
      accountName: 'Brand IG',
      accessToken: 'ig_tok',
    });
    accountId = acc.body.id;
  });

  it('POST /api/content creates a content item', async () => {
    const res = await request(app).post('/api/content').send({
      title: 'Summer Sale Post',
      type: 'post',
      body: 'Big discounts this summer!',
      targetAccountIds: [accountId],
    });
    expect(res.statusCode).toBe(201);
    expect(res.body.title).toBe('Summer Sale Post');
    expect(res.body.status).toBe('draft');
    contentId = res.body.id;
  });

  it('POST /api/content rejects invalid type', async () => {
    const res = await request(app).post('/api/content').send({
      title: 'X',
      type: 'flyer',
    });
    expect(res.statusCode).toBe(400);
  });

  it('GET /api/content returns list', async () => {
    const res = await request(app).get('/api/content');
    expect(res.statusCode).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('GET /api/content/:id returns item', async () => {
    const res = await request(app).get(`/api/content/${contentId}`);
    expect(res.statusCode).toBe(200);
    expect(res.body.id).toBe(contentId);
  });

  it('PUT /api/content/:id updates item', async () => {
    const res = await request(app).put(`/api/content/${contentId}`).send({
      body: 'Updated caption!',
    });
    expect(res.statusCode).toBe(200);
    expect(res.body.body).toBe('Updated caption!');
  });

  it('POST /api/content/:id/publish publishes to target accounts', async () => {
    const res = await request(app).post(`/api/content/${contentId}/publish`);
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.results)).toBe(true);
    expect(res.body.results[0].success).toBe(true);
  });

  it('DELETE /api/content/:id deletes item', async () => {
    const res = await request(app).delete(`/api/content/${contentId}`);
    expect(res.statusCode).toBe(200);
  });
});

describe('Campaigns API', () => {
  let campaignId;
  let accountId;
  let contentId;

  beforeAll(async () => {
    const acc = await request(app).post('/api/accounts').send({
      platform: 'twitter',
      accountName: 'Brand Twitter',
      accessToken: 'tw_tok',
    });
    accountId = acc.body.id;

    const content = await request(app).post('/api/content').send({
      title: 'Tweet Ad',
      type: 'ad',
      body: 'Buy now!',
      targetAccountIds: [accountId],
    });
    contentId = content.body.id;
  });

  it('POST /api/campaigns creates a campaign', async () => {
    const res = await request(app).post('/api/campaigns').send({
      name: 'Summer Campaign',
      budget: 500,
      targetAccountIds: [accountId],
      contentIds: [contentId],
    });
    expect(res.statusCode).toBe(201);
    expect(res.body.name).toBe('Summer Campaign');
    expect(res.body.status).toBe('draft');
    campaignId = res.body.id;
  });

  it('GET /api/campaigns returns list', async () => {
    const res = await request(app).get('/api/campaigns');
    expect(res.statusCode).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('POST /api/campaigns/:id/run runs campaign', async () => {
    const res = await request(app).post(`/api/campaigns/${campaignId}/run`);
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('completed');
    expect(res.body.results[0].success).toBe(true);
  });

  it('DELETE /api/campaigns/:id deletes campaign', async () => {
    const res = await request(app).delete(`/api/campaigns/${campaignId}`);
    expect(res.statusCode).toBe(200);
  });
});
