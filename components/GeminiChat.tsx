import React, { useState, useRef, useEffect } from 'react';
import { Send, ArrowLeft, Bot, User, Star } from 'lucide-react';
import { sendMessageToGemini } from '../services/geminiService';
import { ChatMessage } from '../types';
import { AVATAR_LIGHT_URL, AVATAR_DARK_URL } from '../constants';

interface GeminiChatProps {
  onBack: () => void;
  isDarkMode: boolean;
  sessionId: string;
  initialMessages?: ChatMessage[];
  onMessagesUpdate: (sessionId: string, messages: ChatMessage[]) => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
}

const GeminiChat: React.FC<GeminiChatProps> = ({ 
  onBack, 
  isDarkMode, 
  sessionId, 
  initialMessages, 
  onMessagesUpdate,
  isFavorite,
  onToggleFavorite
}) => {
  // Initialize with initialMessages if present, otherwise default greeting
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (initialMessages && initialMessages.length > 0) {
      return initialMessages;
    }
    return [{
      role: 'model',
      text: 'Olá! Sou a AVA (powered by Gemini). Como posso ajudar você hoje?',
      timestamp: new Date()
    }];
  });

  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Sync state if initialMessages changes (e.g. switching sessions)
  useEffect(() => {
    if (initialMessages && initialMessages.length > 0) {
      setMessages(initialMessages);
    } else {
       // New session default
       setMessages([{
        role: 'model',
        text: 'Olá! Sou a AVA (powered by Gemini). Como posso ajudar você hoje?',
        timestamp: new Date()
      }]);
    }
  }, [sessionId, initialMessages]);

  const handleSend = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userText = inputValue;
    setInputValue('');
    
    const newUserMsg: ChatMessage = {
      role: 'user',
      text: userText,
      timestamp: new Date()
    };

    // Optimistic update
    const updatedMessages = [...messages, newUserMsg];
    setMessages(updatedMessages);
    onMessagesUpdate(sessionId, updatedMessages); // Save to history
    
    setIsLoading(true);

    try {
      // Prepare history for API
      const historyForApi = updatedMessages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const responseText = await sendMessageToGemini(userText, historyForApi);

      const botMsg: ChatMessage = {
        role: 'model',
        text: responseText,
        timestamp: new Date()
      };
      
      const finalMessages = [...updatedMessages, botMsg];
      setMessages(finalMessages);
      onMessagesUpdate(sessionId, finalMessages); // Save to history

    } catch (err) {
      const errorMsg: ChatMessage = {
        role: 'model',
        text: 'Desculpe, tive um problema ao me conectar.',
        timestamp: new Date(),
        isError: true
      };
      const finalMessages = [...updatedMessages, errorMsg];
      setMessages(finalMessages);
      onMessagesUpdate(sessionId, finalMessages); // Save to history
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-white dark:bg-slate-900 transition-colors duration-300 view-transition">
      {/* Header */}
      <div className="flex items-center p-4 border-b border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-slate-900/80 backdrop-blur sticky top-0 z-10">
        <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 transition mr-2">
          <ArrowLeft className="w-6 h-6 text-gray-700 dark:text-gray-200" />
        </button>
        
        {/* Avatar Container with Activity Animation */}
        <div className="relative mr-3">
            {/* Pulsing ring behind the avatar when loading */}
            {isLoading && (
              <div className="absolute inset-0 rounded-full border-2 border-primary animate-ping opacity-75"></div>
            )}
            
            <div className={`relative w-10 h-10 rounded-full overflow-hidden border-2 transition-all duration-300 z-10 ${isLoading ? 'border-primary shadow-[0_0_10px_rgba(99,102,241,0.5)]' : 'border-primary/50'}`}>
               <img 
                 src={isDarkMode ? AVATAR_DARK_URL : AVATAR_LIGHT_URL} 
                 alt="Ava Avatar" 
                 className="w-full h-full object-cover"
               />
            </div>
        </div>

        <div className="flex-1">
          <h2 className="font-bold text-gray-800 dark:text-white">AVA (Gemini)</h2>
          <span className="text-xs text-green-500 flex items-center">
            <span className={`w-2 h-2 bg-green-500 rounded-full mr-1 ${isLoading ? 'animate-bounce' : 'animate-pulse'}`}></span>
            {isLoading ? 'Processando...' : 'Online'}
          </span>
        </div>
        <button 
          onClick={onToggleFavorite} 
          className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 transition"
        >
          <Star 
            className={`w-6 h-6 ${isFavorite ? 'fill-yellow-400 text-yellow-400' : 'text-gray-400 dark:text-gray-500'}`} 
          />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
        {messages.map((msg, index) => (
          <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`flex max-w-[85%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'ml-2 bg-primary' : 'mr-2 bg-secondary'}`}>
                {msg.role === 'user' ? <User size={16} className="text-white"/> : <Bot size={16} className="text-white"/>}
              </div>

              <div className={`p-3 rounded-2xl text-sm leading-relaxed shadow-sm ${
                msg.role === 'user' 
                  ? 'bg-primary text-white rounded-tr-none' 
                  : 'bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-gray-100 rounded-tl-none border border-gray-200 dark:border-gray-700'
              } ${msg.isError ? 'border-red-500 bg-red-50 dark:bg-red-900/20' : ''}`}>
                {msg.text}
              </div>

            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
             <div className="flex flex-row items-center ml-10 space-x-1">
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></span>
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-75"></span>
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce delay-150"></span>
             </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-slate-900">
        <div className="flex items-center bg-gray-100 dark:bg-slate-800 rounded-full px-4 py-2 border border-gray-200 dark:border-gray-700 focus-within:ring-2 focus-within:ring-primary transition-all">
          <input
            type="text"
            className="flex-1 bg-transparent border-none outline-none text-gray-800 dark:text-white placeholder-gray-500"
            placeholder="Digite sua mensagem..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyPress}
          />
          <button 
            onClick={handleSend}
            disabled={isLoading || !inputValue.trim()}
            className="p-2 ml-2 bg-primary text-white rounded-full hover:bg-primary/90 disabled:opacity-50 transition"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default GeminiChat;