import React, { useState, useRef, useEffect } from 'react';
// Sidebar removed — simple file controls are provided in the top bar
import { CodeEditor } from './components/CodeEditor';
import { AnalysisPanel } from './components/AnalysisPanel';
import { FileNode, FolderNode, TreeNode, EditorState, AnalysisResult, File } from './types';
import { analyzeCode } from './services/geminiService';
import { Icons } from './components/Icon';
import { runPython } from "./services/pythonRunner";
import { Terminal } from "./components/Terminal";

const INITIAL_ROOT: FolderNode = {
  id: 'root',
  name: 'PROJECT-ROOT',
  type: 'folder',
  children: [
    {
      id: '1',
      name: 'fibonacci.ts',
      type: 'file',
      language: 'typescript',
      content: `...`
    },
    {
      id: '2',
      name: 'user_auth.js',
      type: 'file',
      language: 'javascript',
      content: `...`
    },
    {
      id: '3',
      name: 'styles.css',
      type: 'file',
      language: 'css',
      content: `...`
    }
  ]
};


const INITIAL_FILES: Record<string, string> = {
  "index.tsx": `import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(<App />);`,
  "App.tsx": `import React from 'react';
export default function App(){ return <div>Hello</div>; }`,
};

const detectLanguage = (fileName: string): File['language'] => {
  const ext = fileName.split('.').pop()?.toLowerCase();
  switch(ext) {
    case 'js': case 'jsx': return 'javascript';
    case 'ts': case 'tsx': return 'typescript';
    case 'py': return 'python';
    case 'html': return 'html';
    case 'css': return 'css';
    case 'json': return 'json';
    default: return 'javascript';
  }
};

export default function App() {
  const [state, setState] = useState<EditorState>(() => {
    const saved = localStorage.getItem("zenith_files_v1");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // already the new shape?
        if (Array.isArray(parsed.files)) return parsed as EditorState;

        // legacy shape: files is a Record<string, string>
        if (parsed.files && typeof parsed.files === 'object') {
          const filesArray: File[] = Object.entries(parsed.files).map(([name, content], i) => ({
            id: `${i}-${name}`,
            name,
            content: typeof content === 'string' ? content : String(content ?? ''), // <--- Change here
            language: detectLanguage(name),
            type: 'file'
          }));

          return {
            ...parsed,
            files: filesArray,
            activeFileId: parsed.activeFileId ?? filesArray[0]?.id ?? ''
          } as EditorState;
        }
      } catch (e) {
        // fall through to default
      }
    }

    // default initial state (convert INITIAL_FILES record -> File[])
    const defaultFiles: File[] = Object.entries(INITIAL_FILES).map(([name, content]) => ({
      id: name,
      name,
      content,
      language: detectLanguage(name),
      type: 'file'
    }));

    return {
      activeFileId: defaultFiles[0]?.id ?? '',
      files: defaultFiles,
      root: INITIAL_ROOT,
      isAnalyzing: false,
      analysis: {}
    } as EditorState;
  });

  const [viewState, setViewState] = useState({
    showSidebar: true,
    showAnalysis: true,
    isSearchVisible: false,
    searchQuery: '',
    fontSize: 14,
    showSettings: false,
    showViewMenu: false
  });

  // file input for upload (replaces sidebar upload)
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const handleUploadClick = () => fileInputRef.current?.click();

  const activeFile = state.files.find(f => f.id === state.activeFileId) || state.files[0];
  const activeAnalysis = state.analysis[state.activeFileId] || null;

  const handleFileSelect = (id: string) => {
    setState(prev => ({ ...prev, activeFileId: id }));
  };

  const handleCodeChange = (newContent: string) => {
    setState(prev => ({
      ...prev,
      files: prev.files.map(f => f.id === prev.activeFileId ? { ...f, content: newContent } : f),
    }));
  };

  const handleNewFile = (name: string) => {
    const newFile: File = {
      id: crypto.randomUUID(),
      name: name,
      language: detectLanguage(name),
      content: '// Start coding here...'
    };
    setState(prev => ({
      ...prev,
      files: [...prev.files, newFile],
      activeFileId: newFile.id
    }));
  };

  const handleUploadFile = (file: globalThis.File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      const newFile: File = {
        id: crypto.randomUUID(),
        name: file.name,
        language: detectLanguage(file.name),
        content
      };
      setState(prev => ({
        ...prev,
        files: [...prev.files, newFile],
        activeFileId: newFile.id
      }));
    };
    reader.readAsText(file);
  };

  const addNode = (root: FolderNode, parentId: string, node: TreeNode): FolderNode => {
  if (root.id === parentId) {
    return { ...root, children: [...root.children, node] };
  }
  return {
    ...root,
    children: root.children.map(child =>
      child.type === 'folder'
        ? addNode(child as FolderNode, parentId, node)
        : child
    )
  };
};

