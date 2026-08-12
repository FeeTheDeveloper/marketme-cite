const { v4: uuidv4 } = require('uuid');

// In-memory campaign store
const campaigns = new Map();

const CAMPAIGN_STATUSES = ['draft', 'active', 'paused', 'completed', 'failed'];

function createCampaign({ name, description, budget, startAt, endAt, targetAccountIds = [], contentIds = [], metadata = {} }) {
  if (!name) throw new Error('name is required');

  const id = uuidv4();
  const campaign = {
    id,
    name,
    description: description || '',
    budget: budget || null,
    startAt: startAt || null,
    endAt: endAt || null,
    targetAccountIds,
    contentIds,
    metadata,
    status: 'draft',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    runLog: [],
  };
  campaigns.set(id, campaign);
  return campaign;
}

function listCampaigns(filter = {}) {
  let items = Array.from(campaigns.values());
  if (filter.status) {
    items = items.filter(c => c.status === filter.status);
  }
  return items;
}

function getCampaign(id) {
  return campaigns.get(id) || null;
}

function updateCampaign(id, updates) {
  const campaign = campaigns.get(id);
  if (!campaign) return null;
  const allowed = ['name', 'description', 'budget', 'startAt', 'endAt', 'targetAccountIds', 'contentIds', 'metadata', 'status'];
  for (const key of allowed) {
    if (updates[key] !== undefined) campaign[key] = updates[key];
  }
  campaign.updatedAt = new Date().toISOString();
  return campaign;
}

function deleteCampaign(id) {
  return campaigns.delete(id);
}

function logCampaignRun(id, entry) {
  const campaign = campaigns.get(id);
  if (!campaign) return null;
  campaign.runLog.push({ ...entry, timestamp: new Date().toISOString() });
  campaign.updatedAt = new Date().toISOString();
  return campaign;
}

module.exports = {
  CAMPAIGN_STATUSES,
  createCampaign,
  listCampaigns,
  getCampaign,
  updateCampaign,
  deleteCampaign,
  logCampaignRun,
};
