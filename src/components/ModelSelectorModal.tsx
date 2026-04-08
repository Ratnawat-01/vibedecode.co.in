import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Shield, Key, Check, AlertCircle, Loader2, Sparkles, Zap, Cpu, Globe, ArrowRight, Lock, Trash2 } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { cn } from '../lib/utils';
import { AIModel } from './ModelSelector';
import { AIProvider } from '../types';
import { toast } from 'sonner';

interface ModelSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (model: AIModel, password?: string) => void;
  connectedProviders: {provider: string, auth_type: string, is_password_protected: boolean}[];
  initialModel?: AIModel | null;
}

export const ModelSelectorModal: React.FC<ModelSelectorModalProps> = ({ 
  isOpen, 
  onClose, 
  onSuccess,
  connectedProviders,
  initialModel
}) => {
  const { user, token } = useAuth();
  const [selectedProvider, setSelectedProvider] = useState<AIProvider | null>(null);
  const [apiKey, setApiKey] = useState('');
  const [password, setPassword] = useState('');
  const [isPasswordProtected, setIsPasswordProtected] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<'select' | 'connect' | 'unlock'>('select');

  useEffect(() => {
    if (initialModel) {
      const provider = initialModel.startsWith('gemini') ? 'gemini' : 
                      initialModel.startsWith('gpt') ? 'openai' : 
                      initialModel.startsWith('claude') ? 'anthropic' :
                      initialModel.startsWith('sonar') ? 'sonar' : 
                      initialModel.startsWith('nemotron') ? 'nemotron' : null;
      setSelectedProvider(provider as AIProvider);
      
      const setting = connectedProviders.find(p => p.provider === provider);
      if (setting?.is_password_protected) {
        setView('unlock');
      } else {
        setView('connect');
      }
    } else {
      setSelectedProvider(null);
      setView('select');
    }
    setApiKey('');
    setPassword('');
    setIsPasswordProtected(false);
    setError(null);
  }, [initialModel, isOpen, connectedProviders]);

  const models = [
    { 
      id: 'gemini' as AIProvider, 
      name: 'Google Gemini', 
      icon: Sparkles, 
      color: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10',
      borderColor: 'border-indigo-500/20',
      desc: 'Gemini 2.0 Flash',
      authType: 'API Key or Google Login'
    },
    { 
      id: 'openai' as AIProvider, 
      name: 'OpenAI GPT', 
      icon: Zap, 
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/20',
      desc: 'GPT-4o & GPT-4 Turbo',
      authType: 'Bring Your Own API Key'
    },
    { 
      id: 'anthropic' as AIProvider, 
      name: 'Anthropic Claude', 
      icon: Cpu, 
      color: 'text-rose-400',
      bgColor: 'bg-rose-500/10',
      borderColor: 'border-rose-500/20',
      desc: 'Claude 3.5 Sonnet',
      authType: 'Bring Your Own API Key'
    },
    { 
      id: 'sonar' as AIProvider, 
      name: 'Sonar (Perplexity)', 
      icon: Globe, 
      color: 'text-cyan-400',
      bgColor: 'bg-cyan-500/10',
      borderColor: 'border-cyan-500/20',
      desc: 'Sonar Pro & Large',
      authType: 'Bring Your Own API Key'
    },
    { 
      id: 'nemotron' as AIProvider, 
      name: 'NVIDIA Nemotron', 
      icon: Cpu, 
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/20',
      desc: 'Nemotron 3 Reasoning',
      authType: 'Bring Your Own API Key'
    }
  ];

  const handleConnect = async (authType: 'manual' | 'platform' = 'manual') => {
    if (authType === 'manual' && (!selectedProvider || !apiKey)) return;
    if (isPasswordProtected && !password) {
      setError('Encryption password is required when protection is enabled.');
      return;
    }
    
    setSaving(true);
    setError(null);
    const toastId = toast.loading(`Connecting to ${selectedProvider}...`);
    try {
      if (authType === 'platform' && selectedProvider === 'gemini') {
        // Check if platform key is already selected
        // @ts-ignore
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (!hasKey) {
          // @ts-ignore
          await window.aistudio.openSelectKey();
          // After opening, we assume success or the user will try again
        }
      }

      // Validate key before saving if manual
      if (authType === 'manual') {
        try {
          const validateRes = await fetch('/api/validate-key', {
            method: 'POST',
            headers: { 
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ provider: selectedProvider, apiKey })
          });
          
          if (!validateRes.ok) {
            let errorMsg = 'Invalid API key';
            const responseText = await validateRes.text();
            try {
              const data = JSON.parse(responseText);
              errorMsg = data.error || errorMsg;
            } catch (e) {
              console.error('Validation non-JSON error:', responseText);
            }
            throw new Error(errorMsg);
          }
        } catch (err: any) {
          const errorMsg = err.message || 'Failed to validate API key. Please check the key and try again.';
          setError(errorMsg);
          toast.error(errorMsg, { id: toastId });
          setSaving(false);
          return;
        }
      }

      const response = await fetch('/api/user/credentials', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ 
          provider: selectedProvider, 
          apiKey: authType === 'manual' ? apiKey : null,
          authType,
          password: isPasswordProtected ? password : null
        })
      });

      if (response.ok) {
        // Use the initialModel if provided, otherwise default
        const modelToUse = initialModel || (
          selectedProvider === 'gemini' ? 'gemini-3-flash-preview' : 
          selectedProvider === 'openai' ? 'gpt-4o' : 
          selectedProvider === 'anthropic' ? 'claude-3-5-sonnet' : 
          selectedProvider === 'sonar' ? 'sonar-large' : 'nemotron-3'
        );
        
        // Save selected model preference
        await fetch('/api/user/model', {
          method: 'POST',
          headers: { 
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ model: modelToUse })
        });

        toast.success(`${selectedProvider} connected successfully!`, { id: toastId });
        onSuccess(modelToUse as AIModel, isPasswordProtected ? password : undefined);
        onClose();
      } else {
        let errorMsg = 'Failed to save credentials';
        try {
          const data = await response.json();
          errorMsg = data.error || errorMsg;
        } catch (e) {
          const text = await response.text();
          console.error('Save credentials non-JSON error:', text);
        }
        setError(errorMsg);
        toast.error(errorMsg, { id: toastId });
      }
    } catch (error) {
      console.error('Failed to save credentials:', error);
      setError('An unexpected error occurred');
      toast.error('An unexpected error occurred', { id: toastId });
    } finally {
      setSaving(false);
    }
  };

  const handleUnlock = async () => {
    if (!password) return;
    
    setSaving(true);
    setError(null);
    const toastId = toast.loading('Unlocking provider...');
    try {
      const modelToUse = initialModel || (
        selectedProvider === 'gemini' ? 'gemini-3-flash-preview' : 
        selectedProvider === 'openai' ? 'gpt-4o' : 
        selectedProvider === 'anthropic' ? 'claude-3-5-sonnet' : 
        selectedProvider === 'sonar' ? 'sonar-large' : 'nemotron-3'
      );

      toast.success('Provider unlocked!', { id: toastId });
      onSuccess(modelToUse as AIModel, password);
      onClose();
    } catch (err) {
      setError('Failed to unlock provider');
      toast.error('Failed to unlock provider', { id: toastId });
    } finally {
      setSaving(false);
    }
  };

  const handleUseExisting = async (provider: string) => {
    const defaultModel = provider === 'gemini' ? 'gemini-3-flash-preview' : 
                        provider === 'gpt' ? 'gpt-4o' : 
                        provider === 'claude' ? 'claude-3-5-sonnet' : 'sonar-large';
    
    setSaving(true);
    const toastId = toast.loading(`Switching to ${provider}...`);
    try {
      await fetch('/api/user/model', {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ model: defaultModel })
      });
      toast.success(`Switched to ${provider}`, { id: toastId });
      onSuccess(defaultModel as AIModel);
      onClose();
    } catch (err) {
      console.error('Failed to set model:', err);
      toast.error('Failed to switch model', { id: toastId });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="w-full max-w-3xl bg-[#0f172a] border border-white/10 rounded-[2.5rem] shadow-2xl overflow-hidden relative z-10"
          >
            <div className="p-10 border-b border-white/5 flex items-center justify-between bg-gradient-to-r from-indigo-500/5 to-transparent">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-2xl bg-indigo-500/10 text-indigo-400">
                  <Globe className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">Select AI Mode</h2>
                  <p className="text-sm text-slate-400">Choose how you want to power your analysis.</p>
                </div>
              </div>
              <button onClick={onClose} className="p-2 rounded-xl hover:bg-white/5 text-slate-500 transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-10 space-y-10 max-h-[70vh] overflow-y-auto custom-scrollbar">
              {view === 'select' ? (
                <div className="grid grid-cols-1 gap-6">
                  <div className="text-center space-y-2 mb-4">
                    <h3 className="text-xl font-bold text-white">Connect an AI Provider</h3>
                    <p className="text-sm text-slate-400">Select a provider to connect your API key.</p>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {models.map((model) => {
                      const setting = connectedProviders.find(p => p.provider === model.id);
                      const isConnected = !!setting;
                      const isLocked = setting?.is_password_protected;

                      return (
                        <button
                          key={model.id}
                          onClick={() => {
                            if (isConnected) {
                              setSelectedProvider(model.id as any);
                              if (isLocked) {
                                setView('unlock');
                              } else {
                                handleUseExisting(model.id);
                              }
                            } else {
                              setSelectedProvider(model.id as any);
                              setView('connect');
                            }
                          }}
                          className={cn(
                            "flex items-center gap-4 p-6 rounded-3xl border transition-all duration-300 text-left group",
                            model.bgColor,
                            model.borderColor,
                            "hover:scale-[1.02] hover:shadow-lg"
                          )}
                        >
                          <div className={cn("p-3 rounded-2xl bg-white/5 group-hover:scale-110 transition-transform", model.color)}>
                            <model.icon className="w-6 h-6" />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <h3 className="text-base font-bold text-white">{model.name}</h3>
                              {saving && selectedProvider === model.id ? (
                                <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
                              ) : isConnected ? (
                                isLocked ? <Lock className="w-5 h-5 text-amber-400" /> : <Check className="w-5 h-5 text-emerald-400" />
                              ) : (
                                <ArrowRight className="w-5 h-5 text-slate-600 group-hover:text-indigo-400 transition-colors" />
                              )}
                            </div>
                            <p className="text-xs text-slate-500">{model.desc}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="p-8 rounded-[2rem] bg-emerald-500/5 border border-emerald-500/20 flex items-center justify-between">
                    <div className="space-y-1">
                      <h4 className="text-sm font-bold text-emerald-400 uppercase tracking-widest">BYOK Advantages</h4>
                      <p className="text-xs text-emerald-200/60">Unlimited analysis • Full control • Faster processing</p>
                    </div>
                    <div className="flex -space-x-2">
                      {[Zap, Cpu, Globe].map((Icon, i) => (
                        <div key={i} className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center">
                          <Icon className="w-4 h-4 text-emerald-400" />
                        </div>
                      ))}
                    </div>
                  </div>

                  {connectedProviders.length > 0 && (
                    <div className="pt-4 flex justify-center">
                      <button
                        onClick={() => {
                          toast.error('Are you sure you want to clear all API keys?', {
                            description: 'This action cannot be undone.',
                            action: {
                              label: 'Clear All',
                              onClick: async () => {
                                const toastId = toast.loading('Clearing all API keys...');
                                try {
                                  await fetch('/api/user/credentials/clear', {
                                    method: 'POST',
                                    headers: { 'Authorization': `Bearer ${token}` }
                                  });
                                  toast.success('All API keys cleared!', { id: toastId });
                                  setTimeout(() => window.location.reload(), 1000);
                                } catch (err) {
                                  toast.error('Failed to clear API keys', { id: toastId });
                                }
                              }
                            },
                            cancel: {
                              label: 'Cancel',
                              onClick: () => {}
                            }
                          });
                        }}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-500/5 hover:bg-rose-500/10 text-rose-400 text-xs font-bold transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                        Clear All Stored API Keys
                      </button>
                    </div>
                  )}
                </div>
              ) : view === 'unlock' ? (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="space-y-8 py-4"
                >
                  <div className="text-center space-y-4">
                    <div className="w-20 h-20 bg-amber-500/10 rounded-3xl flex items-center justify-center mx-auto border border-amber-500/20">
                      <Lock className="w-10 h-10 text-amber-400" />
                    </div>
                    <h3 className="text-2xl font-bold text-white">Unlock {models.find(m => m.id === selectedProvider)?.name}</h3>
                    <p className="text-sm text-slate-400 max-w-sm mx-auto">
                      This provider is protected with a custom password. Enter it to decrypt your API key for this session.
                    </p>
                  </div>

                  <div className="max-w-md mx-auto space-y-6">
                    <div className="relative">
                      <Shield className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter encryption password"
                        className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-indigo-500/50 transition-colors"
                        autoFocus
                      />
                    </div>

                    {error && (
                      <div className="flex items-center gap-2 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
                        <AlertCircle className="w-4 h-4" />
                        {error}
                      </div>
                    )}

                    <div className="flex gap-4">
                      <button
                        onClick={() => setView('select')}
                        className="flex-1 py-4 bg-white/5 hover:bg-white/10 text-white font-bold rounded-2xl transition-all"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleUnlock}
                        disabled={saving || !password}
                        className="flex-[2] py-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-2xl font-bold transition-all shadow-xl shadow-indigo-600/20 flex items-center justify-center gap-2"
                      >
                        {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Zap className="w-5 h-5" />}
                        Unlock Provider
                      </button>
                    </div>

                    <button
                      onClick={() => setView('connect')}
                      className="w-full text-xs font-bold text-slate-500 hover:text-indigo-400 transition-colors"
                    >
                      Forgotten password? Re-connect API key
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-6"
                >
                  <button 
                    onClick={() => {
                      setSelectedProvider(null);
                      setView('select');
                    }}
                    className="text-xs font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-2 mb-4"
                  >
                    <ArrowRight className="w-3 h-3 rotate-180" /> Back to selection
                  </button>

                  <div className="p-8 rounded-[2rem] bg-white/5 border border-white/10">
                    <div className="flex items-center gap-4 mb-8">
                      <div className={cn("p-4 rounded-2xl bg-white/5", models.find(m => m.id === selectedProvider)?.color)}>
                        {React.createElement(models.find(m => m.id === selectedProvider)?.icon || Sparkles, { className: "w-8 h-8" })}
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-white">Connect {models.find(m => m.id === selectedProvider)?.name}</h3>
                        <p className="text-sm text-slate-500">Enter your API key to authenticate.</p>
                      </div>
                    </div>

                    <div className="space-y-6">
                      {selectedProvider === 'gemini' && (
                        <button
                          onClick={() => handleConnect('platform')}
                          disabled={saving}
                          className="w-full py-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl font-bold text-white transition-all active:scale-95 flex items-center justify-center gap-3 mb-2"
                        >
                          <Globe className="w-5 h-5 text-indigo-400" />
                          {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Use Google Account (Default)'}
                        </button>
                      )}
                      
                      {selectedProvider === 'gemini' && (
                        <div className="relative flex items-center gap-4 my-8">
                          <div className="flex-1 h-px bg-white/10" />
                          <span className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">OR USE API KEY</span>
                          <div className="flex-1 h-px bg-white/10" />
                        </div>
                      )}

                      <div className="space-y-4">
                        <div className="relative">
                          <Key className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                          <input
                            type="password"
                            value={apiKey}
                            onChange={(e) => setApiKey(e.target.value)}
                            placeholder={`Enter ${models.find(m => m.id === selectedProvider)?.name} API Key`}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-indigo-500/50 transition-colors"
                          />
                        </div>
                        
                        <div className="flex justify-end">
                          <a 
                            href={
                              selectedProvider === 'openai' ? "https://platform.openai.com/api-keys" : 
                              selectedProvider === 'anthropic' ? "https://console.anthropic.com/settings/keys" :
                              selectedProvider === 'sonar' ? "https://www.perplexity.ai/settings/api" :
                              "https://aistudio.google.com/app/apikey"
                            } 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
                          >
                            <Globe className="w-3 h-3" /> Get {models.find(m => m.id === selectedProvider)?.name} API Key
                          </a>
                        </div>

                        {/* Password Protection Toggle */}
                        <div className="p-6 rounded-2xl bg-indigo-500/5 border border-indigo-500/10 space-y-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-indigo-500/10 rounded-lg">
                                <Lock className="w-4 h-4 text-indigo-400" />
                              </div>
                              <div>
                                <p className="text-sm font-bold text-white">Password Protection</p>
                                <p className="text-[10px] text-slate-500">Encrypt your key with a custom password.</p>
                              </div>
                            </div>
                            <button
                              onClick={() => setIsPasswordProtected(!isPasswordProtected)}
                              className={cn(
                                "w-10 h-5 rounded-full transition-colors relative",
                                isPasswordProtected ? "bg-indigo-500" : "bg-white/10"
                              )}
                            >
                              <div className={cn(
                                "absolute top-1 w-3 h-3 bg-white rounded-full transition-all",
                                isPasswordProtected ? "left-6" : "left-1"
                              )} />
                            </button>
                          </div>

                          {isPasswordProtected && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              className="overflow-hidden space-y-3 pt-2"
                            >
                              <div className="relative">
                                <Shield className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                                <input
                                  type="password"
                                  value={password}
                                  onChange={(e) => setPassword(e.target.value)}
                                  placeholder="Enter encryption password"
                                  className="w-full bg-black/20 border border-white/10 rounded-xl py-3 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-indigo-500/50 transition-colors"
                                />
                              </div>
                              <div className="p-4 rounded-xl bg-amber-400/5 border border-amber-400/20 space-y-2 mt-2">
                                <p className="text-[10px] text-amber-400/80 leading-relaxed italic">
                                  * This password is required to decrypt your key for analysis. We don't store it.
                                </p>
                                <p className="text-[10px] text-rose-400/80 leading-relaxed font-bold">
                                  ⚠️ CAUTION: This password cannot be recovered. If you forget it, you will have to clear your API key and reconnect it.
                                </p>
                              </div>
                            </motion.div>
                          )}
                        </div>
                      </div>
                      
                      {error && (
                        <div className="flex items-center gap-2 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
                          <AlertCircle className="w-4 h-4" />
                          {error}
                        </div>
                      )}

                      <button
                        onClick={() => handleConnect('manual')}
                        disabled={saving || !apiKey || (isPasswordProtected && !password)}
                        className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-2xl font-bold transition-all active:scale-95 flex items-center justify-center gap-2 shadow-xl shadow-indigo-600/20"
                      >
                        {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Connect & Continue'}
                      </button>
                    </div>
                  </div>

                  <div className="p-6 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 flex items-start gap-4">
                    <Shield className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-emerald-200/70 leading-relaxed">
                      Your API key is encrypted using AES-256-GCM and stored securely. It is only decrypted in memory during analysis and never exposed.
                    </p>
                  </div>
                </motion.div>
              )}
            </div>

            <div className="p-10 bg-white/5 border-t border-white/5 flex items-center justify-between">
              <p className="text-[10px] text-slate-600 uppercase tracking-[0.2em] font-bold">
                VibeDecode.co.in • Hybrid AI Architecture
              </p>
              <button onClick={onClose} className="text-sm font-bold text-slate-400 hover:text-white transition-colors">
                Cancel
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
