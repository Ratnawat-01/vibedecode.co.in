import React from 'react';
import { Shield, AlertCircle, Lock, ShieldCheck, Zap, BarChart3, Rocket, Terminal, Sparkles } from 'lucide-react';
import { SecurityTips } from '../../types';
import { SecurityPostureCard } from './SecurityPostureCard';
import { VulnerabilityBreakdown } from './VulnerabilityBreakdown';
import { AttackSimulation } from './AttackSimulation';
import { SecurityChecklist } from './SecurityChecklist';
import { FixRecommendations } from './FixRecommendations';
import { DeploymentSafetyMeter } from './DeploymentSafetyMeter';
import { MasterSecurityPrompt } from './MasterSecurityPrompt';
import { RiskSummary } from './RiskSummary';
import { motion } from 'motion/react';

interface SecurityIntelligenceDashboardProps {
  securityTips: SecurityTips;
}

export const SecurityIntelligenceDashboard: React.FC<SecurityIntelligenceDashboardProps> = ({ securityTips }) => {
  return (
    <div className="space-y-12 pb-12">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/20 rounded-xl border border-indigo-500/30">
              <Shield className="w-6 h-6 text-indigo-400" />
            </div>
            <h2 className="text-3xl font-black text-white tracking-tight">Security Intelligence</h2>
          </div>
          <p className="text-slate-400 font-medium">Deep project audit and vulnerability assessment</p>
        </div>
        <div className="flex items-center gap-3 px-4 py-2 bg-white/5 rounded-2xl border border-white/10">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">Live Audit System</span>
        </div>
      </div>

      {/* Top Row: Posture and Safety Meter */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <SecurityPostureCard status={securityTips.status} score={securityTips.score} />
        </div>
        <div className="lg:col-span-1">
          <DeploymentSafetyMeter readiness={securityTips.productionReadiness} />
        </div>
      </div>

      {/* Risk Summary */}
      <RiskSummary summary={securityTips.riskSummary} />

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-12">
        {/* Left Column: Vulnerabilities and Attack Simulation */}
        <div className="space-y-12">
          <VulnerabilityBreakdown vulnerabilities={securityTips.vulnerabilities} />
          {securityTips.attackSimulation && (
            <AttackSimulation simulation={securityTips.attackSimulation} />
          )}
        </div>

        {/* Right Column: Checklist and Fix Recommendations */}
        <div className="space-y-12">
          <SecurityChecklist checklist={securityTips.checklist} />
          {securityTips.fixRecommendations && (
            <FixRecommendations recommendations={securityTips.fixRecommendations} />
          )}
        </div>
      </div>

      {/* Master Security Prompt */}
      <MasterSecurityPrompt prompt={securityTips.masterPrompt} />

      {/* Footer Info */}
      <div className="flex items-center justify-center gap-8 py-8 border-t border-white/5">
        <div className="flex items-center gap-2 text-slate-500">
          <ShieldCheck className="w-4 h-4" />
          <span className="text-[10px] uppercase font-bold tracking-widest">OWASP Top 10 Audited</span>
        </div>
        <div className="flex items-center gap-2 text-slate-500">
          <Lock className="w-4 h-4" />
          <span className="text-[10px] uppercase font-bold tracking-widest">Zero-Trust Analysis</span>
        </div>
        <div className="flex items-center gap-2 text-slate-500">
          <Terminal className="w-4 h-4" />
          <span className="text-[10px] uppercase font-bold tracking-widest">Secure Code Review</span>
        </div>
      </div>
    </div>
  );
};
