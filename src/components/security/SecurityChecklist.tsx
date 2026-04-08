import React from 'react';
import { CheckCircle2, XCircle, AlertCircle, ShieldCheck, Key, Lock, Terminal, Database, Globe } from 'lucide-react';
import { cn } from '../../lib/utils';
import { SecurityChecklistItem } from '../../types';
import { motion } from 'motion/react';

interface SecurityChecklistProps {
  checklist: SecurityChecklistItem[];
}

export const SecurityChecklist: React.FC<SecurityChecklistProps> = ({ checklist }) => {
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'api': return <Key className="w-4 h-4" />;
      case 'auth': return <Lock className="w-4 h-4" />;
      case 'input': return <Terminal className="w-4 h-4" />;
      case 'rate-limit': return <Globe className="w-4 h-4" />;
      case 'data': return <Database className="w-4 h-4" />;
      default: return <ShieldCheck className="w-4 h-4" />;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pass': return <CheckCircle2 className="w-5 h-5 text-emerald-400" />;
      case 'fail': return <XCircle className="w-5 h-5 text-red-400" />;
      case 'warning': return <AlertCircle className="w-5 h-5 text-amber-400" />;
      default: return <AlertCircle className="w-5 h-5 text-slate-400" />;
    }
  };

  const getStatusBg = (status: string) => {
    switch (status) {
      case 'pass': return 'bg-emerald-500/10 border-emerald-500/20';
      case 'fail': return 'bg-red-500/10 border-red-500/20';
      case 'warning': return 'bg-amber-500/10 border-amber-500/20';
      default: return 'bg-slate-500/10 border-slate-500/20';
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-white flex items-center gap-2 mb-4">
        <ShieldCheck className="w-5 h-5 text-indigo-400" />
        Interactive Security Checklist
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {checklist.map((item, idx) => (
          <motion.div 
            key={idx}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            className={cn(
              "p-4 rounded-2xl border flex items-center justify-between group hover:scale-[1.02] transition-all duration-300",
              getStatusBg(item.status)
            )}
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/5 rounded-xl text-slate-400 group-hover:text-white transition-colors">
                {getCategoryIcon(item.category)}
              </div>
              <div>
                <p className="text-sm font-bold text-white leading-tight">{item.task}</p>
                <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500">{item.category}</span>
              </div>
            </div>
            {getStatusIcon(item.status)}
          </motion.div>
        ))}
      </div>
    </div>
  );
};
