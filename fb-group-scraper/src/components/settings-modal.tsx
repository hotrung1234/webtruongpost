import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const [apiKeys, setApiKeys] = useState('');
  const [useCookies, setUseCookies] = useState(false);
  const [cookies, setCookies] = useState('');

  useEffect(() => {
    if (isOpen) {
      const savedKeys = localStorage.getItem('apify_keys');
      const savedUseCookies = localStorage.getItem('use_cookies') === 'true';
      const savedCookies = localStorage.getItem('facebook_cookies');
      if (savedKeys) setApiKeys(JSON.parse(savedKeys).join('\n'));
      setUseCookies(savedUseCookies);
      if (savedCookies) setCookies(savedCookies);
    }
  }, [isOpen]);

  const handleSave = () => {
    const keysArray = apiKeys.split('\n').filter(k => k.trim() !== '');
    localStorage.setItem('apify_keys', JSON.stringify(keysArray));
    localStorage.setItem('use_cookies', String(useCookies));
    localStorage.setItem('facebook_cookies', cookies);
    onClose();
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
      <div className="bg-slate-800 p-6 rounded-lg w-full max-w-md">
        <h2 className="text-2xl font-bold text-white mb-4">Settings</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-200 mb-2">Apify API Keys</label>
            <textarea
              value={apiKeys}
              onChange={(e) => setApiKeys(e.target.value)}
              placeholder="Enter one API key per line"
              className="w-full bg-slate-700 border-slate-600 text-white rounded p-2 h-24"
            />
          </div>

          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={useCookies}
                onChange={(e) => setUseCookies(e.target.checked)}
                className="w-4 h-4 bg-slate-700 border-slate-600 rounded"
              />
              <span className="text-sm text-slate-300">Use Facebook Cookies</span>
            </label>
          </div>

          {useCookies && (
            <div>
              <label className="block text-sm font-medium text-slate-200 mb-2">Facebook Cookies</label>
              <textarea
                value={cookies}
                onChange={(e) => setCookies(e.target.value)}
                placeholder="Enter your Facebook cookies here"
                className="w-full bg-slate-700 border-slate-600 text-white rounded p-2 h-24"
              />
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button onClick={onClose} variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-700">
            Cancel
          </Button>
          <Button onClick={handleSave} className="bg-blue-600 hover:bg-blue-700 text-white">
            Save
          </Button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
