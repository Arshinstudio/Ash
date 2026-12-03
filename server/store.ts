import crypto from 'crypto';
import type {
  AuthUser,
  ChatMessage,
  EmergencyContact,
  MatchConversation,
  ReceivedLike,
  SocialEvent,
  UserBadge,
  UserPreferences,
  UserProfile,
} from '../src/types/dating.ts';

const daysAgo = (days: number) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
};

const hoursAgo = (hours: number) => {
  const date = new Date();
  date.setHours(date.getHours() - hours);
  return date.toISOString();
};

const minutesAgo = (minutes: number) => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - minutes);
  return date.toISOString();
};

const daysFromNow = (days: number, hour = 19) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  date.setHours(hour, 0, 0, 0);
  return date.toISOString();
};

export const DEFAULT_BADGES: UserBadge[] = [
  {
    id: 'badge_early',
    name: 'Early Explorer',
    description: 'Joined the ASH community early',
    icon: 'compass',
    color: '#4ECDC4',
    earnedAt: daysAgo(60),
  },
  {
    id: 'badge_verified',
    name: 'Verified Profile',
    description: 'Identity and photo verified',
    icon: 'shield-check',
    color: '#6C63FF',
    earnedAt: daysAgo(45),
  },
  {
    id: 'badge_charmer',
    name: 'Great Conversationalist',
    description: 'Active meaningful chats with matches',
    icon: 'sparkles',
    color: '#FF6B9D',
    earnedAt: daysAgo(14),
  },
];

export const DEFAULT_PREFERENCES: UserPreferences = {
  ageRange: { min: 21, max: 38 },
  maxDistance: 50,
  genderPreference: 'everyone',
  showMe: true,
  notifications: {
    matches: true,
    messages: true,
    likes: true,
    events: true,
  },
  privacy: {
    showOnlineStatus: true,
    showDistance: true,
    incognitoMode: false,
  },
};

export const PUNJAB_CITIES = [
  'Chandigarh',
  'Mohali',
  'Ludhiana',
  'Amritsar',
  'Jalandhar',
  'Patiala',
] as const;

