import type { SupportedLanguage } from '../types/dating';

export interface LanguageOption {
  code: SupportedLanguage;
  nativeLabel: string;
  englishLabel: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', nativeLabel: 'English', englishLabel: 'English' },
  { code: 'hi', nativeLabel: 'हिन्दी', englishLabel: 'Hindi' },
  { code: 'pa', nativeLabel: 'ਪੰਜਾਬੀ', englishLabel: 'Punjabi' },
];

type TranslationDict = Record<string, string>;

const en: TranslationDict = {
  'nav.discover': 'Discover',
  'nav.matches': 'Matches',
  'nav.profile': 'Profile',
  'discover.guestTitle': 'Meet Real Singles Across India & Worldwide',
  'discover.guestSubtitle':
    'Sign in or create an 18+ account to discover real members across India and the global Indian community.',
  'discover.emptyTitle': "You've Seen Everyone Nearby",
  'discover.emptySubtitle':
    'Refresh the stack or widen your distance and age filters to discover more matches.',
  'discover.refresh': 'Refresh Profiles',
  'discover.adjustFilters': 'Adjust Filters',
  'discover.joinFree': 'Join Free',
  'discover.upgrade': 'Upgrade',
  'matches.title': 'Your Conversations',
  'matches.likesTitle': 'People Who Liked You',
  'matches.tabMatches': 'Matches',
  'matches.tabLikes': 'Likes',
  'matches.searchPlaceholder': 'Search matches by name...',
  'matches.none': 'No matches found',
  'matches.keepSwiping': 'Keep swiping in Discover to spark new connections!',
  'profile.editProfile': 'Edit Profile',
  'profile.saveProfile': 'Save Profile',
  'profile.saving': 'Saving Changes...',
  'profile.logout': 'Log Out',
  'profile.preferences': 'Preferences',
  'profile.events': 'Events',
  'profile.safety': 'Safety',
  'profile.admin': 'Admin',
  'profile.completion': 'Profile Completion',
  'profile.photos': 'Profile Photos (up to 6)',
  'profile.verification': 'Age & Photo Verification',
  'prefs.title': 'Discovery & App Preferences',
  'prefs.subtitle': 'Customize filters, language, privacy, and notifications',
  'prefs.language': 'App Language',
  'prefs.save': 'Save Preferences',
  'safety.title': 'Safety, Legal & Privacy',
  'notifications.title': 'Notifications',
  'notifications.empty': 'No notifications yet',
  'notifications.markAllRead': 'Mark all read',
  'auth.welcome': 'Welcome to ASH',
  'auth.signIn': 'Sign In',
  'auth.createAccount': 'Create Free Account',
  'auth.forgotPassword': 'Forgot password?',
  'auth.resetPassword': 'Send Password Reset Email',
};

