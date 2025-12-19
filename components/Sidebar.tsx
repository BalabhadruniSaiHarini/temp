import React, { useState, useRef } from 'react';
import { File, FolderNode, TreeNode } from '../types';
import { Icons } from './Icon';
import { JSX } from 'react/jsx-runtime';

interface SidebarProps {
  files?: File[];
  root?: FolderNode;
  activeFileId: string;
  onSelectFile: (id: string) => void;
  onNewFile?: (name: string) => void;
  onUploadFile?: (file: globalThis.File) => void;
  onDeleteFile?: (id: string) => void;
  onNewNode?: (parentFolderId: string, name: string, isFolder: boolean) => void;
  onDeleteNode?: (id: string) => void;
  isSearchVisible: boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  files, 
  root,
  activeFileId, 
  onSelectFile,
  onNewFile,
  onUploadFile,
  onDeleteFile,
  onNewNode,
  onDeleteNode,
  isSearchVisible,
  searchQuery,
  setSearchQuery
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [creatingType, setCreatingType] = useState<'file' | 'folder' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({});
  const [newParentId, setNewParentId] = useState<string>('root');

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newFileName.trim()) {
      if (creatingType === 'folder') {
        onNewNode?.(newParentId || 'root', newFileName.trim(), true);
      } else if (creatingType === 'file') {
        // prefer onNewFile if provided (root-level files), otherwise use onNewNode with parent
        if (onNewFile && (newParentId === 'root' || !root)) onNewFile(newFileName.trim());
        else onNewNode?.(newParentId || 'root', newFileName.trim(), false);
      }
      setNewFileName('');
      setIsCreating(false);
      setCreatingType(null);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onUploadFile(e.target.files[0]);
    }
    // Reset input so same file can be uploaded again if deleted
    if (e.target.value) e.target.value = '';
  };

  const filteredFiles = (files || []).filter(f => 
    f.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  type FileNode = { id: string; name: string; type: 'file'; language?: string; content?: string };
  type FolderNode = { id: string; name: string; type: 'folder'; children: TreeNode[] };
  type TreeNode = FileNode | FolderNode;

  const renderNode = (node: TreeNode, depth = 0): JSX.Element => {
    const paddingLeft = depth * 12;

    if (node.type === 'file') {
      return (
        <div key={node.id} style={{ paddingLeft }} className="py-1.5 px-2 cursor-pointer hover:bg-[#161b22]">
          <div className="flex items-center gap-1">
            <Icons.FileCode size={14} />
            <span>{node.name}</span>
          </div>
        </div>
      );
    }

    const folder = node as FolderNode;
    const open = !!openMap[folder.id];

    return (
      <div key={folder.id}>
        <div
          style={{ paddingLeft }}
          className="flex items-center justify-between py-1.5 px-2 cursor-pointer hover:bg-[#161b22]"
          onClick={() => setOpenMap(m => ({ ...m, [folder.id]: !open }))}
        >
          <div className="flex items-center gap-1">
            {open ? <Icons.ChevronDown size={12}/> : <Icons.ChevronRight size={12}/>}
            <Icons.Folder size={14}/>
            <span>{folder.name}</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={(e) => { e.stopPropagation(); }} className="text-xs text-gray-400 hover:text-white" title="New file in folder">
              <Icons.Plus size={12} />
            </button>
          </div>
        </div>
        {open && folder.children.map(child => renderNode(child, depth + 1))}
      </div>
    );
  };

  return (
    <div className="w-64 bg-[#0d1117] border-r border-gray-800 flex flex-col h-full text-gray-300 select-none">
      <div className="p-4 border-b border-gray-800 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="font-semibold tracking-wider text-sm text-gray-400">EXPLORER</span>
          <div className="flex items-center gap-2">
             <div className="relative">
               <button onClick={() => { setIsCreating(true); setCreatingType('file'); setNewParentId('root'); }} className="hover:text-white" title="New File">
                 <Icons.Plus size={16} />
               </button>
               <button onClick={() => { setIsCreating(true); setCreatingType('folder'); setNewParentId('root'); }} className="hover:text-white ml-2" title="New Folder">
                 <Icons.Folder size={16} />
               </button>
             </div>
             <button onClick={handleUploadClick} className="hover:text-white" title="Upload File">
               <Icons.Upload size={16} />
             </button>
          </div>
        </div>
        
        {isSearchVisible && (
          <div className="relative">
            <input 
              type="text" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search files..."
              className="w-full bg-[#161b22] border border-gray-700 rounded px-2 py-1 text-xs text-gray-300 focus:outline-none focus:border-blue-500"
              autoFocus
            />
          </div>
        )}
      </div>

      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        className="hidden" 
      />
      
      <div className="flex-1 overflow-y-auto py-2">
        <div className="px-2">
          <div className="flex items-center space-x-1 py-1 px-2 text-blue-400 hover:bg-[#1f2937] rounded cursor-pointer">
            <Icons.ChevronDown size={14} />
            <Icons.Folder size={14} className="fill-blue-500/20" />
            <span className="text-sm font-bold">PROJECT-ROOT</span>
          </div>
          
          <div className="mt-1 ml-2 pl-2 border-l border-gray-800">
            {isCreating && (
              <form onSubmit={handleCreateSubmit} className="flex items-center space-x-2 py-1.5 px-2 mb-0.5">
                {creatingType === 'folder' ? <Icons.Folder size={14} className="text-gray-500" /> : <Icons.FileCode size={14} className="text-gray-500" />}
                <input 
                  type="text" 
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  className="bg-[#161b22] border border-blue-500 rounded px-1 py-0.5 text-sm text-white w-full focus:outline-none"
                  placeholder={creatingType === 'folder' ? 'folder name' : 'filename.js'}
                  autoFocus
                  onBlur={() => { if(!newFileName) { setIsCreating(false); setCreatingType(null); } }}
                />
              </form>
            )}
            
            {filteredFiles.length === 0 && searchQuery && (
              <div className="text-xs text-gray-600 px-2 py-2 italic">No files found</div>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 border-t border-gray-800 text-xs text-gray-600 flex justify-center">
         Zenith AI v1.2.0
      </div>
    </div>
  );
};