export const DISCOVERY_PROFILES: UserProfile[] = [
  {
    id: 'demo_1',
    name: 'Kabir',
    age: 28,
    gender: 'man',
    occupation: 'Product Architect',
    locationName: 'Sector 17, Chandigarh',
    bio: 'Morning walks at Sukhna Lake, filter coffee, and weekend drives to Kasauli. Looking for someone genuine!',
    photoURL: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=700&q=80',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=700&q=80',
    ],
    interests: ['sukhna lake', 'coffee', 'road trips', 'photography'],
    distance: 4,
    isVerified: true,
    isOnline: true,
    isDemo: true,
    createdAt: daysAgo(340),
    lastActive: minutesAgo(3),
  },
  {
    id: 'demo_2',
    name: 'Simran',
    age: 26,
    gender: 'woman',
    occupation: 'Fashion Stylist',
    locationName: 'Sarabha Nagar, Ludhiana',
    bio: 'Foodie, Punjabi indie music lover, and bookworm. Always down for kulhad chai and good conversations!',
    photoURL: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=700&q=80',
      'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=700&q=80',
    ],
    interests: ['punjabi music', 'books', 'chai', 'fashion'],
    distance: 12,
    isVerified: true,
    isOnline: true,
    isDemo: true,
    createdAt: daysAgo(280),
    lastActive: hoursAgo(1),
  },
  {
    id: 'demo_3',
    name: 'Harpreet',
    age: 30,
    gender: 'man',
    occupation: 'Landscape Architect',
    locationName: 'Phase 7, Mohali',
    bio: "Fitness enthusiast, golden retriever dad, and weekend Himachal explorer. Let's make memories together!",
    photoURL: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=700&q=80',
      'https://images.unsplash.com/photo-1504257432389-52343af06ae3?w=700&q=80',
    ],
    interests: ['fitness', 'dogs', 'himachal trips', 'cooking'],
    distance: 7,
    isVerified: true,
    isOnline: true,
    isDemo: true,
    createdAt: daysAgo(220),
    lastActive: minutesAgo(12),
  },
  {
    id: 'demo_4',
    name: 'Mehak',
    age: 27,
    gender: 'woman',
    occupation: 'Sound Designer',
    locationName: 'Ranjit Avenue, Amritsar',
    bio: 'Creative soul, classical & Punjabi music lover, and sunset chaser. Ask me for the best kulcha spot in Amritsar.',
    photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=700&q=80',
      'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=700&q=80',
    ],
    interests: ['music', 'art', 'street food', 'photography'],
    distance: 18,
    isVerified: false,
    isOnline: false,
    isDemo: true,
    createdAt: daysAgo(150),
    lastActive: daysAgo(1),
  },
  {
    id: 'demo_5',
    name: 'Jaspreet',
    age: 29,
    gender: 'woman',
    occupation: 'Software Engineer',
    locationName: 'IT Park, Chandigarh',
    bio: "Tech enthusiast, specialty coffee fan, and weekend trekkers club member. Let's build something great together!",
    photoURL: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=700&q=80',
      'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=700&q=80',
    ],
    interests: ['technology', 'coffee', 'trekking', 'gaming'],
    distance: 6,
    isVerified: true,
    isOnline: true,
    isDemo: true,
    createdAt: daysAgo(90),
    lastActive: minutesAgo(20),
  },
  {
    id: 'demo_6',
    name: 'Bani',
    age: 27,
    gender: 'woman',
    occupation: 'Travel Photographer',
    locationName: 'Model Town, Jalandhar',
    bio: 'Photographer, masala chai lover, and weekend runner. Always chasing golden hour across Punjab.',
    photoURL: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=700&q=80',
      'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=700&q=80',
    ],
    interests: ['photography', 'running', 'travel', 'art'],
    distance: 15,
    isVerified: true,
    isOnline: true,
    isDemo: true,
    createdAt: daysAgo(365),
    lastActive: minutesAgo(8),
  },
  {
    id: 'demo_7',
    name: 'Gurpreet',
    age: 31,
    gender: 'man',
    occupation: 'Culinary Director',
    locationName: 'Leela Bhawan, Patiala',
    bio: 'Chef, Sufi music fan, and cycling enthusiast. Weekend goal: perfecting wood-fired pizza and tandoori platters.',
    photoURL: 'https://images.unsplash.com/photo-1504257432389-52343af06ae3?w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1504257432389-52343af06ae3?w=700&q=80',
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=700&q=80',
    ],
    interests: ['cooking', 'sufi music', 'cycling', 'travel'],
    distance: 14,
    isVerified: true,
    isOnline: false,
    isDemo: true,
    createdAt: daysAgo(65),
    lastActive: hoursAgo(4),
  },
  {
    id: 'demo_8',
    name: 'Ananya',
    age: 29,
    gender: 'woman',
    occupation: 'Product Designer',
    locationName: 'Sector 35, Chandigarh',
    bio: 'Product designer who loves Rock Garden, indie cinema, and late-night Sector 17 ice cream.',
    photoURL: 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=700&q=80',
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=700&q=80',
    ],
    interests: ['design', 'cinema', 'art', 'coffee'],
    distance: 5,
    isVerified: true,
    isOnline: true,
    isDemo: true,
    createdAt: daysAgo(30),
    lastActive: minutesAgo(2),
  },
  {
    id: 'demo_9',
    name: 'Sehaj',
    age: 24,
    gender: 'woman',
    occupation: 'Illustrator',
    locationName: 'Model Town, Ludhiana',
    bio: 'Bookshop explorer, Sunday brunch enthusiast, and watercolor artist.',
    photoURL: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=700&q=80',
      'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=700&q=80',
    ],
    interests: ['art', 'books', 'brunch', 'travel'],
    distance: 11,
    isVerified: false,
    isOnline: true,
    isDemo: true,
    createdAt: daysAgo(14),
    lastActive: minutesAgo(25),
  },
  {
    id: 'demo_10',
    name: 'Rohan',
    age: 32,
    gender: 'man',
    occupation: 'Audio Producer',
    locationName: 'Aerocity, Mohali',
    bio: 'Marathon runner, cricket fan, and aspiring home barista. Always up for a live gig in Chandigarh.',
    photoURL: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=700&q=80',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=700&q=80',
    ],
    interests: ['running', 'coffee', 'cricket', 'live music'],
    distance: 8,
    isVerified: true,
    isOnline: true,
    isDemo: true,
    createdAt: daysAgo(3),
    lastActive: minutesAgo(1),
  },
];

