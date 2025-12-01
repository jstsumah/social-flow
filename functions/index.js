/**
 * BACKEND CODE FOR DEPLOYMENT
 * 
 * DEPLOYMENT INSTRUCTIONS:
 * 1. Initialize: `firebase init functions`
 * 2. Secrets: Set your API keys in Firebase:
 *    `firebase functions:secrets:set FB_ACCESS_TOKEN`
 *    `firebase functions:secrets:set TWITTER_BEARER_TOKEN`
 * 3. Deploy: `firebase deploy --only functions`
 * 
 * NOTE: This code uses the native 'fetch' API available in Node.js 18+.
 * Ensure your Firebase Functions runtime is set to Node 18 or 20.
 */

const { onCall, HttpsError } = require("firebase-functions/v2/https");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");

admin.initializeApp();

// --- 1. FACEBOOK (Graph API) ---
const publishToFacebook = async (content, media) => {
    const accessToken = process.env.FB_ACCESS_TOKEN;
    if (!accessToken) throw new Error("Missing FB_ACCESS_TOKEN");

    // Endpoint depends on if we have an image or just text
    const endpoint = media 
        ? `https://graph.facebook.com/v19.0/me/photos`
        : `https://graph.facebook.com/v19.0/me/feed`;

    const body = media 
        ? { url: media, caption: content, access_token: accessToken } // For image URLs
        : { message: content, access_token: accessToken };

    const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
    });

    const data = await response.json();
    
    if (!response.ok) {
        throw new Error(`Facebook API Error: ${data.error?.message || 'Unknown error'}`);
    }

    return `https://facebook.com/${data.id}`;
};

// --- 2. TWITTER (V2 API) ---
const publishToTwitter = async (content) => {
    // Note: OAuth 1.0a is usually required for posting, which is complex to implement with raw fetch.
    // This example assumes you have a Bearer token or basic setup. 
    // For production, use the 'twitter-api-v2' npm package.
    
    const token = process.env.TWITTER_BEARER_TOKEN;
    if (!token) throw new Error("Missing TWITTER_BEARER_TOKEN");

    const response = await fetch('https://api.twitter.com/2/tweets', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ text: content })
    });

    const data = await response.json();
    if (!response.ok) {
         throw new Error(`Twitter API Error: ${data.detail || 'Unknown error'}`);
    }

    return `https://twitter.com/user/status/${data.data.id}`;
};

// --- 3. MOCK FALLBACKS (Simulation) ---
const mockPublish = async (platform) => {
    await new Promise(r => setTimeout(r, 1500)); // Simulate network delay
    const id = Math.random().toString(36).substring(7);
    
    switch (platform) {
        case 'Twitter': return `https://twitter.com/socialflow_ai/status/${id}`;
        case 'Facebook': return `https://facebook.com/socialflow_ai/posts/${id}`;
        case 'LinkedIn': return `https://linkedin.com/feed/update/urn:li:share:${id}`;
        case 'Instagram': return `https://instagram.com/p/${id}`;
        default: return `https://socialmedia.com/${id}`;
    }
};

exports.publishPost = onCall({ secrets: ["FB_ACCESS_TOKEN", "TWITTER_BEARER_TOKEN"] }, async (request) => {
  const { platform, content, media } = request.data;
  const uid = request.auth?.uid;

  logger.info(`Request to publish to ${platform}`, { uid });

  try {
    let liveUrl = "";
    
    // CHECK: Do we have real keys? If yes, use Real API. If no, use Mock.
    const hasRealFacebook = !!process.env.FB_ACCESS_TOKEN;
    const hasRealTwitter = !!process.env.TWITTER_BEARER_TOKEN;

    switch (platform) {
        case 'Facebook':
            if (hasRealFacebook) {
                liveUrl = await publishToFacebook(content, media);
            } else {
                logger.info("No FB_ACCESS_TOKEN found. Using Mock mode.");
                liveUrl = await mockPublish('Facebook');
            }
            break;

        case 'Twitter':
            if (hasRealTwitter) {
                liveUrl = await publishToTwitter(content);
            } else {
                logger.info("No TWITTER_BEARER_TOKEN found. Using Mock mode.");
                liveUrl = await mockPublish('Twitter');
            }
            break;
            
        case 'LinkedIn':
        case 'Instagram':
            // LinkedIn/Instagram require complex 3-leg OAuth flows or Binary Uploads
            // For this snippet, we default to Mock until keys are set up.
            liveUrl = await mockPublish(platform);
            break;

        default:
            throw new HttpsError('invalid-argument', `Platform ${platform} not supported.`);
    }

    return {
        success: true,
        url: liveUrl,
        mode: (platform === 'Facebook' && hasRealFacebook) ? 'REAL' : 'MOCK'
    };

  } catch (error) {
    logger.error("Publishing failed", error);
    // Don't crash the UI for the user, return error object
    return {
        success: false,
        error: error.message
    };
  }
});

exports.getAnalytics = onCall(async (request) => {
    // In a real production app, you would fetch from:
    // https://graph.facebook.com/v19.0/me/insights...
    
    const today = new Date();
    const mockData = [];
    
    for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const dayStr = d.toLocaleDateString('en-US', { weekday: 'short' });
        
        // Add some randomization to make the chart look "alive"
        const trafficFactor = (Math.random() * 0.5) + 0.8; 
        
        mockData.push({
            date: dayStr,
            engagement: Math.floor((Math.random() * 500 + 100) * trafficFactor),
            impressions: Math.floor((Math.random() * 5000 + 1000) * trafficFactor),
            clicks: Math.floor((Math.random() * 100 + 10) * trafficFactor)
        });
    }

    return { data: mockData };
});