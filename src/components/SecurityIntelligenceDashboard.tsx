import React, { useState } from 'react';
import { 
  Shield, ShieldCheck, ShieldAlert, AlertTriangle, 
  ChevronDown, ChevronUp, Copy, Terminal, Zap, 
  CheckCircle2, AlertCircle, Activity, Lock, 
  Eye, FileCode, ArrowRight, Info, ExternalLink,
  Bug, Target, ListChecks, Lightbulb, Gauge
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../lib/utils';
import { SecurityTips, SecurityVulnerability } from '../types';
import { toast } from 'sonner';
import Markdown from 'react-markdown';

interface SecurityIntelligenceDashboardProps {
  securityTips: SecurityTips;
}

export const SecurityIntelligenceDashboard: React.FC<SecurityIntelligenceDashboardProps> = ({ securityTips }) => {
  return (
    <div className="max-w-6xl space-y-8 pb-24">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row gap-6 items-stretch">
        <SecurityPostureCard status={securityTips.status} score={securityTips.score} />
        <DeploymentSafetyMeter score={securityTips.productionReadiness} />
      </div>

      {/* Risk Summary */}
      {securityTips.riskSummary && (
        <RiskSummaryCard summary={securityTips.riskSummary} />
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Vulnerabilities & Simulations */}
        <div className="lg:col-span-2 space-y-8">
          <VulnerabilityBreakdown vulnerabilities={securityTips.vulnerabilities} />
          {securityTips.attackSimulation && (
            <AttackSimulationCard simulation={securityTips.attackSimulation} />
          )}
          {securityTips.fixRecommendations && (
            <FixRecommendationsCard recommendations={securityTips.fixRecommendations} />
          )}
        </div>

        {/* Right Column: Checklist & Prompt */}
        <div className="space-y-8">
          <SecurityChecklistCard checklist={securityTips.checklist} />
          <MasterSecurityPromptCard prompt={securityTips.masterPrompt} />
        </div>
      </div>
    </div>
  );
};

/* --- Sub-components --- */

const SecurityPostureCard = ({ status, score }: { status: string; score: number }) => {
  const isSecure = status.toLowerCase().includes('secure');
  const isRisky = status.toLowerCase().includes('risky') || status.toLowerCase().includes('critical');

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex-1 p-8 rounded-[2.5rem] border relative overflow-hidden shadow-2xl",
        isSecure ? "bg-emerald-500/5 border-emerald-500/20" : 
        isRisky ? "bg-rose-500/5 border-rose-500/20" : 
        "bg-amber-500/5 border-amber-500/20"
      )}
    >
      <div className="absolute top-0 right-0 p-8 opacity-5">
        <Shield className="w-32 h-32" />
      </div>
      <div className="relative z-10 flex items-center gap-6">
        <div className={cn(
          "w-20 h-20 rounded-3xl flex items-center justify-center shadow-2xl",
          isSecure ? "bg-emerald-600 shadow-emerald-600/30" : 
          isRisky ? "bg-rose-600 shadow-rose-600/30" : 
          "bg-amber-600 shadow-amber-600/30"
        )}>
          {isSecure ? <ShieldCheck className="w-10 h-10 text-white" /> : 
           isRisky ? <ShieldAlert className="w-10 h-10 text-white" /> : 
           <AlertTriangle className="w-10 h-10 text-white" />}
        </div>
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h3 className="text-3xl font-black text-white tracking-tight">Security Posture</h3>
            <span className={cn(
              "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
              isSecure ? "bg-emerald-500 text-white" : 
              isRisky ? "bg-rose-500 text-white" : 
              "bg-amber-500 text-white"
            )}>{status}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-2 w-32 bg-white/10 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${score}%` }}
                className={cn(
                  "h-full rounded-full",
                  isSecure ? "bg-emerald-500" : isRisky ? "bg-rose-500" : "bg-amber-500"
                )}
              />
            </div>
            <span className="text-sm font-bold text-white">{score}/100</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

const DeploymentSafetyMeter = ({ score }: { score: number }) => {
  const isSafe = score >= 80;
  const isWarning = score >= 50 && score < 80;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 }}
      className="w-full md:w-80 p-8 rounded-[2.5rem] border border-white/10 bg-white/5 relative overflow-hidden flex flex-col items-center justify-center text-center"
    >
      <div className="relative w-32 h-32 mb-4">
        <svg className="w-full h-full transform -rotate-90">
          <circle
            cx="64"
            cy="64"
            r="58"
            stroke="currentColor"
            strokeWidth="8"
            fill="transparent"
            className="text-white/5"
          />
          <motion.circle
            cx="64"
            cy="64"
            r="58"
            stroke="currentColor"
            strokeWidth="8"
            fill="transparent"
            strokeDasharray={364.4}
            initial={{ strokeDashoffset: 364.4 }}
            animate={{ strokeDashoffset: 364.4 - (364.4 * score) / 100 }}
            className={cn(
              isSafe ? "text-emerald-500" : isWarning ? "text-amber-500" : "text-rose-500"
            )}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-black text-white">{score}%</span>
          <span className="text-[8px] font-black uppercase tracking-widest text-slate-500">Ready</span>
        </div>
      </div>
      <h4 className="text-sm font-black text-white uppercase tracking-widest mb-1">Production Safety</h4>
      <p className="text-xs text-slate-400 font-medium">
        {isSafe ? "Ready for deployment" : isWarning ? "Review recommended" : "Deployment blocked"}
      </p>
    </motion.div>
  );
};

const RiskSummaryCard = ({ summary }: { summary: SecurityTips['riskSummary'] }) => {
  if (!summary) return null;
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="glass-panel p-8 rounded-[2.5rem] border border-white/10 bg-white/5"
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="space-y-2">
          <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest flex items-center gap-2">
            <Target className="w-3 h-3" />
            Business Impact
          </h4>
          <p className="text-sm text-slate-300 leading-relaxed">{summary.businessImpact}</p>
        </div>
        <div className="space-y-2">
          <h4 className="text-[10px] font-black text-rose-400 uppercase tracking-widest flex items-center gap-2">
            <Bug className="w-3 h-3" />
            Technical Risk
          </h4>
          <p className="text-sm text-slate-300 leading-relaxed">{summary.technicalRisk}</p>
        </div>
        <div className="space-y-2">
          <h4 className="text-[10px] font-black text-emerald-400 uppercase tracking-widest flex items-center gap-2">
            <ShieldCheck className="w-3 h-3" />
            Final Judgment
          </h4>
          <p className="text-sm text-slate-300 leading-relaxed font-bold">{summary.overallJudgment}</p>
        </div>
      </div>
    </motion.div>
  );
};

const VulnerabilityBreakdown = ({ vulnerabilities }: { vulnerabilities: SecurityVulnerability[] }) => {
  const [expandedIdx, setExpandedIdx] = useState<number | null>(0);

  return (
    <div className="glass-panel p-8 rounded-[2.5rem] border border-white/10 bg-white/5">
      <div className="flex items-center justify-between mb-8">
        <h3 className="text-2xl font-black text-white tracking-tight flex items-center gap-3">
          <AlertCircle className="w-7 h-7 text-rose-500" />
          Vulnerability Breakdown
        </h3>
        <span className="px-3 py-1 bg-rose-500/10 text-rose-400 text-[10px] font-black uppercase tracking-widest rounded-full border border-rose-500/20">
          {vulnerabilities.length} Issues Found
        </span>
      </div>

      <div className="space-y-4">
        {vulnerabilities.map((v, i) => (
          <div 
            key={i} 
            className={cn(
              "rounded-3xl border transition-all duration-300 overflow-hidden",
              expandedIdx === i ? "bg-white/10 border-white/20 shadow-xl" : "bg-white/5 border-white/5 hover:bg-white/8"
            )}
          >
            <button 
              onClick={() => setExpandedIdx(expandedIdx === i ? null : i)}
              className="w-full p-6 flex items-center justify-between text-left"
            >
              <div className="flex items-center gap-4">
                <div className={cn(
                  "w-10 h-10 rounded-2xl flex items-center justify-center",
                  v.severity === 'critical' ? "bg-rose-600" : 
                  v.severity === 'high' ? "bg-orange-600" : 
                  v.severity === 'medium' ? "bg-amber-600" : "bg-blue-600"
                )}>
                  <AlertTriangle className="w-5 h-5 text-white" />
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className={cn(
                      "text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full",
                      v.severity === 'critical' ? "bg-rose-500/20 text-rose-400" : 
                      v.severity === 'high' ? "bg-orange-500/20 text-orange-400" : 
                      v.severity === 'medium' ? "bg-amber-500/20 text-amber-400" : "bg-blue-500/20 text-blue-400"
                    )}>{v.severity}</span>
                    <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest">{v.category}</span>
                  </div>
                  <h4 className="text-lg font-bold text-white">{v.risk}</h4>
                </div>
              </div>
              {expandedIdx === i ? <ChevronUp className="w-5 h-5 text-slate-500" /> : <ChevronDown className="w-5 h-5 text-slate-500" />}
            </button>

            <AnimatePresence>
              {expandedIdx === i && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="px-6 pb-6"
                >
                  <div className="pt-4 border-t border-white/5 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div>
                          <h5 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Location</h5>
                          <div className="flex items-center gap-2 p-3 bg-black/30 rounded-xl border border-white/5">
                            <FileCode className="w-4 h-4 text-indigo-400" />
                            <code className="text-xs text-slate-300">{v.file}:{v.line}</code>
                          </div>
                        </div>
                        <div>
                          <h5 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">Attack Scenario</h5>
                          <p className="text-sm text-slate-400 leading-relaxed">{v.attackScenario}</p>
                        </div>
                      </div>
                      <div className="space-y-4">
                        <div>
                          <h5 className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-2">Recommended Fix</h5>
                          <div className="p-4 bg-emerald-500/5 rounded-2xl border border-emerald-500/10">
                            <p className="text-sm text-slate-300 leading-relaxed">{v.fix}</p>
                          </div>
                        </div>
                        <div>
                          <h5 className="text-[10px] font-black text-rose-400 uppercase tracking-widest mb-2">Impact</h5>
                          <p className="text-sm text-slate-400 leading-relaxed">{v.impact}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
    </div>
  );
};

const AttackSimulationCard = ({ simulation }: { simulation: SecurityTips['attackSimulation'] }) => {
  if (!simulation) return null;
  return (
    <div className="glass-panel p-8 rounded-[2.5rem] border border-white/10 bg-white/5">
      <h3 className="text-2xl font-black text-white tracking-tight mb-8 flex items-center gap-3">
        <Target className="w-7 h-7 text-indigo-400" />
        {simulation.title || 'Attack Simulation'}
      </h3>
      <div className="space-y-6">
        <div className="p-6 bg-indigo-500/5 rounded-3xl border border-indigo-500/10">
          <h4 className="text-sm font-black text-indigo-400 uppercase tracking-widest mb-4">Potential Exploit Path</h4>
          <p className="text-sm text-slate-300 leading-relaxed mb-6">{simulation.exploitPath}</p>
          <div className="flex flex-col gap-4">
            {simulation.steps.map((step, i) => (
              <div key={i} className="flex items-start gap-4">
                <div className="w-8 h-8 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center shrink-0 text-xs font-bold text-indigo-400">
                  {i + 1}
                </div>
                <p className="text-sm text-slate-300 pt-1.5">{step}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="p-6 bg-slate-900/50 rounded-2xl border border-white/5">
          <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest mb-2">Simulation Description</h4>
          <p className="text-sm text-slate-400 leading-relaxed">{simulation.description}</p>
        </div>
      </div>
    </div>
  );
};

const FixRecommendationsCard = ({ recommendations }: { recommendations: SecurityTips['fixRecommendations'] }) => {
  if (!recommendations) return null;
  return (
    <div className="glass-panel p-8 rounded-[2.5rem] border border-white/10 bg-white/5">
      <h3 className="text-2xl font-black text-white tracking-tight mb-8 flex items-center gap-3">
        <Lightbulb className="w-7 h-7 text-emerald-400" />
        Fix Recommendations
      </h3>
      <div className="space-y-8">
        {recommendations.map((rec, i) => (
          <div key={i} className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-lg font-bold text-white flex items-center gap-3">
                <span className={cn(
                  "px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest",
                  rec.priority === 'high' ? "bg-rose-500 text-white" : "bg-amber-500 text-white"
                )}>{rec.priority} Priority</span>
                {rec.title}
              </h4>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">{rec.action}</p>
            {rec.codeSnippet && (
              <div className="bg-black/40 rounded-2xl border border-white/5 p-6 relative group">
                <button 
                  onClick={() => {
                    navigator.clipboard.writeText(rec.codeSnippet || '');
                    toast.success('Code snippet copied!');
                  }}
                  className="absolute top-4 right-4 p-2 bg-white/5 hover:bg-white/10 rounded-lg opacity-0 group-hover:opacity-100 transition-all"
                >
                  <Copy className="w-4 h-4 text-slate-400" />
                </button>
                <pre className="text-xs font-mono text-indigo-300 overflow-x-auto custom-scrollbar">
                  {rec.codeSnippet}
                </pre>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

const SecurityChecklistCard = ({ checklist }: { checklist: SecurityTips['checklist'] }) => {
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  const toggleItem = (id: string) => {
    setCheckedItems(prev => ({ ...prev, [id]: !prev[id] }));
  };

  // Group checklist items by category
  const groupedChecklist = checklist.reduce((acc, item) => {
    if (!acc[item.category]) {
      acc[item.category] = [];
    }
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, typeof checklist>);

  return (
    <div className="glass-panel p-8 rounded-[2.5rem] border border-white/10 bg-white/5">
      <h3 className="text-xl font-black text-white tracking-tight mb-6 flex items-center gap-3">
        <ListChecks className="w-6 h-6 text-indigo-400" />
        Security Checklist
      </h3>
      <div className="space-y-6">
        {Object.entries(groupedChecklist).map(([category, items], i) => (
          <div key={i} className="space-y-3">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest px-2">{category}</h4>
            <div className="space-y-2">
              {items.map((item, j) => {
                const id = `${category}-${j}`;
                return (
                  <button 
                    key={j}
                    onClick={() => toggleItem(id)}
                    className={cn(
                      "w-full p-4 rounded-2xl border text-left flex items-start gap-3 transition-all",
                      checkedItems[id] ? "bg-emerald-500/10 border-emerald-500/20" : "bg-white/5 border-white/5 hover:bg-white/8"
                    )}
                  >
                    <div className={cn(
                      "w-5 h-5 rounded-lg border-2 flex items-center justify-center shrink-0 mt-0.5 transition-all",
                      checkedItems[id] ? "bg-emerald-500 border-emerald-500" : "border-white/20"
                    )}>
                      {checkedItems[id] && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className={cn(
                          "text-sm font-medium transition-all",
                          checkedItems[id] ? "text-emerald-400 line-through opacity-50" : "text-slate-300"
                        )}>{item.task}</span>
                        <span className={cn(
                          "text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-full",
                          item.status === 'pass' ? "bg-emerald-500/20 text-emerald-400" : 
                          item.status === 'fail' ? "bg-rose-500/20 text-rose-400" : "bg-amber-500/20 text-amber-400"
                        )}>{item.status}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const MasterSecurityPromptCard = ({ prompt }: { prompt: string }) => {
  return (
    <div className="glass-panel p-8 rounded-[2.5rem] border border-indigo-500/30 bg-indigo-500/5 relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-6 opacity-5 group-hover:opacity-10 transition-opacity">
        <Terminal className="w-24 h-24 text-indigo-400" />
      </div>
      <div className="relative z-10">
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
            <Zap className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white tracking-tight">Master Prompt</h3>
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">AI Security Auditor</p>
          </div>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed mb-6">
          Use this prompt with any AI to perform a deep security audit of your codebase.
        </p>
        <button 
          onClick={() => {
            navigator.clipboard.writeText(prompt);
            toast.success('Master Security Prompt copied!');
          }}
          className="w-full flex items-center justify-center gap-3 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-bold shadow-lg shadow-indigo-600/20 transition-all active:scale-95"
        >
          <Copy className="w-4 h-4" />
          Copy Master Prompt
        </button>
      </div>
    </div>
  );
};