// Users who already liked the signed-in user (mutual match on swipe right!)
const MUTUAL_LIKE_IDS = new Set(['demo_2', 'demo_3', 'demo_6', 'demo_8', 'demo_10']);

export interface UserRecord {
  user: AuthUser;
  passwordHash: string;
  swipes: Array<{ swipeId: string; targetId: string; action: 'like' | 'pass' | 'superlike'; timestamp: string }>;
  matches: MatchConversation[];
  messages: Record<string, ChatMessage[]>;
  receivedLikes: ReceivedLike[];
  blockedIds: Set<string>;
  registeredEventIds: Set<string>;
  emergencyContacts: EmergencyContact[];
}

function createSeedMatches(): { matches: MatchConversation[]; messages: Record<string, ChatMessage[]> } {
  const manpreetProfile: UserProfile = {
    id: 'user_seed_manpreet',
    name: 'Manpreet',
    age: 26,
    gender: 'woman',
    occupation: 'Environmental Planner',
    locationName: 'Sector 22, Chandigarh',
    bio: 'Trail hiker, chai explorer, and weekend Kasauli adventurer 🏔️☕',
    photoURL: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=700&q=80',
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=700&q=80',
    ],
    interests: ['hiking', 'coffee', 'outdoors', 'travel'],
    distance: 7,
    isVerified: true,
    isOnline: true,
    isDemo: true,
    createdAt: daysAgo(90),
    lastActive: minutesAgo(4),
  };

  const navneetProfile: UserProfile = {
    id: 'user_demo_1',
    name: 'Navneet',
    age: 27,
    gender: 'woman',
    occupation: 'Art Curator',
    locationName: 'Sector 10, Chandigarh',
    bio: 'Artist and yoga enthusiast 🎨🧘‍♀️',
    photoURL: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=700&q=80',
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=700&q=80',
    ],
    interests: ['art', 'yoga', 'museums', 'chai'],
    distance: 4,
    isVerified: true,
    isOnline: true,
    isDemo: true,
    createdAt: daysAgo(60),
    lastActive: minutesAgo(5),
  };

  const avneetProfile: UserProfile = {
    id: 'user_demo_2',
    name: 'Avneet',
    age: 25,
    gender: 'woman',
    occupation: 'Travel Writer',
    locationName: 'Sarabha Nagar, Ludhiana',
    bio: 'Travel & coffee lover ✈️☕',
    photoURL: 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=700&q=80',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=700&q=80',
    ],
    interests: ['travel', 'coffee', 'writing', 'cinema'],
    distance: 6,
    isVerified: false,
    isOnline: false,
    isDemo: true,
    createdAt: daysAgo(45),
    lastActive: hoursAgo(2),
  };

  const kiratProfile: UserProfile = {
    id: 'user_demo_4',
    name: 'Kirat',
    age: 28,
    gender: 'woman',
    occupation: 'Pastry Chef',
    locationName: 'Ranjit Avenue, Amritsar',
    bio: 'Foodie & bookworm 📚🍽️',
    photoURL: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=700&q=80',
      'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=700&q=80',
    ],
    interests: ['baking', 'books', 'street food', 'cafes'],
    distance: 9,
    isVerified: true,
    isOnline: true,
    isDemo: true,
    createdAt: daysAgo(32),
    lastActive: minutesAgo(30),
  };

  const rehatProfile: UserProfile = {
    id: 'user_demo_9',
    name: 'Rehat',
    age: 25,
    gender: 'woman',
    occupation: 'Architecture Fellow',
    locationName: 'Phase 5, Mohali',
    bio: 'Architecture graduate ✏️🏛️',
    photoURL: 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=700&q=80',
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=700&q=80',
    ],
    interests: ['architecture', 'sketching', 'design', 'cycling'],
    distance: 5,
    isVerified: true,
    isOnline: true,
    isDemo: true,
    createdAt: daysAgo(18),
    lastActive: hoursAgo(1),
  };

  const messages: Record<string, ChatMessage[]> = {
    match_seed_manpreet: [
      {
        id: 'manpreet_m1',
        matchId: 'match_seed_manpreet',
        senderId: 'demo_auth_user',
        content: 'Sat Sri Akal Manpreet! Love your profile 😊',
        type: 'text',
        timestamp: daysAgo(14),
        read: true,
      },
      {
        id: 'manpreet_m2',
        matchId: 'match_seed_manpreet',
        senderId: 'user_seed_manpreet',
        content: 'Hey! I noticed you love Himachal trails too!',
        type: 'text',
        timestamp: daysAgo(13),
        read: true,
      },
      {
        id: 'manpreet_m3',
        matchId: 'match_seed_manpreet',
        senderId: 'user_seed_manpreet',
        content: 'I went on the Gilbert Trail in Kasauli last weekend. The views were amazing! 🏔️',
        type: 'text',
        timestamp: daysAgo(7),
        read: true,
      },
      {
        id: 'manpreet_m4',
        matchId: 'match_seed_manpreet',
        senderId: 'demo_auth_user',
        content: 'Definitely! Maybe a Sector 17 coffee walk next time ☕',
        type: 'text',
        timestamp: daysAgo(3),
        read: true,
      },
      {
        id: 'manpreet_m5',
        matchId: 'match_seed_manpreet',
        senderId: 'user_seed_manpreet',
        content: 'Thursday evening works great! Any favorite cafe in Sector 26?',
        type: 'text',
        timestamp: hoursAgo(3),
        read: false,
      },
    ],
    match_demo_1: [
      {
        id: 'navneet_m1',
        matchId: 'match_demo_1',
        senderId: 'user_demo_1',
        content: 'Hey! Loved your photos — do you visit the Sector 10 Museum & Art Gallery often?',
        type: 'text',
        timestamp: hoursAgo(5),
        read: true,
      },
      {
        id: 'navneet_m2',
        matchId: 'match_demo_1',
        senderId: 'demo_auth_user',
        content: 'All the time! There is a great contemporary art showcase opening this Friday.',
        type: 'text',
        timestamp: hoursAgo(4),
        read: true,
      },
      {
        id: 'navneet_m3',
        matchId: 'match_demo_1',
        senderId: 'user_demo_1',
        content: 'That sounds amazing! When are you free? 😊',
        type: 'text',
        timestamp: minutesAgo(5),
        read: false,
        reactions: { '❤️': ['demo_auth_user'] },
      },
    ],
    match_demo_2: [
      {
        id: 'avneet_m1',
        matchId: 'match_demo_2',
        senderId: 'user_demo_2',
        content: 'Just got back from Dharamshala and still dreaming about the cafe views ☕',
        type: 'text',
        timestamp: daysAgo(1),
        read: true,
      },
      {
        id: 'avneet_m2',
        matchId: 'match_demo_2',
        senderId: 'demo_auth_user',
        content: "Let's grab coffee in Sarabha Nagar this weekend! I know a great roastery",
        type: 'text',
        timestamp: hoursAgo(2),
        read: true,
      },
    ],
    match_demo_4: [
      {
        id: 'kirat_m1',
        matchId: 'match_demo_4',
        senderId: 'user_demo_4',
        content: 'Just finished that book you recommended! 💯',
        type: 'text',
        timestamp: minutesAgo(30),
        read: false,
      },
    ],
    match_demo_9: [
      {
        id: 'rehat_m1',
        matchId: 'match_demo_9',
        senderId: 'user_demo_9',
        content: 'Had such a fun walk at Sukhna Lake! Let me know when you are free next week 💕',
        type: 'text',
        timestamp: hoursAgo(1),
        read: false,
      },
    ],
  };

  const matches: MatchConversation[] = [
    {
      matchId: 'match_demo_1',
      otherUser: navneetProfile,
      latestMessage: messages.match_demo_1[messages.match_demo_1.length - 1],
      unreadCount: 1,
      matchedAt: daysAgo(30),
      chatThemeId: 'default',
      isDemo: true,
    },
    {
      matchId: 'match_demo_4',
      otherUser: kiratProfile,
      latestMessage: messages.match_demo_4[messages.match_demo_4.length - 1],
      unreadCount: 1,
      matchedAt: daysAgo(12),
      chatThemeId: 'sunset',
      isDemo: true,
    },
    {
      matchId: 'match_demo_9',
      otherUser: rehatProfile,
      latestMessage: messages.match_demo_9[messages.match_demo_9.length - 1],
      unreadCount: 1,
      matchedAt: daysAgo(3),
      chatThemeId: 'default',
      isDemo: true,
    },
    {
      matchId: 'match_seed_manpreet',
      otherUser: manpreetProfile,
      latestMessage: messages.match_seed_manpreet[messages.match_seed_manpreet.length - 1],
      unreadCount: 1,
      matchedAt: daysAgo(60),
      chatThemeId: 'ocean',
      isDemo: true,
    },
    {
      matchId: 'match_demo_2',
      otherUser: avneetProfile,
      latestMessage: messages.match_demo_2[messages.match_demo_2.length - 1],
      unreadCount: 0,
      matchedAt: daysAgo(15),
      chatThemeId: 'default',
      isDemo: true,
    },
  ];

  return { matches, messages };
}

