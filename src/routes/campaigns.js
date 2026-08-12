const express = require('express');
const router = express.Router();
const campaignModel = require('../models/campaign');
const campaignRunner = require('../services/campaignRunner');

// GET /api/campaigns — list campaigns
router.get('/', (req, res) => {
  const { status } = req.query;
  res.json(campaignModel.listCampaigns({ status }));
});

// POST /api/campaigns — create a campaign
router.post('/', (req, res) => {
  try {
    const campaign = campaignModel.createCampaign(req.body);
    res.status(201).json(campaign);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/campaigns/:id — get a campaign
router.get('/:id', (req, res) => {
  const campaign = campaignModel.getCampaign(req.params.id);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  res.json(campaign);
});

// PUT /api/campaigns/:id — update a campaign
router.put('/:id', (req, res) => {
  const campaign = campaignModel.updateCampaign(req.params.id, req.body);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  res.json(campaign);
});

// DELETE /api/campaigns/:id — delete a campaign
router.delete('/:id', (req, res) => {
  const removed = campaignModel.deleteCampaign(req.params.id);
  if (!removed) return res.status(404).json({ error: 'Campaign not found' });
  res.json({ message: 'Campaign deleted' });
});

// POST /api/campaigns/:id/run — activate and run a campaign
router.post('/:id/run', async (req, res) => {
  try {
    const result = await campaignRunner.runCampaign(req.params.id);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

module.exports = router;
