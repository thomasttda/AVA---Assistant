export enum AppView {
  HOME = 'HOME',
  GEMINI_CHAT = 'GEMINI_CHAT',
  LIVE_CHAT = 'LIVE_CHAT',
  IMAGE_GENERATOR = 'IMAGE_GENERATOR',
  VIDEO_GENERATOR = 'VIDEO_GENERATOR',
  CATEGORY_GRID = 'CATEGORY_GRID',
  WEBVIEW = 'WEBVIEW',
  FAVORITES = 'FAVORITES',
  HISTORY = 'HISTORY'
}

export enum AICategory {
  IMAGES = 'IMAGENS',
  VIDEOS = 'VIDEOS',
  TEXT = 'TEXTO',
  DATA = 'DADOS'
}

export interface AITool {
  name: string;
  url: string;
  logo?: string; // Optional URL for logo
  iconName?: string; // For Lucide icons
  isIntegrated?: boolean; // If true, uses internal API (Gemini)
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
  isError?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  timestamp: number; // Storing as number for easier serialization
}

export interface ThemeContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}