function createReceivedLikes(): ReceivedLike[] {
  return [
    {
      id: 'like_demo_1',
      user: {
        id: 'user_like_1',
        name: 'Prabhjot',
        age: 26,
        gender: 'woman',
        occupation: 'Running Coach',
        locationName: 'Sector 8, Chandigarh',
        bio: 'Adventure seeker 🏃‍♀️ Training for the Chandigarh Marathon.',
        photoURL: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=700&q=80',
        photos: ['https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=700&q=80'],
        interests: ['running', 'outdoors', 'fitness'],
        distance: 3,
        isVerified: true,
        isOnline: true,
        createdAt: daysAgo(20),
        lastActive: minutesAgo(15),
      },
      timestamp: minutesAgo(20),
      type: 'superlike',
    },
    {
      id: 'like_demo_2',
      user: {
        id: 'user_like_2',
        name: 'Harleen',
        age: 27,
        gender: 'woman',
        occupation: 'Brand Designer',
        locationName: 'Phase 3B2, Mohali',
        bio: 'Designer & artist with a soft spot for Sector 26 rooftop sunsets.',
        photoURL: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=700&q=80',
        photos: ['https://images.unsplash.com/photo-1517841905240-472988babdf9?w=700&q=80'],
        interests: ['design', 'art', 'music'],
        distance: 7,
        isVerified: true,
        isOnline: false,
        createdAt: daysAgo(35),
        lastActive: hoursAgo(3),
      },
      timestamp: hoursAgo(3),
      type: 'like',
    },
    {
      id: 'like_demo_3',
      user: {
        id: 'user_like_3',
        name: 'Gurneet',
        age: 25,
        gender: 'woman',
        occupation: 'Growth Strategist',
        locationName: 'Model Town, Patiala',
        bio: 'Marketing expert 📊 & weekend bhangra fitness lover.',
        photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=700&q=80',
        photos: ['https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=700&q=80'],
        interests: ['bhangra', 'travel', 'podcasts'],
        distance: 14,
        isVerified: false,
        isOnline: true,
        createdAt: daysAgo(12),
        lastActive: daysAgo(1),
      },
      timestamp: daysAgo(1),
      type: 'like',
    },
  ];
}

