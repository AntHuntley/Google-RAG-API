import React from 'react';
import { UploadedFile } from '../types';
import { FileText, Trash2, Database, AlertCircle } from 'lucide-react';
import FileUploader from './FileUploader';
import { formatFileSize } from '../utils/fileUtils';

interface SidebarProps {
  files: UploadedFile[];
  onAddFiles: (files: UploadedFile[]) => void;
  onRemoveFile: (id: string) => void;
  isOpen: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ files, onAddFiles, onRemoveFile, isOpen }) => {
  return (
    <div className={`${isOpen ? 'w-80 translate-x-0' : 'w-0 -translate-x-full'} fixed md:relative z-20 h-full bg-slate-900 border-r border-slate-700 transition-all duration-300 ease-in-out flex flex-col overflow-hidden`}>
      <div className="p-4 border-b border-slate-800 flex items-center space-x-2">
        <Database className="w-5 h-5 text-blue-400" />
        <h2 className="text-lg font-semibold text-white">Knowledge Base</h2>
      </div>

      <div className="p-4 flex-1 overflow-y-auto">
        <div className="mb-6">
          <FileUploader onFilesAdded={onAddFiles} />
        </div>

        <div>
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 px-1">
            Documents ({files.length})
          </h3>
          
          {files.length === 0 ? (
            <div className="text-center py-8 px-4 border border-slate-800 rounded-lg bg-slate-800/30">
              <p className="text-slate-500 text-sm">No documents uploaded.</p>
              <p className="text-slate-600 text-xs mt-1">Upload PDFs or text files to start chatting with them.</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {files.map((file) => (
                <li key={file.id} className="group flex items-center justify-between p-3 bg-slate-800 rounded-md border border-slate-700 hover:border-blue-500/50 transition-all">
                  <div className="flex items-center space-x-3 overflow-hidden">
                    <div className="bg-blue-900/30 p-2 rounded text-blue-400">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-200 truncate" title={file.name}>
                        {file.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {formatFileSize(file.size)}
                      </p>
                    </div>
                  </div>
                  <button 
                    onClick={() => onRemoveFile(file.id)}
                    className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-400/10 rounded transition-colors opacity-0 group-hover:opacity-100"
                    title="Remove file"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      
      <div className="p-4 border-t border-slate-800 bg-slate-900/50">
         <div className="flex items-start space-x-2 text-xs text-slate-500">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <p>Documents are processed in-memory within the browser context using Gemini's long-context window.</p>
         </div>
      </div>
    </div>
  );
};

export default Sidebar;
