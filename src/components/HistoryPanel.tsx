import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  History, 
  Folder, 
  Github, 
  Clock, 
  MoreVertical, 
  Trash2, 
  Edit2, 
  RefreshCw, 
  ExternalLink,
  Search,
  ChevronRight,
  AlertCircle,
  Loader2,
  Sparkles
} from 'lucide-react';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  deleteDoc, 
  doc, 
  updateDoc 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAuth } from '../lib/AuthContext';
import { SavedProject } from '../types';
import { cn } from '../lib/utils';
import { toast } from 'sonner';

interface HistoryPanelProps {
  onSelectProject: (project: SavedProject) => void;
  onReanalyze: (project: SavedProject) => void;
  className?: string;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({ 
  onSelectProject, 
  onReanalyze,
  className 
}) => {
  const { user, token, logout } = useAuth();
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  useEffect(() => {
    const fetchProjects = async () => {
      if (!user) {
        setProjects([]);
        setLoading(false);
        return;
      }

      try {
        console.log('Fetching projects for user:', user.uid);
        console.log('Using access token, fetching from /api/projects...');
        const response = await fetch('/api/projects', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        
        console.log('Fetch response status:', response.status);
        if (response.status === 401) {
          console.warn('Session expired, logging out...');
          logout();
          return;
        }

        if (!response.ok) {
          const errorText = await response.text();
          console.error('Fetch failed with status:', response.status, 'body:', errorText);
          throw new Error(`Failed to fetch projects: ${response.status}`);
        }
        
        const data = await response.json();
        console.log('Successfully fetched', data.length, 'projects');
        setProjects(data.map((p: any) => ({
          ...p,
          source_type: p.type,
          summary: p.snapshot,
          timestamp: p.created_at,
          model: p.analysis_result.model || 'unknown'
        })));
      } catch (error: any) {
        console.error('Error fetching projects:', error);
        // Only show toast for actual errors, not network failures during server restart
        if (error.message !== 'Failed to fetch') {
          toast.error('Failed to load projects');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
    // Refresh every 30 seconds or on user change
    const interval = setInterval(fetchProjects, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const handleDelete = async (e: React.MouseEvent, projectId: string) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this analysis?')) return;

    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      if (response.status === 401) {
        logout();
        return;
      }

      if (!response.ok) throw new Error('Failed to delete');
      
      setProjects(prev => prev.filter(p => p.id !== projectId));
      toast.success('Project removed from records');
    } catch (error) {
      console.error('Error deleting project:', error);
      toast.error('Failed to delete project');
    }
  };

  const handleRename = async (e: React.MouseEvent, project: SavedProject) => {
    e.stopPropagation();
    const newName = window.prompt('Enter new project name:', project.name);
    if (!newName || newName === project.name) return;

    try {
      const response = await fetch(`/api/projects/${project.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newName })
      });
      
      if (response.status === 401) {
        logout();
        return;
      }

      if (!response.ok) throw new Error('Failed to rename');
      
      setProjects(prev => prev.map(p => p.id === project.id ? { ...p, name: newName } : p));
      toast.success('Project renamed');
    } catch (error) {
      console.error('Error renaming project:', error);
      toast.error('Failed to rename project');
    }
  };

  const filteredProjects = projects.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.summary?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatDate = (timestamp: any) => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  if (!user) return null;

  return (
    <div className={cn("flex flex-col h-full bg-[#0f172a]/50 border-r border-white/10 backdrop-blur-xl", className)}>
      <div className="p-6 border-b border-white/5">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
            <History className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-white">Projects Understood</h2>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search projects..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-indigo-500/50 transition-colors"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-3">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 space-y-4">
            <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
            <p className="text-sm text-slate-500">Loading projects...</p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 px-6 text-center space-y-4">
            <div className="p-4 rounded-full bg-white/5 text-slate-600">
              <Folder className="w-8 h-8" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-400">No projects understood yet</p>
              <p className="text-xs text-slate-600">Your analyzed projects will appear here.</p>
            </div>
          </div>
        ) : (
          filteredProjects.map((project) => (
            <motion.div
              layout
              key={project.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              onClick={() => onSelectProject(project)}
              className="group relative p-4 rounded-2xl bg-white/5 border border-white/5 hover:bg-white/10 hover:border-indigo-500/30 transition-all cursor-pointer"
            >
              <div className="flex items-start gap-3">
                <div className={cn(
                  "p-2.5 rounded-xl shrink-0",
                  project.source_type === 'github' ? "bg-emerald-500/10 text-emerald-400" : "bg-blue-500/10 text-blue-400"
                )}>
                  {project.source_type === 'github' ? <Github className="w-4 h-4" /> : <Folder className="w-4 h-4" />}
                </div>
                
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-white truncate group-hover:text-indigo-400 transition-colors">
                      {project.name}
                    </h3>
                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMenu(activeMenu === project.id ? null : project.id);
                        }}
                        className="p-1 rounded-lg hover:bg-white/10 text-slate-500 transition-colors"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                      
                      <AnimatePresence>
                        {activeMenu === project.id && (
                          <>
                            <div 
                              className="fixed inset-0 z-10" 
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveMenu(null);
                              }} 
                            />
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95, y: 10 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95, y: 10 }}
                              className="absolute right-0 mt-2 w-40 bg-[#1e293b] border border-white/10 rounded-xl shadow-2xl z-20 overflow-hidden"
                            >
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectProject(project);
                                  setActiveMenu(null);
                                }}
                                className="w-full flex items-center gap-2 px-4 py-2.5 text-xs text-slate-300 hover:bg-white/5 transition-colors"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                Open
                              </button>
                              <button
                                onClick={(e) => handleRename(e, project)}
                                className="w-full flex items-center gap-2 px-4 py-2.5 text-xs text-slate-300 hover:bg-white/5 transition-colors"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                                Rename
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onReanalyze(project);
                                  setActiveMenu(null);
                                }}
                                className="w-full flex items-center gap-2 px-4 py-2.5 text-xs text-slate-300 hover:bg-white/5 transition-colors"
                              >
                                <RefreshCw className="w-3.5 h-3.5" />
                                Reanalyze
                              </button>
                              <div className="h-px bg-white/5" />
                              <button
                                onClick={(e) => handleDelete(e, project.id)}
                                className="w-full flex items-center gap-2 px-4 py-2.5 text-xs text-rose-400 hover:bg-rose-500/10 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Delete
                              </button>
                            </motion.div>
                          </>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {project.summary && (
                    <p className="text-[10px] text-slate-500 line-clamp-1 italic">
                      {project.summary}
                    </p>
                  )}

                  <div className="flex items-center gap-3 pt-1">
                    <div className="flex items-center gap-1 text-[10px] text-slate-600">
                      <Clock className="w-3 h-3" />
                      {formatDate(project.timestamp)}
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-indigo-400/60 font-medium">
                      <Sparkles className="w-3 h-3" />
                      {project.model.split('-')[0]}
                    </div>
                  </div>
                </div>
              </div>

              <div className="absolute right-4 bottom-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all">
                <ChevronRight className="w-4 h-4 text-indigo-400" />
              </div>
            </motion.div>
          ))
        )}
      </div>

      <div className="p-6 bg-white/5 border-t border-white/5">
        <div className="flex items-center justify-between text-[10px] text-slate-600 uppercase tracking-widest font-bold">
          <span>Total Projects</span>
          <span className="text-indigo-400">{projects.length}</span>
        </div>
      </div>
    </div>
  );
};
