import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Shield, Key, Check, AlertCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { toast } from 'sonner';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const { user, token } = useAuth();
  const [connectedProviders, setConnectedProviders] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [keys, setKeys] = useState({
    gemini: '',
    gpt: '',
    claude: ''
  });

  useEffect(() => {
    if (isOpen && user) {
      fetchCredentials();
    }
  }, [isOpen, user]);

  const fetchCredentials = async () => {
    try {
      const response = await fetch('/api/user/credentials', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const data = await response.json();
        setConnectedProviders(data.map((c: any) => c.provider));
      } else {
        const text = await response.text();
        console.error('Failed to fetch credentials:', response.status, text);
      }
    } catch (error) {
      console.error('Failed to fetch credentials:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveKey = async (provider: string) => {
    const apiKey = (keys as any)[provider];
    if (!apiKey) return;

    setSaving(provider);
    const toastId = toast.loading(`Saving ${provider} API key...`);
    try {
      const response = await fetch('/api/user/credentials', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ provider, apiKey })
      });

      if (response.ok) {
        setConnectedProviders(prev => [...new Set([...prev, provider])]);
        setKeys(prev => ({ ...prev, [provider]: '' }));
        toast.success(`${provider} API key saved successfully!`, { id: toastId });
      } else {
        throw new Error('Failed to save key');
      }
    } catch (error) {
      console.error('Failed to save key:', error);
      toast.error(`Failed to save ${provider} API key`, { id: toastId });
    } finally {
      setSaving(null);
    }
  };

  const handleClearKey = async (provider: string) => {
    setSaving(provider);
    const toastId = toast.loading(`Clearing ${provider} API key...`);
    try {
      const response = await fetch(`/api/user/credentials/${provider}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        setConnectedProviders(prev => prev.filter(p => p !== provider));
        toast.success(`${provider} API key cleared!`, { id: toastId });
      } else {
        throw new Error('Failed to clear key');
      }
    } catch (error) {
      console.error('Failed to clear key:', error);
      toast.error(`Failed to clear ${provider} API key`, { id: toastId });
    } finally {
      setSaving(null);
    }
  };

  const providers = [
    { id: 'gemini', name: 'Google Gemini', placeholder: 'Enter Gemini API Key', desc: 'Used for Gemini 3.1 Pro and Flash analysis.' },
    { id: 'gpt', name: 'OpenAI GPT', placeholder: 'sk-...', desc: 'Used for GPT-4o and GPT-4 Turbo.' },
    { id: 'claude', name: 'Anthropic Claude', placeholder: 'anthropic_key_...', desc: 'Used for Claude 3.5 Sonnet.' }
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="w-full max-w-2xl bg-[#0f172a] border border-white/10 rounded-3xl shadow-2xl overflow-hidden relative z-10"
          >
            <div className="p-8 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400">
                  <Shield className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">AI Provider Settings</h2>
                  <p className="text-xs text-slate-400">Connect your own API keys for model-agnostic analysis.</p>
                </div>
              </div>
              <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/5 text-slate-500 transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-8 space-y-8 max-h-[60vh] overflow-y-auto">
              <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/20 flex items-start gap-4">
                <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-200/70 leading-relaxed">
                  Your API keys are encrypted before storage and never exposed to the frontend. 
                  They are used only to route analysis requests to your preferred provider.
                </p>
              </div>

              <div className="space-y-6">
                {providers.map((provider) => (
                  <div key={provider.id} className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          {provider.name}
                          {connectedProviders.includes(provider.id) && (
                            <span className="flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full">
                              <Check className="w-3 h-3" /> Connected
                            </span>
                          )}
                        </h3>
                        <p className="text-[10px] text-slate-500">{provider.desc}</p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <div className="relative flex-1">
                        <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                        <input
                          type="password"
                          value={(keys as any)[provider.id]}
                          onChange={(e) => setKeys(prev => ({ ...prev, [provider.id]: e.target.value }))}
                          placeholder={provider.placeholder}
                          className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-sm text-white focus:outline-none focus:border-indigo-500/50 transition-colors"
                        />
                      </div>
                      <button
                        onClick={() => handleSaveKey(provider.id)}
                        disabled={saving === provider.id || !(keys as any)[provider.id]}
                        className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:hover:bg-indigo-600 text-white rounded-xl text-sm font-bold transition-all active:scale-95 flex items-center gap-2"
                      >
                        {saving === provider.id ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}
                      </button>
                      {connectedProviders.includes(provider.id) && (
                        <button
                          onClick={() => handleClearKey(provider.id)}
                          disabled={saving === provider.id}
                          className="px-4 py-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-xl text-sm font-bold transition-all active:scale-95 border border-rose-500/20 flex items-center gap-2"
                          title="Remove Key"
                        >
                          {saving === provider.id ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Clear'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-8 bg-white/5 border-t border-white/5 flex items-center justify-between">
              <p className="text-[10px] text-slate-500 uppercase tracking-widest">
                Securely stored with AES-256 encryption
              </p>
              <button onClick={onClose} className="px-6 py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-sm font-bold text-white transition-all">
                Done
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
