// Line-level issue used by the editor and panel
export interface CodeIssue {
  line: number;
  message: string;
  severity: 'critical' | 'warning' | 'info';
  suggestion?: string;
}

// Main result returned from your debugging model
export interface AnalysisResult {
  // 4 core sections from the model
  errorSummary: string;      // high-level description of the problem
  suggestedFix: string;      // textual description / steps to fix
  fixedCode: string;         // full corrected code
  explanation: string;       // why this fix works, concepts involved

  // Optional extras for UX
  issues?: CodeIssue[];      // per-line issues for highlights
  bestPractices?: string[];  // bullet points to show in the panel
}

// Single file in the project
export interface File {
  id: string;
  name: string;
  language: 'typescript' | 'javascript' | 'python' | 'css' | 'html' | 'json';
  content: string;
}

// Global editor/application state
export interface EditorState {
  activeFileId: string;
  files: File[];
  isAnalyzing: boolean;
  // Map fileId -> latest analysis result
  analysis: Record<string, AnalysisResult | null>;
}

export type NodeType = 'file' | 'folder';

export interface BaseNode {
  id: string;
  name: string;
  type: NodeType;
}

export interface FileNode extends BaseNode {
  type: 'file';
  language: 'typescript' | 'javascript' | 'python' | 'css' | 'html' | 'json';
  content: string;
}

export interface FolderNode extends BaseNode {
  type: 'folder';
  children: TreeNode[];
}

export type TreeNode = FileNode | FolderNode;

// EditorState now uses a flat list of opened files, but root is a folder:
export interface EditorState {
  activeFileId: string;
  root: FolderNode;           // project root tree
  isAnalyzing: boolean;
  analysis: Record<string, AnalysisResult | null>;
}


