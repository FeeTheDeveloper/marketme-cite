const express = require('express');
const router = express.Router();
const accountModel = require('../models/account');
const oauthService = require('../services/oauthService');
const metaConnector = require('../services/metaConnector');

// GET /api/accounts/platforms/list — list supported platforms
router.get('/platforms/list', (req, res) => {
  res.json(accountModel.SUPPORTED_PLATFORMS);
});

// GET /api/accounts/connect/status — which platforms have OAuth credentials configured
router.get('/connect/status', (req, res) => {
  const status = {};
  for (const platform of Object.keys(oauthService.platforms)) {
    status[platform] = oauthService.isPlatformConfigured(platform);
  }
  res.json(status);
});

function getBaseUrl(req) {
  return process.env.APP_BASE_URL || `${req.protocol}://${req.get('host')}`;
}

function callbackUrl(req, platform) {
  return `${getBaseUrl(req)}/api/accounts/connect/${platform}/callback`;
}

// GET /api/accounts/connect/:platform — kick off the OAuth login flow for a platform
router.get('/connect/:platform', (req, res) => {
  const { platform } = req.params;
  try {
    const authorizationUrl = oauthService.buildAuthorizationUrl(platform, callbackUrl(req, platform));
    res.redirect(authorizationUrl);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/accounts/connect/:platform/callback — OAuth redirect target
router.get('/connect/:platform/callback', async (req, res) => {
  const { platform } = req.params;
  const { code, state, error, error_description: errorDescription } = req.query;

  if (error) {
    return res.redirect(`/?connectError=${encodeURIComponent(errorDescription || error)}`);
  }

  const stateData = oauthService.consumeState(state);
  if (!stateData || stateData.platform !== platform) {
    return res.status(400).json({ error: 'Invalid or expired OAuth state. Please retry connecting the account.' });
  }

  try {
    const tokenData = await oauthService.exchangeCodeForToken(
      platform,
      code,
      callbackUrl(req, platform),
      stateData.codeVerifier
    );
    const accessToken = tokenData.access_token;
    if (!accessToken) {
      throw new Error('Provider did not return an access token.');
    }

    let connectedAccounts;
    if (platform === 'facebook' || platform === 'instagram') {
      connectedAccounts = await metaConnector.discoverAndConnectMetaAccounts(accessToken, platform);
    } else {
      const identity = await oauthService.fetchIdentity(platform, accessToken).catch(() => ({}));
      const accountName = identity.name || `${platform} account`;
      connectedAccounts = [
        accountModel.connectAccount({
          platform,
          accountName,
          accessToken,
          metadata: {
            externalId: identity.externalId || null,
            refreshToken: tokenData.refresh_token || null,
          },
        }),
      ];
    }

    return res.redirect(`/?connected=${connectedAccounts.length}&platform=${platform}`);
  } catch (err) {
    return res.redirect(`/?connectError=${encodeURIComponent(err.message)}`);
  }
});

// GET /api/accounts — list all connected accounts
router.get('/', (req, res) => {
  res.json(accountModel.listAccounts());
});

// POST /api/accounts — connect a new account
router.post('/', (req, res) => {
  try {
    const account = accountModel.connectAccount(req.body);
    res.status(201).json(account);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/accounts/:id — get a single account
router.get('/:id', (req, res) => {
  const account = accountModel.getAccount(req.params.id);
  if (!account) return res.status(404).json({ error: 'Account not found' });
  res.json(account);
});

// DELETE /api/accounts/:id — disconnect an account
router.delete('/:id', (req, res) => {
  const removed = accountModel.disconnectAccount(req.params.id);
  if (!removed) return res.status(404).json({ error: 'Account not found' });
  res.json({ message: 'Account disconnected' });
});

module.exports = router;
