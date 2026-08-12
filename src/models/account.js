const { v4: uuidv4 } = require('uuid');

// In-memory store for connected accounts
const accounts = new Map();

const SUPPORTED_PLATFORMS = [
  'facebook',
  'instagram',
  'twitter',
  'linkedin',
  'tiktok',
  'google_ads',
  'youtube',
  'pinterest',
];

function connectAccount({ platform, accountName, accessToken, metadata = {} }) {
  if (!SUPPORTED_PLATFORMS.includes(platform)) {
    throw new Error(`Unsupported platform: ${platform}. Supported: ${SUPPORTED_PLATFORMS.join(', ')}`);
  }
  if (!accountName) throw new Error('accountName is required');
  if (!accessToken) throw new Error('accessToken is required');

  const id = uuidv4();
  const account = {
    id,
    platform,
    accountName,
    accessToken,
    metadata,
    connectedAt: new Date().toISOString(),
    status: 'active',
  };
  accounts.set(id, account);
  return sanitize(account);
}

function listAccounts() {
  return Array.from(accounts.values()).map(sanitize);
}

function getAccount(id) {
  const account = accounts.get(id);
  if (!account) return null;
  return sanitize(account);
}

function disconnectAccount(id) {
  const account = accounts.get(id);
  if (!account) return false;
  accounts.delete(id);
  return true;
}

function getAccountRaw(id) {
  return accounts.get(id) || null;
}

// Omit sensitive fields from public output
function sanitize(account) {
  const { accessToken, ...safe } = account;
  return safe;
}

module.exports = {
  SUPPORTED_PLATFORMS,
  connectAccount,
  listAccounts,
  getAccount,
  getAccountRaw,
  disconnectAccount,
};
