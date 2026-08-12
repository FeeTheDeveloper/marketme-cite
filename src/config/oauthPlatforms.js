/**
 * OAuth provider configuration for every supported platform.
 *
 * Each entry describes how to build the authorization URL, exchange the
 * authorization code for an access token, and (optionally) look up basic
 * account identity so the connected account can be labeled automatically.
 *
 * Fill in the corresponding environment variables (see .env.example) to
 * activate real OAuth for a platform. Platforms without credentials set
 * simply report as "not configured" via isPlatformConfigured().
 */

const oauthPlatforms = {
  facebook: {
    displayName: 'Facebook',
    clientIdEnv: 'FACEBOOK_APP_ID',
    clientSecretEnv: 'FACEBOOK_APP_SECRET',
    authorizeUrl: 'https://www.facebook.com/v19.0/dialog/oauth',
    tokenUrl: 'https://graph.facebook.com/v19.0/oauth/access_token',
    tokenMethod: 'GET',
    scope: ['pages_show_list', 'pages_read_engagement', 'pages_manage_posts', 'business_management'],
    usesPKCE: false,
    driver: 'meta',
  },
  instagram: {
    displayName: 'Instagram',
    // Instagram Business/Creator accounts are connected through Facebook Login
    // for Business, using the same Meta app as Facebook.
    clientIdEnv: 'FACEBOOK_APP_ID',
    clientSecretEnv: 'FACEBOOK_APP_SECRET',
    authorizeUrl: 'https://www.facebook.com/v19.0/dialog/oauth',
    tokenUrl: 'https://graph.facebook.com/v19.0/oauth/access_token',
    tokenMethod: 'GET',
    scope: [
      'instagram_basic',
      'instagram_content_publish',
      'pages_show_list',
      'pages_read_engagement',
      'business_management',
    ],
    usesPKCE: false,
    driver: 'meta',
  },
  twitter: {
    displayName: 'Twitter / X',
    clientIdEnv: 'TWITTER_CLIENT_ID',
    clientSecretEnv: 'TWITTER_CLIENT_SECRET',
    authorizeUrl: 'https://twitter.com/i/oauth2/authorize',
    tokenUrl: 'https://api.twitter.com/2/oauth2/token',
    tokenMethod: 'POST',
    scope: ['tweet.read', 'tweet.write', 'users.read', 'offline.access'],
    usesPKCE: true,
    driver: 'generic',
    identityUrl: 'https://api.twitter.com/2/users/me',
    identityMap: (data) => ({ name: data.data?.username, externalId: data.data?.id }),
  },
  linkedin: {
    displayName: 'LinkedIn',
    clientIdEnv: 'LINKEDIN_CLIENT_ID',
    clientSecretEnv: 'LINKEDIN_CLIENT_SECRET',
    authorizeUrl: 'https://www.linkedin.com/oauth/v2/authorization',
    tokenUrl: 'https://www.linkedin.com/oauth/v2/accessToken',
    tokenMethod: 'POST',
    scope: ['openid', 'profile', 'w_member_social'],
    usesPKCE: false,
    driver: 'generic',
    identityUrl: 'https://api.linkedin.com/v2/userinfo',
    identityMap: (data) => ({ name: data.name, externalId: data.sub }),
  },
  tiktok: {
    displayName: 'TikTok',
    clientIdEnv: 'TIKTOK_CLIENT_KEY',
    clientSecretEnv: 'TIKTOK_CLIENT_SECRET',
    clientIdParam: 'client_key',
    authorizeUrl: 'https://www.tiktok.com/v2/auth/authorize',
    tokenUrl: 'https://open.tiktokapis.com/v2/oauth/token/',
    tokenMethod: 'POST',
    scope: ['user.info.basic', 'video.publish', 'video.upload'],
    usesPKCE: true,
    driver: 'generic',
    identityUrl: 'https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name',
    identityMap: (data) => ({
      name: data.data?.user?.display_name,
      externalId: data.data?.user?.open_id,
    }),
  },
  pinterest: {
    displayName: 'Pinterest',
    clientIdEnv: 'PINTEREST_APP_ID',
    clientSecretEnv: 'PINTEREST_APP_SECRET',
    authorizeUrl: 'https://www.pinterest.com/oauth/',
    tokenUrl: 'https://api.pinterest.com/v5/oauth/token',
    tokenMethod: 'POST',
    scope: ['boards:read', 'pins:read', 'pins:write', 'user_accounts:read'],
    usesPKCE: false,
    driver: 'generic',
    identityUrl: 'https://api.pinterest.com/v5/user_account',
    identityMap: (data) => ({ name: data.username, externalId: data.id }),
  },
  youtube: {
    displayName: 'YouTube',
    clientIdEnv: 'GOOGLE_CLIENT_ID',
    clientSecretEnv: 'GOOGLE_CLIENT_SECRET',
    authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    tokenMethod: 'POST',
    scope: ['https://www.googleapis.com/auth/youtube', 'https://www.googleapis.com/auth/youtube.upload'],
    usesPKCE: false,
    driver: 'generic',
    extraAuthParams: { access_type: 'offline', prompt: 'consent' },
    identityUrl: 'https://www.googleapis.com/oauth2/v3/userinfo',
    identityMap: (data) => ({ name: data.name || data.email, externalId: data.sub }),
  },
  google_ads: {
    displayName: 'Google Ads',
    clientIdEnv: 'GOOGLE_CLIENT_ID',
    clientSecretEnv: 'GOOGLE_CLIENT_SECRET',
    authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    tokenMethod: 'POST',
    scope: ['https://www.googleapis.com/auth/adwords'],
    usesPKCE: false,
    driver: 'generic',
    extraAuthParams: { access_type: 'offline', prompt: 'consent' },
    identityUrl: 'https://www.googleapis.com/oauth2/v3/userinfo',
    identityMap: (data) => ({ name: data.name || data.email, externalId: data.sub }),
  },
};

module.exports = oauthPlatforms;
