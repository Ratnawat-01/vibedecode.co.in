import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, Sparkles, Zap, Cpu, Check, Globe } from 'lucide-react';
import { cn } from '../lib/utils';
import { toast } from 'sonner';

export type AIModel = 
  | 'gemini-3-flash-preview' 
  | 'gemini-3.1-pro-preview' 
  | 'openrouter/auto'
  | 'gpt-4o' 
  | 'claude-3-5-sonnet'
  | 'claude-4.6-sonnet'
  | 'claude-4.6-opus-max'
  | 'sonar-large'
  | 'nemotron-3';

interface ModelSelectorProps {
  selectedModel: AIModel;
  onModelSelect: (model: AIModel) => void;
  connectedProviders: {provider: string, auth_type: string, is_password_protected: boolean}[];
}

export const ModelSelector: React.FC<ModelSelectorProps> = ({ 
  selectedModel, 
  onModelSelect,
  connectedProviders
}) => {
  const [isOpen, setIsOpen] = React.useState(false);

  const models = [
    { 
      id: 'gemini-3-flash-preview', 
      name: 'Gemini 3 Flash', 
      provider: 'gemini',
      icon: Sparkles, 
      color: 'text-indigo-400',
      desc: 'Fast & highly capable'
    },
    { 
      id: 'gemini-3.1-pro-preview', 
      name: 'Gemini 3.1 Pro', 
      provider: 'gemini',
      icon: Cpu, 
      color: 'text-indigo-500',
      desc: 'Deep reasoning for complex codebases.',
      tag: 'High Reasoning'
    },
    { 
      id: 'gpt-4o', 
      name: 'GPT-4o', 
      provider: 'gpt',
      icon: Zap, 
      color: 'text-emerald-400',
      desc: 'Fast & highly capable'
    },
    { 
      id: 'claude-3-5-sonnet', 
      name: 'Claude 3.5 Sonnet', 
      provider: 'claude',
      icon: Cpu, 
      color: 'text-rose-400',
      desc: 'Exceptional coding & logic'
    },
    { 
      id: 'claude-4.6-sonnet', 
      name: 'Claude 4.6 Sonnet', 
      provider: 'claude',
      icon: Cpu, 
      color: 'text-rose-500',
      desc: 'Latest coding specialist',
      tag: 'Latest'
    },
    { 
      id: 'claude-4.6-opus-max', 
      name: 'Claude 4.6 Opus Max', 
      provider: 'claude',
      icon: Cpu, 
      color: 'text-rose-600',
      desc: 'Maximum reasoning power',
      tag: 'Max Power'
    },
    { 
      id: 'sonar-large', 
      name: 'Sonar Large', 
      provider: 'sonar',
      icon: Globe, 
      color: 'text-cyan-400',
      desc: 'Real-time web reasoning'
    },
    { 
      id: 'nemotron-3', 
      name: 'Nemotron 3', 
      provider: 'nemotron',
      icon: Cpu, 
      color: 'text-blue-400',
      desc: 'Latest NVIDIA reasoning',
      tag: 'Latest'
    }
  ];

  const currentModel = models.find(m => m.id === selectedModel) || models[0];

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-3 px-4 py-2 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/10 transition-all active:scale-95"
      >
        <currentModel.icon className={cn("w-4 h-4", currentModel.color)} />
        <span className="text-sm font-bold text-white">{currentModel.name}</span>
        <ChevronDown className={cn("w-4 h-4 text-slate-500 transition-transform", isOpen && "rotate-180")} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div className="fixed inset-0 z-[150]" onClick={() => setIsOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute right-0 mt-2 w-72 bg-[#0f172a] border border-white/10 rounded-2xl shadow-2xl z-[200] overflow-hidden p-2"
            >
              <div className="px-3 py-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Select AI Model</div>
              <div className="space-y-1">
                {models.map((model) => {
                  const setting = connectedProviders.find(p => p.provider === model.provider);
                  const isConnected = !!setting;
                  const isLocked = setting?.is_password_protected;
                  
                  return (
                    <button
                      key={model.id}
                      onClick={() => {
                        onModelSelect(model.id as AIModel);
                        setIsOpen(false);
                        toast.success(`${model.name} selected`);
                      }}
                      className={cn(
                        "w-full flex items-start gap-3 p-3 rounded-xl transition-all text-left group",
                        selectedModel === model.id ? "bg-indigo-500/10 border border-indigo-500/20" : "hover:bg-white/5 border border-transparent"
                      )}
                    >
                      <div className={cn("p-2 rounded-lg bg-white/5", model.color)}>
                        <model.icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-white">{model.name}</span>
                          {selectedModel === model.id && <Check className="w-4 h-4 text-indigo-400" />}
                        </div>
                        <p className="text-[10px] text-slate-400 mt-0.5">{model.desc}</p>
                        <div className="flex items-center gap-2 mt-1">
                          {isConnected ? (
                            isLocked ? (
                              <span className="text-[8px] font-bold text-amber-400 uppercase tracking-widest bg-amber-400/10 px-1.5 py-0.5 rounded-full">Locked</span>
                            ) : (
                              <span className="text-[8px] font-bold text-emerald-400 uppercase tracking-widest bg-emerald-400/10 px-1.5 py-0.5 rounded-full">Connected</span>
                            )
                          ) : (
                            <span className="text-[8px] font-bold text-rose-400 uppercase tracking-widest bg-rose-400/10 px-1.5 py-0.5 rounded-full">Not Connected</span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
