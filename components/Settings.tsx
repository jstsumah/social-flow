import React, { useState, useEffect } from 'react';
import { useAppContext } from '../context/AppContext';
import { Platform } from '../types';
import { PLATFORM_CONFIG } from '../constants';
import { getFirebaseConfig } from '../firebaseConfig';
import Tooltip from './Tooltip';
import { Check, Wifi, AlertCircle, RefreshCw, ExternalLink, X, Loader2, Database, AlertTriangle, Save, RotateCcw, Terminal } from 'lucide-react';

const Settings: React.FC = () => {
  const { connectedAccounts, toggleConnection, isSyncing, refreshAnalytics, usingFirebase, connectionError } = useAppContext();
  
  // Connection Modal State
  const [connectingPlatform, setConnectingPlatform] = useState<Platform | null>(null);
  const [username, setUsername] = useState('');
  const [isAuthorizing, setIsAuthorizing] = useState(false);

  // Firebase Config State
  const [showConfig, setShowConfig] = useState(false);
  const [configJson, setConfigJson] = useState('');

  useEffect(() => {
    // Load current config into state
    const currentConfig = getFirebaseConfig();
    setConfigJson(JSON.stringify(currentConfig, null, 2));
  }, []);

  const handleConnectClick = (platform: Platform) => {
    if (connectedAccounts[platform]) {
        toggleConnection(platform);
    } else {
        setConnectingPlatform(platform);
        setUsername('');
    }
  };

  const handleAuthorize = async () => {
    if (!connectingPlatform) return;
    setIsAuthorizing(true);
    
    const name = username.replace('@', '') || 'User';
    const handle = username.startsWith('@') ? username : `@${username}`;
    const initials = name.slice(0, 2).toUpperCase();

    await toggleConnection(connectingPlatform, {
        name,
        handle,
        initials
    });

    setIsAuthorizing(false);
    setConnectingPlatform(null);
  };

  const handleSaveConfig = () => {
    try {
        const parsed = JSON.parse(configJson);
        // Basic validation
        if (!parsed.apiKey && !parsed.projectId) {
            throw new Error("Invalid configuration object");
        }
        localStorage.setItem('socialflow_firebase_config', JSON.stringify(parsed));
        // Reload to force re-initialization of Firebase
        window.location.reload();
    } catch (e) {
        alert("Invalid JSON. Please copy the object directly from Firebase Console.");
    }
  };

  const handleResetConfig = () => {
      if (window.confirm("Reset to default configuration? This will switch back to Local Storage mode.")) {
          localStorage.removeItem('socialflow_firebase_config');
          window.location.reload();
      }
  };

  // Extract project ID from error if possible, or config
  const projectId = getFirebaseConfig().projectId || "YOUR_PROJECT_ID";
  
  // Error Classification
  const isApiDisabledError = connectionError && connectionError.includes("API has not been used");
  const isDbNotFoundError = connectionError && (connectionError.includes("database (default) does not exist") || connectionError.includes("not-found"));
  const isPermissionError = connectionError && connectionError.includes("permission-denied");

  return (
    <div className="p-6 max-w-5xl mx-auto relative">
      <div className="mb-8 flex justify-between items-end">
        <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Integrations</h1>
            <p className="text-gray-500">Manage your connected social media accounts and API configurations.</p>
        </div>
        <button 
            onClick={() => setShowConfig(!showConfig)}
            className={`px-4 py-2 rounded-lg border text-sm font-medium flex items-center gap-2 transition-colors ${usingFirebase ? 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100' : 'bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-200'}`}
        >
            <Database size={16} />
            {usingFirebase ? 'Cloud Storage Active' : 'Local Storage Mode'}
        </button>
      </div>

      <div className="grid gap-6">
        
        {/* Error Alert Banner */}
        {connectionError && (
          <div className={`rounded-xl p-4 border flex gap-3 ${isApiDisabledError || isDbNotFoundError ? 'bg-blue-50 border-blue-200' : 'bg-red-50 border-red-200'}`}>
             <AlertTriangle className={`flex-shrink-0 ${isApiDisabledError || isDbNotFoundError ? 'text-blue-600' : 'text-red-600'}`} />
             <div className="flex-1">
                <h4 className={`font-bold text-sm ${isApiDisabledError || isDbNotFoundError ? 'text-blue-900' : 'text-red-900'}`}>
                    {isDbNotFoundError ? 'Action Required: Create Database' : isApiDisabledError ? 'Action Required: Enable Firestore' : 'Connection Error'}
                </h4>
                <p className={`text-sm mt-1 mb-2 ${isApiDisabledError || isDbNotFoundError ? 'text-blue-700' : 'text-red-700'}`}>
                    {isDbNotFoundError 
                        ? "Your Firebase project exists, but the Firestore database hasn't been created yet." 
                        : connectionError}
                </p>
                
                {isApiDisabledError && (
                    <a 
                        href={`https://console.developers.google.com/apis/api/firestore.googleapis.com/overview?project=${projectId}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 text-xs font-bold bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                    >
                        Enable Cloud Firestore API <ExternalLink size={12} />
                    </a>
                )}

                {isDbNotFoundError && (
                    <a 
                        href={`https://console.firebase.google.com/project/${projectId}/firestore`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 text-xs font-bold bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
                    >
                        Create Database in Console <ExternalLink size={12} />
                    </a>
                )}
             </div>
          </div>
        )}

        {/* Firebase Config Editor (Expandable) */}
        {showConfig && (
            <div className="bg-white rounded-2xl shadow-sm border border-orange-200 overflow-hidden animate-in slide-in-from-top-4">
                <div className="p-4 border-b border-gray-100 bg-orange-50 flex justify-between items-center">
                    <h3 className="font-bold text-orange-800 flex items-center gap-2">
                        <Database className="w-5 h-5" /> Firebase Configuration
                    </h3>
                    <button onClick={() => setShowConfig(false)}><X size={18} className="text-orange-400 hover:text-orange-700" /></button>
                </div>
                <div className="p-6 grid gap-4">
                    <p className="text-sm text-gray-600">
                        Paste your <code>firebaseConfig</code> object below to enable cloud sync. 
                        You can find this in your Firebase Console under Project Settings.
                    </p>
                    <textarea 
                        className="w-full h-64 font-mono text-xs p-4 bg-gray-900 text-green-400 rounded-xl focus:ring-2 focus:ring-orange-500 outline-none"
                        value={configJson}
                        onChange={(e) => setConfigJson(e.target.value)}
                        spellCheck={false}
                    />
                    <div className="flex gap-3 justify-end">
                        <button onClick={handleResetConfig} className="px-4 py-2 text-gray-500 hover:text-red-600 text-sm font-medium flex items-center gap-2">
                            <RotateCcw size={16} /> Reset Defaults
                        </button>
                        <button onClick={handleSaveConfig} className="px-6 py-2 bg-orange-600 text-white rounded-lg font-bold hover:bg-orange-700 flex items-center gap-2">
                            <Save size={18} /> Save & Reload
                        </button>
                    </div>
                </div>
            </div>
        )}

        {!usingFirebase && !showConfig && !connectionError && (
             <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex gap-3 cursor-pointer hover:bg-blue-100 transition-colors" onClick={() => setShowConfig(true)}>
                 <AlertTriangle className="text-blue-600 flex-shrink-0" />
                 <div>
                     <h4 className="text-blue-800 font-bold text-sm">Enable Cloud Sync</h4>
                     <p className="text-blue-700 text-sm mt-1">To enable real-time cloud storage and multi-device sync, click here to configure Firebase.</p>
                 </div>
             </div>
        )}

        {/* Connection Status Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
            <h2 className="font-bold text-gray-800 flex items-center gap-2">
              <Wifi className="w-5 h-5 text-purple-600" />
              Connected Platforms
            </h2>
            <Tooltip content="Refresh metrics from all connected platforms">
              <button 
                onClick={refreshAnalytics}
                disabled={isSyncing}
                className="text-sm flex items-center gap-2 text-purple-600 hover:text-purple-700 font-medium px-4 py-2 bg-white rounded-lg border border-gray-200 hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                Sync Data
              </button>
            </Tooltip>
          </div>
          
          <div className="divide-y divide-gray-100">
            {Object.values(Platform).map((platform) => {
              const config = PLATFORM_CONFIG[platform];
              const profile = connectedAccounts[platform];
              const isConnected = !!profile;
              const Icon = config.icon;

              return (
                <div key={platform} className="p-6 flex items-center justify-between hover:bg-gray-50/50 transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${config.bgColor}`}>
                      <Icon className={`w-6 h-6 ${config.color}`} />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900">{platform}</h3>
                      <p className="text-sm text-gray-500">
                        {isConnected ? (
                            <span className="flex items-center gap-1">Connected as <span className="font-semibold text-gray-700">{profile.handle}</span></span>
                        ) : 'Not connected'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    {isConnected && (
                       <span className="hidden sm:flex items-center gap-1.5 text-xs font-medium text-green-600 bg-green-50 px-3 py-1 rounded-full">
                         <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                         Active
                       </span>
                    )}
                    <button
                      onClick={() => handleConnectClick(platform)}
                      disabled={isSyncing}
                      className={`min-w-[120px] px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
                        isConnected
                          ? 'border border-gray-200 text-gray-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200'
                          : 'bg-black text-white hover:bg-gray-800 shadow-lg shadow-gray-200'
                      }`}
                    >
                      {isSyncing ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : isConnected ? (
                        'Disconnect'
                      ) : (
                        <>Connect</>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* API Settings Section */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Terminal className="w-5 h-5 text-gray-500" />
                Backend Configuration (Developer)
            </h2>
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                <h4 className="font-bold text-gray-900 text-sm mb-2">How to enable Real Publishing</h4>
                <p className="text-gray-600 text-sm mb-3">
                   The backend is configured to use Mock Simulation by default. To enable real publishing, you must set the following secrets in your Firebase project using the CLI:
                </p>
                <div className="bg-gray-900 rounded-lg p-3 text-xs font-mono text-green-400 overflow-x-auto">
                    <p>firebase functions:secrets:set FB_ACCESS_TOKEN</p>
                    <p>firebase functions:secrets:set TWITTER_BEARER_TOKEN</p>
                    <p>firebase deploy --only functions</p>
                </div>
            </div>
        </div>
      </div>

      {/* CONNECTION MODAL */}
      {connectingPlatform && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
              <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 relative">
                  <button onClick={() => setConnectingPlatform(null)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
                      <X size={20} />
                  </button>
                  
                  <div className="text-center mb-6">
                      <div className={`w-16 h-16 rounded-2xl mx-auto flex items-center justify-center mb-4 ${PLATFORM_CONFIG[connectingPlatform].bgColor}`}>
                          {React.createElement(PLATFORM_CONFIG[connectingPlatform].icon, { className: `w-8 h-8 ${PLATFORM_CONFIG[connectingPlatform].color}` })}
                      </div>
                      <h3 className="text-xl font-bold text-gray-900">Connect {connectingPlatform}</h3>
                      <p className="text-gray-500 text-sm mt-1">Enter your account handle to connect.</p>
                  </div>

                  <div className="space-y-4">
                      <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Username / Handle</label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">@</span>
                            <input 
                                type="text" 
                                className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                                placeholder="my_awesome_brand"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                autoFocus
                            />
                          </div>
                          <p className="text-[10px] text-gray-400 mt-1">
                             Note: This creates a database record. For real OAuth, configure backend secrets.
                          </p>
                      </div>

                      <button 
                        onClick={handleAuthorize}
                        disabled={!username || isAuthorizing}
                        className="w-full py-3 bg-purple-600 text-white rounded-lg font-bold hover:bg-purple-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                          {isAuthorizing ? (
                              <>
                                <Loader2 className="animate-spin" size={18} /> Connecting...
                              </>
                          ) : (
                              'Authorize App'
                          )}
                      </button>
                      
                      <p className="text-xs text-center text-gray-400">
                          By connecting, you agree to allow SocialFlow to view your profile and manage posts.
                      </p>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default Settings;