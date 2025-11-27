import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Blob as GenAIBlob } from "@google/genai";
import { Mic, MicOff, X, Volume2, Radio } from 'lucide-react';
import { AVATAR_LIGHT_URL, AVATAR_DARK_URL } from '../constants';

interface LiveAudioProps {
  onBack: () => void;
  isDarkMode: boolean;
}

const LiveAudio: React.FC<LiveAudioProps> = ({ onBack, isDarkMode }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false); // Model is speaking
  const [isListening, setIsListening] = useState(false); // Mic is active
  const [error, setError] = useState<string | null>(null);
  
  // Refs for audio handling to avoid re-renders
  const audioContextRef = useRef<AudioContext | null>(null);
  const inputContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sessionRef = useRef<any>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const cleanup = useCallback(() => {
    // Stop all audio sources
    audioSourcesRef.current.forEach(source => {
      try { source.stop(); } catch (e) {}
    });
    audioSourcesRef.current.clear();

    // Close session
    if (sessionRef.current) {
      // Note: session.close() might not exist on the type depending on SDK version, 
      // but usually does for WebSocket connections. 
      // Using a try-catch just in case or assuming garbage collection if not explicit.
    }

    // Stop mic stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    // Disconnect processor
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }

    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }

    // Close AudioContexts
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    if (inputContextRef.current) {
      inputContextRef.current.close();
      inputContextRef.current = null;
    }

    setIsConnected(false);
    setIsListening(false);
    setIsSpeaking(false);
  }, []);

  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  const initializeAudio = async () => {
    try {
      setError(null);
      
      // Initialize AudioContexts
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const inputContext = new AudioContextClass({ sampleRate: 16000 });
      const outputContext = new AudioContextClass({ sampleRate: 24000 });
      
      inputContextRef.current = inputContext;
      audioContextRef.current = outputContext;

      // Get Microphone Stream
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Setup Gemini Client
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      
      const config = {
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
          },
          systemInstruction: 'Você é a AVA, uma assistente pessoal inteligente, amigável e eficiente. Responda em Português do Brasil.',
        },
      };

      // Connect to Live API
      const sessionPromise = ai.live.connect({
        ...config,
        callbacks: {
          onopen: () => {
            console.log("Live Session Connected");
            setIsConnected(true);
            setIsListening(true);
            
            // Setup Input Processing (Mic -> Model)
            const source = inputContext.createMediaStreamSource(stream);
            const processor = inputContext.createScriptProcessor(4096, 1, 1);
            
            processor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createPcmBlob(inputData);
              
              sessionPromise.then((session) => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };

            source.connect(processor);
            processor.connect(inputContext.destination);
            
            sourceRef.current = source;
            processorRef.current = processor;
          },
          onmessage: async (message: LiveServerMessage) => {
            // Handle Audio Output (Model -> Speaker)
            const base64Audio = message.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            
            if (base64Audio) {
              setIsSpeaking(true);
              const ctx = audioContextRef.current;
              if (!ctx) return;

              // Ensure nextStartTime is valid
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);

              const audioBuffer = await decodeAudioData(
                decodeBase64(base64Audio),
                ctx,
                24000,
                1
              );

              const source = ctx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(ctx.destination);
              
              source.addEventListener('ended', () => {
                audioSourcesRef.current.delete(source);
                if (audioSourcesRef.current.size === 0) {
                  setIsSpeaking(false);
                }
              });

              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              audioSourcesRef.current.add(source);
            }
            
            // Handle Interruption
            if (message.serverContent?.interrupted) {
              audioSourcesRef.current.forEach(s => s.stop());
              audioSourcesRef.current.clear();
              nextStartTimeRef.current = 0;
              setIsSpeaking(false);
            }
          },
          onclose: () => {
            console.log("Session Closed");
            setIsConnected(false);
          },
          onerror: (err) => {
            console.error("Session Error", err);
            setError("Erro na conexão. Tente novamente.");
            cleanup();
          }
        }
      });
      
      sessionRef.current = sessionPromise;

    } catch (err) {
      console.error("Initialization Error", err);
      setError("Não foi possível acessar o microfone ou conectar.");
      cleanup();
    }
  };

  // --- Helpers ---

  function createPcmBlob(data: Float32Array): GenAIBlob {
    const l = data.length;
    const int16 = new Int16Array(l);
    for (let i = 0; i < l; i++) {
      int16[i] = data[i] * 32768;
    }
    return {
      data: encodeBase64(new Uint8Array(int16.buffer)),
      mimeType: 'audio/pcm;rate=16000',
    };
  }

  function encodeBase64(bytes: Uint8Array) {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  function decodeBase64(base64: string) {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  }

  async function decodeAudioData(
    data: Uint8Array,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number,
  ): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

    for (let channel = 0; channel < numChannels; channel++) {
      const channelData = buffer.getChannelData(channel);
      for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
      }
    }
    return buffer;
  }

  return (
    <div className="flex flex-col h-full w-full bg-slate-950 text-white relative overflow-hidden view-transition">
      
      {/* Background Ambience */}
      <div className="absolute inset-0 z-0">
        <div className="absolute top-[-20%] left-[-20%] w-[80vw] h-[80vw] bg-primary/20 rounded-full blur-[100px] animate-pulse"></div>
        <div className="absolute bottom-[-20%] right-[-20%] w-[80vw] h-[80vw] bg-secondary/20 rounded-full blur-[100px] animate-pulse delay-1000"></div>
      </div>

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between p-6">
        <button onClick={onBack} className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition backdrop-blur-md">
          <X className="w-6 h-6" />
        </button>
        <div className="flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/10">
          <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
          <span className="text-xs font-medium tracking-wide">GEMINI LIVE</span>
        </div>
        <div className="w-10"></div> {/* Spacer for centering */}
      </div>

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center">
        
        {/* Avatar Container */}
        <div className="relative group">
          {/* Audio Reactivity Rings */}
          {isSpeaking && (
            <>
               <div className="absolute inset-0 rounded-full border-2 border-primary/30 animate-[ping_1.5s_ease-out_infinite]"></div>
               <div className="absolute -inset-4 rounded-full border border-secondary/20 animate-[ping_2s_ease-out_infinite_0.5s]"></div>
            </>
          )}

          {/* Main Glow */}
          <div className={`absolute inset-0 blur-3xl rounded-full transition-all duration-500 ${isSpeaking ? 'bg-primary/60 scale-110' : 'bg-primary/20 scale-90'}`}></div>
          
          {/* Avatar Image */}
          <div className="relative w-64 h-64 md:w-80 md:h-80 transition-transform duration-500">
             <img 
               src={isDarkMode ? AVATAR_DARK_URL : AVATAR_LIGHT_URL} 
               alt="Ava Live" 
               className="w-full h-full object-contain drop-shadow-2xl"
             />
             
             {/* Genie Effect at bottom */}
             <div className="absolute -bottom-4 -left-4 -right-4 h-20 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent blur-xl"></div>
          </div>
        </div>

        {/* Status Text */}
        <div className="mt-12 text-center h-8">
          {error ? (
            <span className="text-red-400 font-medium">{error}</span>
          ) : isConnected ? (
            <span className="text-lg font-light tracking-widest text-white/80 animate-pulse">
              {isSpeaking ? "AVA ESTÁ FALANDO..." : "OUVINDO..."}
            </span>
          ) : (
            <span className="text-lg font-light text-white/50">Toque abaixo para iniciar</span>
          )}
        </div>

      </div>

      {/* Controls */}
      <div className="relative z-10 p-10 flex flex-col items-center pb-16">
        {!isConnected ? (
          <button 
            onClick={initializeAudio}
            className="group relative flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-tr from-primary to-secondary shadow-[0_0_40px_rgba(168,85,247,0.4)] hover:shadow-[0_0_60px_rgba(168,85,247,0.6)] hover:scale-105 transition-all duration-300"
          >
            <Mic className="w-8 h-8 text-white" />
            <div className="absolute inset-0 rounded-full border border-white/20 scale-110 group-hover:scale-125 transition-transform duration-500"></div>
          </button>
        ) : (
          <div className="flex items-center gap-6">
            <button 
              onClick={() => {
                setIsListening(!isListening);
                if (streamRef.current) {
                  streamRef.current.getAudioTracks().forEach(track => track.enabled = !isListening);
                }
              }}
              className={`p-4 rounded-full border backdrop-blur-md transition-all ${!isListening ? 'bg-red-500/20 border-red-500/50 text-red-400' : 'bg-white/10 border-white/20 text-white hover:bg-white/20'}`}
            >
              {isListening ? <Mic className="w-6 h-6" /> : <MicOff className="w-6 h-6" />}
            </button>
            
            <button 
              onClick={cleanup}
              className="p-6 rounded-full bg-red-500/80 hover:bg-red-500 text-white shadow-lg shadow-red-500/20 hover:scale-105 transition-all"
            >
              <X className="w-8 h-8" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default LiveAudio;
