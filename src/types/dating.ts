export type Gender = 'woman' | 'man' | 'non-binary' | 'other';
export type GenderPreference = 'women' | 'men' | 'everyone';
export type MembershipTier = 'free' | 'plus' | 'premium';
export type SupportedLanguage = 'en' | 'hi' | 'pa';
export type AgeVerificationStatus = 'self_declared' | 'pending' | 'verified';
export type RelationshipIntention =
  | ''
  | 'long-term'
  | 'serious'
  | 'marriage'
  | 'casual'
  | 'friends'
  | 'figuring-out';

export type ReportCategory =
  | 'harassment'
  | 'scams'
  | 'impersonation'
  | 'inappropriate_content'
  | 'suspected_underage'
  | 'other';

export interface LifestyleInfo {
  smoking?: string;
  drinking?: string;
  diet?: string;
  workout?: string;
}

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
  education?: string;
  languages?: string[];
  relationshipIntention?: RelationshipIntention;
  heightCm?: number;
  lifestyle?: LifestyleInfo;
  personalityType?: string;
  country?: string;
  state?: string;
  city?: string;
  locationName?: string;
  isVerified: boolean;
  ageVerificationStatus?: AgeVerificationStatus;
  isSuspended?: boolean;
  membershipTier?: MembershipTier;
  boostedUntil?: string;
  isOnline?: boolean;
  showMe?: boolean;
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
  preferredIntention?: RelationshipIntention;
  preferredLanguage?: SupportedLanguage;
  genderPreference: GenderPreference;
  showMe: boolean;
  notifications: {
    matches: boolean;
    messages: boolean;
    likes: boolean;
    events: boolean;
    security: boolean;
    verification: boolean;
    push: boolean;
  };
  privacy: {
    showOnlineStatus: boolean;
    showDistance: boolean;
    showReadReceipts: boolean;
    incognitoMode: boolean;
  };
}

export interface AuthUser extends UserProfile {
  dateOfBirth?: string;
  membershipTier: MembershipTier;
  isPremium: boolean;
  premiumPlan?: 'trial' | 'monthly' | 'yearly' | null;
  preferredLanguage: SupportedLanguage;
  swipesUsedToday: number;
  superLikesUsedToday: number;
  preferences: UserPreferences;
  isAdmin?: boolean;
  isPrimaryAdmin?: boolean;
  suspension?: {
    active: boolean;
    type: 'suspended' | 'banned';
    reason: string;
  } | null;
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

export interface AppNotification {
  id: string;
  recipientUid: string;
  senderUid: string;
  type: 'match' | 'message' | 'verification' | 'security' | 'system';
  title: string;
  body: string;
  read: boolean;
  linkTab: string;
  createdAt: string;
}

export interface VerificationRequest {
  uid: string;
  applicantName: string;
  declaredAge: number;
  declaredDob: string;
  selfieDataUrl: string;
  note: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy: string;
  reviewNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface SafetyReport {
  id: string;
  reporterUid: string;
  targetUid: string;
  category: ReportCategory;
  reason: string;
  details: string;
  status: 'open' | 'reviewed' | 'actioned' | 'dismissed';
  reviewedBy: string;
  resolutionNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  action: string;
  targetUid: string;
  details: string;
  createdAt: string;
}

export interface ErrorLogEntry {
  id: string;
  uid: string;
  context: string;
  message: string;
  createdAt: string;
}

export interface SubscriptionRecord {
  id: string;
  uid: string;
  tier: MembershipTier;
  plan: 'none' | 'trial' | 'monthly' | 'yearly';
  status: 'active' | 'cancelled' | 'expired';
  provider: 'none' | 'manual_admin' | 'razorpay' | 'stripe';
  paymentRecordId: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  uid: string;
  amountInr: number;
  currency: 'INR';
  tier: MembershipTier;
  plan: 'none' | 'trial' | 'monthly' | 'yearly';
  provider: 'manual_admin' | 'razorpay' | 'stripe';
  referenceId: string;
  status: 'authorized' | 'refunded' | 'void';
  recordedBy: string;
  createdAt: string;
}

export interface SuspensionRecord {
  uid: string;
  active: boolean;
  type: 'suspended' | 'banned';
  reason: string;
  moderatorUid: string;
  createdAt: string;
  updatedAt: string;
}
