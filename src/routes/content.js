const express = require('express');
const router = express.Router();
const contentModel = require('../models/content');
const publisher = require('../services/publisher');
const aiContentService = require('../services/aiContentService');

// GET /api/content/ai/status — whether AI copy generation (Meta Model API) is configured
router.get('/ai/status', (req, res) => {
  res.json({ configured: aiContentService.isConfigured() });
});

// POST /api/content/ai/generate — generate ad/post copy via Meta Model API
router.post('/ai/generate', async (req, res) => {
  try {
    const result = await aiContentService.generateContentCopy(req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/content — list content items
router.get('/', (req, res) => {
  const { status, type } = req.query;
  res.json(contentModel.listContent({ status, type }));
});

// POST /api/content — create a new content item
router.post('/', (req, res) => {
  try {
    const item = contentModel.createContent(req.body);
    res.status(201).json(item);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/content/:id — get a content item
router.get('/:id', (req, res) => {
  const item = contentModel.getContent(req.params.id);
  if (!item) return res.status(404).json({ error: 'Content not found' });
  res.json(item);
});

// PUT /api/content/:id — update a content item
router.put('/:id', (req, res) => {
  const item = contentModel.updateContent(req.params.id, req.body);
  if (!item) return res.status(404).json({ error: 'Content not found' });
  res.json(item);
});

// DELETE /api/content/:id — delete a content item
router.delete('/:id', (req, res) => {
  const removed = contentModel.deleteContent(req.params.id);
  if (!removed) return res.status(404).json({ error: 'Content not found' });
  res.json({ message: 'Content deleted' });
});

// POST /api/content/:id/publish — immediately publish a content item
router.post('/:id/publish', async (req, res) => {
  try {
    const result = await publisher.publishContent(req.params.id);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
