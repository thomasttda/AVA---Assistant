import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

// Initialize the client
// NOTE: In a real production app, you shouldn't expose the API key in the frontend code
// if possible, but for this specific React task request, we use process.env.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const sendMessageToGemini = async (
  prompt: string,
  history: { role: string; parts: { text: string }[] }[] = []
): Promise<string> => {
  try {
    const modelId = "gemini-2.5-flash"; // Using the recommended flash model for speed
    
    // Create a chat session with history if needed, or just generate content
    // For simplicity in this functional component approach without complex history mapping, 
    // we will stick to single turn or simple context if implemented.
    
    // However, to support better conversation flow:
    const chat = ai.chats.create({
      model: modelId,
      history: history.length > 0 ? history : undefined,
    });

    const response: GenerateContentResponse = await chat.sendMessage({
      message: prompt
    });

    return response.text || "Desculpe, não consegui processar sua resposta.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Ocorreu um erro ao conectar com a AVA (Gemini). Verifique sua chave de API.";
  }
};

export const generateImage = async (
  prompt: string, 
  size: '1K' | '2K' | '4K'
): Promise<string | null> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: {
        parts: [
          { text: prompt }
        ]
      },
      config: {
        imageConfig: {
          imageSize: size
        }
      }
    });

    // Extract image from response
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Image Gen Error:", error);
    throw error;
  }
};

export const generateVideo = async (
  imageBase64: string,
  mimeType: string,
  prompt: string,
  aspectRatio: '16:9' | '9:16'
): Promise<string> => {
  // Re-initialize to ensure we pick up any newly selected API key
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt || "Animate this image naturally",
      image: {
        imageBytes: imageBase64,
        mimeType: mimeType,
      },
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: aspectRatio
      }
    });

    // Polling loop
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000)); // 5s delay
      operation = await ai.operations.getVideosOperation({operation: operation});
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    
    if (!videoUri) {
      throw new Error("No video URI returned from the model.");
    }

    // Fetch the actual video content
    const response = await fetch(`${videoUri}&key=${process.env.API_KEY}`);
    if (!response.ok) {
        throw new Error(`Failed to download video: ${response.statusText}`);
    }
    
    const blob = await response.blob();
    return URL.createObjectURL(blob);
    
  } catch (error) {
    console.error("Video Gen Error:", error);
    throw error;
  }
};