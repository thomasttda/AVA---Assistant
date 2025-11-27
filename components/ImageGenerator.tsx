import React, { useState } from 'react';
import { ArrowLeft, Send, Image as ImageIcon, Download, Maximize2, Share2 } from 'lucide-react';
import { generateImage } from '../services/geminiService';
import { AVATAR_LIGHT_URL, AVATAR_DARK_URL } from '../constants';

interface ImageGeneratorProps {
  onBack: () => void;
  isDarkMode: boolean;
}

const ImageGenerator: React.FC<ImageGeneratorProps> = ({ onBack, isDarkMode }) => {
  const [prompt, setPrompt] = useState('');
  const [size, setSize] = useState<'1K' | '2K' | '4K'>('1K');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);
    setGeneratedImage(null);

    try {
      const result = await generateImage(prompt, size);
      if (result) {
        setGeneratedImage(result);
      } else {
        setError("Não foi possível gerar a imagem. Tente um prompt diferente.");
      }
    } catch (err) {
      setError("Erro ao conectar com o serviço de imagem. Verifique sua chave API ou tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = () => {
    if (generatedImage) {
      const link = document.createElement('a');
      link.href = generatedImage;
      link.download = `ava-generated-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleShare = async () => {
    if (!generatedImage) return;

    try {
      // Fetch the data URL to convert it to a Blob
      const response = await fetch(generatedImage);
      const blob = await response.blob();
      
      // Create a File object
      const file = new File([blob], `ava-generated-${Date.now()}.png`, { type: 'image/png' });

      // Check if navigator.share is supported and can share files
      if (navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Imagem Gerada pela AVA',
          text: `Prompt: ${prompt}`,
          files: [file]
        });
      } else {
        // Fallback or user notification for unsupported browsers
        alert("O compartilhamento nativo não é suportado neste navegador/dispositivo. Use o botão de download.");
      }
    } catch (error) {
      console.error("Error sharing image:", error);
      // Don't show alert for AbortError (user cancelled share)
      if ((error as Error).name !== 'AbortError') {
         setError("Erro ao compartilhar a imagem.");
      }
    }
  };

  return (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 view-transition">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-slate-900/80 backdrop-blur sticky top-0 z-10 flex items-center">
        <button onClick={onBack} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 transition mr-2">
          <ArrowLeft className="w-6 h-6 text-gray-700 dark:text-gray-200" />
        </button>
        
        <div className="w-10 h-10 rounded-full overflow-hidden mr-3 border-2 border-pink-500">
           <img 
             src={isDarkMode ? AVATAR_DARK_URL : AVATAR_LIGHT_URL} 
             alt="Ava Avatar" 
             className="w-full h-full object-cover"
           />
        </div>

        <div>
          <h2 className="font-bold text-gray-800 dark:text-white">Gerador de Imagens</h2>
          <span className="text-xs text-pink-500 font-medium">Nano Banana Pro</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 md:p-8">
        <div className="max-w-3xl mx-auto space-y-6">
          
          {/* Result Area */}
          <div className="aspect-square w-full bg-gray-100 dark:bg-slate-800 rounded-2xl border-2 border-dashed border-gray-300 dark:border-slate-700 flex items-center justify-center overflow-hidden relative shadow-inner">
            {isLoading ? (
              <div className="flex flex-col items-center p-6 text-center">
                <div className="w-16 h-16 border-4 border-pink-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-gray-500 dark:text-gray-400 animate-pulse">
                  Imaginando sua criação em {size}...
                </p>
                <p className="text-xs text-gray-400 mt-2">Isso pode levar alguns segundos</p>
              </div>
            ) : generatedImage ? (
              <div className="relative w-full h-full group">
                <img src={generatedImage} alt="Generated" className="w-full h-full object-contain" />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                   <button 
                     onClick={handleShare}
                     className="p-3 bg-white rounded-full text-gray-900 hover:bg-gray-200 transition"
                     title="Compartilhar / Salvar"
                   >
                     <Share2 size={24} />
                   </button>
                   <button 
                     onClick={handleDownload}
                     className="p-3 bg-white rounded-full text-gray-900 hover:bg-gray-200 transition"
                     title="Download"
                   >
                     <Download size={24} />
                   </button>
                   <button 
                     onClick={() => window.open(generatedImage, '_blank')}
                     className="p-3 bg-white rounded-full text-gray-900 hover:bg-gray-200 transition"
                     title="Abrir Inteira"
                   >
                     <Maximize2 size={24} />
                   </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center text-gray-400">
                <ImageIcon size={64} className="mb-4 opacity-50" />
                <p>Sua arte aparecerá aqui</p>
              </div>
            )}
            
            {/* Error Overlay */}
            {error && (
              <div className="absolute inset-0 bg-white/90 dark:bg-slate-900/90 flex items-center justify-center p-6 text-center text-red-500 z-10">
                <p>{error}</p>
                <button onClick={() => setError(null)} className="absolute top-4 right-4"><ArrowLeft /></button>
              </div>
            )}
          </div>

          {/* Controls */}
          <div className="bg-gray-50 dark:bg-slate-800 rounded-2xl p-4 shadow-sm border border-gray-200 dark:border-slate-700">
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Tamanho da Imagem</label>
              <div className="flex gap-2">
                {(['1K', '2K', '4K'] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setSize(s)}
                    className={`flex-1 py-2 px-4 rounded-lg text-sm font-semibold transition-all ${
                      size === s 
                        ? 'bg-pink-500 text-white shadow-md' 
                        : 'bg-white dark:bg-slate-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-600'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Descreva a imagem que você quer criar... (Ex: Um gato neon pilotando um skate no espaço)"
                className="w-full bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-xl p-4 pr-14 min-h-[100px] resize-none focus:ring-2 focus:ring-pink-500 outline-none text-gray-800 dark:text-white placeholder-gray-400"
              />
              <button
                onClick={handleGenerate}
                disabled={isLoading || !prompt.trim()}
                className="absolute bottom-3 right-3 p-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-lg"
              >
                <Send size={20} />
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default ImageGenerator;