import React, { useState } from 'react';
import {
  Briefcase,
  Check,
  GraduationCap,
  Heart,
  Languages,
  MapPin,
  Ruler,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { SmartImage } from './SmartImage';
import type { RelationshipIntention, UserProfile } from '../types/dating';

interface ViewProfileModalProps {
  profile: UserProfile | null;
  onClose: () => void;
  onReport?: (profile: UserProfile) => void;
}

const INTENTION_LABELS: Record<RelationshipIntention, string> = {
  '': '',
  'long-term': 'Long-term partner',
  serious: 'Serious relationship',
  marriage: 'Marriage-minded',
  casual: 'Casual dating',
  friends: 'New friends',
  'figuring-out': 'Still figuring it out',
};

export const ViewProfileModal: React.FC<ViewProfileModalProps> = ({
  profile,
  onClose,
  onReport,
}) => {
  const { isDark } = useTheme();
  const [photoIndex, setPhotoIndex] = useState(0);

  if (!profile) return null;

  const photos = profile.photos?.length ? profile.photos : [profile.photoURL];
  const intentionLabel = profile.relationshipIntention
    ? INTENTION_LABELS[profile.relationshipIntention]
    : '';
  const lifestyleItems = [
    profile.lifestyle?.diet ? `Diet: ${profile.lifestyle.diet}` : '',
    profile.lifestyle?.drinking ? `Drinking: ${profile.lifestyle.drinking}` : '',
    profile.lifestyle?.smoking ? `Smoking: ${profile.lifestyle.smoking}` : '',
    profile.lifestyle?.workout ? `Fitness: ${profile.lifestyle.workout}` : '',
  ].filter(Boolean);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
      <div
        className={`w-full max-w-lg max-h-[90vh] rounded-3xl overflow-hidden shadow-2xl flex flex-col ${
          isDark ? 'bg-[#1A1A2E] text-[#F0F0FF] border border-[#3A3A5C]' : 'bg-white text-[#1A1A2E]'
        }`}
      >
        <div className="relative h-80 shrink-0 bg-black">
          <SmartImage
            src={photos[photoIndex % photos.length]}
            alt={profile.name}
            className="w-full h-full object-cover"
          />
          {photos.length > 1 && (
            <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-2">
              {photos.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setPhotoIndex(idx)}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    idx === photoIndex % photos.length ? 'w-6 bg-white' : 'w-2 bg-white/50'
                  }`}
                />
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/45 hover:bg-black/65 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          {onReport && (
            <button
              type="button"
              onClick={() => onReport(profile)}
              title="Report or Block User"
              className="absolute top-4 left-4 px-3 py-1.5 rounded-full bg-black/45 hover:bg-black/65 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-[#FF6B6B]" />
              <span>Safety</span>
            </button>
          )}
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-2xl font-extrabold">
                {profile.name}, {profile.age}
              </h2>
              {profile.isVerified ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#4ECDC4]/15 text-[#2DB5AA] text-xs font-bold">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                  Verified Photo &amp; Age
                </span>
              ) : (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                    isDark
                      ? 'bg-[#232342] border-[#3A3A5C] text-[#9B9BC0]'
                      : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#6B7194]'
                  }`}
                >
                  Self-Declared Age
                </span>
              )}
            </div>

            <div className={`flex flex-wrap items-center gap-3 mt-2 text-xs ${isDark ? 'text-[#9B9BC0]' : 'text-[#6B7194]'}`}>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#6C63FF]" />
                {profile.locationName || 'India'}
                {profile.distance === 0
                  ? ' (Same city)'
                  : typeof profile.distance === 'number'
                    ? ` (~${profile.distance} km away)`
                    : ''}
              </span>
              {profile.occupation && (
                <span className="inline-flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5 text-[#EC4899]" />
                  {profile.occupation}
                </span>
              )}
              {profile.education && (
                <span className="inline-flex items-center gap-1">
                  <GraduationCap className="w-3.5 h-3.5 text-[#4ECDC4]" />
                  {profile.education}
                </span>
              )}
              {profile.heightCm && profile.heightCm > 0 ? (
                <span className="inline-flex items-center gap-1">
                  <Ruler className="w-3.5 h-3.5 text-[#F59E0B]" />
                  {profile.heightCm} cm
                </span>
              ) : null}
            </div>
          </div>

          {intentionLabel && (
            <div
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl border text-xs font-bold ${
                isDark
                  ? 'bg-[#232342] border-[#3A3A5C] text-[#F0F0FF]'
                  : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#6C63FF]'
              }`}
            >
              <Heart className="w-3.5 h-3.5 text-[#FF6B9D]" />
              <span>Looking for: {intentionLabel}</span>
            </div>
          )}

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#6C63FF] mb-1.5">
              About
            </h3>
            <p className={`text-sm leading-relaxed ${isDark ? 'text-[#F0F0FF]/90' : 'text-[#4A4E6A]'}`}>
              {profile.bio}
            </p>
          </div>

          {profile.languages && profile.languages.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#6C63FF] mb-2 flex items-center gap-1.5">
                <Languages className="w-3.5 h-3.5" />
                <span>Languages</span>
              </h3>
              <div className="flex flex-wrap gap-2">
                {profile.languages.map((lang) => (
                  <span
                    key={lang}
                    className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                      isDark
                        ? 'bg-[#232342] border-[#3A3A5C] text-[#F0F0FF]'
                        : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#1A1A2E]'
                    }`}
                  >
                    {lang}
                  </span>
                ))}
              </div>
            </div>
          )}

          {profile.interests?.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#6C63FF] mb-2">
                Interests
              </h3>
              <div className="flex flex-wrap gap-2">
                {profile.interests.map((item) => (
                  <span
                    key={item}
                    className={`px-3 py-1 rounded-full text-xs font-semibold capitalize border ${
                      isDark
                        ? 'bg-[#232342] border-[#3A3A5C] text-[#F0F0FF]'
                        : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#6C63FF]'
                    }`}
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}

          {(lifestyleItems.length > 0 || profile.personalityType) && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#6C63FF] mb-2 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Lifestyle &amp; Personality</span>
              </h3>
              <div className="flex flex-wrap gap-2">
                {profile.personalityType && (
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                      isDark
                        ? 'bg-[#232342] border-[#3A3A5C] text-[#4ECDC4]'
                        : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#6C63FF]'
                    }`}
                  >
                    Personality: {profile.personalityType}
                  </span>
                )}
                {lifestyleItems.map((item) => (
                  <span
                    key={item}
                    className={`px-3 py-1 rounded-full text-xs font-medium border ${
                      isDark
                        ? 'bg-[#232342] border-[#3A3A5C] text-[#9B9BC0]'
                        : 'bg-[#F5F6FF] border-[#E8EAF6] text-[#6B7194]'
                    }`}
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
