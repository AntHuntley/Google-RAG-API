import React, { useCallback } from 'react';
import { Upload, FileText, X } from 'lucide-react';
import { UploadedFile } from '../types';
import { fileToBase64, formatFileSize, generateId } from '../utils/fileUtils';

interface FileUploaderProps {
  onFilesAdded: (files: UploadedFile[]) => void;
}

const FileUploader: React.FC<FileUploaderProps> = ({ onFilesAdded }) => {
  const handleFileChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      const newFiles: UploadedFile[] = [];
      
      for (let i = 0; i < event.target.files.length; i++) {
        const file = event.target.files[i];
        // Basic validation
        if (file.type !== 'application/pdf' && !file.type.startsWith('text/')) {
          alert(`Skipping ${file.name}: Only PDF and Text files are supported.`);
          continue;
        }

        try {
          const base64 = await fileToBase64(file);
          newFiles.push({
            id: generateId(),
            name: file.name,
            type: file.type,
            size: file.size,
            data: base64
          });
        } catch (err) {
          console.error(`Failed to process ${file.name}`, err);
        }
      }

      if (newFiles.length > 0) {
        onFilesAdded(newFiles);
      }
      
      // Reset input
      event.target.value = '';
    }
  }, [onFilesAdded]);

  return (
    <div className="w-full">
      <label 
        htmlFor="file-upload" 
        className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-slate-600 rounded-lg cursor-pointer bg-slate-800/50 hover:bg-slate-700/50 transition-colors group"
      >
        <div className="flex flex-col items-center justify-center pt-5 pb-6">
          <Upload className="w-8 h-8 mb-3 text-slate-400 group-hover:text-blue-400 transition-colors" />
          <p className="mb-1 text-sm text-slate-400">
            <span className="font-semibold">Click to upload</span> or drag and drop
          </p>
          <p className="text-xs text-slate-500">PDF, TXT, MD (Max 10MB)</p>
        </div>
        <input 
          id="file-upload" 
          type="file" 
          className="hidden" 
          multiple 
          accept=".pdf,.txt,.md,.json,.csv"
          onChange={handleFileChange} 
        />
      </label>
    </div>
  );
};

export default FileUploader;
