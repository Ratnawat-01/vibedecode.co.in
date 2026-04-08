import React from 'react';
import { motion } from 'motion/react';
import { Sparkles, Zap, Cpu, Globe, Check, Lock, ArrowRight, Key, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { AIModel } from './ModelSelector';
import { toast } from 'sonner';

interface ModelSelectionDashboardProps {
  selectedModel: AIModel;
  onModelSelect: (model: AIModel) => void;
  connectedProviders: {provider: string, auth_type: string, is_password_protected: boolean}[];
  onJoinWaitlist: () => void;
  onConnectKey: (model: AIModel) => void;
  onBack: () => void;
}

export const ModelSelectionDashboard: React.FC<ModelSelectionDashboardProps> = ({
  selectedModel,
  onModelSelect,
  connectedProviders,
  onJoinWaitlist,
  onConnectKey,
  onBack
}) => {
  const [loadingModel, setLoadingModel] = React.useState<string | null>(null);

  const models = [
    {
      id: 'gpt-4o',
      name: 'GPT-4o',
      provider: 'gpt',
      icon: Zap,
      color: 'text-emerald-400',
      bg: 'bg-emerald-400/5',
      border: 'border-emerald-400/20',
      desc: 'Balanced performance for reasoning and speed.',
      features: ['High accuracy', 'Fast processing', 'Reliable logic'],
      tag: 'Most Popular'
    },
    {
      id: 'claude-3-5-sonnet',
      name: 'Claude 3.5 Sonnet',
      provider: 'claude',
      icon: Cpu,
      color: 'text-rose-400',
      bg: 'bg-rose-400/5',
      border: 'border-rose-400/20',
      desc: 'Exceptional coding logic and structured breakdowns.',
      features: ['Coding specialist', 'Logical consistency', 'Structured output']
    },
    {
      id: 'claude-4.6-sonnet',
      name: 'Claude 4.6 Sonnet',
      provider: 'claude',
      icon: Cpu,
      color: 'text-rose-500',
      bg: 'bg-rose-500/5',
      border: 'border-rose-500/20',
      desc: 'The latest in coding intelligence and speed.',
      features: ['Latest model', 'Superior coding', 'High context'],
      tag: 'Latest'
    },
    {
      id: 'claude-4.6-opus-max',
      name: 'Claude 4.6 Opus Max',
      provider: 'claude',
      icon: Cpu,
      color: 'text-rose-600',
      bg: 'bg-rose-600/5',
      border: 'border-rose-600/20',
      desc: 'Maximum power for the most demanding projects.',
      features: ['Max reasoning', 'Deepest analysis', 'Large projects'],
      tag: 'Max Power'
    },
    {
      id: 'gemini-3-flash-preview',
      name: 'Gemini 3 Flash',
      provider: 'gemini',
      icon: Sparkles,
      color: 'text-indigo-400',
      bg: 'bg-indigo-500/5',
      border: 'border-indigo-500/20',
      desc: 'Fast and highly capable model for project analysis.',
      features: ['Fast reasoning', 'Multi-file analysis', 'Google ecosystem'],
      tag: 'Latest'
    },
    {
      id: 'gemini-3.1-pro-preview',
      name: 'Gemini 3.1 Pro',
      provider: 'gemini',
      icon: Cpu,
      color: 'text-indigo-500',
      bg: 'bg-indigo-600/5',
      border: 'border-indigo-600/20',
      desc: 'Deep reasoning for complex architecture and logic.',
      features: ['Deep analysis', 'Complex logic mapping', 'Large context'],
      tag: 'Pro'
    },
    {
      id: 'sonar-large',
      name: 'Sonar Large',
      provider: 'sonar',
      icon: Globe,
      color: 'text-cyan-400',
      bg: 'bg-cyan-400/5',
      border: 'border-cyan-400/20',
      desc: 'Real-time web reasoning and documentation lookup.',
      features: ['Web-connected', 'Up-to-date docs', 'Fast responses']
    },
    {
      id: 'nemotron-3',
      name: 'Nemotron 3',
      provider: 'nemotron',
      icon: Cpu,
      color: 'text-blue-400',
      bg: 'bg-blue-400/5',
      border: 'border-blue-400/20',
      desc: 'NVIDIA\'s latest reasoning model for tech stacks.',
      features: ['NVIDIA optimized', 'Tech-focused', 'Latest reasoning'],
      tag: 'Latest'
    }
  ];

  return (
    <div className="space-y-12 max-w-7xl mx-auto px-4 py-12 relative">
      {/* Back Button */}
      <motion.button
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        onClick={onBack}
        className="absolute -top-4 left-4 flex items-center gap-3 text-on-surface-variant hover:text-primary transition-all group z-20"
      >
        <div className="w-10 h-10 rounded-full bg-surface-container-highest flex items-center justify-center border border-outline-variant/20 group-hover:bg-primary/10 group-hover:border-primary/40 transition-all">
          <span className="material-symbols-outlined text-xl group-hover:-translate-x-1 transition-transform">arrow_back</span>
        </div>
        <div className="flex flex-col items-start">
          <span className="text-[10px] text-on-surface-variant/50 font-bold uppercase tracking-widest space-grotesk">Return</span>
          <span className="font-bold text-sm tracking-wide uppercase plus-jakarta-sans">Back to Home</span>
        </div>
      </motion.button>

      <div className="text-center space-y-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 border border-primary/20 rounded-full text-primary text-xs font-bold space-grotesk uppercase tracking-widest"
        >
          <span className="material-symbols-outlined text-sm">key</span>
          Bring Your Own AI Key
        </motion.div>
        <h1 className="text-4xl md:text-5xl font-bold text-secondary tracking-tight plus-jakarta-sans">
          Select Your AI Engine
        </h1>
        <p className="text-on-surface-variant max-w-2xl mx-auto text-lg manrope">
          VibeDecode uses your AI provider for analysis. Ensure your API key supports the selected model.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {/* Free Mode Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className={cn(
            "relative group p-8 rounded-2xl border transition-all flex flex-col bg-surface-container",
            selectedModel === 'gemini-3-flash-preview' 
              ? "border-primary/50 shadow-lg shadow-primary/10" 
              : "border-outline-variant/20 hover:border-primary/30"
          )}
        >
          {selectedModel === 'gemini-3-flash-preview' && (
            <div className="absolute top-6 right-6">
              <span className="px-3 py-1 bg-primary/20 text-primary text-[10px] font-bold uppercase tracking-widest rounded-full space-grotesk">
                Active
              </span>
            </div>
          )}
          <div className={cn("w-14 h-14 rounded-xl flex items-center justify-center mb-6 bg-primary/10 text-primary")}>
            <span className="material-symbols-outlined text-3xl">auto_awesome</span>
          </div>
          <h3 className="text-2xl font-bold text-secondary mb-3 plus-jakarta-sans">Free AI Mode</h3>
          <p className="text-on-surface-variant text-sm leading-relaxed mb-6 flex-1 manrope">
            Limited free project analysis powered by Gemini 3 Flash. No API key required for basic analysis.
          </p>
          <ul className="space-y-3 mb-8">
            {['Basic explanations', 'Standard flowcharts', 'Gemini 3 Flash'].map((f, i) => (
              <li key={i} className="flex items-center gap-3 text-xs text-on-surface-variant manrope">
                <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                {f}
              </li>
            ))}
          </ul>
          <button
            onClick={async () => {
              if (selectedModel === 'gemini-3-flash-preview') return;
              setLoadingModel('free');
              await onModelSelect('gemini-3-flash-preview');
              toast.success('Free AI Mode selected');
              setLoadingModel(null);
            }}
            disabled={loadingModel === 'free'}
            className={cn(
              "w-full py-4 font-bold rounded-xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 space-grotesk uppercase tracking-widest text-sm",
              selectedModel === 'gemini-3-flash-preview'
                ? "bg-primary text-on-primary cursor-default"
                : "bg-surface-container-highest text-secondary hover:bg-primary hover:text-on-primary border border-outline-variant/20"
            )}
          >
            {loadingModel === 'free' ? <Loader2 className="w-5 h-5 animate-spin" /> : (
              selectedModel === 'gemini-3-flash-preview' ? (
                <>
                  <span className="material-symbols-outlined text-lg">check</span>
                  Selected
                </>
              ) : (
                <>
                  Select Free Mode
                  <span className="material-symbols-outlined text-lg">arrow_forward</span>
                </>
              )
            )}
          </button>
        </motion.div>

        {/* BYOK Model Cards */}
        {models.map((model, idx) => {
          const setting = connectedProviders.find(p => p.provider === model.provider);
          const isConnected = !!setting;
          const isLocked = setting?.is_password_protected;
          const isSelected = selectedModel === model.id;

          return (
            <motion.div
              key={model.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 + idx * 0.05 }}
              whileHover={{ y: -4 }}
              className={cn(
                "relative group p-8 rounded-2xl border transition-all flex flex-col cursor-pointer bg-surface-container",
                isSelected 
                  ? "border-primary/50 shadow-lg shadow-primary/10" 
                  : "border-outline-variant/20 hover:border-primary/30"
              )}
              onClick={async () => {
                if (loadingModel) return;
                setLoadingModel(model.id);
                if (isConnected) {
                  await onModelSelect(model.id as AIModel);
                  toast.success(`${model.name} selected`);
                } else {
                  await onConnectKey(model.id as AIModel);
                  toast.info(`Connecting ${model.name}`);
                }
                setLoadingModel(null);
              }}
            >
              <div className="absolute top-8 right-8 flex flex-col items-end gap-2">
                {model.tag && (
                  <span className="px-2 py-0.5 bg-tertiary/10 text-tertiary text-[9px] font-bold uppercase tracking-widest rounded space-grotesk border border-tertiary/20">
                    {model.tag}
                  </span>
                )}
                {isConnected ? (
                  isLocked ? (
                    <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 text-amber-500 text-[10px] font-bold uppercase tracking-widest rounded-full border border-amber-500/20 space-grotesk">
                      <span className="material-symbols-outlined text-xs">lock</span>
                      Locked
                    </div>
                  ) : (
                    <div className={cn(
                      "flex items-center gap-1.5 px-3 py-1 text-[10px] font-bold uppercase tracking-widest rounded-full border transition-all space-grotesk",
                      isSelected 
                        ? "bg-primary/20 text-primary border-primary/30" 
                        : "bg-primary/10 text-primary border-primary/10"
                    )}>
                      <span className="material-symbols-outlined text-xs">check</span>
                      {isSelected ? "Active" : "Connected"}
                    </div>
                  )
                ) : (
                  <div className="flex items-center gap-1.5 px-3 py-1 bg-on-surface-variant/10 text-on-surface-variant text-[10px] font-bold uppercase tracking-widest rounded-full border border-outline-variant/20 space-grotesk">
                    <span className="material-symbols-outlined text-xs">lock</span>
                    Locked
                  </div>
                )}
              </div>

              <div className={cn(
                "w-14 h-14 rounded-xl flex items-center justify-center mb-8 transition-all duration-300 group-hover:scale-110",
                isSelected ? "bg-primary/20 text-primary" : "bg-surface-container-highest text-on-surface-variant"
              )}>
                <model.icon className="w-7 h-7" />
              </div>

              <h3 className="text-2xl font-bold text-secondary mb-3 plus-jakarta-sans tracking-tight">{model.name}</h3>
              <p className="text-on-surface-variant text-sm leading-relaxed mb-8 flex-1 manrope">
                {model.desc}
              </p>

              <ul className="space-y-3 mb-10">
                {model.features.map((f, i) => (
                  <li key={i} className="flex items-center gap-3 text-xs text-on-surface-variant manrope">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary/40" />
                    {f}
                  </li>
                ))}
              </ul>

              <button
                disabled={loadingModel === model.id}
                className={cn(
                  "w-full py-4 font-bold rounded-xl transition-all active:scale-[0.98] flex items-center justify-center gap-3 text-xs tracking-widest uppercase space-grotesk",
                  isConnected 
                    ? (isSelected 
                        ? "bg-primary text-on-primary shadow-lg shadow-primary/20" 
                        : "bg-surface-container-highest text-secondary hover:bg-primary hover:text-on-primary border border-outline-variant/20")
                    : "bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-on-primary"
                )}
              >
                {loadingModel === model.id ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                  isConnected ? "Selected" : "Connect API Key"
                )}
              </button>
            </motion.div>
          );
        })}
      </div>

      <div className="flex flex-col items-center gap-4 py-8 border-t border-outline-variant/10">
        <p className="text-on-surface-variant/50 text-sm flex items-center gap-2 manrope">
          <span className="material-symbols-outlined text-sm">shield</span>
          VibeDecode does not use its own AI compute. All processing is done using your connected AI provider.
        </p>
      </div>
    </div>
  );
};
