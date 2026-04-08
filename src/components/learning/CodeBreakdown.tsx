import React from 'react';
import { FileBreakdown, CodeChunk } from '../../types';
import { 
  Code2, 
  Info, 
  Lightbulb, 
  MessageSquare, 
  ChevronRight, 
  Sparkles,
  Zap,
  Target,
  HelpCircle,
  FileCode,
  Layers,
  BookOpen
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';

interface CodeBreakdownProps {
  breakdown: FileBreakdown;
  activeChunk?: CodeChunk;
  onChunkSelect: (chunk: CodeChunk) => void;
  onAskQuestion: (question: string) => void;
}

export const CodeBreakdown: React.FC<CodeBreakdownProps> = ({ 
  breakdown, 
  activeChunk, 
  onChunkSelect,
  onAskQuestion 
}) => {
  return (
    <div className="h-full flex flex-col bg-slate-950 overflow-y-auto scrollbar-hide">
      {/* File Header */}
      <div className="p-10 border-b border-slate-800 bg-slate-900/30">
        <div className="flex items-center gap-4 mb-6">
          <div className={cn(
            "w-16 h-16 rounded-3xl flex items-center justify-center shadow-2xl border",
            breakdown.role === 'entry' ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500" :
            breakdown.role === 'logic' ? "bg-indigo-500/10 border-indigo-500/20 text-indigo-500" :
            breakdown.role === 'styling' ? "bg-pink-500/10 border-pink-500/20 text-pink-500" :
            "bg-slate-500/10 border-slate-500/20 text-slate-500"
          )}>
            <FileCode className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-3xl font-black text-white tracking-tight">{breakdown.file.split('/').pop()}</h2>
              <span className={cn(
                "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border",
                breakdown.difficulty === 'beginner' ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500" :
                breakdown.difficulty === 'intermediate' ? "bg-amber-500/10 border-amber-500/20 text-amber-500" :
                "bg-rose-500/10 border-rose-500/20 text-rose-500"
              )}>{breakdown.difficulty}</span>
            </div>
            <p className="text-lg text-slate-400 font-medium max-w-2xl leading-relaxed">{breakdown.purpose}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
              <Layers className="w-3 h-3" />
              File Role
            </h4>
            <p className="text-sm font-bold text-white capitalize">{breakdown.role}</p>
          </div>
          <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
              <Target className="w-3 h-3" />
              Importance
            </h4>
            <p className="text-sm font-bold text-white capitalize">{breakdown.importance}</p>
          </div>
          <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
              <Zap className="w-3 h-3" />
              Complexity
            </h4>
            <p className="text-sm font-bold text-white">{breakdown.chunks.length} Logic Chunks</p>
          </div>
        </div>

        {/* Project Owner's Knowledge Section */}
        {(breakdown.mainLogicSummary || (breakdown.mainFunctions && breakdown.mainFunctions.length > 0)) && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-10 p-8 rounded-[2.5rem] bg-indigo-500/5 border border-indigo-500/20 shadow-2xl shadow-indigo-500/5"
          >
            <div className="flex items-center gap-4 mb-8">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/30">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="text-xl font-black text-white tracking-tight">Project Owner's Knowledge</h3>
                <p className="text-xs text-indigo-400 font-bold uppercase tracking-widest">Essential Logic & Functions</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
              {breakdown.mainLogicSummary && (
                <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                    <Info className="w-3 h-3" />
                    Core Logic Summary
                  </h4>
                  <div className="p-6 rounded-3xl bg-slate-950/50 border border-slate-800/50">
                    <p className="text-sm text-slate-300 leading-relaxed font-medium">
                      {breakdown.mainLogicSummary}
                    </p>
                  </div>
                </div>
              )}

              {breakdown.mainFunctions && breakdown.mainFunctions.length > 0 && (
                <div className="space-y-4">
                  <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                    <Code2 className="w-3 h-3" />
                    Main Functions to Know
                  </h4>
                  <div className="space-y-3">
                    {breakdown.mainFunctions.map((func, idx) => (
                      <div key={idx} className="p-5 rounded-3xl bg-slate-950/50 border border-slate-800/50 group hover:border-indigo-500/30 transition-all">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-sm font-black text-indigo-400">{func.name}()</p>
                          <span className="text-[9px] font-black text-slate-600 uppercase tracking-widest bg-slate-900 px-2 py-0.5 rounded-md">Critical</span>
                        </div>
                        <p className="text-xs text-slate-400 font-bold mb-3">{func.purpose}</p>
                        <div className="p-3 rounded-xl bg-slate-900/50 border border-slate-800/50">
                          <p className="text-[11px] text-slate-500 leading-relaxed italic">
                            <span className="text-indigo-500/50 font-black mr-2">LOGIC:</span>
                            {func.logic}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </div>

      {/* Chunks List */}
      <div className="p-10 space-y-12 pb-32">
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-xl font-black text-white uppercase tracking-widest flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-indigo-400" />
            File Explanation Breakdown
          </h3>
          <div className="h-px flex-1 bg-slate-800 mx-6" />
        </div>

        {breakdown.chunks.map((chunk, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className={cn(
              "group relative p-8 rounded-[2.5rem] border transition-all duration-500",
              activeChunk?.title === chunk.title 
                ? "bg-indigo-500/5 border-indigo-500/30 shadow-2xl shadow-indigo-500/10 ring-1 ring-indigo-500/20" 
                : "bg-slate-900/50 border-slate-800 hover:border-slate-700 hover:bg-slate-900/80"
            )}
            onClick={() => onChunkSelect(chunk)}
          >
            <div className="flex items-start justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className={cn(
                  "w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg transition-all duration-500",
                  activeChunk?.title === chunk.title 
                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 scale-110" 
                    : "bg-slate-800 text-slate-500 group-hover:bg-slate-700 group-hover:text-slate-300"
                )}>
                  {i + 1}
                </div>
                <div>
                  <h4 className="text-xl font-black text-white tracking-tight mb-1 group-hover:text-indigo-400 transition-colors">
                    {chunk.title}
                  </h4>
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest bg-slate-950 px-2 py-0.5 rounded-md border border-slate-800">
                      Lines {chunk.startLine} - {chunk.endLine}
                    </span>
                  </div>
                </div>
              </div>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  onAskQuestion(`Explain the "${chunk.title}" section of ${breakdown.file} in more detail.`);
                }}
                className="p-3 bg-slate-950 hover:bg-indigo-600 rounded-2xl text-slate-500 hover:text-white transition-all border border-slate-800 hover:border-indigo-500 group/btn"
              >
                <MessageSquare className="w-5 h-5 group-hover/btn:scale-110 transition-transform" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div className="p-6 rounded-3xl bg-slate-950/50 border border-slate-800/50">
                  <h5 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Target className="w-3 h-3" />
                    What this block does
                  </h5>
                  <p className="text-sm text-slate-300 leading-relaxed font-medium">{chunk.purpose}</p>
                </div>

                <div className="p-6 rounded-3xl bg-slate-950/50 border border-slate-800/50">
                  <h5 className="text-[10px] font-black text-amber-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <HelpCircle className="w-3 h-3" />
                    Why it exists
                  </h5>
                  <p className="text-sm text-slate-300 leading-relaxed font-medium">{chunk.whyItExists}</p>
                </div>
              </div>

              <div className="space-y-6">
                <div className="p-6 rounded-3xl bg-indigo-500/5 border border-indigo-500/10">
                  <h5 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <BookOpen className="w-3 h-3" />
                    Beginner-Friendly Explanation
                  </h5>
                  <p className="text-sm text-slate-300 leading-relaxed italic">"{chunk.explanation}"</p>
                </div>

                <div className="p-6 rounded-3xl bg-white/5 border border-white/10">
                  <h5 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                    <Zap className="w-3 h-3" />
                    Short Breakdown of Logic
                  </h5>
                  <p className="text-sm text-slate-300 leading-relaxed mb-4">{chunk.whatHappens}</p>
                  
                  {chunk.importantFunctions && chunk.importantFunctions.length > 0 && (
                    <div className="space-y-3 pt-4 border-t border-white/5">
                      <h6 className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Key Functions Here</h6>
                      <div className="grid grid-cols-1 gap-2">
                        {chunk.importantFunctions.map((func, j) => (
                          <div key={j} className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-start gap-3">
                            <Code2 className="w-3 h-3 text-indigo-400 shrink-0 mt-0.5" />
                            <div>
                              <p className="text-[11px] font-bold text-indigo-300 mb-0.5">{func.name}()</p>
                              <p className="text-[10px] text-slate-500 leading-relaxed">{func.purpose}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {chunk.tip && (
              <div className="mt-8 p-6 rounded-3xl bg-emerald-500/5 border border-emerald-500/10 flex items-start gap-4">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
                  <Lightbulb className="w-5 h-5 text-emerald-500" />
                </div>
                <div>
                  <h5 className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mb-1">Beginner Tip</h5>
                  <p className="text-sm text-slate-300 font-medium">{chunk.tip}</p>
                </div>
              </div>
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
};
