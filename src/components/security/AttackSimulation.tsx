import React from 'react';
import { Terminal, ShieldAlert, Zap, ArrowRight, Target, Skull } from 'lucide-react';
import { AttackSimulation as AttackSimulationType } from '../../types';
import { motion } from 'motion/react';

interface AttackSimulationProps {
  simulation: AttackSimulationType;
}

export const AttackSimulation: React.FC<AttackSimulationProps> = ({ simulation }) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-4">
        <Skull className="w-6 h-6 text-red-500" />
        <h3 className="text-xl font-bold text-white">Attack Simulation</h3>
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-panel p-6 border-red-500/20 bg-red-500/5 relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <Target className="w-24 h-24 text-red-500" />
        </div>

        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-3">
            <span className="px-2 py-0.5 bg-red-500/20 text-red-400 text-[10px] font-bold uppercase tracking-widest rounded-full border border-red-500/30">
              Critical Vector
            </span>
            <h4 className="text-lg font-bold text-white">{simulation.title}</h4>
          </div>
          <p className="text-sm text-slate-400 mb-6 leading-relaxed italic">
            "{simulation.description}"
          </p>

          <div className="space-y-4">
            <h5 className="text-[10px] uppercase font-bold tracking-widest text-slate-500 flex items-center gap-2">
              <Terminal className="w-3 h-3" />
              Step-by-Step Exploit Path
            </h5>
            <div className="space-y-3">
              {simulation.steps.map((step, idx) => (
                <div key={idx} className="flex items-start gap-4 group">
                  <div className="flex flex-col items-center gap-1 mt-1">
                    <div className="w-6 h-6 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center text-[10px] font-bold text-red-400 group-hover:bg-red-500 group-hover:text-white transition-all">
                      {idx + 1}
                    </div>
                    {idx < simulation.steps.length - 1 && (
                      <div className="w-0.5 h-8 bg-gradient-to-b from-red-500/30 to-transparent" />
                    )}
                  </div>
                  <div className="flex-1 pt-0.5">
                    <p className="text-sm text-slate-300 group-hover:text-white transition-colors">{step}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 p-4 bg-black/40 rounded-2xl border border-red-500/20">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">Final Exploit</span>
            </div>
            <p className="text-sm font-mono text-red-300/90 leading-relaxed">
              {simulation.exploitPath}
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
