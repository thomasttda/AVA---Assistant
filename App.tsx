import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Menu, X, MessageCircle, Moon, Sun, Grid2X2, 
  ExternalLink, ArrowLeft, Image as ImageIcon, Video, FileText, Database,
  ChevronRight, Star, History, Trash2, Mic, Sparkles, MessageSquare, Plus, PlusCircle,
  Clapperboard, Copy, BarChart3, Calculator, Wind, Smile, Layers, Palette, Brush, User, Search, Pin, Film
} from 'lucide-react';
import { 
  AppView, AICategory, AITool, ChatSession, ChatMessage 
} from './types';
import { 
  AVATAR_LIGHT_URL, AVATAR_DARK_URL, USER_NAME, SMOKE_EFFECT_URL,
  DIRECT_AI_TOOLS, CATEGORY_TOOLS, SUGGESTED_TOOLS 
} from './constants';
import GeminiChat from './components/GeminiChat';
import LiveAudio from './components/LiveAudio';
import ImageGenerator from './components/ImageGenerator';
import VideoGenerator from './components/VideoGenerator';

const App: React.FC = () => {
  // --- State ---
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [view, setView] = useState<AppView>(AppView.HOME);
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  
  // Slide-ins
  const [isAiSelectorOpen, setAiSelectorOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<AICategory | null>(null);
  const [isAddToolSheetOpen, setAddToolSheetOpen] = useState(false);
  
  // WebView State
  const [currentWebUrl, setCurrentWebUrl] = useState<string>('');
  const [currentWebTitle, setCurrentWebTitle] = useState<string>('');

  // Favorites State
  const [favorites, setFavorites] = useState<string[]>([]);
  
  // History State
  const [chatHistory, setChatHistory] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);

  // User Added Tools State
  const [userAddedTools, setUserAddedTools] = useState<Record<string, AITool[]>>({});

  // Error handling for images
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  // --- Initialization & Persistence ---

  useEffect(() => {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setTheme('dark');
    }
    
    const savedFavs = localStorage.getItem('ava_favorites');
    if (savedFavs) {
      try { setFavorites(JSON.parse(savedFavs)); } catch (e) {}
    }

    const savedHistory = localStorage.getItem('ava_history');
    if (savedHistory) {
      try { setChatHistory(JSON.parse(savedHistory)); } catch (e) {}
    }

    const savedTools = localStorage.getItem('ava_user_tools');
    if (savedTools) {
      try { setUserAddedTools(JSON.parse(savedTools)); } catch (e) {}
    }
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => { localStorage.setItem('ava_favorites', JSON.stringify(favorites)); }, [favorites]);
  useEffect(() => { localStorage.setItem('ava_history', JSON.stringify(chatHistory)); }, [chatHistory]);
  useEffect(() => { localStorage.setItem('ava_user_tools', JSON.stringify(userAddedTools)); }, [userAddedTools]);

  // --- Logic Helpers ---

  const toggleTheme = () => setTheme(prev => prev === 'light' ? 'dark' : 'light');

  const toggleFavorite = (toolName: string) => {
    setFavorites(prev => prev.includes(toolName) ? prev.filter(n => n !== toolName) : [...prev, toolName]);
  };

  const isFavorite = (toolName: string) => favorites.includes(toolName);

  const handleAddTool = (tool: AITool) => {
    if (!selectedCategory) return;
    setUserAddedTools(prev => {
      const currentTools = prev[selectedCategory] || [];
      if (currentTools.some(t => t.name === tool.name)) return prev;
      return { ...prev, [selectedCategory]: [...currentTools, tool] };
    });
    setAddToolSheetOpen(false);
  };

  const handleImageError = (toolName: string) => {
    setImgErrors(prev => ({...prev, [toolName]: true}));
  };

  // --- History Management ---

  const createNewSession = (): string => {
    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: 'Nova Conversa',
      messages: [],
      timestamp: Date.now()
    };
    setCurrentSessionId(newSession.id);
    return newSession.id;
  };

  const handleUpdateSession = (sessionId: string, messages: ChatMessage[]) => {
    setChatHistory(prev => {
      const existingIndex = prev.findIndex(s => s.id === sessionId);
      const firstUserMsg = messages.find(m => m.role === 'user');
      const title = firstUserMsg 
        ? (firstUserMsg.text.length > 30 ? firstUserMsg.text.substring(0, 30) + '...' : firstUserMsg.text)
        : 'Nova Conversa';
      const updatedSession: ChatSession = { id: sessionId, title, messages, timestamp: Date.now() };

      if (existingIndex >= 0) {
        const newHistory = [...prev];
        newHistory[existingIndex] = updatedSession;
        newHistory.sort((a, b) => b.timestamp - a.timestamp);
        return newHistory;
      } else {
        return [updatedSession, ...prev];
      }
    });
  };

  const deleteSession = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setChatHistory(prev => prev.filter(s => s.id !== id));
  };

  // --- Navigation Handlers ---

  const handleAskQuestionClick = () => setAiSelectorOpen(true);

  const handleSelectAiTool = (tool: AITool) => {
    setAiSelectorOpen(false);
    setSelectedCategory(null);
    setAddToolSheetOpen(false);
    
    if (tool.name === 'Gemini' || tool.isIntegrated) {
      createNewSession();
      setView(AppView.GEMINI_CHAT);
    } else if (tool.name === 'AVA Image Gen') {
      setView(AppView.IMAGE_GENERATOR);
    } else if (tool.name === 'AVA Video Gen') {
      setView(AppView.VIDEO_GENERATOR);
    } else {
      setCurrentWebUrl(tool.url);
      setCurrentWebTitle(tool.name);
      setView(AppView.WEBVIEW);
    }
  };

  const openPinterest = () => {
    setCurrentWebUrl('https://www.pinterest.com');
    setCurrentWebTitle('Pinterest');
    setView(AppView.WEBVIEW);
    setSidebarOpen(false);
  };

  const openHistorySession = (session: ChatSession) => {
    setCurrentSessionId(session.id);
    setView(AppView.GEMINI_CHAT);
    setSidebarOpen(false);
  };

  const goHome = () => {
    setView(AppView.HOME);
    setAiSelectorOpen(false);
    setSelectedCategory(null);
    setSidebarOpen(false);
    setAddToolSheetOpen(false);
  };

  // --- Render Helpers ---

  const renderIcon = (name?: string, size = 24) => {
    switch (name) {
      case 'Image': return <ImageIcon size={size} />;
      case 'Video': return <Video size={size} />;
      case 'Film': return <Clapperboard size={size} />;
      case 'Clapperboard': return <Clapperboard size={size} />;
      case 'MessageSquare': return <MessageSquare size={size} />;
      case 'MessageCircle': return <MessageCircle size={size} />;
      case 'FileText': return <FileText size={size} />;
      case 'Copy': return <Copy size={size} />;
      case 'BarChart': return <BarChart3 size={size} />;
      case 'Database': return <Database size={size} />;
      case 'Calculator': return <Calculator size={size} />;
      case 'Search': return <Search size={size} />;
      case 'Layers': return <Layers size={size} />;
      case 'Palette': return <Palette size={size} />;
      case 'Brush': return <Brush size={size} />;
      case 'User': return <User size={size} />;
      case 'Wind': return <Wind size={size} />;
      case 'Zap': return <Sparkles size={size} />;
      case 'Smile': return <Smile size={size} />;
      case 'Sparkles': return <Sparkles size={size} />;
      case 'Pin': return <Pin size={size} />;
      default: return <ExternalLink size={size} />;
    }
  };

  const renderCategoryIcon = (category: AICategory) => {
    switch(category) {
      case AICategory.IMAGES: return <ImageIcon className="text-pink-500" />;
      case AICategory.VIDEOS: return <Video className="text-purple-500" />;
      case AICategory.TEXT: return <FileText className="text-blue-500" />;
      case AICategory.DATA: return <Database className="text-green-500" />;
    }
  };

  // --- Views ---

  if (view === AppView.GEMINI_CHAT) {
    const currentSession = chatHistory.find(s => s.id === currentSessionId);
    return (
      <GeminiChat 
        onBack={goHome} 
        isDarkMode={theme === 'dark'}
        sessionId={currentSessionId || 'new'}
        initialMessages={currentSession?.messages}
        onMessagesUpdate={handleUpdateSession}
        isFavorite={false} // Placeholder
        onToggleFavorite={() => {}} // Placeholder
      />
    );
  }

  if (view === AppView.LIVE_CHAT) {
    return (
      <LiveAudio 
        onBack={goHome}
        isDarkMode={theme === 'dark'}
      />
    );
  }

  if (view === AppView.IMAGE_GENERATOR) {
    return (
      <ImageGenerator
        onBack={() => {
          setView(AppView.HOME);
          setSelectedCategory(AICategory.IMAGES); // Return to category
          setAiSelectorOpen(true);
        }}
        isDarkMode={theme === 'dark'}
      />
    );
  }

  if (view === AppView.VIDEO_GENERATOR) {
    return (
      <VideoGenerator
        onBack={() => {
          setView(AppView.HOME);
          setSelectedCategory(AICategory.VIDEOS); // Return to category
          setAiSelectorOpen(true);
        }}
        isDarkMode={theme === 'dark'}
      />
    );
  }

  if (view === AppView.WEBVIEW) {
    return (
      <div className="flex flex-col h-full bg-white dark:bg-slate-900 view-transition">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-slate-900/80 backdrop-blur sticky top-0 flex items-center justify-between z-10">
          <div className="flex items-center">
            <button onClick={goHome} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 transition mr-2">
              <ArrowLeft className="w-6 h-6 text-gray-700 dark:text-gray-200" />
            </button>
            <h2 className="font-bold text-gray-800 dark:text-white truncate max-w-[200px]">{currentWebTitle}</h2>
          </div>
          <a href={currentWebUrl} target="_blank" rel="noreferrer" className="p-2 text-primary">
            <ExternalLink size={20} />
          </a>
        </div>
        <div className="flex-1 w-full h-full relative">
          <iframe 
            src={currentWebUrl} 
            title={currentWebTitle}
            className="w-full h-full border-none"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          />
        </div>
      </div>
    );
  }

  if (view === AppView.HISTORY) {
    // ... history logic handled within Menu Overlay usually, but if separate view:
    // For now history is overlay/sidebar logic, but if explicit view needed:
    return <div onClick={goHome}>Voltar</div>;
  }

  // --- Main Home View ---

  return (
    <div className={`flex flex-col h-full bg-lightBg dark:bg-darkBg transition-colors duration-300 relative overflow-hidden`}>
      
      {/* Sidebar Overlay */}
      {isSidebarOpen && (
        <div className="absolute inset-0 z-50 flex">
          <div className="w-3/4 max-w-xs h-full bg-white dark:bg-slate-900 shadow-2xl flex flex-col relative overflow-hidden">
             {/* Smoke Effect at bottom of sidebar */}
             <img 
               src={SMOKE_EFFECT_URL} 
               alt="" 
               className="absolute bottom-[-40px] left-0 w-full z-0 opacity-50 dark:opacity-30 mix-blend-multiply dark:mix-blend-screen pointer-events-none"
             />

             <div className="relative z-10 flex flex-col h-full">
                <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                  <h2 className="text-xl font-bold text-primary">Menu</h2>
                  <button onClick={() => setSidebarOpen(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full">
                    <X className="w-6 h-6 dark:text-white" />
                  </button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-4 space-y-2">
                  <button 
                    onClick={goHome}
                    className="flex items-center w-full p-3 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition text-gray-700 dark:text-gray-200"
                  >
                    <Grid2X2 className="w-5 h-5 mr-3" /> Início
                  </button>
                  <button className="flex items-center w-full p-3 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition text-gray-700 dark:text-gray-200">
                    <Star className="w-5 h-5 mr-3" /> Favoritos
                  </button>
                  
                  <div className="pt-4 pb-2">
                    <p className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Histórico</p>
                    {chatHistory.length === 0 ? (
                      <p className="px-3 text-sm text-gray-400 italic">Nenhuma conversa recente</p>
                    ) : (
                      chatHistory.map((session) => (
                        <div key={session.id} className="flex items-center justify-between group">
                          <button 
                            onClick={() => openHistorySession(session)}
                            className="flex-1 text-left p-3 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-800 transition text-sm text-gray-700 dark:text-gray-300 truncate"
                          >
                            <MessageSquare className="w-4 h-4 inline mr-2 opacity-70" />
                            {session.title}
                          </button>
                          <button 
                            onClick={(e) => deleteSession(e, session.id)}
                            className="p-2 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                  
                  <div className="border-t border-gray-100 dark:border-gray-800 my-2"></div>
                  
                  <button 
                    onClick={openPinterest}
                    className="flex items-center w-full p-3 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 transition text-red-600 dark:text-red-400"
                  >
                    <Pin className="w-5 h-5 mr-3" /> Inspiração (Pinterest)
                  </button>

                  <button 
                    onClick={() => setView(AppView.LIVE_CHAT)}
                    className="flex items-center w-full p-3 rounded-xl hover:bg-purple-50 dark:hover:bg-purple-900/20 transition text-purple-600 dark:text-purple-400 mt-2"
                  >
                     <Mic className="w-5 h-5 mr-3" /> Modo Voz (Live)
                  </button>
                </div>

                <div className="p-4 border-t border-gray-100 dark:border-gray-800">
                   <div className="flex items-center justify-between">
                     <span className="text-sm text-gray-500">Tema</span>
                     <button 
                       onClick={toggleTheme} 
                       className="p-2 rounded-full bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-yellow-400 transition"
                     >
                       {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
                     </button>
                   </div>
                </div>
             </div>
          </div>
          <div className="flex-1 bg-black/50 backdrop-blur-sm" onClick={() => setSidebarOpen(false)}></div>
        </div>
      )}

      {/* Main Home Content */}
      <div className="flex-1 flex flex-col overflow-y-auto pt-20 pb-32 no-scrollbar view-transition">
        
        {/* Header Toggle */}
        <div className="absolute top-0 left-0 right-0 p-4 flex justify-between items-center z-10">
          <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-full bg-white/80 dark:bg-slate-800/80 backdrop-blur shadow-sm">
            <Menu className="w-6 h-6 text-gray-700 dark:text-white" />
          </button>
        </div>

        {/* Hero Section */}
        <div className="flex flex-col items-center justify-center mt-4 px-6 text-center">
          
          {/* Avatar with Effects */}
          <div className="relative mb-8 group">
            
            {/* Background Glow - Enhanced Gradient */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-gradient-to-tr from-violet-500 via-fuchsia-500 to-indigo-500 rounded-full blur-[80px] opacity-40 dark:opacity-60 animate-pulse"></div>
            
            {/* Avatar Image (Full, No Crop) */}
            <img 
              src={theme === 'dark' ? AVATAR_DARK_URL : AVATAR_LIGHT_URL} 
              alt="Ava" 
              className="relative z-10 h-72 w-auto object-contain drop-shadow-2xl transition-transform duration-700 hover:scale-105"
            />

            {/* Smoke/Genie Effect Logic */}
            {/* CSS-based smoke */}
            <div className="absolute -bottom-8 -left-8 -right-8 h-32 bg-gradient-to-t from-purple-400 via-pink-400 to-transparent blur-2xl opacity-40 z-20 pointer-events-none mix-blend-screen"></div>
            
            {/* Image-based smoke overlay */}
            <img 
               src={SMOKE_EFFECT_URL} 
               alt="" 
               className="absolute -bottom-12 left-1/2 -translate-x-1/2 w-[130%] max-w-none z-30 opacity-80 mix-blend-screen pointer-events-none"
            />
          </div>

          <h1 className="text-3xl font-bold text-gray-800 dark:text-white mb-2 relative z-10">
            Olá {USER_NAME},
          </h1>
          <p className="text-gray-600 dark:text-gray-300 mb-8 relative z-10">em que posso te servir hoje?</p>

          {/* Butterfly Animation */}
          <div className="absolute top-40 left-1/2 pointer-events-none animate-butterfly-fly opacity-0">
             <div className="w-8 h-8 animate-butterfly-flap text-pink-400 filter drop-shadow-[0_0_5px_rgba(236,72,153,0.8)]">
               <svg viewBox="0 0 24 24" fill="currentColor">
                 <path d="M12 3c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 14c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-1.8-9.8c-.6-.3-1.4 0-1.7.6-.3.6 0 1.4.6 1.7.6.3 1.4 0 1.7-.6.3-.6 0-1.4-.6-1.7zm3.6 0c-.6.3-.9 1.1-.6 1.7.3.6 1.1.9 1.7.6.6-.3.9-1.1.6-1.7-.3-.6-1.1-.9-1.7-.6z" />
                 <path d="M21.5 9.5c-.7-.5-1.6-.4-2.1.3l-1 1.4c-.4.5-.3 1.2.2 1.7.5.4 1.2.3 1.7-.2l1-1.4c.5-.7.4-1.6-.3-2.1-.5-.4-1.2-.3-1.7.2l-.1.1zM5.6 11.2l-1-1.4c-.5-.7-1.4-.8-2.1-.3-.7.5-.8 1.4-.3 2.1l.1.1c.5.4 1.2.3 1.7-.2.5-.5.6-1.2.2-1.7l-1 1.4c.4-.6 1.2-.5 1.7.2.5.5.4 1.2-.3 1.7z" opacity="0.6"/>
               </svg>
             </div>
          </div>

          {/* Main Action Buttons */}
          <div className="flex flex-col gap-4 w-full max-w-xs relative z-10">
            <button 
              onClick={handleAskQuestionClick}
              className="flex items-center justify-center p-4 bg-primary text-white rounded-2xl shadow-lg shadow-primary/30 hover:scale-[1.02] active:scale-95 transition-all group"
            >
              <MessageCircle className="w-6 h-6 mr-3 group-hover:rotate-12 transition-transform" />
              <span className="font-semibold text-lg">Fazer uma pergunta</span>
            </button>

            <button 
              onClick={() => setAiSelectorOpen(true)}
              className="flex items-center justify-center p-4 bg-secondary text-white rounded-2xl shadow-lg shadow-secondary/30 hover:scale-[1.02] active:scale-95 transition-all group"
            >
              <Grid2X2 className="w-6 h-6 mr-3 group-hover:rotate-12 transition-transform" />
              <span className="font-semibold text-lg">Escolher IA</span>
            </button>
            
            {/* Live Audio Shortcut */}
            <button 
              onClick={() => setView(AppView.LIVE_CHAT)}
              className="mt-2 flex items-center justify-center p-3 bg-white/10 dark:bg-slate-800/50 backdrop-blur-md border border-gray-200 dark:border-gray-700 text-gray-800 dark:text-white rounded-xl hover:bg-white/20 dark:hover:bg-slate-700/50 transition-all"
            >
               <Mic className="w-5 h-5 mr-2 text-red-500 animate-pulse" />
               <span className="font-medium">Conversar por Voz (Live)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Fixed Bottom Marquee (Infinite Scroll) */}
      <div className="fixed bottom-0 left-0 right-0 h-24 bg-white/10 dark:bg-slate-900/40 backdrop-blur-md border-t border-white/20 z-40 flex items-center overflow-hidden">
         <div className="animate-scroll-x flex items-center gap-8 whitespace-nowrap pl-4">
             {/* Combine all tools for the marquee */}
             {[...DIRECT_AI_TOOLS, ...Object.values(CATEGORY_TOOLS).flat()].map((tool, index) => (
                <div key={index} className="flex flex-col items-center justify-center min-w-[80px] opacity-70 hover:opacity-100 transition-opacity cursor-pointer" onClick={() => handleSelectAiTool(tool)}>
                   <div className="w-10 h-10 rounded-xl bg-white/90 dark:bg-slate-800 p-1.5 shadow-sm mb-1 flex items-center justify-center overflow-hidden">
                      {tool.logo ? (
                        <img 
                          src={tool.logo} 
                          alt={tool.name} 
                          className="w-full h-full object-contain"
                          onError={(e) => {
                             e.currentTarget.style.display = 'none';
                             e.currentTarget.nextElementSibling?.classList.remove('hidden');
                          }}
                        />
                      ) : null}
                      {/* Fallback icon if no logo or error */}
                      <div className={`${tool.logo ? 'hidden' : ''} text-gray-600 dark:text-gray-300`}>
                         {renderIcon(tool.iconName || 'Zap', 20)}
                      </div>
                   </div>
                   <span className="text-[10px] font-medium text-gray-800 dark:text-white truncate max-w-full">{tool.name}</span>
                </div>
             ))}
             {/* Duplicate for seamless loop */}
             {[...DIRECT_AI_TOOLS, ...Object.values(CATEGORY_TOOLS).flat()].map((tool, index) => (
                <div key={`dup-${index}`} className="flex flex-col items-center justify-center min-w-[80px] opacity-70 hover:opacity-100 transition-opacity cursor-pointer" onClick={() => handleSelectAiTool(tool)}>
                   <div className="w-10 h-10 rounded-xl bg-white/90 dark:bg-slate-800 p-1.5 shadow-sm mb-1 flex items-center justify-center overflow-hidden">
                      {tool.logo ? (
                        <img 
                          src={tool.logo} 
                          alt={tool.name} 
                          className="w-full h-full object-contain"
                          onError={(e) => {
                             e.currentTarget.style.display = 'none';
                             e.currentTarget.nextElementSibling?.classList.remove('hidden');
                          }}
                        />
                      ) : null}
                      <div className={`${tool.logo ? 'hidden' : ''} text-gray-600 dark:text-gray-300`}>
                         {renderIcon(tool.iconName || 'Zap', 20)}
                      </div>
                   </div>
                   <span className="text-[10px] font-medium text-gray-800 dark:text-white truncate max-w-full">{tool.name}</span>
                </div>
             ))}
         </div>
      </div>

      {/* Slide-in: AI Selector / Categories */}
      {isAiSelectorOpen && (
        <div className="absolute inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-sm transition-opacity">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl shadow-2xl h-[85%] w-full flex flex-col animate-fade-in-up overflow-hidden">
            
            {/* Sheet Header */}
            <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-white dark:bg-slate-900 sticky top-0 z-10">
              <div className="flex items-center">
                 {selectedCategory ? (
                   <button onClick={() => setSelectedCategory(null)} className="mr-3 p-1 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800">
                     <ArrowLeft className="w-6 h-6 dark:text-white" />
                   </button>
                 ) : null}
                 <h2 className="text-xl font-bold text-gray-800 dark:text-white">
                   {selectedCategory ? selectedCategory : 'Escolha a IA'}
                 </h2>
              </div>
              
              <div className="flex gap-2">
                {selectedCategory && (
                  <button 
                    onClick={() => setAddToolSheetOpen(true)}
                    className="p-2 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition"
                  >
                    <Plus size={24} />
                  </button>
                )}
                <button onClick={() => {setAiSelectorOpen(false); setSelectedCategory(null);}} className="p-2 rounded-full bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 transition">
                  <X className="w-6 h-6 dark:text-white" />
                </button>
              </div>
            </div>

            {/* Sheet Content */}
            <div className="flex-1 overflow-y-auto p-6 bg-gray-50 dark:bg-slate-950/50">
              
              {/* If Category Selected: Show Tools Grid */}
              {selectedCategory ? (
                <div>
                   {/* Special Actions for specific categories */}
                   {selectedCategory === AICategory.IMAGES && (
                     <button 
                       onClick={() => {
                          // Special integrated route
                          setView(AppView.IMAGE_GENERATOR);
                          setAiSelectorOpen(false);
                          setSelectedCategory(null);
                       }}
                       className="w-full mb-4 p-4 bg-gradient-to-r from-pink-500 to-rose-500 rounded-xl flex items-center justify-between text-white shadow-lg hover:shadow-pink-500/25 transition-all"
                     >
                        <div className="flex items-center gap-3">
                           <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                             <Sparkles size={24} />
                           </div>
                           <div className="text-left">
                              <div className="font-bold">Gerar com AVA (Gemini)</div>
                              <div className="text-xs opacity-80">Nano Banana Pro</div>
                           </div>
                        </div>
                        <ChevronRight />
                     </button>
                   )}

                   {selectedCategory === AICategory.VIDEOS && (
                     <button 
                       onClick={() => {
                          setView(AppView.VIDEO_GENERATOR);
                          setAiSelectorOpen(false);
                          setSelectedCategory(null);
                       }}
                       className="w-full mb-4 p-4 bg-gradient-to-r from-purple-600 to-indigo-600 rounded-xl flex items-center justify-between text-white shadow-lg hover:shadow-purple-500/25 transition-all"
                     >
                        <div className="flex items-center gap-3">
                           <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                             <Film size={24} />
                           </div>
                           <div className="text-left">
                              <div className="font-bold">Animar com AVA (Veo)</div>
                              <div className="text-xs opacity-80">Gere vídeos de imagens</div>
                           </div>
                        </div>
                        <ChevronRight />
                     </button>
                   )}

                   <div className="grid grid-cols-2 gap-4">
                      {/* Combine Default + User Added Tools */}
                      {[
                        ...CATEGORY_TOOLS[selectedCategory],
                        ...(userAddedTools[selectedCategory] || [])
                      ].map((tool, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSelectAiTool(tool)}
                          className="flex flex-col items-center p-4 bg-white dark:bg-slate-800 rounded-xl shadow-sm hover:shadow-md transition border border-gray-100 dark:border-slate-700 relative group"
                        >
                          <div className="absolute top-2 right-2 cursor-pointer z-10" onClick={(e) => { e.stopPropagation(); toggleFavorite(tool.name); }}>
                             <Star size={16} className={`${isFavorite(tool.name) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
                          </div>

                          <div className="w-12 h-12 mb-3 rounded-full overflow-hidden flex items-center justify-center bg-gray-50 dark:bg-slate-700">
                             {tool.logo && !imgErrors[tool.name] ? (
                               <img 
                                 src={tool.logo} 
                                 alt={tool.name} 
                                 className="w-full h-full object-contain"
                                 onError={() => handleImageError(tool.name)}
                               />
                             ) : (
                               <div className="text-gray-500 dark:text-gray-300">
                                 {renderIcon(tool.iconName || 'Zap')}
                               </div>
                             )}
                          </div>
                          <span className="font-semibold text-gray-800 dark:text-white text-sm">{tool.name}</span>
                        </button>
                      ))}
                   </div>
                </div>
              ) : (
                /* Main Selector: Direct Options + Categories */
                <div className="space-y-6">
                  
                  {/* Direct Options */}
                  <div>
                    <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">Assistentes Diretos</h3>
                    <div className="grid grid-cols-2 gap-3">
                      {DIRECT_AI_TOOLS.map((tool, idx) => (
                        <button 
                          key={idx}
                          onClick={() => handleSelectAiTool(tool)}
                          className="flex items-center p-3 bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 shadow-sm hover:shadow-md transition"
                        >
                          <div className="w-8 h-8 mr-3 rounded-full overflow-hidden flex items-center justify-center bg-gray-50">
                             {tool.logo ? <img src={tool.logo} alt="" className="w-full h-full object-contain" /> : <div className="bg-primary rounded-full w-full h-full"></div>}
                          </div>
                          <span className="font-medium text-gray-800 dark:text-white text-sm">{tool.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Categories */}
                  <div>
                    <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">Categorias</h3>
                    <div className="grid grid-cols-2 gap-4">
                      {Object.values(AICategory).map((cat) => (
                        <button
                          key={cat}
                          onClick={() => setSelectedCategory(cat)}
                          className="flex flex-col items-center justify-center p-6 bg-white dark:bg-slate-800 rounded-2xl border-2 border-transparent hover:border-primary/20 shadow-md hover:shadow-xl transition-all aspect-square group"
                        >
                          <div className="mb-4 p-4 bg-gray-50 dark:bg-slate-700 rounded-full group-hover:scale-110 transition-transform">
                             {renderCategoryIcon(cat)}
                          </div>
                          <span className="font-bold text-gray-800 dark:text-white">{cat}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Slide-in: Add Tool (Suggestion) Sheet */}
      {isAddToolSheetOpen && selectedCategory && (
        <div className="absolute inset-0 z-[60] flex flex-col justify-end bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-t-3xl shadow-2xl h-[70%] w-full flex flex-col animate-fade-in-up">
            <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-800 dark:text-white">Adicionar em {selectedCategory}</h3>
              <button onClick={() => setAddToolSheetOpen(false)} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800">
                <X className="w-5 h-5 dark:text-white" />
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-4">
              <p className="text-sm text-gray-500 mb-4">Selecione uma IA sugerida para adicionar à sua lista:</p>
              
              <div className="space-y-3">
                {SUGGESTED_TOOLS[selectedCategory]?.map((tool, idx) => {
                  const alreadyAdded = userAddedTools[selectedCategory]?.some(t => t.name === tool.name) || 
                                     CATEGORY_TOOLS[selectedCategory].some(t => t.name === tool.name);
                  
                  return (
                    <button 
                      key={idx} 
                      disabled={alreadyAdded}
                      onClick={() => handleAddTool(tool)}
                      className={`w-full flex items-center justify-between p-3 rounded-xl border ${
                        alreadyAdded 
                          ? 'bg-gray-50 border-gray-100 opacity-60 cursor-default' 
                          : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 hover:border-primary cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center">
                        <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-slate-700 p-1 mr-3 flex items-center justify-center overflow-hidden">
                           {tool.logo ? (
                             <img src={tool.logo} alt="" className="w-full h-full object-contain"/>
                           ) : (
                             renderIcon(tool.iconName, 16)
                           )}
                        </div>
                        <div className="text-left">
                           <div className="font-semibold text-gray-800 dark:text-white">{tool.name}</div>
                           <div className="text-xs text-gray-500">{alreadyAdded ? 'Já adicionado' : 'Toque para adicionar'}</div>
                        </div>
                      </div>
                      {!alreadyAdded && <PlusCircle className="text-primary w-6 h-6" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default App;