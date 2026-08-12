/**
 * AI content generation via Meta Model API (https://api.meta.ai/v1) — OpenAI-compatible
 * `/v1/chat/completions` endpoint, serving Meta's Muse Spark models.
 *
 * Auth: Authorization: Bearer <MODEL_API_KEY>  (env var name matches the official SDKs).
 * Docs: https://llama.developer.meta.com/docs/
 */

const META_MODEL_API_BASE = process.env.MODEL_API_BASE_URL || 'https://api.meta.ai/v1';
const DEFAULT_MODEL = process.env.MODEL_API_MODEL || 'muse-spark-1.1';

function isConfigured() {
  return Boolean(process.env.MODEL_API_KEY);
}

function buildPrompt({ title, type, platform, tone, brief }) {
  const parts = [
    `Write ${type === 'ad' ? 'ad copy' : `a ${type}`} caption for a social media ${type}` +
      (platform ? ` targeting ${platform}` : '') +
      (title ? ` titled "${title}"` : '') +
      '.',
  ];
  if (brief) parts.push(`Context / product details: ${brief}`);
  if (tone) parts.push(`Tone: ${tone}.`);
  parts.push('Keep it concise, engaging, and ready to publish as-is. Do not include hashtags unless asked. Return only the caption text, no preamble or quotes.');
  return parts.join('\n');
}

/**
 * Generate marketing copy for a content item using Meta Model API chat completions.
 *
 * @param {object} opts
 * @param {string} opts.title - working title of the content item
 * @param {string} opts.type - content type (post, ad, image, video, story, reel)
 * @param {string} [opts.platform] - target platform, e.g. "instagram"
 * @param {string} [opts.tone] - desired tone, e.g. "playful", "professional"
 * @param {string} [opts.brief] - free-form product/context details to ground the copy
 * @returns {Promise<{ body: string, model: string }>}
 */
async function generateContentCopy({ title, type, platform, tone, brief } = {}) {
  if (!isConfigured()) {
    throw new Error(
      'AI content generation is not configured. Set MODEL_API_KEY in your .env file (see .env.example).'
    );
  }
  if (!type) throw new Error('type is required to generate content copy');

  const prompt = buildPrompt({ title, type, platform, tone, brief });

  const res = await fetch(`${META_MODEL_API_BASE}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.MODEL_API_KEY}`,
    },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      messages: [
        {
          role: 'system',
          content: 'You are an expert social media copywriter who writes concise, high-converting captions and ad copy.',
        },
        { role: 'user', content: prompt },
      ],
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Meta Model API error: ${data.error?.message || res.statusText}`);
  }

  const body = data.choices?.[0]?.message?.content?.trim();
  if (!body) {
    throw new Error('Meta Model API returned no content.');
  }

  return { body, model: data.model || DEFAULT_MODEL };
}

module.exports = { generateContentCopy, isConfigured };
