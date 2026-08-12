/**
 * Meta (Facebook + Instagram) specific post-OAuth logic.
 *
 * Facebook Login returns a short-lived *user* access token. To actually
 * publish content, MarketMe Cite needs:
 *   1. A long-lived user token (exchanged from the short-lived one).
 *   2. The list of Facebook Pages the user manages, each with its own
 *      page-scoped access token (used to post as the Page).
 *   3. Any Instagram Business/Creator account linked to those Pages
 *      (Instagram publishing is done via the linked Page's token).
 *
 * See README.md → "Connecting Real Accounts (OAuth Setup)" for the Meta
 * app setup steps (permissions, App Review, redirect URIs).
 */

const accountModel = require('../models/account');

const GRAPH_API_VERSION = 'v19.0';
const GRAPH_API_BASE = `https://graph.facebook.com/${GRAPH_API_VERSION}`;

async function graphGet(path, params) {
  const url = `${GRAPH_API_BASE}${path}?${new URLSearchParams(params).toString()}`;
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Meta Graph API error: ${data.error?.message || res.statusText}`);
  }
  return data;
}

/** Exchange a short-lived user token for a long-lived one (~60 days). */
async function exchangeForLongLivedToken(shortLivedToken) {
  const data = await graphGet('/oauth/access_token', {
    grant_type: 'fb_exchange_token',
    client_id: process.env.FACEBOOK_APP_ID,
    client_secret: process.env.FACEBOOK_APP_SECRET,
    fb_exchange_token: shortLivedToken,
  });
  return data.access_token;
}

/**
 * After OAuth completes, discover the user's Facebook Pages (and any linked
 * Instagram Business accounts) and store them as connected accounts.
 *
 * @param {string} userAccessToken - short-lived token from the OAuth callback
 * @param {'facebook'|'instagram'} requestedPlatform - which platform the user clicked "Connect" for
 * @returns {object[]} the accounts that were connected (sanitized, no tokens)
 */
async function discoverAndConnectMetaAccounts(userAccessToken, requestedPlatform) {
  const longLivedToken = await exchangeForLongLivedToken(userAccessToken);

  const data = await graphGet('/me/accounts', {
    fields: 'name,access_token,instagram_business_account{id,username,name}',
    access_token: longLivedToken,
  });

  const connected = [];

  for (const page of data.data || []) {
    if (requestedPlatform === 'facebook') {
      connected.push(
        accountModel.connectAccount({
          platform: 'facebook',
          accountName: page.name,
          accessToken: page.access_token,
          metadata: { pageId: page.id },
        })
      );
    }

    if (requestedPlatform === 'instagram' && page.instagram_business_account) {
      const ig = page.instagram_business_account;
      connected.push(
        accountModel.connectAccount({
          platform: 'instagram',
          accountName: ig.username || ig.name || `Instagram (${page.name})`,
          // Instagram Graph API publishing is authenticated via the linked Page's token.
          accessToken: page.access_token,
          metadata: { instagramBusinessAccountId: ig.id, pageId: page.id },
        })
      );
    }
  }

  if (connected.length === 0) {
    throw new Error(
      requestedPlatform === 'instagram'
        ? 'No Instagram Business/Creator account is linked to any of your Facebook Pages. ' +
          'Link one in Meta Business Suite (Settings → Linked Accounts) and try again.'
        : 'No Facebook Pages were found for this account. Make sure you are an admin of at least one Page.'
    );
  }

  return connected;
}

module.exports = { discoverAndConnectMetaAccounts, exchangeForLongLivedToken };
