const request = require('supertest');
const app = require('../src/app');

describe('AI content generation status', () => {
  const ORIGINAL_KEY = process.env.MODEL_API_KEY;

  afterEach(() => {
    if (ORIGINAL_KEY === undefined) delete process.env.MODEL_API_KEY;
    else process.env.MODEL_API_KEY = ORIGINAL_KEY;
  });

  it('GET /api/content/ai/status reports not configured when MODEL_API_KEY is unset', async () => {
    delete process.env.MODEL_API_KEY;
    const res = await request(app).get('/api/content/ai/status');
    expect(res.statusCode).toBe(200);
    expect(res.body.configured).toBe(false);
  });

  it('GET /api/content/ai/status reports configured when MODEL_API_KEY is set', async () => {
    process.env.MODEL_API_KEY = 'LLM|test|key';
    const res = await request(app).get('/api/content/ai/status');
    expect(res.body.configured).toBe(true);
  });
});

describe('AI content generation', () => {
  const ORIGINAL_KEY = process.env.MODEL_API_KEY;

  afterEach(() => {
    if (ORIGINAL_KEY === undefined) delete process.env.MODEL_API_KEY;
    else process.env.MODEL_API_KEY = ORIGINAL_KEY;
    jest.restoreAllMocks();
  });

  it('POST /api/content/ai/generate returns 400 when not configured', async () => {
    delete process.env.MODEL_API_KEY;
    const res = await request(app).post('/api/content/ai/generate').send({ type: 'ad', title: 'Summer Sale' });
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/MODEL_API_KEY/);
  });

  it('POST /api/content/ai/generate returns 400 when type is missing', async () => {
    process.env.MODEL_API_KEY = 'LLM|test|key';
    const res = await request(app).post('/api/content/ai/generate').send({ title: 'Summer Sale' });
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/type is required/);
  });

  it('POST /api/content/ai/generate calls the Meta Model API and returns generated copy', async () => {
    process.env.MODEL_API_KEY = 'LLM|test|key';

    jest.spyOn(global, 'fetch').mockImplementation(async (url, options) => {
      expect(url).toBe('https://api.meta.ai/v1/chat/completions');
      expect(options.headers.Authorization).toBe('Bearer LLM|test|key');
      const body = JSON.parse(options.body);
      expect(body.model).toBe('muse-spark-1.1');
      expect(body.messages[1].content).toMatch(/Summer Sale/);
      return {
        ok: true,
        json: async () => ({
          model: 'muse-spark-1.1',
          choices: [{ message: { content: 'Grab 30% off this summer only!  ' } }],
        }),
      };
    });

    const res = await request(app).post('/api/content/ai/generate').send({
      type: 'ad',
      title: 'Summer Sale',
      platform: 'instagram',
      tone: 'playful',
      brief: '30% off all products',
    });

    expect(res.statusCode).toBe(200);
    expect(res.body.body).toBe('Grab 30% off this summer only!');
    expect(res.body.model).toBe('muse-spark-1.1');
  });

  it('POST /api/content/ai/generate surfaces upstream API errors', async () => {
    process.env.MODEL_API_KEY = 'LLM|test|key';
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: false,
      statusText: 'Unauthorized',
      json: async () => ({ error: { message: 'Invalid API key' } }),
    });

    const res = await request(app).post('/api/content/ai/generate').send({ type: 'post', title: 'Hi' });
    expect(res.statusCode).toBe(400);
    expect(res.body.error).toMatch(/Invalid API key/);
  });
});
