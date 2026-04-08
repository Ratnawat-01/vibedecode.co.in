import React from 'react';
import { Shield, ShieldAlert, ShieldCheck, Lock } from 'lucide-react';
import { cn } from '../../lib/utils';
import { motion } from 'motion/react';

interface SecurityPostureCardProps {
  status: 'Secure' | 'Moderate' | 'Risky';
  score: number;
}

export const SecurityPostureCard: React.FC<SecurityPostureCardProps> = ({ status, score }) => {
  const getStatusColor = () => {
    switch (status) {
      case 'Secure': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
      case 'Moderate': return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
      case 'Risky': return 'text-red-400 bg-red-500/10 border-red-500/20';
      default: return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'Secure': return <ShieldCheck className="w-8 h-8" />;
      case 'Moderate': return <Shield className="w-8 h-8" />;
      case 'Risky': return <ShieldAlert className="w-8 h-8" />;
      default: return <Lock className="w-8 h-8" />;
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-panel p-6 flex items-center justify-between gap-6"
    >
      <div className="flex items-center gap-4">
        <div className={cn("p-4 rounded-2xl border", getStatusColor())}>
          {getStatusIcon()}
        </div>
        <div>
          <h3 className="text-sm font-medium text-slate-400 uppercase tracking-wider">Security Posture</h3>
          <div className="flex items-baseline gap-2">
            <span className={cn("text-2xl font-bold", getStatusColor().split(' ')[0])}>{status}</span>
            <span className="text-slate-500 text-sm">Overall Status</span>
          </div>
        </div>
      </div>

      <div className="text-right">
        <div className="text-4xl font-black text-white mb-1">
          {score}<span className="text-lg text-slate-500 font-normal">/100</span>
        </div>
        <div className="w-32 h-1.5 bg-white/5 rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${score}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
            className={cn(
              "h-full rounded-full",
              score > 80 ? "bg-emerald-500" : score > 50 ? "bg-amber-500" : "bg-red-500"
            )}
          />
        </div>
      </div>
    </motion.div>
  );
};
