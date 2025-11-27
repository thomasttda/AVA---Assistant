import { AICategory, AITool } from './types';

// Using Google Drive direct image links
export const AVATAR_LIGHT_URL = "https://lh3.googleusercontent.com/d/1-RY7f3opQeepCmi-PbYFDhd0QNIa-sGY";
export const AVATAR_DARK_URL = "https://lh3.googleusercontent.com/d/1fVtsyzzWyggf8BX7POfu8tRPzKyMM59V";
export const SMOKE_EFFECT_URL = "https://lh3.googleusercontent.com/d/1Ttno9Tr1MQgZSCG62u6r-AlYKXkhfYvK";

export const USER_NAME = "Gabriele";

export const DIRECT_AI_TOOLS: AITool[] = [
  {
    name: "Gemini",
    url: "",
    isIntegrated: true,
    logo: "https://upload.wikimedia.org/wikipedia/commons/8/8a/Google_Gemini_logo.svg"
  },
  {
    name: "ChatGPT",
    url: "https://chatgpt.com",
    isIntegrated: false,
    logo: "https://upload.wikimedia.org/wikipedia/commons/0/04/ChatGPT_logo.svg"
  },
  {
    name: "DeepSeek",
    url: "https://chat.deepseek.com",
    isIntegrated: false,
    logo: "https://logo.clearbit.com/deepseek.com" 
  },
  {
    name: "Meta AI",
    url: "https://www.meta.ai",
    isIntegrated: false,
    logo: "https://upload.wikimedia.org/wikipedia/commons/a/ab/Meta-Logo.png"
  }
];

export const CATEGORY_TOOLS: Record<AICategory, AITool[]> = {
  [AICategory.IMAGES]: [
    { 
      name: "Midjourney", 
      url: "https://www.midjourney.com/app/", 
      iconName: "Image",
      logo: "https://logo.clearbit.com/midjourney.com"
    },
    { 
      name: "DALL-E 3", 
      url: "https://openai.com/dall-e-3", 
      iconName: "Brush",
      logo: "https://upload.wikimedia.org/wikipedia/commons/4/4d/OpenAI_Logo.svg"
    },
    { 
      name: "Leonardo AI", 
      url: "https://leonardo.ai", 
      iconName: "Palette",
      logo: "https://logo.clearbit.com/leonardo.ai" 
    },
    {
      name: "Pinterest",
      url: "https://www.pinterest.com",
      iconName: "Pin",
      logo: "https://logo.clearbit.com/pinterest.com"
    }
  ],
  [AICategory.VIDEOS]: [
    { 
      name: "Sora", 
      url: "https://openai.com/sora", 
      iconName: "Video",
      logo: "https://upload.wikimedia.org/wikipedia/commons/4/4d/OpenAI_Logo.svg"
    },
    { 
      name: "Runway ML", 
      url: "https://runwayml.com", 
      iconName: "Film",
      logo: "https://logo.clearbit.com/runwayml.com"
    },
    { 
      name: "Pika", 
      url: "https://pika.art", 
      iconName: "Clapperboard",
      logo: "https://logo.clearbit.com/pika.art"
    }
  ],
  [AICategory.TEXT]: [
    { 
      name: "Claude", 
      url: "https://claude.ai", 
      iconName: "MessageSquare",
      logo: "https://upload.wikimedia.org/wikipedia/commons/7/77/Anthropic_logo.svg"
    },
    { 
      name: "Jasper", 
      url: "https://www.jasper.ai", 
      iconName: "FileText",
      logo: "https://logo.clearbit.com/jasper.ai"
    },
    { 
      name: "Copy.ai", 
      url: "https://www.copy.ai", 
      iconName: "Copy",
      logo: "https://logo.clearbit.com/copy.ai"
    }
  ],
  [AICategory.DATA]: [
    { 
      name: "WolframAlpha", 
      url: "https://www.wolframalpha.com", 
      iconName: "Calculator",
      logo: "https://logo.clearbit.com/wolframalpha.com"
    },
    { 
      name: "Perplexity", 
      url: "https://www.perplexity.ai", 
      iconName: "Search",
      logo: "https://logo.clearbit.com/perplexity.ai"
    },
    { 
      name: "Julius AI", 
      url: "https://julius.ai", 
      iconName: "BarChart",
      logo: "https://logo.clearbit.com/julius.ai"
    }
  ]
};

// New Suggestions for the "+" feature
export const SUGGESTED_TOOLS: Record<AICategory, AITool[]> = {
  [AICategory.IMAGES]: [
    {
      name: "Adobe Firefly",
      url: "https://firefly.adobe.com",
      iconName: "Image",
      logo: "https://logo.clearbit.com/firefly.adobe.com"
    },
    {
      name: "Stable Diffusion",
      url: "https://stablediffusionweb.com",
      iconName: "Layers",
      logo: "https://logo.clearbit.com/stablediffusionweb.com"
    },
    {
      name: "Canva AI",
      url: "https://www.canva.com/ai-image-generator/",
      iconName: "Palette",
      logo: "https://logo.clearbit.com/canva.com"
    }
  ],
  [AICategory.VIDEOS]: [
    {
      name: "HeyGen",
      url: "https://www.heygen.com",
      iconName: "Video",
      logo: "https://logo.clearbit.com/heygen.com"
    },
    {
      name: "Synthesia",
      url: "https://www.synthesia.io",
      iconName: "User",
      logo: "https://logo.clearbit.com/synthesia.io"
    },
    {
      name: "Luma Dream Machine",
      url: "https://lumalabs.ai/dream-machine",
      iconName: "Sparkles",
      logo: "https://logo.clearbit.com/lumalabs.ai"
    }
  ],
  [AICategory.TEXT]: [
    {
      name: "Poe",
      url: "https://poe.com",
      iconName: "MessageCircle",
      logo: "https://logo.clearbit.com/poe.com"
    },
    {
      name: "Mistral",
      url: "https://chat.mistral.ai",
      iconName: "Wind",
      logo: "https://logo.clearbit.com/mistral.ai"
    },
    {
      name: "Microsoft Copilot",
      url: "https://copilot.microsoft.com",
      iconName: "Zap",
      logo: "https://logo.clearbit.com/microsoft.com"
    }
  ],
  [AICategory.DATA]: [
    {
      name: "Hugging Face",
      url: "https://huggingface.co",
      iconName: "Smile",
      logo: "https://logo.clearbit.com/huggingface.co"
    },
    {
      name: "Kaggle",
      url: "https://www.kaggle.com",
      iconName: "Database",
      logo: "https://logo.clearbit.com/kaggle.com"
    },
    {
      name: "Bard (Google)",
      url: "https://bard.google.com",
      iconName: "Search",
      logo: "https://upload.wikimedia.org/wikipedia/commons/f/f0/Google_Bard_logo.svg"
    }
  ]
};