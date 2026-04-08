import React from 'react';
import { AlertCircle, TrendingDown, ShieldAlert, BarChart3, Info, Zap } from 'lucide-react';
import { cn } from '../../lib/utils';
import { motion } from 'motion/react';

interface RiskSummaryProps {
  summary: {
    businessImpact: string;
    technicalRisk: string;
    overallJudgment: string;
  };
}

export const RiskSummary: React.FC<RiskSummaryProps> = ({ summary }) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-4">
        <BarChart3 className="w-6 h-6 text-indigo-400" />
        <h3 className="text-xl font-bold text-white">Risk Summary</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-panel p-6 border-red-500/10 bg-red-500/5"
        >
          <div className="flex items-center gap-3 mb-3">
            <TrendingDown className="w-5 h-5 text-red-500" />
            <h4 className="text-sm font-bold text-white uppercase tracking-widest">Business Impact</h4>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">
            {summary.businessImpact}
          </p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-panel p-6 border-amber-500/10 bg-amber-500/5"
        >
          <div className="flex items-center gap-3 mb-3">
            <ShieldAlert className="w-5 h-5 text-amber-500" />
            <h4 className="text-sm font-bold text-white uppercase tracking-widest">Technical Risk</h4>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">
            {summary.technicalRisk}
          </p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-panel p-6 border-indigo-500/10 bg-indigo-500/5"
        >
          <div className="flex items-center gap-3 mb-3">
            <Info className="w-5 h-5 text-indigo-500" />
            <h4 className="text-sm font-bold text-white uppercase tracking-widest">Overall Judgment</h4>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">
            {summary.overallJudgment}
          </p>
        </motion.div>
      </div>
    </div>
  );
};
