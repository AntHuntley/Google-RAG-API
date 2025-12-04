import React, { useState, useRef, useEffect } from 'react';
import { UploadedFile, Message, ChatState } from './types';
import Sidebar from './components/Sidebar';
import MessageBubble from './components/MessageBubble';
import { sendMessageToGemini, resetChat } from './services/geminiService';
import { generateId } from './utils/fileUtils';
import { Send, Menu, RefreshCw, StopCircle } from 'lucide-react';

const App: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  // We keep track of which files have been sent to the model's context already
  // in a real app, but for this simplified "Long Context RAG", we will send new files
  // in the next turn if they haven't been introduced.
  // Actually, to keep it robust and simple: we will just collect "pending" files.
  const [pendingFiles, setPendingFiles] = useState<UploadedFile[]>([]);
  
  const [chatState, setChatState] = useState<ChatState>({
    isLoading: false,
    history: [],
    error: null,
  });
  
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const toggleSidebar = () => setIsSidebarOpen(!isSidebarOpen);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatState.history]);

  // Handle adding files
  const handleAddFiles = (newFiles: UploadedFile[]) => {
    setFiles(prev => [...prev, ...newFiles]);
    setPendingFiles(prev => [...prev, ...newFiles]);
  };

  // Handle removing files
  const handleRemoveFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
    // Also remove from pending if it hasn't been sent yet
    setPendingFiles(prev => prev.filter(f => f.id !== id));
    // Note: If a file is removed from UI but was already sent to chat context, 
    // it technically remains in the model's history context until chat reset.
  };

  // Handle clearing chat
  const handleResetChat = () => {
    if (window.confirm("Are you sure you want to clear the conversation?")) {
      resetChat();
      setChatState({
        isLoading: false,
        history: [],
        error: null
      });
      // When resetting chat, all current files effectively become "pending" again 
      // because the new chat session hasn't seen them.
      setPendingFiles([...files]);
    }
  };

  const handleSendMessage = async () => {
    if ((!inputValue.trim() && pendingFiles.length === 0) || chatState.isLoading) return;

    const userText = inputValue.trim();
    setInputValue('');
    
    // Optimistic UI update
    const userMessage: Message = {
      id: generateId(),
      role: 'user',
      text: userText || (pendingFiles.length > 0 ? `[Uploaded ${pendingFiles.length} file(s)]` : ''),
      timestamp: Date.now()
    };

    setChatState(prev => ({
      ...prev,
      history: [...prev.history, userMessage],
      isLoading: true,
      error: null
    }));

    try {
      // Send pending files and text
      // We consume pendingFiles here
      const filesToSend = [...pendingFiles];
      setPendingFiles([]); // Clear pending queue immediately

      // If we are sending files but no text, we need to prompt the model to acknowledge them
      let promptText = userText;
      if (filesToSend.length > 0 && !userText) {
        promptText = "I have uploaded some documents. Please analyze them and tell me what they are about.";
      }

      const responseText = await sendMessageToGemini(promptText, filesToSend);

      const botMessage: Message = {
        id: generateId(),
        role: 'model',
        text: responseText,
        timestamp: Date.now()
      };

      setChatState(prev => ({
        ...prev,
        history: [...prev.history, botMessage],
        isLoading: false
      }));

    } catch (error: any) {
      setChatState(prev => ({
        ...prev,
        isLoading: false,
        history: [...prev.history, {
          id: generateId(),
          role: 'model',
          text: `Error: ${error.message}`,
          timestamp: Date.now(),
          isError: true
        }]
      }));
      // If error, we might want to put pending files back? 
      // For simplicity, we assume user will retry upload or just type again.
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-950">
      {/* Sidebar Overlay for Mobile */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-10 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <Sidebar 
        files={files} 
        onAddFiles={handleAddFiles} 
        onRemoveFile={handleRemoveFile} 
        isOpen={isSidebarOpen} 
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 h-full relative">
        {/* Header */}
        <header className="h-16 border-b border-slate-800 bg-slate-900/50 backdrop-blur flex items-center justify-between px-4 z-10">
          <div className="flex items-center gap-3">
            <button 
              onClick={toggleSidebar}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-md transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">
              Gemini RAG
            </h1>
          </div>
          <button 
            onClick={handleResetChat}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-md transition-colors flex items-center gap-2 text-sm"
            title="Clear conversation"
          >
            <RefreshCw className="w-4 h-4" />
            <span className="hidden sm:inline">New Chat</span>
          </button>
        </header>

        {/* Chat Area */}
        <div className="flex-1 overflow-y-auto p-4 scroll-smooth">
          <div className="max-w-3xl mx-auto min-h-full flex flex-col">
            {chatState.history.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center opacity-70 mt-20 md:mt-0">
                <div className="w-20 h-20 bg-slate-800 rounded-2xl flex items-center justify-center mb-6 shadow-xl border border-slate-700">
                  <RefreshCw className="w-10 h-10 text-blue-500 animate-[spin_10s_linear_infinite]" /> 
                </div>
                <h2 className="text-2xl font-bold text-white mb-2">Upload & Ask</h2>
                <p className="text-slate-400 max-w-md">
                  Upload PDF or Text documents to the Knowledge Base on the left, then ask questions. 
                  Gemini will analyze the content instantly.
                </p>
              </div>
            ) : (
              <div className="py-6">
                {chatState.history.map(msg => (
                  <MessageBubble key={msg.id} message={msg} />
                ))}
                {chatState.isLoading && (
                   <div className="flex w-full mb-6 justify-start animate-pulse">
                     <div className="flex items-start gap-3">
                       <div className="w-8 h-8 rounded-full bg-emerald-600/50 flex items-center justify-center">
                         <div className="w-2 h-2 bg-white rounded-full animate-bounce" />
                       </div>
                       <div className="bg-slate-800/50 border border-slate-700/50 px-4 py-3 rounded-2xl rounded-tl-sm">
                         <span className="text-sm text-slate-400">Analyzing documents...</span>
                       </div>
                     </div>
                   </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
        </div>

        {/* Input Area */}
        <div className="p-4 border-t border-slate-800 bg-slate-900">
          <div className="max-w-3xl mx-auto">
            {pendingFiles.length > 0 && (
                <div className="mb-2 flex items-center gap-2 text-xs text-blue-400 bg-blue-900/20 px-3 py-1.5 rounded-full w-fit">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                    </span>
                    {pendingFiles.length} new file(s) will be added to context on next message
                </div>
            )}
            <div className="relative flex items-end gap-2 bg-slate-800 p-2 rounded-xl border border-slate-700 focus-within:border-blue-500/50 focus-within:ring-1 focus-within:ring-blue-500/20 transition-all shadow-lg">
              <textarea
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask something about your documents..."
                className="w-full bg-transparent text-slate-200 placeholder-slate-500 text-sm md:text-base p-2 resize-none focus:outline-none max-h-32 min-h-[44px]"
                rows={1}
                style={{ height: 'auto', minHeight: '44px' }}
                // Auto-grow
                onInput={(e) => {
                    const target = e.target as HTMLTextAreaElement;
                    target.style.height = 'auto';
                    target.style.height = target.scrollHeight + 'px';
                }}
              />
              <button
                onClick={handleSendMessage}
                disabled={chatState.isLoading || (!inputValue.trim() && pendingFiles.length === 0)}
                className={`p-3 rounded-lg flex-shrink-0 transition-all duration-200 ${
                  chatState.isLoading || (!inputValue.trim() && pendingFiles.length === 0)
                    ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                    : 'bg-blue-600 text-white hover:bg-blue-500 shadow-lg shadow-blue-500/20'
                }`}
              >
                {chatState.isLoading ? (
                   <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                   <Send className="w-5 h-5" />
                )}
              </button>
            </div>
            <p className="text-center text-xs text-slate-600 mt-2">
              Gemini 2.5 Flash • 1M Context Window • Private Session
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
