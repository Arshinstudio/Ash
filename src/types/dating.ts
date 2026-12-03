export type Gender = 'woman' | 'man' | 'non-binary' | 'other';
export type GenderPreference = 'women' | 'men' | 'everyone';

export interface UserProfile {
  id: string;
  name: string;
  email?: string;
  age: number;
  gender: Gender;
  bio: string;
  photoURL: string;
  photos: string[];
  interests: string[];
  distance?: number | null; // approximate city-center distance in km
  occupation?: string;
  country?: string;
  state?: string;
  city?: string;
  locationName?: string;
  isVerified: boolean;
  isOnline?: boolean;
  createdAt: string;
  lastActive: string;
  badges?: UserBadge[];
}

export interface UserBadge {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  earnedAt: string;
}

export interface UserPreferences {
  ageRange: { min: number; max: number };
  maxDistance: number;
  preferredCountry?: string;
  preferredState?: string;
  preferredCity?: string;
  genderPreference: GenderPreference;
  showMe: boolean;
  notifications: {
    matches: boolean;
    messages: boolean;
    likes: boolean;
    events: boolean;
  };
  privacy: {
    showOnlineStatus: boolean;
    showDistance: boolean;
    incognitoMode: boolean;
  };
}

export interface AuthUser extends UserProfile {
  isPremium: boolean;
  premiumPlan?: 'trial' | 'monthly' | 'yearly' | null;
  swipesUsedToday: number;
  superLikesUsedToday: number;
  preferences: UserPreferences;
}

export type SwipeAction = 'like' | 'pass' | 'superlike';

export interface ChatReaction {
  userId: string;
  emoji: string;
}

export interface ChatMessage {
  id: string;
  matchId: string;
  senderId: string;
  content: string;
  type: 'text' | 'image';
  imageUrl?: string;
  timestamp: string;
  read: boolean;
  reactions?: Record<string, string[]>;
  scheduledFor?: string;
}

export interface MatchConversation {
  matchId: string;
  otherUser: UserProfile;
  latestMessage: ChatMessage | null;
  unreadCount: number;
  matchedAt: string;
  chatThemeId?: string;
}

export interface ReceivedLike {
  id: string;
  user: UserProfile;
  timestamp: string;
  type: 'like' | 'superlike';
}

export interface SocialEvent {
  id: string;
  title: string;
  description: string;
  category: 'networking' | 'singles_mixer' | 'social_party' | 'speed_dating' | 'activity';
  location: string;
  startTime: string;
  maxAttendees: number;
  attendeeIds: string[];
  hostName: string;
  imageUrl: string;
}

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relation: string;
}

export interface SwipeResponse {
  success: boolean;
  swipeId: string;
  isMatch: boolean;
  match?: MatchConversation;
  swipesUsedToday: number;
  superLikesUsedToday: number;
}
