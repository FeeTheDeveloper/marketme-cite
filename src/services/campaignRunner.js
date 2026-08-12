/**
 * Campaign runner service.
 *
 * Activates a campaign by publishing all associated content items
 * to all target accounts defined on both the campaign and each content item.
 */

const campaignModel = require('../models/campaign');
const contentModel = require('../models/content');
const accountModel = require('../models/account');
const publisher = require('./publisher');

/**
 * Run (activate) a campaign: publish every content item to every target account.
 *
 * @param {string} campaignId
 * @returns {object} run summary
 */
async function runCampaign(campaignId) {
  const campaign = campaignModel.getCampaign(campaignId);
  if (!campaign) throw new Error(`Campaign not found: ${campaignId}`);
  if (campaign.status === 'completed') throw new Error('Campaign is already completed');

  campaignModel.updateCampaign(campaignId, { status: 'active' });

  const results = [];
  let hasError = false;

  for (const contentId of campaign.contentIds) {
    const item = contentModel.getContent(contentId);
    if (!item) {
      const entry = { contentId, success: false, error: 'Content not found' };
      results.push(entry);
      campaignModel.logCampaignRun(campaignId, entry);
      hasError = true;
      continue;
    }

    // Merge campaign-level and content-level target accounts (union, no mutation)
    const mergedAccountIds = Array.from(new Set([
      ...campaign.targetAccountIds,
      ...(item.targetAccountIds || []),
    ]));

    try {
      const publishResult = await publisher.publishToAccounts(item, mergedAccountIds);
      const entry = { contentId, success: true, publishResult };
      results.push(entry);
      campaignModel.logCampaignRun(campaignId, entry);
    } catch (err) {
      const entry = { contentId, success: false, error: err.message };
      results.push(entry);
      campaignModel.logCampaignRun(campaignId, entry);
      hasError = true;
    }
  }

  const finalStatus = hasError ? 'failed' : 'completed';
  campaignModel.updateCampaign(campaignId, { status: finalStatus });

  return { campaignId, status: finalStatus, results };
}

module.exports = { runCampaign };