const hi: TranslationDict = {
  'nav.discover': 'खोजें',
  'nav.matches': 'मैच',
  'nav.profile': 'प्रोफ़ाइल',
  'discover.guestTitle': 'भारत और दुनिया भर के वास्तविक सिंगल्स से मिलें',
  'discover.guestSubtitle':
    'भारत और वैश्विक भारतीय समुदाय के वास्तविक सदस्यों से जुड़ने के लिए साइन इन करें या 18+ खाता बनाएँ।',
  'discover.emptyTitle': 'आपने आस-पास के सभी प्रोफ़ाइल देख लिए हैं',
  'discover.emptySubtitle':
    'नए मैच खोजने के लिए रीफ़्रेश करें या दूरी और आयु फ़िल्टर बढ़ाएँ।',
  'discover.refresh': 'प्रोफ़ाइल रीफ़्रेश करें',
  'discover.adjustFilters': 'फ़िल्टर बदलें',
  'discover.joinFree': 'मुफ़्त जुड़ें',
  'discover.upgrade': 'अपग्रेड',
  'matches.title': 'आपकी बातचीत',
  'matches.likesTitle': 'जिन्होंने आपको पसंद किया',
  'matches.tabMatches': 'मैच',
  'matches.tabLikes': 'लाइक',
  'matches.searchPlaceholder': 'नाम से मैच खोजें...',
  'matches.none': 'कोई मैच नहीं मिला',
  'matches.keepSwiping': 'नए कनेक्शन बनाने के लिए डिस्कवर में स्वाइप करते रहें!',
  'profile.editProfile': 'प्रोफ़ाइल संपादित करें',
  'profile.saveProfile': 'प्रोफ़ाइल सहेजें',
  'profile.saving': 'सहेजा जा रहा है...',
  'profile.logout': 'लॉग आउट',
  'profile.preferences': 'प्राथमिकताएँ',
  'profile.events': 'कार्यक्रम',
  'profile.safety': 'सुरक्षा',
  'profile.admin': 'एडमिन',
  'profile.completion': 'प्रोफ़ाइल पूर्णता',
  'profile.photos': 'प्रोफ़ाइल फ़ोटो (अधिकतम 6)',
  'profile.verification': 'आयु और फ़ोटो सत्यापन',
  'prefs.title': 'खोज और ऐप प्राथमिकताएँ',
  'prefs.subtitle': 'फ़िल्टर, भाषा, गोपनीयता और सूचनाएँ अनुकूलित करें',
  'prefs.language': 'ऐप भाषा',
  'prefs.save': 'प्राथमिकताएँ सहेजें',
  'safety.title': 'सुरक्षा, कानूनी और गोपनीयता',
  'notifications.title': 'सूचनाएँ',
  'notifications.empty': 'अभी कोई सूचना नहीं है',
  'notifications.markAllRead': 'सभी पढ़े हुए चिह्नित करें',
  'auth.welcome': 'ASH में आपका स्वागत है',
  'auth.signIn': 'साइन इन करें',
  'auth.createAccount': 'मुफ़्त खाता बनाएँ',
  'auth.forgotPassword': 'पासवर्ड भूल गए?',
  'auth.resetPassword': 'रीसेट ईमेल भेजें',
};

