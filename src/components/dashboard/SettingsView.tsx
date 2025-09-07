'use client';

import { useAuth } from '@/contexts/AuthContext';

export default function SettingsView() {
  const { user, signOut } = useAuth();

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  return (
    <div className="p-4 space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Settings</h2>
        
        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Account</h3>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full overflow-hidden">
                {user?.photoURL ? (
                  <img 
                    src={user.photoURL} 
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gray-300 flex items-center justify-center">
                    <span className="text-gray-600 text-lg">
                      {user?.displayName?.charAt(0) || '?'}
                    </span>
                  </div>
                )}
              </div>
              <div>
                <p className="font-semibold text-gray-900">{user?.displayName}</p>
                <p className="text-sm text-gray-600">{user?.email}</p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3">API Keys</h3>
            <p className="text-sm text-gray-600 mb-4">
              Add your own API keys for OpenRouter and ElevenLabs to unlock all features
            </p>
            <div className="space-y-3">
              <button className="w-full p-3 border border-gray-300 rounded-lg text-left hover:bg-gray-50">
                <span className="text-sm font-medium">OpenRouter API Key</span>
                <span className="block text-xs text-gray-500 mt-1">For AI language analysis</span>
              </button>
              <button className="w-full p-3 border border-gray-300 rounded-lg text-left hover:bg-gray-50">
                <span className="text-sm font-medium">ElevenLabs API Key</span>
                <span className="block text-xs text-gray-500 mt-1">For speech recognition and TTS</span>
              </button>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Privacy</h3>
            <div className="space-y-3">
              <button className="w-full p-3 border border-gray-300 rounded-lg text-left hover:bg-gray-50">
                <span className="text-sm font-medium">Data & Privacy</span>
                <span className="block text-xs text-gray-500 mt-1">Manage your data and privacy settings</span>
              </button>
              <button className="w-full p-3 border border-gray-300 rounded-lg text-left hover:bg-gray-50">
                <span className="text-sm font-medium">Delete Account</span>
                <span className="block text-xs text-gray-500 mt-1">Permanently delete your account and data</span>
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-200">
            <button
              onClick={handleSignOut}
              className="w-full bg-red-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-red-700 transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}