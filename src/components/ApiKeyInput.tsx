/**
 * API Key Input Component
 * Secure input for LLM API credentials
 */

import React, { useState } from 'react';
import { Key, Eye, EyeOff, AlertCircle } from 'lucide-react';

interface ApiKeyInputProps {
  onApiKeySubmit: (apiKey: string) => void;
  initialApiKey?: string;
}

export const ApiKeyInput: React.FC<ApiKeyInputProps> = ({ onApiKeySubmit, initialApiKey = '' }) => {
  const [apiKey, setApiKey] = useState(initialApiKey);
  const [showApiKey, setShowApiKey] = useState(false);
  const [isValid, setIsValid] = useState(false);
  const [isTestingKey, setIsTestingKey] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  const validateApiKey = (key: string): boolean => {
    // Basic validation for OpenRouter API key format
    // OpenRouter keys should start with 'sk-or-v1-' and be at least 50 characters long
    return key.startsWith('sk-or-v1-') && key.length >= 50;
  };

  const testApiKey = async (key: string) => {
    setIsTestingKey(true);
    setTestResult(null);

    try {
      const response = await fetch('https://openrouter.ai/api/v1/models', {
        headers: {
          'Authorization': `Bearer ${key}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        setTestResult('✅ API key is valid!');
        return true;
      } else {
        setTestResult('❌ Invalid API key');
        return false;
      }
    } catch (error) {
      setTestResult('❌ Connection error');
      return false;
    } finally {
      setIsTestingKey(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (validateApiKey(apiKey)) {
      const isKeyValid = await testApiKey(apiKey);
      if (isKeyValid) {
        onApiKeySubmit(apiKey);
      }
    }
  };

  const handleApiKeyChange = (value: string) => {
    setApiKey(value);
    setIsValid(validateApiKey(value));
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 max-w-md mx-auto">
      <div className="text-center mb-6">
        <Key className="h-8 w-8 text-blue-600 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-gray-800 mb-2">API Configuration</h2>
        <p className="text-gray-600 text-sm">
          Enter your OpenRouter API key to enable LLM processing
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative">
          <input
            type={showApiKey ? 'text' : 'password'}
            value={apiKey}
            onChange={(e) => handleApiKeyChange(e.target.value)}
            placeholder="sk-or-v1-..."
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <button
            type="button"
            onClick={() => setShowApiKey(!showApiKey)}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            {showApiKey ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        </div>

        {apiKey && !isValid && (
          <div className="flex items-center gap-2 text-red-600 text-sm">
            <AlertCircle className="h-4 w-4" />
            <span>Please enter a valid OpenRouter API key</span>
          </div>
        )}

        {testResult && (
          <div className={`text-sm ${testResult.includes('✅') ? 'text-green-600' : 'text-red-600'}`}>
            {testResult}
          </div>
        )}

        <button
          type="submit"
          disabled={!isValid || isTestingKey}
          className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-medium rounded-lg transition-colors"
        >
          {isTestingKey ? 'Testing API Key...' : 'Initialize Voice Agent'}
        </button>
      </form>

      <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-blue-800 text-xs mb-2">
          <strong>Need an API key?</strong>
        </p>
        <ol className="text-blue-700 text-xs space-y-1 list-decimal list-inside">
          <li>Go to <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer" className="underline">openrouter.ai/keys</a></li>
          <li>Sign up or log in to your account</li>
          <li>Create a new API key</li>
          <li>Copy and paste it above</li>
        </ol>
        <p className="text-blue-600 text-xs mt-2">
          💡 Your API key is stored locally and never shared.
        </p>
      </div>
    </div>
  );
};