const pa: TranslationDict = {
  'nav.discover': 'ਖੋਜੋ',
  'nav.matches': 'ਮੈਚ',
  'nav.profile': 'ਪ੍ਰੋਫ਼ਾਈਲ',
  'discover.guestTitle': 'ਭਾਰਤ ਅਤੇ ਦੁਨੀਆ ਭਰ ਦੇ ਅਸਲੀ ਸਿੰਗਲਜ਼ ਨੂੰ ਮਿਲੋ',
  'discover.guestSubtitle':
    'ਭਾਰਤ ਅਤੇ ਵਿਦੇਸ਼ੀ ਭਾਰਤੀ ਭਾਈਚਾਰੇ ਦੇ ਅਸਲੀ ਮੈਂਬਰਾਂ ਨਾਲ ਜੁੜਨ ਲਈ ਸਾਈਨ ਇਨ ਕਰੋ ਜਾਂ 18+ ਖਾਤਾ ਬਣਾਓ।',
  'discover.emptyTitle': 'ਤੁਸੀਂ ਨੇੜਲੇ ਸਾਰੇ ਪ੍ਰੋਫ਼ਾਈਲ ਦੇਖ ਲਏ ਹਨ',
  'discover.emptySubtitle':
    'ਹੋਰ ਮੈਚ ਲੱਭਣ ਲਈ ਪ੍ਰੋਫ਼ਾਈਲ ਰੀਫ਼੍ਰੈਸ਼ ਕਰੋ ਜਾਂ ਦੂਰੀ ਅਤੇ ਉਮਰ ਫਿਲਟਰ ਵਧਾਓ।',
  'discover.refresh': 'ਪ੍ਰੋਫ਼ਾਈਲ ਰੀਫ਼੍ਰੈਸ਼ ਕਰੋ',
  'discover.adjustFilters': 'ਫਿਲਟਰ ਬਦਲੋ',
  'discover.joinFree': 'ਮੁਫ਼ਤ ਜੁੜੋ',
  'discover.upgrade': 'ਅੱਪਗ੍ਰੇਡ',
  'matches.title': 'ਤੁਹਾਡੀ ਗੱਲਬਾਤ',
  'matches.likesTitle': 'ਜਿੰਨ੍ਹਾਂ ਨੇ ਤੁਹਾਨੂੰ ਪਸੰਦ ਕੀਤਾ',
  'matches.tabMatches': 'ਮੈਚ',
  'matches.tabLikes': 'ਲਾਈਕ',
  'matches.searchPlaceholder': 'ਨਾਮ ਨਾਲ ਮੈਚ ਲੱਭੋ...',
  'matches.none': 'ਕੋਈ ਮੈਚ ਨਹੀਂ ਮਿਲਿਆ',
  'matches.keepSwiping': 'ਨਵੇਂ ਰਿਸ਼ਤੇ ਬਣਾਉਣ ਲਈ ਡਿਸਕਵਰ ਵਿੱਚ ਸਵਾਈਪ ਕਰਦੇ ਰਹੋ!',
  'profile.editProfile': 'ਪ੍ਰੋਫ਼ਾਈਲ ਸੰਪਾਦਿਤ ਕਰੋ',
  'profile.saveProfile': 'ਪ੍ਰੋਫ਼ਾਈਲ ਸੇਵ ਕਰੋ',
  'profile.saving': 'ਸੇਵ ਹੋ ਰਿਹਾ ਹੈ...',
  'profile.logout': 'ਲੌਗ ਆਊਟ',
  'profile.preferences': 'ਤਰਜੀਹਾਂ',
  'profile.events': 'ਇਵੈਂਟਸ',
  'profile.safety': 'ਸੁਰੱਖਿਆ',
  'profile.admin': 'ਐਡਮਿਨ',
  'profile.completion': 'ਪ੍ਰੋਫ਼ਾਈਲ ਮੁਕੰਮਲਤਾ',
  'profile.photos': 'ਪ੍ਰੋਫ਼ਾਈਲ ਫੋਟੋਆਂ (6 ਤੱਕ)',
  'profile.verification': 'ਉਮਰ ਅਤੇ ਫੋਟੋ ਤਸਦੀਕ',
  'prefs.title': 'ਖੋਜ ਅਤੇ ਐਪ ਤਰਜੀਹਾਂ',
  'prefs.subtitle': 'ਫਿਲਟਰ, ਭਾਸ਼ਾ, ਪਰਦੇਦਾਰੀ ਅਤੇ ਸੂਚਨਾਵਾਂ ਚੁਣੋ',
  'prefs.language': 'ਐਪ ਭਾਸ਼ਾ',
  'prefs.save': 'ਤਰਜੀਹਾਂ ਸੇਵ ਕਰੋ',
  'safety.title': 'ਸੁਰੱਖਿਆ, ਕਾਨੂੰਨੀ ਅਤੇ ਪਰਦੇਦਾਰੀ',
  'notifications.title': 'ਸੂਚਨਾਵਾਂ',
  'notifications.empty': 'ਅਜੇ ਕੋਈ ਸੂਚਨਾ ਨਹੀਂ ਹੈ',
  'notifications.markAllRead': 'ਸਭ ਪੜ੍ਹੇ ਮਾਰਕ ਕਰੋ',
  'auth.welcome': 'ASH ਵਿੱਚ ਤੁਹਾਡਾ ਸੁਆਗਤ ਹੈ',
  'auth.signIn': 'ਸਾਈਨ ਇਨ ਕਰੋ',
  'auth.createAccount': 'ਮੁਫ਼ਤ ਖਾਤਾ ਬਣਾਓ',
  'auth.forgotPassword': 'ਪਾਸਵਰਡ ਭੁੱਲ ਗਏ ਹੋ?',
  'auth.resetPassword': 'ਰੀਸੈੱਟ ਈਮੇਲ ਭੇਜੋ',
};

export const TRANSLATIONS: Record<SupportedLanguage, TranslationDict> = {
  en,
  hi,
  pa,
};

export function translate(lang: SupportedLanguage, key: string): string {
  return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key;
}
