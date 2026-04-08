import React from 'react';
import { Rocket, ShieldCheck, AlertTriangle, ShieldAlert, Zap } from 'lucide-react';
import { cn } from '../../lib/utils';
import { motion } from 'motion/react';

interface DeploymentSafetyMeterProps {
  readiness: number;
}

export const DeploymentSafetyMeter: React.FC<DeploymentSafetyMeterProps> = ({ readiness }) => {
  const getStatusColor = () => {
    if (readiness > 80) return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
    if (readiness > 50) return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
    return 'text-red-400 bg-red-500/10 border-red-500/20';
  };

  const getStatusIcon = () => {
    if (readiness > 80) return <Rocket className="w-6 h-6" />;
    if (readiness > 50) return <ShieldCheck className="w-6 h-6" />;
    return <ShieldAlert className="w-6 h-6" />;
  };

  const getStatusText = () => {
    if (readiness > 80) return 'Production Ready';
    if (readiness > 50) return 'Needs Hardening';
    return 'High Risk Deployment';
  };

  return (
    <div className="glass-panel p-6 flex flex-col items-center text-center relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
        <Rocket className="w-24 h-24 text-white" />
      </div>

      <div className={cn("p-4 rounded-2xl border mb-4", getStatusColor())}>
        {getStatusIcon()}
      </div>

      <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-1">Deployment Safety</h3>
      <div className={cn("text-xl font-black mb-4", getStatusColor().split(' ')[0])}>
        {getStatusText()}
      </div>

      <div className="w-full space-y-2">
        <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-slate-500">
          <span>Safety Meter</span>
          <span>{readiness}%</span>
        </div>
        <div className="w-full h-3 bg-white/5 rounded-full overflow-hidden border border-white/5">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${readiness}%` }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            className={cn(
              "h-full rounded-full relative",
              readiness > 80 ? "bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]" : 
              readiness > 50 ? "bg-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.5)]" : 
              "bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)]"
            )}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
          </motion.div>
        </div>
      </div>

      <p className="mt-4 text-xs text-slate-500 leading-relaxed italic">
        {readiness > 80 
          ? "Your application follows security best practices and is ready for production deployment."
          : readiness > 50 
          ? "Moderate risks identified. We recommend addressing the high-priority fixes before going live."
          : "Critical vulnerabilities detected. Deploying in this state could lead to immediate system compromise."}
      </p>
    </div>
  );
};
