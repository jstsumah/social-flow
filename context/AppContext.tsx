import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { Platform, Post, AnalyticMetric, UserProfile } from '../types';
import { MOCK_POSTS, MOCK_ANALYTICS } from '../constants';
import { isFirebaseConfigured } from '../firebaseConfig';
import { 
  subscribeToPosts, 
  addPostToFire, 
  updatePostInFire, 
  deletePostFromFire, 
  subscribeToProfile, 
  saveProfileToFire,
  subscribeToAnalytics,
  saveAnalyticsToFire,
  initializeDefaults
} from '../services/firebaseService';
import { fetchPlatformAnalytics } from '../services/platformService';

interface AppContextType {
  connectedAccounts: Record<Platform, UserProfile | null>;
  posts: Post[];
  analytics: AnalyticMetric[];
  toggleConnection: (platform: Platform, profile?: UserProfile) => Promise<void>;
  addPost: (post: Post) => Promise<void>;
  updatePost: (post: Post) => Promise<void>;
  deletePost: (id: string) => Promise<void>;
  refreshAnalytics: () => Promise<void>;
  isSyncing: boolean;
  usingFirebase: boolean;
  connectionError: string | null;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Helper to load from local storage safely
const loadFromStorage = (key: string, defaultValue: any) => {
  if (typeof window === 'undefined') return defaultValue;
  const saved = localStorage.getItem(key);
  return saved ? JSON.parse(saved) : defaultValue;
};

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const usingFirebase = isFirebaseConfigured();
  
  // Initialize state
  const [connectedAccounts, setConnectedAccounts] = useState<Record<Platform, UserProfile | null>>(() => 
    !usingFirebase ? loadFromStorage('socialflow_accounts_v2', {
      [Platform.Twitter]: { name: 'Demo User', handle: '@demouser', initials: 'DU' },
      [Platform.Instagram]: null,
      [Platform.LinkedIn]: null,
      [Platform.Facebook]: null,
    }) : {}
  );

  const [posts, setPosts] = useState<Post[]>(() => 
    !usingFirebase ? loadFromStorage('socialflow_posts', MOCK_POSTS) : []
  );

  const [analytics, setAnalytics] = useState<AnalyticMetric[]>(() => 
    !usingFirebase ? loadFromStorage('socialflow_analytics', MOCK_ANALYTICS) : MOCK_ANALYTICS
  );

  const [isSyncing, setIsSyncing] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  // --- Persistence Logic ---

  useEffect(() => {
    if (usingFirebase) {
      setIsSyncing(true);
      setConnectionError(null);

      // Attempt to initialize default collections if they don't exist
      initializeDefaults().catch(console.error);

      const handleError = (error: any) => {
          setConnectionError(error.message || "Unknown Firebase Error");
          setIsSyncing(false);
      };

      // 1. Subscribe to Posts
      const unsubPosts = subscribeToPosts((firePosts) => {
        setPosts(firePosts);
        setIsSyncing(false);
        setConnectionError(null); // Clear error on success
      }, handleError);

      // 2. Subscribe to Settings
      const unsubProfile = subscribeToProfile((fireProfile) => {
          if (fireProfile) setConnectedAccounts(fireProfile);
      }, handleError);

      // 3. Subscribe to Analytics
      const unsubAnalytics = subscribeToAnalytics((fireAnalytics) => {
        if (fireAnalytics) setAnalytics(fireAnalytics);
      }, handleError);

      return () => {
        unsubPosts();
        unsubProfile();
        unsubAnalytics();
      };
    } else {
        // Local Storage Fallbacks watchers
        localStorage.setItem('socialflow_accounts_v2', JSON.stringify(connectedAccounts));
        localStorage.setItem('socialflow_posts', JSON.stringify(posts));
        localStorage.setItem('socialflow_analytics', JSON.stringify(analytics));
    }
  }, [usingFirebase]); // Removed dependencies on data to avoid loops, only run on config change


  // --- Actions ---

  const toggleConnection = async (platform: Platform, profile?: UserProfile) => {
    setIsSyncing(true);
    
    // Calculate new state
    const newAccounts = { ...connectedAccounts };
    if (newAccounts[platform]) {
        newAccounts[platform] = null; // Disconnect
    } else {
        newAccounts[platform] = profile || { 
            name: 'Social User', 
            handle: '@social_user', 
            initials: 'SU' 
        };
    }

    if (usingFirebase) {
        try {
            await saveProfileToFire(newAccounts);
        } catch (e: any) {
            setConnectionError(e.message);
        }
    } else {
        await new Promise(resolve => setTimeout(resolve, 600)); // Sim latency
        setConnectedAccounts(newAccounts);
    }
    setIsSyncing(false);
  };

  const addPost = async (post: Post) => {
    if (usingFirebase) {
        try {
            await addPostToFire(post);
        } catch (e: any) {
            setConnectionError(e.message);
        }
    } else {
        await new Promise(resolve => setTimeout(resolve, 600));
        setPosts(prev => [post, ...prev]);
    }
  };

  const updatePost = async (updatedPost: Post) => {
    if (usingFirebase) {
        try {
            await updatePostInFire(updatedPost);
        } catch (e: any) {
            setConnectionError(e.message);
        }
    } else {
        await new Promise(resolve => setTimeout(resolve, 400));
        setPosts(prev => prev.map(p => p.id === updatedPost.id ? updatedPost : p));
    }
  };

  const deletePost = async (id: string) => {
    if (usingFirebase) {
        try {
            await deletePostFromFire(id);
        } catch (e: any) {
            setConnectionError(e.message);
        }
    } else {
        await new Promise(resolve => setTimeout(resolve, 400));
        setPosts(prev => prev.filter(p => p.id !== id));
    }
  };

  const refreshAnalytics = async () => {
    setIsSyncing(true);
    
    if (usingFirebase) {
        try {
            // Call the Backend API
            const newAnalytics = await fetchPlatformAnalytics();
            if (newAnalytics) {
                await saveAnalyticsToFire(newAnalytics);
            }
        } catch(e: any) {
            console.error("Fetch failed", e);
            setConnectionError("Backend API Error: " + e.message);
        }
    } else {
        // Fallback simulation
        const newAnalytics = analytics.map(m => ({
            ...m,
            engagement: Math.floor(m.engagement * (0.9 + Math.random() * 0.2)),
            impressions: Math.floor(m.impressions * (0.9 + Math.random() * 0.2))
        }));
        await new Promise(resolve => setTimeout(resolve, 1500));
        setAnalytics(newAnalytics);
    }
    setIsSyncing(false);
  };

  return (
    <AppContext.Provider value={{ 
      connectedAccounts, 
      posts, 
      analytics, 
      toggleConnection, 
      addPost, 
      updatePost,
      deletePost, 
      refreshAnalytics,
      isSyncing,
      usingFirebase,
      connectionError
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};