import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Zap, Copy, Check, RefreshCw, ShieldCheck, ArrowLeft, Lock } from 'lucide-react';
import { toast } from 'sonner';

interface AdminPanelProps {
  onBack: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({ onBack }) => {
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [adminPassword, setAdminPassword] = useState('');

  const generateCode = async () => {
    if (!adminPassword) {
      toast.error('Admin password is required');
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch('/api/admin/generate-code', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-admin-password': adminPassword
        },
        body: JSON.stringify({
          type: 'single',
          limit: 1,
          expiryHours: 72
        })
      });

      const data = await response.json();
      if (data.success) {
        setGeneratedCode(data.code);
        toast.success('New access code generated!');
      } else {
        toast.error(data.error || 'Failed to generate code');
      }
    } catch (error) {
      console.error('Generation error:', error);
      toast.error('Server error while generating code');
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = () => {
    if (generatedCode) {
      navigator.clipboard.writeText(generatedCode);
      setCopied(true);
      toast.success('Code copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-12">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors mb-8 group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
        Back to App
      </button>

      <div className="glass-panel p-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10">
          <ShieldCheck className="w-32 h-32 text-indigo-500" />
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Zap className="w-7 h-7 text-white fill-white" />
            </div>
            <div>
              <h1 className="text-3xl font-black text-white tracking-tight">Admin Control Panel</h1>
              <p className="text-slate-400 font-medium">Generate one-time access codes for waitlist users</p>
            </div>
          </div>

          <div className="space-y-8">
            <div className="p-8 bg-white/5 border border-white/10 rounded-[2rem]">
              <h3 className="text-sm font-black text-slate-500 uppercase tracking-widest mb-6">Admin Authentication</h3>
              
              <div className="mb-8">
                <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-3">Admin Password</label>
                <div className="relative">
                  <input
                    type="password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Enter admin password to unlock generation"
                    className="w-full bg-black/40 border border-white/10 rounded-2xl px-6 py-4 text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/50 transition-all font-mono"
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2">
                    <Lock className="w-5 h-5 text-slate-600" />
                  </div>
                </div>
              </div>

              <h3 className="text-sm font-black text-slate-500 uppercase tracking-widest mb-6">Generate New Code</h3>
              
              <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between p-6 bg-black/40 rounded-2xl border border-white/5">
                  <div className="flex flex-col">
                    <span className="text-xs font-black text-indigo-400 uppercase tracking-widest mb-1">Code Type</span>
                    <span className="text-lg font-bold text-white">Single-Use Access</span>
                  </div>
                  <div className="flex flex-col text-right">
                    <span className="text-xs font-black text-slate-500 uppercase tracking-widest mb-1">Validity</span>
                    <span className="text-lg font-bold text-white">72 Hours</span>
                  </div>
                </div>

                <button
                  onClick={generateCode}
                  disabled={isGenerating}
                  className="w-full py-5 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-2xl transition-all flex items-center justify-center gap-3 shadow-lg shadow-indigo-500/20 disabled:opacity-50"
                >
                  {isGenerating ? (
                    <RefreshCw className="w-6 h-6 animate-spin" />
                  ) : (
                    <>
                      <Zap className="w-6 h-6" />
                      GENERATE ACCESS CODE
                    </>
                  )}
                </button>
              </div>
            </div>

            {generatedCode && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-8 bg-emerald-500/10 border border-emerald-500/20 rounded-[2rem]"
              >
                <h3 className="text-sm font-black text-emerald-500 uppercase tracking-widest mb-6">Generated Code</h3>
                
                <div className="flex items-center gap-4">
                  <div className="flex-1 p-6 bg-black/40 rounded-2xl border border-emerald-500/20 font-mono text-2xl font-black text-white tracking-wider text-center">
                    {generatedCode}
                  </div>
                  <button
                    onClick={copyToClipboard}
                    className="p-6 bg-emerald-500 text-black rounded-2xl hover:bg-emerald-400 transition-all active:scale-95"
                    title="Copy to Clipboard"
                  >
                    {copied ? <Check className="w-8 h-8" /> : <Copy className="w-8 h-8" />}
                  </button>
                </div>
                
                <p className="mt-6 text-sm text-emerald-500/70 font-medium text-center">
                  Copy this code and reply to the user's email. It will expire after one successful use.
                </p>
              </motion.div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="glass-panel p-8">
          <h4 className="text-white font-bold mb-2">How it works</h4>
          <p className="text-sm text-slate-400 leading-relaxed">
            When you generate a code, it's hashed and stored in the database. The user enters the plain text code, which is then hashed and compared. Once used, the usage count is incremented, making it invalid for future attempts.
          </p>
        </div>
        <div className="glass-panel p-8">
          <h4 className="text-white font-bold mb-2">Security Note</h4>
          <p className="text-sm text-slate-400 leading-relaxed">
            These codes are cryptographically random. The "VBDX" prefix helps users identify the code in their inbox. Always ensure you're sending the code to the verified email address from the waitlist.
          </p>
        </div>
      </div>
    </div>
  );
};
