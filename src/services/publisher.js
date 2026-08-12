/**
 * Publisher service — simulates dispatching content to connected social/business accounts.
 *
 * In a production system each platform adapter would call the real API (Facebook Graph API,
 * Twitter v2 API, LinkedIn API, etc.).  Here we provide the interface and a simulation layer
 * so the rest of the application can be exercised end-to-end.
 */

const accountModel = require('../models/account');
const contentModel = require('../models/content');

/**
 * Publish a single content item to all of its targetAccountIds.
 *
 * @param {string} contentId
 * @returns {object} summary { contentId, results }
 */
async function publishContent(contentId) {
  const item = contentModel.getContent(contentId);
  if (!item) throw new Error(`Content not found: ${contentId}`);

  if (!item.targetAccountIds || item.targetAccountIds.length === 0) {
    throw new Error('Content has no target accounts');
  }

  const results = [];

  for (const accountId of item.targetAccountIds) {
    const account = accountModel.getAccountRaw(accountId);
    if (!account) {
      results.push({ accountId, success: false, error: 'Account not found' });
      continue;
    }

    const result = await dispatchToAccount(account, item);
    results.push(result);
  }

  const overallSuccess = results.every(r => r.success);
  contentModel.recordPublishResult(contentId, { success: overallSuccess, results });

  return { contentId, results };
}

/**
 * Simulate dispatch to a specific platform.
 * Replace the internals of each case with the real API client call.
 */
async function dispatchToAccount(account, content) {
  // Simulate async network call
  await new Promise(resolve => setTimeout(resolve, 10));

  // Simulate a platform-specific response
  const externalId = `sim_${account.platform}_${Date.now()}`;

  return {
    accountId: account.id,
    platform: account.platform,
    accountName: account.accountName,
    success: true,
    externalId,
    publishedAt: new Date().toISOString(),
    note: `Simulated publish to ${account.platform} account "${account.accountName}"`,
  };
}

/**
 * Publish a single content item to a given list of account IDs
 * without mutating the stored item's targetAccountIds.
 *
 * @param {object} item  — content model object
 * @param {string[]} accountIds — account IDs to publish to
 * @returns {object} summary { contentId, results }
 */
async function publishToAccounts(item, accountIds) {
  if (!item) throw new Error('Content item is required');
  if (!accountIds || accountIds.length === 0) {
    throw new Error('No target accounts provided');
  }

  const results = [];

  for (const accountId of accountIds) {
    const account = accountModel.getAccountRaw(accountId);
    if (!account) {
      results.push({ accountId, success: false, error: 'Account not found' });
      continue;
    }
    const result = await dispatchToAccount(account, item);
    results.push(result);
  }

  const overallSuccess = results.every(r => r.success);
  contentModel.recordPublishResult(item.id, { success: overallSuccess, results });

  return { contentId: item.id, results };
}

module.exports = { publishContent, publishToAccounts, dispatchToAccount };