export const INITIAL_EVENTS: SocialEvent[] = [
  {
    id: 'event_1',
    title: 'Golden Hour Rooftop Singles Mixer',
    description: 'Meet creative singles over craft mocktails and acoustic Punjabi indie music in Sector 26.',
    category: 'singles_mixer',
    location: 'Sector 26 Social Lounge, Chandigarh',
    startTime: daysFromNow(3, 18),
    maxAttendees: 40,
    attendeeIds: ['demo_1', 'demo_2', 'demo_6', 'demo_8'],
    hostName: 'ASH Punjab Community',
    imageUrl: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=700&q=80',
  },
  {
    id: 'event_2',
    title: 'Speed Dating & Artisanal Chai Tasting',
    description: '5-minute spark rounds paired with specialty masala chai & pour-over tastings.',
    category: 'speed_dating',
    location: 'Sarabha Nagar Roastery, Ludhiana',
    startTime: daysFromNow(5, 17),
    maxAttendees: 24,
    attendeeIds: ['demo_3', 'demo_5', 'demo_10'],
    hostName: 'Rohan & Bani',
    imageUrl: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=700&q=80',
  },
  {
    id: 'event_3',
    title: 'Sukhna Lake Sunset Walk & Gelato Social',
    description: 'Relaxed evening group date walk along Sukhna Lake Promenade followed by gelato.',
    category: 'activity',
    location: 'Sukhna Lake Promenade, Chandigarh',
    startTime: daysFromNow(7, 17),
    maxAttendees: 20,
    attendeeIds: ['demo_4', 'demo_9'],
    hostName: 'Tricity Social Club',
    imageUrl: 'https://images.unsplash.com/photo-1517457373958-b7bdd4587205?w=700&q=80',
  },
  {
    id: 'event_4',
    title: 'Founders, Creatives & Music Night',
    description: 'Casual evening mingling for builders, designers, and storytellers across Punjab.',
    category: 'networking',
    location: 'Ranjit Avenue Courtyard, Amritsar',
    startTime: daysFromNow(10, 19),
    maxAttendees: 50,
    attendeeIds: ['demo_1', 'demo_7', 'demo_8'],
    hostName: 'Amritsar Connectors',
    imageUrl: 'https://images.unsplash.com/photo-1528605248644-14dd04022da1?w=700&q=80',
  },
];

