import React from 'react';
import { Zap, ArrowRight, Code, Terminal, ShieldCheck, AlertTriangle } from 'lucide-react';
import { cn } from '../../lib/utils';
import { motion } from 'motion/react';

interface FixRecommendation {
  title: string;
  priority: 'high' | 'medium' | 'low';
  action: string;
  codeSnippet?: string;
}

interface FixRecommendationsProps {
  recommendations: FixRecommendation[];
}

export const FixRecommendations: React.FC<FixRecommendationsProps> = ({ recommendations }) => {
  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'high': return 'text-red-400 bg-red-500/10 border-red-500/20';
      case 'medium': return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
      case 'low': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      default: return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-4">
        <Zap className="w-6 h-6 text-amber-400" />
        <h3 className="text-xl font-bold text-white">Fix Recommendations</h3>
      </div>

      <div className="space-y-4">
        {recommendations.map((rec, idx) => (
          <motion.div 
            key={idx}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.1 }}
            className="glass-panel p-6 border-white/5 hover:border-white/10 transition-all duration-300 group"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={cn("px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border", getPriorityColor(rec.priority))}>
                  {rec.priority} Priority
                </div>
                <h4 className="text-lg font-bold text-white group-hover:text-indigo-400 transition-colors">{rec.title}</h4>
              </div>
              <ArrowRight className="w-5 h-5 text-slate-500 group-hover:text-white transition-colors" />
            </div>

            <p className="text-sm text-slate-400 leading-relaxed mb-4">
              {rec.action}
            </p>

            {rec.codeSnippet && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                  <Code className="w-3 h-3" />
                  Secure Implementation
                </div>
                <pre className="text-xs font-mono text-emerald-300/80 bg-black/40 p-4 rounded-xl overflow-x-auto border border-white/5">
                  {rec.codeSnippet}
                </pre>
              </div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
};