const deleteNode = (root: FolderNode, id: string): FolderNode => ({
  ...root,
  children: root.children
    .filter(child => child.id !== id)
    .map(child =>
      child.type === 'folder'
        ? deleteNode(child as FolderNode, id)
        : child
    )
});

const handleNewNode = (parentId: string, name: string, isFolder: boolean) => {
  const id = crypto.randomUUID();
  const node: TreeNode = isFolder
    ? { id, name, type: 'folder', children: [] }
    : {
        id,
        name,
        type: 'file',
        language: detectLanguage(name),
        content: '// Start coding here...'
      };

  setState(prev => ({
    ...prev,
    root: addNode(prev.root, parentId, node),
    files: !isFolder ? [...(prev.files || []), (node as unknown as File)] : prev.files,
    activeFileId: !isFolder ? id : prev.activeFileId
  }));
};

const handleDeleteNode = (id: string) => {
  setState(prev => ({
    ...prev,
    root: deleteNode(prev.root, id),
    files: (prev.files || []).filter(f => f.id !== id),
    activeFileId: prev.activeFileId === id ? (prev.files?.[0]?.id ?? '') : prev.activeFileId
  }));
};



  const handleDeleteFile = (id: string) => {
    if (state.files.length <= 1) {
      alert("Cannot delete the last file.");
      return;
    }
    if (!confirm("Are you sure you want to delete this file?")) return;

    setState(prev => {
      const remainingFiles = prev.files.filter(f => f.id !== id);
      const newActiveId = id === prev.activeFileId ? remainingFiles[0].id : prev.activeFileId;
      return {
        ...prev,
        files: remainingFiles,
        activeFileId: newActiveId
      };
    });
  };

  const handleAnalyze = async () => {
    if (state.isAnalyzing) return;
    setState(prev => ({ ...prev, isAnalyzing: true }));
    setAnalysisError(null);
    try {
      const result = await analyzeCode(activeFile.content, activeFile.language);
      setState(prev => ({
        ...prev,
        isAnalyzing: false,
        analysis: { ...prev.analysis, [prev.activeFileId]: result }
      }));
    } catch (error: any) {
      console.error(error);
      setState(prev => ({ ...prev, isAnalyzing: false }));

      // Prefer structured message when available
      const statusCode = error?.error?.code || error?.status || null;
      let message = String(error?.message || error || 'Unknown error');

      if (statusCode === 503 || /overloaded|unavailable|503/i.test(message)) {
        message = 'The model is currently overloaded (503). Retrying may help — try again in a few seconds.';
      } else if (/api key|missing|unauth/i.test(message)) {
        message = 'API key error. Ensure VITE_API_KEY is set in your .env and restart the dev server.';
      }

      setAnalysisError(message);
    }
  };

  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [terminalOutput, setTerminalOutput] = useState<string>("");
    useEffect(() => {
    localStorage.setItem("zenith_files_v1", JSON.stringify(state.files));
  }, [state.files]);


  const handleRun = async () => {
  if (activeFile.language !== "python") {
    setTerminalOutput(
      "Only Python files can be run in the in-browser terminal.\n"
    );
    return;
  }

    setTerminalOutput("Running...\n");

    try {
      const res = await runPython(activeFile.content);

      let text = "";
      if (res.stdout) text += res.stdout + "\n";
      if (res.stderr) text += res.stderr + "\n";
      if (!text)
        text =
          "Code ran successfully, but nothing was printed. Use print(...) to see output.\n";

      setTerminalOutput(text);
    } catch (e: any) {
      setTerminalOutput("Run failed: " + String(e) + "\n");
    }
  };


  return (
    <div className="flex flex-col h-screen bg-[#0d1117] text-white font-sans overflow-hidden">
      
      {/* Settings Modal */}
      {viewState.showSettings && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center" onClick={() => setViewState(p => ({...p, showSettings: false}))}>
          <div className="bg-[#161b22] border border-gray-700 rounded-lg p-6 w-96 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-bold flex items-center gap-2"><Icons.Settings size={18} /> Editor Settings</h2>
              <button onClick={() => setViewState(p => ({...p, showSettings: false}))} className="text-gray-400 hover:text-white">
                <Icons.Close size={18} />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Font Size ({viewState.fontSize}px)</label>
                <input 
                  type="range" 
                  min="10" 
                  max="24" 
                  value={viewState.fontSize} 
                  onChange={(e) => setViewState(p => ({...p, fontSize: parseInt(e.target.value)}))
                  }
                  className="w-full accent-blue-500"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button 
                onClick={() => setViewState(p => ({...p, showSettings: false}))}
                className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded text-sm"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Bar */}
      <div className="h-12 border-b border-gray-800 flex items-center justify-between px-4 bg-[#161b22] select-none z-10 relative">
        <div className="flex items-center gap-2">
           <div className="bg-blue-600 p-1.5 rounded-lg">
             <Icons.FileCode size={18} className="text-white" />
           </div>
           <span className="font-bold tracking-tight text-gray-200">Zenith<span className="text-blue-500">AI</span></span>
        </div>
        
        <div className="flex items-center bg-[#0d1117] border border-gray-800 rounded-md px-1 py-1 gap-1 text-sm text-gray-400 relative">
           <button 
             onClick={() => setViewState(p => ({...p, isSearchVisible: !p.isSearchVisible, showSidebar: true }))
             }
             className={`flex items-center gap-1.5 px-3 py-1 rounded hover:text-white transition-colors ${viewState.isSearchVisible ? 'text-blue-400 bg-gray-800' : ''}`}
           >
             <Icons.Search size={14}/> Search
           </button>
           
           <div className="relative">
             <button 
               onClick={() => setViewState(p => ({...p, showViewMenu: !p.showViewMenu}))}
               className={`flex items-center gap-1.5 px-3 py-1 rounded hover:text-white transition-colors ${viewState.showViewMenu ? 'text-blue-400 bg-gray-800' : ''}`}
             >
               <Icons.Layout size={14}/> View
             </button>
             {viewState.showViewMenu && (
               <div className="absolute top-full mt-2 left-0 w-40 bg-[#161b22] border border-gray-700 rounded shadow-xl py-1 z-50 text-xs">
                 <button 
                   onClick={() => setViewState(p => ({...p, showSidebar: !p.showSidebar, showViewMenu: false}))}
                   className="w-full text-left px-3 py-2 hover:bg-blue-600 hover:text-white flex items-center justify-between"
                 >
                   <span>Sidebar</span>
                   {viewState.showSidebar ? <Icons.Eye size={12}/> : <Icons.EyeOff size={12}/>}
                 </button>
                 <button 
                   onClick={() => setViewState(p => ({...p, showAnalysis: !p.showAnalysis, showViewMenu: false}))}
                   className="w-full text-left px-3 py-2 hover:bg-blue-600 hover:text-white flex items-center justify-between"
                 >
                   <span>Analysis Panel</span>
                   {viewState.showAnalysis ? <Icons.Eye size={12}/> : <Icons.EyeOff size={12}/>}
                 </button>
               </div>
             )}
           </div>

           <button 
             onClick={() => setViewState(p => ({...p, showSettings: true}))}
             className="flex items-center gap-1.5 px-3 py-1 rounded hover:text-white transition-colors"
           >
             <Icons.Settings size={14}/> Settings
           </button>
           
           {/* Simple file controls (no sidebar) */}
           <button
             onClick={() => {
               const name = prompt('New file name (e.g. index.tsx)');
               if (name) handleNewFile(name);
             }}
             className="flex items-center gap-1.5 px-3 py-1 rounded hover:text-white transition-colors"
           >
             <Icons.Plus size={14}/> New File
           </button>

           <button
             onClick={() => handleUploadClick()}
             className="flex items-center gap-1.5 px-3 py-1 rounded hover:text-white transition-colors"
           >
             <Icons.Upload size={14}/> Upload
           </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-500 to-purple-600 flex items-center justify-center text-xs font-bold border border-white/10">
            JS
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar removed — editor gets full width */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            if (file) handleUploadFile(file);
          }}
          className="hidden"
        />

        {/* Editor Area */}
        <div className="flex-1 flex flex-col min-w-0 bg-[#0d1117]">
          {/* Editor Tabs */}
          <div className="flex items-center bg-[#0d1117] border-b border-gray-800 overflow-x-auto no-scrollbar">
             <div className="flex overflow-x-auto no-scrollbar">
              {state.files.map(file => (
                <div 
                  key={file.id}
                  onClick={() => handleFileSelect(file.id)}
                  className={`
                    px-4 py-2 text-sm border-r border-gray-800 cursor-pointer flex items-center gap-2 min-w-fit select-none
                    ${file.id === state.activeFileId
                      ? 'bg-[#1e1e1e] text-blue-400 border-t-2 border-t-blue-500'
                      : 'text-gray-500 hover:bg-[#161b22] hover:text-gray-300 border-t-2 border-t-transparent'}
                  `}
                >
                  <Icons.FileCode
                    size={14}
                    className={file.id === state.activeFileId ? 'text-blue-400' : 'text-gray-600'}
                  />
                  {file.name}
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeleteFile(file.id); }}
                    className="ml-1 opacity-0 hover:opacity-100 group-hover:opacity-100 text-gray-500 hover:text-red-400"
                  >
                    <Icons.Close size={12} />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 px-3 py-1">
              <button
                onClick={handleRun}
                className="inline-flex items-center gap-1 px-3 py-1 rounded text-xs bg-emerald-600 hover:bg-emerald-500 text-white"
              >
                <Icons.Play className="w-3 h-3" />
                Run
              </button>
            </div>
          </div>
          
          {/* Actual Editor + Terminal */}
          <div className="flex-1 min-h-0 flex flex-col">
            <div className="flex-1 min-h-0">
              {state.files.length > 0 ? (
                <CodeEditor
                  code={activeFile.content}
                  language={activeFile.language}
                  onChange={handleCodeChange}
                  issues={activeAnalysis?.issues || []}
                  fontSize={viewState.fontSize}
                  onRun={handleRun} // pass down
                />
              ) : (
                <div className="h-full flex items-center justify-center text-gray-500 text-sm">
                  No files open
                </div>
              )}
            </div>
            <Terminal
              output={terminalOutput}
              onClear={() => setTerminalOutput("")}
            />
          </div>

        </div>

        {/* Right Panel - AI Analysis */}
        {viewState.showAnalysis && (
          <div className="w-[360px] border-l border-gray-800 flex-shrink-0">
            <AnalysisPanel
              result={activeAnalysis}
              isLoading={state.isAnalyzing}
              onAnalyze={handleAnalyze}
              error={analysisError}
            />
          </div>
        )}
      </div>
      
      {/* Status Bar */}
      <div className="h-6 bg-blue-600 text-white text-[10px] px-3 flex items-center justify-between select-none">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1"><Icons.Code size={10} /> master*</span>
          <span className="opacity-70">
            {activeAnalysis?.issues.length || 0} issues found
          </span>
        </div>
        <div className="flex items-center gap-3">
          {activeFile && (
            <>
              <span>Ln {activeFile.content.split('\n').length}, Col 1</span>
              <span>UTF-8</span>
              <span>{activeFile.language.toUpperCase()}</span>
            </>
          )}
          <span className="flex items-center gap-1"><Icons.Check size={10}/> AI Ready</span>
        </div>
      </div>
    </div>
  );
}

