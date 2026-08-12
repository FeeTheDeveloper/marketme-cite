const { v4: uuidv4 } = require('uuid');

// In-memory store for content items (posts, ads, images, videos, copy)
const contentItems = new Map();

const CONTENT_TYPES = ['post', 'ad', 'image', 'video', 'story', 'reel'];
const CONTENT_STATUSES = ['draft', 'scheduled', 'published', 'failed'];

function createContent({ title, type, body, mediaUrl, scheduledAt, targetAccountIds = [], metadata = {} }) {
  if (!title) throw new Error('title is required');
  if (!CONTENT_TYPES.includes(type)) {
    throw new Error(`Invalid type. Must be one of: ${CONTENT_TYPES.join(', ')}`);
  }

  const id = uuidv4();
  const item = {
    id,
    title,
    type,
    body: body || '',
    mediaUrl: mediaUrl || null,
    scheduledAt: scheduledAt || null,
    targetAccountIds,
    metadata,
    status: scheduledAt ? 'scheduled' : 'draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    publishedAt: null,
    publishResults: [],
  };
  contentItems.set(id, item);
  return item;
}

function listContent(filter = {}) {
  let items = Array.from(contentItems.values());
  if (filter.status) {
    items = items.filter(i => i.status === filter.status);
  }
  if (filter.type) {
    items = items.filter(i => i.type === filter.type);
  }
  return items;
}

function getContent(id) {
  return contentItems.get(id) || null;
}

function updateContent(id, updates) {
  const item = contentItems.get(id);
  if (!item) return null;
  const allowed = ['title', 'body', 'mediaUrl', 'scheduledAt', 'targetAccountIds', 'metadata', 'status'];
  for (const key of allowed) {
    if (updates[key] !== undefined) item[key] = updates[key];
  }
  item.updatedAt = new Date().toISOString();
  return item;
}

function deleteContent(id) {
  return contentItems.delete(id);
}

function recordPublishResult(id, result) {
  const item = contentItems.get(id);
  if (!item) return null;
  item.publishResults.push(result);
  item.publishedAt = new Date().toISOString();
  item.status = result.success ? 'published' : 'failed';
  item.updatedAt = new Date().toISOString();
  return item;
}

module.exports = {
  CONTENT_TYPES,
  CONTENT_STATUSES,
  createContent,
  listContent,
  getContent,
  updateContent,
  deleteContent,
  recordPublishResult,
};
