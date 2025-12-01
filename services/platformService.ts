import { httpsCallable } from 'firebase/functions';
import { functions } from './firebaseService';
import { Platform } from '../types';

/**
 * Calls the backend Firebase Cloud Function 'publishPost'.
 * This securely handles API keys and secrets on the server.
 */
export const publishPostToPlatform = async (platform: Platform, content: string, media?: string): Promise<{ success: boolean; liveUrl?: string; error?: string }> => {
  if (!functions) {
    return { success: false, error: "Firebase not initialized" };
  }

  try {
    const publishFn = httpsCallable(functions, 'publishPost');
    const result: any = await publishFn({
      platform,
      content,
      media // base64 string
    });

    return {
      success: true,
      liveUrl: result.data.url
    };
  } catch (error: any) {
    console.error(`Failed to publish to ${platform}:`, error);
    return {
      success: false,
      error: error.message || "Unknown server error"
    };
  }
};

/**
 * Calls the backend to fetch fresh analytics from all connected platforms.
 */
export const fetchPlatformAnalytics = async (): Promise<any> => {
    if (!functions) throw new Error("Firebase not initialized");

    try {
        const analyticsFn = httpsCallable(functions, 'getAnalytics');
        const result: any = await analyticsFn();
        return result.data;
    } catch (error: any) {
        console.error("Failed to fetch analytics:", error);
        throw error;
    }
};