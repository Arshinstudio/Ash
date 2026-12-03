export const COLORS = {
  primary: '#6C63FF',
  primaryDark: '#574FE8',
  primaryGradient: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)',
  secondary: '#4ECDC4',
  accent: {
    pink: '#FF6B9D',
    rose: '#F43F5E',
    red: '#FF6B6B',
    gold: '#FFD700',
    amber: '#F59E0B',
    orange: '#F97316',
    teal: '#4ECDC4',
    purple: '#8B5CF6',
    blue: '#3B82F6',
    green: '#10B981',
  },
  light: {
    bg: '#FAFBFF',
    surface: '#F0F2FF',
    card: '#FFFFFF',
    textPrimary: '#1A1A2E',
    textSecondary: '#6B7194',
    textTertiary: '#9CA3C0',
    border: '#E8EAF6',
    input: '#F5F6FF',
  },
  dark: {
    bg: '#0D0D1A',
    surface: '#16162B',
    card: '#1A1A2E',
    cardElevated: '#232342',
    textPrimary: '#F0F0FF',
    textSecondary: '#9B9BC0',
    textTertiary: '#6B7194',
    border: '#3A3A5C',
    input: '#232342',
  },
} as const;

export interface ChatThemeConfig {
  id: string;
  name: string;
  description: string;
  isPremium: boolean;
  bgClass: string;
  myBubbleStyle: string;
  theirBubbleStyle: string;
  accentHex: string;
}

export const CHAT_THEMES: Record<string, ChatThemeConfig> = {
  default: {
    id: 'default',
    name: 'Classic',
    description: 'Clean indigo & soft slate',
    isPremium: false,
    bgClass: 'from-[#F0F2FF] to-[#E8EAF6]',
    myBubbleStyle: 'linear-gradient(135deg, #6C63FF 0%, #9F7AEA 100%)',
    theirBubbleStyle: '#FFFFFF',
    accentHex: '#6C63FF',
  },
  sunset: {
    id: 'sunset',
    name: 'Sunset',
    description: 'Warm coral & peach glow',
    isPremium: false,
    bgClass: 'from-[#FFF1F2] to-[#FFE4E6]',
    myBubbleStyle: 'linear-gradient(135deg, #FF6B6B 0%, #FF8E53 100%)',
    theirBubbleStyle: '#FFFFFF',
    accentHex: '#FF6B6B',
  },
  ocean: {
    id: 'ocean',
    name: 'Ocean',
    description: 'Cool teal & deep indigo',
    isPremium: false,
    bgClass: 'from-[#ECFEFF] to-[#E0E7FF]',
    myBubbleStyle: 'linear-gradient(135deg, #4ECDC4 0%, #2DB5AA 100%)',
    theirBubbleStyle: '#FFFFFF',
    accentHex: '#4ECDC4',
  },
  forest: {
    id: 'forest',
    name: 'Forest',
    description: 'Lush emerald tones',
    isPremium: true,
    bgClass: 'from-[#ECFDF5] to-[#D1FAE5]',
    myBubbleStyle: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
    theirBubbleStyle: '#FFFFFF',
    accentHex: '#10B981',
  },
  midnight: {
    id: 'midnight',
    name: 'Midnight',
    description: 'Velvet rose & plum',
    isPremium: true,
    bgClass: 'from-[#FDF2F8] to-[#FCE7F3]',
    myBubbleStyle: 'linear-gradient(135deg, #EC4899 0%, #BE185D 100%)',
    theirBubbleStyle: '#FFFFFF',
    accentHex: '#EC4899',
  },
};

export const REACTION_EMOJIS = ['❤️', '😂', '😮', '🔥', '👍', '👏'];
