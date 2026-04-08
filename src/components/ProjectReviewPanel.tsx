import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { useAuth } from '../lib/AuthContext';
import { SavedProject } from '../types';
import { cn } from '../lib/utils';
import { toast } from 'sonner';

interface ProjectReviewPanelProps {
  onSelectProject: (project: SavedProject) => void;
}

export const ProjectReviewPanel: React.FC<ProjectReviewPanelProps> = ({ onSelectProject }) => {
  const { token, user } = useAuth();
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProjects();
  }, [token]);

  const fetchProjects = async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const response = await fetch('/api/projects', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setProjects(data.map((p: any) => ({
          ...p,
          source_type: p.type,
          summary: p.snapshot,
          timestamp: p.created_at,
          model: p.analysis_result?.model || 'unknown'
        })));
      }
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (projectId: string) => {
    if (!window.confirm('Are you sure you want to delete this project analysis?')) return;

    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        toast.success('Project deleted successfully');
        setProjects(prev => prev.filter(p => p.id !== projectId));
      } else {
        throw new Error('Failed to delete');
      }
    } catch (error) {
      console.error('Delete failed:', error);
      toast.error('Failed to delete project');
    }
  };

  if (!user || (projects.length === 0 && !loading)) return null;

  return (
    <section id="projects-understood" className="max-w-7xl mx-auto w-full mb-24 px-6 md:px-12">
      <div className="flex flex-col md:flex-row items-end justify-between mb-12 gap-6">
        <div className="max-w-xl">
          <div className="flex items-center gap-3 mb-4">
            <span className="material-symbols-outlined text-primary text-4xl">history_edu</span>
            <h2 className="text-4xl font-black plus-jakarta-sans text-secondary">Project Understood</h2>
          </div>
          <p className="text-on-surface-variant text-lg manrope">Review and revisit your previously analyzed codebases and architectural insights.</p>
        </div>
        <div className="hidden md:block w-32 h-1 bg-gradient-to-r from-tertiary to-transparent rounded-full mb-2"></div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-56 bg-surface-container animate-pulse rounded-2xl border border-outline-variant/10"></div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {projects.map((project) => (
            <motion.button
              key={project.id}
              whileHover={{ y: -8, scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onSelectProject(project)}
              className="bg-surface-container border border-outline-variant/10 rounded-2xl p-6 text-left hover:bg-surface-container-high hover:border-primary/30 transition-all group relative overflow-hidden flex flex-col h-full"
            >
              <div className="absolute top-0 right-0 p-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-all transform translate-x-2 group-hover:translate-x-0">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(project.id);
                  }}
                  className="p-2 rounded-lg bg-error/10 text-error hover:bg-error hover:text-white transition-colors"
                  title="Delete Project"
                >
                  <span className="material-symbols-outlined text-[18px]">delete</span>
                </button>
                <div className="p-2 rounded-lg bg-primary/10 text-primary">
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </div>
              </div>
              
              <div className="mb-6 inline-flex p-3 rounded-xl bg-surface-container-highest text-secondary group-hover:bg-secondary group-hover:text-on-secondary transition-colors">
                <span className="material-symbols-outlined">
                  {project.source_type === 'github' ? 'hub' : 'folder_open'}
                </span>
              </div>
              
              <h3 className="text-xl font-bold plus-jakarta-sans text-secondary mb-3 line-clamp-1 group-hover:text-primary transition-colors">
                {project.name}
              </h3>
              
              <p className="text-on-surface-variant text-sm line-clamp-3 mb-6 manrope leading-relaxed opacity-80">
                {project.summary || "No summary available for this project."}
              </p>
              
              <div className="flex items-center justify-between mt-auto pt-4 border-t border-outline-variant/10">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[14px] text-on-surface-variant/40">calendar_today</span>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-on-surface-variant/60 space-grotesk">
                    {new Date(project.timestamp).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[14px] text-primary/40">auto_awesome</span>
                  <span className="text-[10px] font-bold uppercase tracking-widest text-primary space-grotesk">
                    {project.model?.split('/')[1] || project.model?.split('-')[0] || 'AI'}
                  </span>
                </div>
              </div>
            </motion.button>
          ))}
        </div>
      )}
    </section>
  );
};
