'use client';

import { useState, useEffect } from 'react';

interface ApiKeySetupProps {
  onKeysConfigured: (keys: { elevenLabs: string; openRouter: string }) => void;
}

export default function ApiKeySetup({ onKeysConfigured }: ApiKeySetupProps) {
  const [elevenLabsKey, setElevenLabsKey] = useState('');
  const [openRouterKey, setOpenRouterKey] = useState('');
  const [showKeys, setShowKeys] = useState(false);
  const [isValid, setIsValid] = useState(false);

  useEffect(() => {
    // Check if keys are already stored
    const storedElevenLabs = localStorage.getItem('elevenlabs_api_key');
    const storedOpenRouter = localStorage.getItem('openrouter_api_key');
    
    if (storedElevenLabs && storedOpenRouter) {
      setElevenLabsKey(storedElevenLabs);
      setOpenRouterKey(storedOpenRouter);
      setIsValid(true);
      onKeysConfigured({ elevenLabs: storedElevenLabs, openRouter: storedOpenRouter });
    }
  }, [onKeysConfigured]);

  const handleSaveKeys = () => {
    if (elevenLabsKey.trim() && openRouterKey.trim()) {
      localStorage.setItem('elevenlabs_api_key', elevenLabsKey.trim());
      localStorage.setItem('openrouter_api_key', openRouterKey.trim());
      setIsValid(true);
      onKeysConfigured({ 
        elevenLabs: elevenLabsKey.trim(), 
        openRouter: openRouterKey.trim() 
      });
    }
  };

  const handleClearKeys = () => {
    localStorage.removeItem('elevenlabs_api_key');
    localStorage.removeItem('openrouter_api_key');
    setElevenLabsKey('');
    setOpenRouterKey('');
    setIsValid(false);
  };

  if (isValid) {
    return (
      <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-green-800 font-medium">API Keys Configured</span>
          </div>
          <button
            onClick={() => setIsValid(false)}
            className="text-green-600 hover:text-green-800 text-sm font-medium"
          >
            Edit Keys
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-2">API Configuration Required</h2>
        <p className="text-gray-600 text-sm mb-3">
          To use the voice analysis features, please provide your API keys. These keys are stored locally in your browser and never sent to our servers.
        </p>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
          <p className="text-sm font-medium text-blue-900 mb-1">🧪 Testing Mode</p>
          <p className="text-xs text-blue-800">
            To test the UI with mock data, enter "test" as either API key. This will use sample responses instead of real API calls.
          </p>
        </div>
      </div>

      <div className="space-y-6">
        <div>
          <label htmlFor="elevenlabs-key" className="block text-sm font-medium text-gray-700 mb-2">
            ElevenLabs API Key
          </label>
          <div className="space-y-2">
            <div className="relative">
              <input
                id="elevenlabs-key"
                type={showKeys ? "text" : "password"}
                value={elevenLabsKey}
                onChange={(e) => setElevenLabsKey(e.target.value)}
                placeholder="Enter your ElevenLabs API key"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>Used for speech-to-text and text-to-speech</span>
              <a
                href="https://elevenlabs.io/app/speech-synthesis/text-to-speech"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-800"
              >
                Get API Key →
              </a>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="openrouter-key" className="block text-sm font-medium text-gray-700 mb-2">
            OpenRouter API Key
          </label>
          <div className="space-y-2">
            <div className="relative">
              <input
                id="openrouter-key"
                type={showKeys ? "text" : "password"}
                value={openRouterKey}
                onChange={(e) => setOpenRouterKey(e.target.value)}
                placeholder="Enter your OpenRouter API key"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>Used for AI language analysis and feedback</span>
              <a
                href="https://openrouter.ai/keys"
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:text-blue-800"
              >
                Get API Key →
              </a>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-gray-200">
          <div className="flex items-center gap-2">
            <input
              id="show-keys"
              type="checkbox"
              checked={showKeys}
              onChange={(e) => setShowKeys(e.target.checked)}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="show-keys" className="text-sm text-gray-600">
              Show API keys
            </label>
          </div>
          
          <div className="flex gap-3">
            <button
              onClick={handleClearKeys}
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
            >
              Clear Keys
            </button>
            <button
              onClick={handleSaveKeys}
              disabled={!elevenLabsKey.trim() || !openRouterKey.trim()}
              className="px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white rounded-md transition-colors"
            >
              Save & Continue
            </button>
          </div>
        </div>
      </div>

      <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div className="flex items-start gap-2">
          <svg className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div>
            <p className="text-sm font-medium text-blue-900 mb-1">Privacy Notice</p>
            <p className="text-xs text-blue-800">
              Your API keys are stored locally in your browser only. They are not transmitted to our servers 
              and are only used to make direct API calls to ElevenLabs and OpenRouter from your browser.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}