// In-memory store
const usersByEmail = new Map<string, UserRecord>();
const usersById = new Map<string, UserRecord>();
const sessions = new Map<string, string>(); // token -> userId
const eventsStore: SocialEvent[] = [...INITIAL_EVENTS];

function hashPassword(pw: string): string {
  return crypto.createHash('sha256').update(pw).digest('hex');
}

function seedDemoUser() {
  const { matches, messages } = createSeedMatches();
  const demoUser: AuthUser = {
    id: 'demo_auth_user',
    name: 'Arshpreet',
    email: 'demo@ashdating.app',
    age: 27,
    gender: 'man',
    occupation: 'Product Designer',
    locationName: 'Chandigarh, Punjab',
    bio: 'Design thinker, Sukhna Lake morning runner, and weekend Himachal road-tripper. Always up for good chai or a spontaneous food trail.',
    photoURL: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=700&q=80',
    photos: [
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=700&q=80',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=700&q=80',
    ],
    interests: ['design', 'coffee', 'road trips', 'photography', 'punjabi music'],
    distance: 0,
    isVerified: true,
    isOnline: true,
    createdAt: daysAgo(120),
    lastActive: new Date().toISOString(),
    badges: DEFAULT_BADGES,
    isPremium: false,
    premiumPlan: null,
    swipesUsedToday: 4,
    superLikesUsedToday: 0,
    preferences: structuredClone(DEFAULT_PREFERENCES),
  };

  const record: UserRecord = {
    user: demoUser,
    passwordHash: hashPassword('password123'),
    swipes: [],
    matches,
    messages,
    receivedLikes: createReceivedLikes(),
    blockedIds: new Set(),
    registeredEventIds: new Set(['event_1']),
    emergencyContacts: [
      { id: 'ec_1', name: 'Harshveer Gill', phone: '+91 98765 43210', relation: 'Best Friend' },
    ],
  };

  usersByEmail.set(demoUser.email!.toLowerCase(), record);
  usersById.set(demoUser.id, record);
}

seedDemoUser();

export function createSession(userId: string): string {
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, userId);
  return token;
}

export function getUserRecordByToken(token?: string | null): UserRecord | null {
  if (!token) return null;
  const userId = sessions.get(token);
  if (!userId) return null;
  return usersById.get(userId) || null;
}

export function loginUser(email: string, password: string): { token: string; user: AuthUser } | null {
  const record = usersByEmail.get(email.trim().toLowerCase());
  if (!record) return null;
  if (record.passwordHash !== hashPassword(password)) return null;
  const token = createSession(record.user.id);
  return { token, user: record.user };
}

export function loginDemoUser(): { token: string; user: AuthUser } {
  const record = usersById.get('demo_auth_user')!;
  const token = createSession(record.user.id);
  return { token, user: record.user };
}

