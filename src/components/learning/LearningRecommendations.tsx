import React from 'react';
import { 
  BookOpen, 
  Youtube, 
  ExternalLink, 
  ChevronRight, 
  Sparkles, 
  Zap, 
  Box, 
  Database, 
  Cpu,
  GraduationCap,
  ArrowRight
} from 'lucide-react';
import { LearningRecommendations as LearningRecommendationsType } from '../../types';
import { cn } from '../../lib/utils';
import { motion } from 'motion/react';

interface LearningRecommendationsProps {
  recommendations?: LearningRecommendationsType;
}

export const LearningRecommendations: React.FC<LearningRecommendationsProps> = ({ recommendations }) => {
  if (!recommendations || (!recommendations.coreTechnologies.length && !recommendations.keyConcepts.length && !recommendations.toolsPlatforms.length)) {
    return (
      <div className="glass-panel p-8 text-center">
        <GraduationCap className="w-12 h-12 text-slate-500 mx-auto mb-4 opacity-20" />
        <h3 className="text-lg font-bold text-slate-400 mb-2">Learning Recommendations</h3>
        <p className="text-sm text-slate-500">No specific learning recommendations were generated for this project yet. Try re-analyzing the project.</p>
      </div>
    );
  }

  const sections = [
    {
      title: 'Core Technologies',
      icon: Cpu,
      color: 'text-indigo-400',
      bgColor: 'bg-indigo-500/10',
      borderColor: 'border-indigo-500/20',
      data: recommendations.coreTechnologies
    },
    {
      title: 'Key Concepts',
      icon: Database,
      color: 'text-amber-400',
      bgColor: 'bg-amber-500/10',
      borderColor: 'border-amber-500/20',
      data: recommendations.keyConcepts
    },
    {
      title: 'Tools & Platforms',
      icon: Box,
      color: 'text-emerald-400',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/20',
      data: recommendations.toolsPlatforms
    }
  ];

  return (
    <div className="space-y-12 mt-12">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/20">
          <GraduationCap className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Learning Recommendations</h2>
          <p className="text-sm text-slate-400">Master the tech stack and concepts used in this project</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {sections.map((section, idx) => (
          <div key={idx} className="space-y-6">
            <div className="flex items-center gap-3 px-2">
              <section.icon className={cn("w-5 h-5", section.color)} />
              <h3 className="font-bold text-white uppercase tracking-widest text-xs">{section.title}</h3>
            </div>
            
            <div className="space-y-4">
              {section.data.map((item, i) => (
                <motion.div 
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className={cn("glass-panel p-6 border-l-4", section.borderColor)}
                >
                  <h4 className="font-bold text-white mb-2">{item.title}</h4>
                  <p className="text-xs text-slate-400 leading-relaxed mb-3">{item.description}</p>
                  
                  <div className="p-3 bg-white/5 rounded-xl mb-4">
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Why it matters:</p>
                    <p className="text-[11px] text-slate-300 italic">{item.whyItMatters}</p>
                  </div>

                  {item.resources.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-1">Resources</p>
                      {item.resources.map((res, j) => (
                        <a 
                          key={j}
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between p-3 bg-red-500/5 hover:bg-red-500/10 border border-red-500/10 rounded-xl transition-all group"
                        >
                          <div className="flex items-center gap-3">
                            <Youtube className="w-4 h-4 text-red-500" />
                            <div>
                              <p className="text-[11px] font-bold text-white group-hover:text-red-400 transition-colors">{res.title}</p>
                              <p className="text-[10px] text-slate-500">{res.reason}</p>
                            </div>
                          </div>
                          <ExternalLink className="w-3 h-3 text-slate-600 group-hover:text-white transition-colors" />
                        </a>
                      ))}
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {recommendations.learningPath.length > 0 && (
        <div className="glass-panel p-8">
          <div className="flex items-center gap-3 mb-8">
            <Zap className="w-6 h-6 text-amber-400" />
            <h3 className="text-xl font-bold text-white">Recommended Learning Path</h3>
          </div>

          <div className="relative">
            <div className="absolute top-0 bottom-0 left-[19px] w-px bg-white/10 hidden md:block" />
            
            <div className="space-y-8">
              {recommendations.learningPath.map((step, i) => (
                <div key={i} className="relative flex items-start gap-6 group">
                  <div className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center shrink-0 z-10 border-2 transition-all duration-500",
                    step.level === 'beginner' ? "bg-emerald-500/20 border-emerald-500 text-emerald-400" :
                    step.level === 'intermediate' ? "bg-indigo-500/20 border-indigo-500 text-indigo-400" :
                    "bg-rose-500/20 border-rose-500 text-rose-400"
                  )}>
                    {i + 1}
                  </div>
                  
                  <div className="flex-1 pt-1">
                    <div className="flex items-center gap-3 mb-1">
                      <h4 className="font-bold text-white text-lg">{step.title}</h4>
                      <span className={cn(
                        "px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest border",
                        step.level === 'beginner' ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" :
                        step.level === 'intermediate' ? "bg-indigo-500/10 border-indigo-500/20 text-indigo-400" :
                        "bg-rose-500/10 border-rose-500/20 text-rose-400"
                      )}>
                        {step.level}
                      </span>
                    </div>
                    <p className="text-sm text-slate-400 leading-relaxed max-w-2xl">{step.description}</p>
                  </div>

                  {i < recommendations.learningPath.length - 1 && (
                    <div className="hidden md:flex items-center justify-center h-full absolute top-10 left-[19px] bottom-[-32px]">
                      <ArrowRight className="w-4 h-4 text-slate-700 rotate-90" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {recommendations.playlists && recommendations.playlists.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2">
            <Youtube className="w-6 h-6 text-red-500" />
            <h3 className="text-xl font-bold text-white">Recommended Playlists</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {recommendations.playlists.map((playlist, i) => (
              <motion.a
                key={i}
                href={playlist.url}
                target="_blank"
                rel="noopener noreferrer"
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="glass-panel p-6 hover:bg-white/5 transition-all group border-l-4 border-red-500/20 hover:border-red-500/50"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="p-2 bg-red-500/10 rounded-lg">
                    <Youtube className="w-5 h-5 text-red-500" />
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest bg-white/5 px-2 py-1 rounded">
                    {playlist.videoCount}+ Videos
                  </span>
                </div>
                
                <h4 className="text-lg font-bold text-white mb-1 group-hover:text-red-400 transition-colors">
                  {playlist.title}
                </h4>
                <p className="text-xs text-slate-500 mb-4">{playlist.channel}</p>
                <p className="text-sm text-slate-400 leading-relaxed mb-6 line-clamp-2">
                  {playlist.description}
                </p>
                
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-400 group-hover:text-indigo-300 transition-colors">
                  View Full Playlist
                  <ChevronRight className="w-4 h-4" />
                </div>
              </motion.a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
