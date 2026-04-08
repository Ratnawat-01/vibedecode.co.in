import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, Shield, Loader2, AlertCircle, X, Trash2 } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { cn } from '../lib/utils';
import { toast } from 'sonner';

interface PasswordLockModalProps {
  isOpen: boolean;
  onUnlock: (password: string) => void;
  onClear: () => void;
}

export const PasswordLockModal: React.FC<PasswordLockModalProps> = ({ 
  isOpen, 
  onUnlock, 
  onClear 
}) => {
  const { user, token } = useAuth();
  const [password, setPassword] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showConfirmClear, setShowConfirmClear] = useState(false);

  const handleUnlock = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!password) return;

    setUnlocking(true);
    setError(null);
    const toastId = toast.loading('Verifying password...');

    try {
      const response = await fetch('/api/user/credentials/verify', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ password })
      });

      if (response.ok) {
        toast.success('Password verified!', { id: toastId });
        onUnlock(password);
      } else {
        const data = await response.json();
        const errorMsg = data.error || 'Incorrect password. Please try again.';
        setError(errorMsg);
        toast.error(errorMsg, { id: toastId });
      }
    } catch (err) {
      console.error('Unlock error:', err);
      const errorMsg = 'An unexpected error occurred. Please try again.';
      setError(errorMsg);
      toast.error(errorMsg, { id: toastId });
    } finally {
      setUnlocking(false);
    }
  };

  const handleClear = async () => {
    setUnlocking(true);
    const toastId = toast.loading('Clearing credentials...');
    try {
      await fetch('/api/user/credentials/clear', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      toast.success('Credentials cleared successfully!', { id: toastId });
      onClear();
    } catch (err) {
      console.error('Clear error:', err);
      const errorMsg = 'Failed to clear credentials.';
      setError(errorMsg);
      toast.error(errorMsg, { id: toastId });
    } finally {
      setUnlocking(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-[#020617]/95 backdrop-blur-xl"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="w-full max-w-md bg-[#0f172a] border border-white/10 rounded-[2.5rem] shadow-2xl overflow-hidden relative z-10 p-10"
          >
            {!showConfirmClear ? (
              <div className="space-y-8">
                <div className="text-center space-y-4">
                  <div className="w-20 h-20 bg-indigo-500/10 rounded-3xl flex items-center justify-center mx-auto border border-indigo-500/20">
                    <Lock className="w-10 h-10 text-indigo-400" />
                  </div>
                  <h2 className="text-3xl font-bold text-white">🔐 Enter Password</h2>
                  <p className="text-sm text-slate-400">To unlock your API key</p>
                </div>

                <form onSubmit={handleUnlock} className="space-y-6">
                  <div className="relative">
                    <Shield className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white focus:outline-none focus:border-indigo-500/50 transition-colors text-center text-lg tracking-widest"
                      autoFocus
                    />
                  </div>

                  {error && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-center gap-2 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      {error}
                    </motion.div>
                  )}

                  <div className="space-y-4">
                    <button
                      type="submit"
                      disabled={unlocking || !password}
                      className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-2xl font-bold transition-all shadow-xl shadow-indigo-600/20 flex items-center justify-center gap-2"
                    >
                      {unlocking ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Unlock'}
                    </button>
                    
                    <button
                      type="button"
                      onClick={() => setShowConfirmClear(true)}
                      className="w-full py-4 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white font-bold rounded-2xl transition-all"
                    >
                      Clear API Key and Password
                    </button>
                  </div>
                </form>

                <p className="text-center text-xs text-slate-500 leading-relaxed px-4">
                  If you forgot your password, you can clear your API key and password, then enter your API key again.
                </p>
                
                <div className="pt-4 border-t border-white/5 text-center">
                  <p className="text-[10px] text-indigo-400/50 font-bold uppercase tracking-widest">
                    Your API keys are encrypted and protected by your password.
                    Only you can unlock and use them.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                <div className="text-center space-y-4">
                  <div className="w-20 h-20 bg-rose-500/10 rounded-3xl flex items-center justify-center mx-auto border border-rose-500/20">
                    <Trash2 className="w-10 h-10 text-rose-400" />
                  </div>
                  <h2 className="text-2xl font-bold text-white">Are you sure?</h2>
                  <p className="text-sm text-slate-400">
                    This will delete all your stored API keys and reset your password protection.
                  </p>
                </div>

                <div className="space-y-4">
                  <button
                    onClick={handleClear}
                    disabled={unlocking}
                    className="w-full py-4 bg-rose-600 hover:bg-rose-500 text-white rounded-2xl font-bold transition-all shadow-xl shadow-rose-600/20 flex items-center justify-center gap-2"
                  >
                    {unlocking ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Yes, Clear Everything'}
                  </button>
                  
                  <button
                    onClick={() => setShowConfirmClear(false)}
                    className="w-full py-4 bg-white/5 hover:bg-white/10 text-white font-bold rounded-2xl transition-all"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
