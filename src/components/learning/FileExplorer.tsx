import React, { useState } from 'react';
import { 
  Folder, 
  File, 
  ChevronRight, 
  ChevronDown, 
  Star, 
  Layout, 
  Code2, 
  Palette, 
  Settings, 
  Globe, 
  Component, 
  Wrench, 
  FileJson,
  FileCode,
  Search
} from 'lucide-react';
import { ProjectFile } from '../../types';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '../../lib/utils';

interface FileExplorerProps {
  files: ProjectFile[];
  selectedFile: ProjectFile | null;
  onFileSelect: (file: ProjectFile) => void;
}

interface TreeNode {
  name: string;
  path: string;
  type: 'file' | 'folder';
  children?: TreeNode[];
  fileData?: ProjectFile;
}

export const FileExplorer: React.FC<FileExplorerProps> = ({ 
  files, 
  selectedFile, 
  onFileSelect
}) => {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['/']));
  const [searchQuery, setSearchQuery] = useState('');

  const toggleFolder = (path: string) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(path)) {
      newExpanded.delete(path);
    } else {
      newExpanded.add(path);
    }
    setExpandedFolders(newExpanded);
  };

  const buildTree = (files: ProjectFile[]): TreeNode => {
    const root: TreeNode = { name: 'Project', path: '/', type: 'folder', children: [] };
    
    files.forEach(file => {
      const parts = file.path.split('/').filter(p => p);
      let current = root;
      
      parts.forEach((part, index) => {
        const path = '/' + parts.slice(0, index + 1).join('/');
        const isLast = index === parts.length - 1;
        
        if (isLast) {
          if (!current.children) current.children = [];
          current.children.push({
            name: part,
            path: file.path,
            type: 'file',
            fileData: file
          });
        } else {
          if (!current.children) current.children = [];
          let folder = current.children.find(c => c.name === part && c.type === 'folder');
          if (!folder) {
            folder = { name: part, path, type: 'folder', children: [] };
            current.children.push(folder);
          }
          current = folder;
        }
      });
    });

    return root;
  };

  const tree = buildTree(files);

  const getFileIcon = (path: string) => {
    const ext = path.split('.').pop()?.toLowerCase();
    if (ext === 'tsx' || ext === 'ts') return <Code2 className="w-4 h-4 text-indigo-400" />;
    if (ext === 'css') return <Palette className="w-4 h-4 text-pink-400" />;
    if (ext === 'json') return <FileJson className="w-4 h-4 text-amber-400" />;
    if (ext === 'html') return <Layout className="w-4 h-4 text-orange-400" />;
    return <File className="w-4 h-4 text-slate-400" />;
  };

  const renderNode = (node: TreeNode, depth: number = 0) => {
    const isExpanded = expandedFolders.has(node.path);
    const isActive = selectedFile?.path === node.path;

    if (node.type === 'folder') {
      return (
        <div key={node.path}>
          <button
            onClick={() => toggleFolder(node.path)}
            className="w-full flex items-center gap-2 px-4 py-2 hover:bg-slate-800/50 text-slate-400 hover:text-white transition-colors text-xs font-bold uppercase tracking-wider"
            style={{ paddingLeft: `${depth * 12 + 16}px` }}
          >
            {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            <Folder className={cn("w-4 h-4", isExpanded ? "text-indigo-400" : "text-slate-500")} />
            <span className="truncate">{node.name}</span>
          </button>
          <AnimatePresence initial={false}>
            {isExpanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                {node.children?.sort((a, b) => {
                  if (a.type === b.type) return a.name.localeCompare(b.name);
                  return a.type === 'folder' ? -1 : 1;
                }).map(child => renderNode(child, depth + 1))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      );
    }

    return (
      <button
        key={node.path}
        onClick={() => node.fileData && onFileSelect(node.fileData)}
        className={cn(
          "w-full flex items-center gap-3 px-4 py-2 transition-all text-xs font-medium group relative",
          isActive 
            ? "bg-indigo-600/10 text-white" 
            : "text-slate-500 hover:text-slate-300 hover:bg-slate-800/30"
        )}
        style={{ paddingLeft: `${depth * 12 + 32}px` }}
      >
        {isActive && (
          <motion.div 
            layoutId="active-file"
            className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-500"
          />
        )}
        {getFileIcon(node.path)}
        <span className="truncate">{node.name}</span>
      </button>
    );
  };

  return (
    <div className="h-full flex flex-col bg-slate-900/50">
      <div className="p-4 border-b border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Project Files</h3>
          <span className="text-[10px] font-bold text-slate-600 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
            {files.length} Files
          </span>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-500" />
          <input 
            type="text"
            placeholder="Search files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-4 py-2 text-[10px] text-slate-300 focus:outline-none focus:border-indigo-500 transition-all"
          />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto py-4 scrollbar-hide">
        {tree.children?.map(node => renderNode(node))}
      </div>
    </div>
  );
};
