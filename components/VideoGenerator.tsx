import React, { useState, useRef, useEffect } from 'react';
import { ArrowLeft, Video, Upload, Play, Film, AlertCircle, Key, Download, Share2, Maximize2 } from 'lucide-react';
import { generateVideo } from '../services/geminiService';
import { AVATAR_LIGHT_URL, AVATAR_DARK_URL } from '../constants';

interface VideoGeneratorProps {
  onBack: () => void;
  isDarkMode: boolean;
}

const VideoGenerator: React.FC<VideoGeneratorProps> = ({ onBack, isDarkMode }) => {
  const [prompt, setPrompt] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasApiKey, setHasApiKey] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    checkApiKey();
  }, []);

  const checkApiKey = async () => {
    if (window.aistudio && window.aistudio.hasSelectedApiKey) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        setHasApiKey(hasKey);
    } else {
        // Fallback if not running in the specific environment that supports this
        setHasApiKey(true); 
    }
  };

  const handleSelectKey = async () => {
      if (window.aistudio && window.aistudio.openSelectKey) {
          await window.aistudio.openSelectKey();
          checkApiKey();
      }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        setError("Por favor, selecione apenas arquivos de imagem.");
        return;
      }
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      // Reset generated video when new image is picked
      setGeneratedVideoUrl(null);
      setError(null);
    }
  };

  const handleGenerate = async () => {
    if (!selectedFile || isLoading || !imagePreview) return;
    
    setIsLoading(true);
    setError(null);

    try {
        // Extract base64 (remove data:image/xxx;base64, prefix)
        const base64Data = imagePreview.split(',')[1];
        const mimeType = selectedFile.type;

        const videoUrl = await generateVideo(base64Data, mimeType, prompt, aspectRatio);
        setGeneratedVideoUrl(videoUrl);
    } catch (err: any) {
        console.error(err);
        if (err.message && err.message.includes("Requested entity was not found")) {
             setError("Erro de autenticação. Por favor, selecione sua chave de API novamente.");
             setHasApiKey(false);
        } else {
             setError("Erro ao gerar vídeo. O processo pode demorar alguns minutos ou a imagem pode não ser suportada.");
        }
    } finally {
        setIsLoading(false);
    }
  };

  const handleDownload = () => {
      if (generatedVideoUrl) {
          const a = document.createElement('a');
          a.href = generatedVideoUrl;
          a.download = `ava-video-${Date.now()}.mp4`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
      }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 view-transition">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-slate-900/80 backdrop-blur sticky top-0 z-10 flex items-center">
        <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 transition mr-2">
          <ArrowLeft className="w-6 h-6 text-gray-700 dark:text-gray-200" />
        </button>
        
        <div className="w-10 h-10 rounded-full overflow-hidden mr-3 border-2 border-purple-500">
           <img 
             src={isDarkMode ? AVATAR_DARK_URL : AVATAR_LIGHT_URL} 
             alt="Ava Avatar" 
             className="w-full h-full object-cover"
           />
        </div>

        <div>
          <h2 className="font-bold text-gray-800 dark:text-white">Animar com AVA</h2>
          <span className="text-xs text-purple-500 font-medium flex items-center">
             <Film size={12} className="mr-1" /> Veo 3.1 Fast
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 md:p-8">
        {!hasApiKey ? (
            <div className="flex flex-col items-center justify-center h-full text-center max-w-md mx-auto">
                <div className="bg-yellow-50 dark:bg-yellow-900/20 p-6 rounded-2xl border border-yellow-200 dark:border-yellow-700">
                    <AlertCircle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
                    <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-2">Chave de API Necessária</h3>
                    <p className="text-gray-600 dark:text-gray-300 mb-6">
                        Para usar o modelo de vídeo Veo, é necessário selecionar uma chave de API paga do Google Cloud.
                    </p>
                    <button 
                        onClick={handleSelectKey}
                        className="flex items-center justify-center w-full py-3 px-6 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-semibold transition shadow-lg"
                    >
                        <Key className="mr-2 w-5 h-5" /> Selecionar Chave API
                    </button>
                    <p className="text-xs text-gray-400 mt-4">
                        Consulte <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="underline hover:text-purple-500">documentação de cobrança</a>.
                    </p>
                </div>
            </div>
        ) : (
            <div className="max-w-3xl mx-auto space-y-6">
                
                {/* Result / Preview Area */}
                <div className="w-full bg-gray-100 dark:bg-slate-800 rounded-2xl border-2 border-dashed border-gray-300 dark:border-slate-700 overflow-hidden relative shadow-inner min-h-[300px] flex items-center justify-center">
                    {isLoading ? (
                        <div className="flex flex-col items-center p-6 text-center z-10">
                            <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                            <p className="text-gray-500 dark:text-gray-400 animate-pulse font-semibold">
                                Criando seu vídeo com Veo...
                            </p>
                            <p className="text-xs text-gray-400 mt-2 max-w-xs">
                                Isso pode levar alguns minutos. A IA está analisando sua imagem e gerando movimento.
                            </p>
                        </div>
                    ) : generatedVideoUrl ? (
                        <div className="relative w-full h-full group flex items-center justify-center bg-black">
                            <video 
                                src={generatedVideoUrl} 
                                controls 
                                autoPlay 
                                loop 
                                className="max-h-[60vh] max-w-full"
                            />
                            <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={handleDownload} className="p-2 bg-black/50 text-white rounded-full hover:bg-black/70 backdrop-blur-md">
                                    <Download size={20} />
                                </button>
                            </div>
                        </div>
                    ) : imagePreview ? (
                        <div className="relative w-full h-full flex items-center justify-center bg-black/5">
                            <img src={imagePreview} alt="Preview" className="max-h-[300px] object-contain" />
                            <button 
                                onClick={() => setSelectedFile(null)}
                                className="absolute top-2 right-2 p-1 bg-white/80 rounded-full text-red-500 hover:bg-white"
                            >
                                <AlertCircle size={20} className="rotate-45" /> {/* Use as close icon */}
                            </button>
                        </div>
                    ) : (
                        <div 
                            onClick={() => fileInputRef.current?.click()}
                            className="flex flex-col items-center text-gray-400 cursor-pointer hover:text-purple-500 transition p-10"
                        >
                            <Upload size={48} className="mb-4" />
                            <p className="font-semibold">Clique para enviar uma foto</p>
                            <p className="text-sm opacity-70">JPG ou PNG</p>
                        </div>
                    )}
                    
                    {error && (
                        <div className="absolute inset-0 bg-white/90 dark:bg-slate-900/90 flex items-center justify-center p-6 text-center text-red-500 z-20">
                            <div className="max-w-xs">
                                <AlertCircle className="w-10 h-10 mx-auto mb-2" />
                                <p>{error}</p>
                                <button onClick={() => setError(null)} className="mt-4 px-4 py-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200">
                                    Tentar Novamente
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileChange} 
                    accept="image/*" 
                    className="hidden" 
                />

                {/* Controls */}
                <div className="bg-gray-50 dark:bg-slate-800 rounded-2xl p-5 shadow-sm border border-gray-200 dark:border-slate-700 space-y-4">
                    
                    {/* Aspect Ratio */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Formato do Vídeo</label>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setAspectRatio('16:9')}
                                className={`flex-1 py-3 px-4 rounded-xl text-sm font-semibold transition-all border ${
                                    aspectRatio === '16:9' 
                                    ? 'bg-purple-100 dark:bg-purple-900/30 border-purple-500 text-purple-700 dark:text-purple-300' 
                                    : 'bg-white dark:bg-slate-700 border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-300'
                                }`}
                            >
                                <span className="block text-lg mb-1">Landscape</span>
                                <span className="text-xs opacity-70">16:9 (YouTube)</span>
                            </button>
                            <button
                                onClick={() => setAspectRatio('9:16')}
                                className={`flex-1 py-3 px-4 rounded-xl text-sm font-semibold transition-all border ${
                                    aspectRatio === '9:16' 
                                    ? 'bg-purple-100 dark:bg-purple-900/30 border-purple-500 text-purple-700 dark:text-purple-300' 
                                    : 'bg-white dark:bg-slate-700 border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-300'
                                }`}
                            >
                                <span className="block text-lg mb-1">Portrait</span>
                                <span className="text-xs opacity-70">9:16 (Stories/Reels)</span>
                            </button>
                        </div>
                    </div>

                    {/* Prompt */}
                    <div>
                         <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Descrição da Animação (Opcional)</label>
                         <textarea
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder="Descreva como você quer que a imagem se mova... (Ex: Câmera lenta, zoom suave, vento soprando)"
                            className="w-full bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl p-4 min-h-[80px] resize-none focus:ring-2 focus:ring-purple-500 outline-none text-gray-800 dark:text-white placeholder-gray-400"
                         />
                    </div>

                    <button
                        onClick={handleGenerate}
                        disabled={isLoading || !selectedFile}
                        className={`w-full py-4 rounded-xl font-bold text-white shadow-lg transition-all transform flex items-center justify-center ${
                            isLoading || !selectedFile
                            ? 'bg-gray-300 dark:bg-slate-600 cursor-not-allowed'
                            : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:scale-[1.02] hover:shadow-purple-500/25'
                        }`}
                    >
                        {isLoading ? (
                            <>Processando...</>
                        ) : (
                            <><Film className="mr-2" /> Gerar Vídeo</>
                        )}
                    </button>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default VideoGenerator;