export function registerUser(input: {
  email: string;
  password: string;
  name: string;
  age: number;
  gender: AuthUser['gender'];
}): { token: string; user: AuthUser } | { error: string } {
  const normalizedEmail = input.email.trim().toLowerCase();
  if (usersByEmail.has(normalizedEmail)) {
    return { error: 'An account with this email already exists' };
  }
  const { matches, messages } = createSeedMatches();
  const id = `user_${crypto.randomBytes(6).toString('hex')}`;
  const newUser: AuthUser = {
    id,
    name: input.name.trim(),
    email: normalizedEmail,
    age: input.age,
    gender: input.gender,
    occupation: 'Explorer',
    locationName: 'Chandigarh, Punjab',
    bio: 'New to ASH! Excited to meet interesting people across Punjab.',
    photoURL: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=700&q=80',
    photos: ['https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=700&q=80'],
    interests: ['chai', 'travel', 'punjabi music'],
    distance: 0,
    isVerified: false,
    isOnline: true,
    createdAt: new Date().toISOString(),
    lastActive: new Date().toISOString(),
    badges: [DEFAULT_BADGES[0]],
    isPremium: false,
    premiumPlan: null,
    swipesUsedToday: 0,
    superLikesUsedToday: 0,
    preferences: structuredClone(DEFAULT_PREFERENCES),
  };

  const record: UserRecord = {
    user: newUser,
    passwordHash: hashPassword(input.password),
    swipes: [],
    matches,
    messages,
    receivedLikes: createReceivedLikes(),
    blockedIds: new Set(),
    registeredEventIds: new Set(),
    emergencyContacts: [],
  };

  usersByEmail.set(normalizedEmail, record);
  usersById.set(id, record);
  const token = createSession(id);
  return { token, user: newUser };
}

export function getDiscoverableProfiles(record?: UserRecord | null, filters?: {
  minAge?: number;
  maxAge?: number;
  maxDistance?: number;
  gender?: string;
  city?: string;
  sortBy?: string;
}): UserProfile[] {
  const swipedIds = new Set(record ? record.swipes.map((s) => s.targetId) : []);
  const blockedIds = record ? record.blockedIds : new Set<string>();
  const minAge = filters?.minAge ?? record?.user.preferences.ageRange.min ?? 18;
  const maxAge = filters?.maxAge ?? record?.user.preferences.ageRange.max ?? 100;
  const maxDistance = filters?.maxDistance ?? record?.user.preferences.maxDistance ?? 100;
  const genderPref = filters?.gender ?? record?.user.preferences.genderPreference ?? 'everyone';
  const cityFilter = filters?.city && filters.city !== 'All Punjab' ? filters.city.toLowerCase() : null;

  const list = DISCOVERY_PROFILES.filter((p) => {
    if (swipedIds.has(p.id) || blockedIds.has(p.id)) return false;
    if (p.age < minAge || p.age > maxAge) return false;
    if (p.distance > maxDistance) return false;
    if (genderPref === 'women' && p.gender !== 'woman') return false;
    if (genderPref === 'men' && p.gender !== 'man') return false;
    if (cityFilter && !(p.locationName || '').toLowerCase().includes(cityFilter)) return false;
    return true;
  });

  if (filters?.sortBy === 'distance') {
    return [...list].sort((a, b) => a.distance - b.distance);
  }
  if (filters?.sortBy === 'newest') {
    return [...list].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
  return [...list].sort((a, b) => new Date(b.lastActive).getTime() - new Date(a.lastActive).getTime());
}

export function findProfileById(id: string): UserProfile | null {
  const inDiscovery = DISCOVERY_PROFILES.find((p) => p.id === id);
  if (inDiscovery) return inDiscovery;
  for (const record of usersById.values()) {
    if (record.user.id === id) return record.user;
    const matchUser = record.matches.find((m) => m.otherUser.id === id)?.otherUser;
    if (matchUser) return matchUser;
    const likeUser = record.receivedLikes.find((l) => l.user.id === id)?.user;
    if (likeUser) return likeUser;
  }
  return null;
}

export function isMutualLikeTarget(targetId: string, action: 'like' | 'pass' | 'superlike'): boolean {
  if (action === 'pass') return false;
  if (action === 'superlike') return true;
  return MUTUAL_LIKE_IDS.has(targetId);
}

export function getEvents(): SocialEvent[] {
  return eventsStore;
}

export function createEvent(event: Omit<SocialEvent, 'id' | 'attendeeIds'> & { creatorId: string }): SocialEvent {
  const newEvent: SocialEvent = {
    id: `event_${crypto.randomBytes(4).toString('hex')}`,
    title: event.title,
    description: event.description,
    category: event.category,
    location: event.location,
    startTime: event.startTime,
    maxAttendees: event.maxAttendees,
    hostName: event.hostName,
    imageUrl:
      event.imageUrl ||
      'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=700&q=80',
    attendeeIds: [event.creatorId],
  };
  eventsStore.unshift(newEvent);
  return newEvent;
}
