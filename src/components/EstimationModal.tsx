import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Calculator, Zap, FileText, Code2, AlertCircle, Play, ArrowRight, Key, Users, Loader2, LogOut } from 'lucide-react';
import { ProjectFile } from '../types';
import { AIModel } from './ModelSelector';
import { toast } from 'sonner';
import { useAuth } from '../lib/AuthContext';
import { WaitlistModal } from './WaitlistModal';
import { cn } from '../lib/utils';

interface EstimationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  files: ProjectFile[];
  selectedModel: AIModel;
  onShowModelDashboard?: () => void;
  providerSettings?: any[];
  onLogout?: () => void;
}

export const EstimationModal: React.FC<EstimationModalProps> = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  files,
  selectedModel,
  onShowModelDashboard,
  providerSettings = [],
  onLogout
}) => {
  const { hasAccess, validateCode, dbUser } = useAuth();
  const [isWaitlistOpen, setIsWaitlistOpen] = useState(false);
  const [showCodeInput, setShowCodeInput] = useState(false);
  const [accessCode, setAccessCode] = useState('');
  const [isValidating, setIsValidating] = useState(false);

  const isModelFree = selectedModel?.startsWith('gemini') && !providerSettings.some(p => p.provider === 'gemini');
  const isLimitReached = dbUser?.access_type === 'single' && dbUser?.analyses_today >= 1 && isModelFree;

  // Lightweight estimation logic
  const totalChars = files.reduce((acc, file) => acc + file.content.length, 0);
  const totalLines = files.reduce((acc, file) => acc + file.content.split('\n').length, 0);
  const estimatedTokens = Math.ceil(totalChars / 4) + 5000; // +5k for prompt/output overhead
  
  const getModelCost = (model: AIModel) => {
    if (model.startsWith('gpt')) return 5.00; // $5 per 1M tokens
    if (model.startsWith('claude')) return 3.00; // $3 per 1M tokens
    if (model.startsWith('gemini')) return 3.50; // $3.50 per 1M tokens
    if (model.startsWith('sonar')) return 5.00; // $5 per 1M tokens
    return 3.00;
  };

  const costPerMillion = getModelCost(selectedModel);
  const estimatedCost = (estimatedTokens / 1000000) * costPerMillion;
  
  const complexity = totalLines > 5000 ? 'High' : totalLines > 1000 ? 'Medium' : 'Low';

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-md"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-lg bg-[#0f172a] border border-white/10 rounded-[2.5rem] shadow-2xl overflow-hidden"
          >
            <div className="p-10">
              <button 
                onClick={onClose}
                className="absolute top-6 right-6 p-2 text-slate-400 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="flex items-center gap-4 mb-8">
                <div className="w-12 h-12 bg-indigo-500/20 rounded-2xl flex items-center justify-center">
                  <Calculator className="w-6 h-6 text-indigo-400" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-white">Estimated AI Usage</h2>
                  <p className="text-slate-400 text-sm">Review the estimated cost before proceeding</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 mb-8">
                <div className="bg-white/5 border border-white/5 rounded-3xl p-5 flex flex-col items-center text-center">
                  <FileText className="w-5 h-5 text-indigo-400 mb-2" />
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Files</span>
                  <span className="text-xl font-bold text-white">{files.length}</span>
                </div>
                <div className="bg-white/5 border border-white/5 rounded-3xl p-5 flex flex-col items-center text-center">
                  <Code2 className="w-5 h-5 text-emerald-400 mb-2" />
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Lines</span>
                  <span className="text-xl font-bold text-white">{totalLines.toLocaleString()}</span>
                </div>
                <div className="bg-white/5 border border-white/5 rounded-3xl p-5 flex flex-col items-center text-center">
                  <Zap className="w-5 h-5 text-amber-400 mb-2" />
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Complexity</span>
                  <span className="text-xl font-bold text-white">{complexity}</span>
                </div>
              </div>

              <div className="bg-indigo-500/5 border border-indigo-500/20 rounded-[2rem] p-8 mb-8">
                <div className="flex items-center justify-between mb-6">
                  <span className="text-slate-400 font-medium">Model</span>
                  <span className="text-indigo-400 font-bold uppercase tracking-wider">{selectedModel.split('-')[0]}</span>
                </div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-slate-400 font-medium">Estimated Tokens</span>
                  <span className="text-white font-bold">{estimatedTokens.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between pt-4 border-t border-white/10">
                  <span className="text-white font-bold">Approx. Cost</span>
                  <span className="text-2xl font-bold text-emerald-400">${estimatedCost.toFixed(2)}</span>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 bg-amber-400/5 border border-amber-400/10 rounded-2xl mb-8">
                <AlertCircle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-400/80 leading-relaxed">
                  This analysis will use your connected AI model and consume credits from your API quota. 
                  Cost is an estimate based on project size and complexity.
                </p>
              </div>

              <div className="flex gap-4">
                {!hasAccess ? (
                  <div className="w-full space-y-4">
                    <AnimatePresence mode="wait">
                      {showCodeInput ? (
                        <motion.div
                          key="code-input"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="space-y-4"
                        >
                          <div className="relative">
                            <input
                              type="password"
                              value={accessCode}
                              onChange={(e) => setAccessCode(e.target.value)}
                              placeholder="Enter Access Code"
                              className="w-full px-6 py-4 bg-white/5 border border-white/10 rounded-2xl text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all font-mono"
                            />
                            <Key className="absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                          </div>
                          <div className="flex gap-3">
                            <button
                              onClick={() => setShowCodeInput(false)}
                              className="flex-1 py-4 bg-white/5 text-slate-400 hover:text-white font-bold rounded-2xl transition-all"
                            >
                              Back
                            </button>
                            <button
                              disabled={isValidating || !accessCode}
                              onClick={async () => {
                                setIsValidating(true);
                                const success = await validateCode(accessCode);
                                setIsValidating(false);
                                if (success) {
                                  setShowCodeInput(false);
                                } else {
                                  setAccessCode(''); // Clear on failure as a subtle reset
                                }
                              }}
                              className="flex-[2] py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-black rounded-2xl transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                              {isValidating ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Validate Code'}
                            </button>
                          </div>
                        </motion.div>
                      ) : (
                        <motion.div
                          key="access-options"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="flex gap-4"
                        >
                          <button
                            onClick={() => setIsWaitlistOpen(true)}
                            className="flex-1 flex items-center justify-center gap-2 py-4 bg-white/5 border border-white/10 text-white font-bold rounded-2xl hover:bg-white/10 transition-all"
                          >
                            <Users className="w-4 h-4" />
                            Join Waitlist
                          </button>
                          <button
                            onClick={() => setShowCodeInput(true)}
                            className="flex-1 flex items-center justify-center gap-2 py-4 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-500/20"
                          >
                            <Key className="w-4 h-4" />
                            Have a Code
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ) : (
                  <>
                    <button
                      onClick={onClose}
                      className="flex-1 py-4 text-slate-400 hover:text-white font-bold transition-colors"
                    >
                      Cancel
                    </button>
                    {isLimitReached ? (
                      <div className="flex-[2] flex flex-col items-center justify-center gap-3 p-6 bg-rose-500/10 border border-rose-500/20 rounded-3xl">
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-xs font-black text-rose-400 uppercase tracking-widest">Free Limit Exceeded</span>
                          <span className="text-[10px] text-rose-400/70 font-medium text-center leading-tight">
                            You've reached the free limit for this access code.
                          </span>
                        </div>
                        <div className="flex flex-col gap-2 w-full">
                          <button
                            onClick={() => {
                              onClose();
                              onShowModelDashboard?.();
                            }}
                            className="w-full py-3 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 border border-white/10"
                          >
                            <Zap className="w-4 h-4 text-amber-400" />
                            Use Different Model
                          </button>
                          <button
                            onClick={() => {
                              onClose();
                              onLogout?.();
                            }}
                            className="w-full py-3 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 border border-white/10"
                          >
                            <LogOut className="w-4 h-4" />
                            Back to Home
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          onConfirm();
                          // toast.loading('Starting project analysis...'); // Removed to avoid double toast
                        }}
                        className="flex-[2] flex items-center justify-center gap-2 py-4 bg-indigo-500 hover:bg-indigo-600 text-white font-bold rounded-2xl transition-all active:scale-[0.98] shadow-lg shadow-indigo-500/20"
                      >
                        Proceed with Analysis
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </motion.div>

          <WaitlistModal 
            isOpen={isWaitlistOpen}
            onClose={() => setIsWaitlistOpen(false)}
          />
        </div>
      )}
    </AnimatePresence>
  );
};
