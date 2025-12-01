// firebaseConfig.ts

export const defaultFirebaseConfig = {
  apiKey: "AIzaSyBgg0OhpbMainYwdaBZvyJy58MTMRrXRp0",
  authDomain: "socialflow-36ca9.firebaseapp.com",
  projectId: "socialflow-36ca9",
  storageBucket: "socialflow-36ca9.firebasestorage.app",
  messagingSenderId: "670618133250",
  appId: "1:670618133250:web:052739acad8c73bffed81b",
  measurementId: "G-VJHS5GLWEE"
};

// Function to retrieve the active configuration
// It prioritizes a configuration saved in LocalStorage (via the UI)
// over the default hardcoded configuration.
export const getFirebaseConfig = () => {
  if (typeof window !== 'undefined') {
    const savedConfig = localStorage.getItem('socialflow_firebase_config');
    if (savedConfig) {
      try {
        return JSON.parse(savedConfig);
      } catch (e) {
        console.error("Failed to parse saved firebase config");
      }
    }
  }
  return defaultFirebaseConfig;
};

// Helper to check if user has actually configured it
export const isFirebaseConfigured = () => {
  const config = getFirebaseConfig();
  // Check if valid API key is present (not the placeholder)
  return config.apiKey && config.apiKey !== "YOUR_API_KEY_HERE" && config.projectId && config.projectId !== "YOUR_PROJECT_ID";
};