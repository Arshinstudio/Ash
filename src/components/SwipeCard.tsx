import React, { useState } from 'react';
import { motion, useMotionValue, useTransform, type PanInfo } from 'motion/react';
import { Check, Info, MapPin } from 'lucide-react';
import { SmartImage } from './SmartImage';
import type { RelationshipIntention, UserProfile } from '../types/dating';

interface SwipeCardProps {
  profile: UserProfile;
  isTop: boolean;
  stackIndex: number;
  onSwipeLeft: (profile: UserProfile) => void;
  onSwipeRight: (profile: UserProfile) => void;
  onViewProfile: (profile: UserProfile) => void;
}

const SWIPE_THRESHOLD = 110;

const INTENTION_LABELS: Record<RelationshipIntention, string> = {
  '': '',
  'long-term': 'Long-term partner',
  serious: 'Serious relationship',
  marriage: 'Marriage-minded',
  casual: 'Casual dating',
  friends: 'New friends',
  'figuring-out': 'Figuring it out',
};

export const SwipeCard: React.FC<SwipeCardProps> = ({
  profile,
  isTop,
  stackIndex,
  onSwipeLeft,
  onSwipeRight,
  onViewProfile,
}) => {
  const photos = profile.photos?.length ? profile.photos : [profile.photoURL];
  const [photoIdx, setPhotoIdx] = useState(0);

  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 0, 240], [-14, 0, 14]);
  const likeOpacity = useTransform(x, [25, SWIPE_THRESHOLD], [0, 1]);
  const nopeOpacity = useTransform(x, [-SWIPE_THRESHOLD, -25], [1, 0]);

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (!isTop) return;
    if (info.offset.x > SWIPE_THRESHOLD || info.velocity.x > 500) {
      onSwipeRight(profile);
    } else if (info.offset.x < -SWIPE_THRESHOLD || info.velocity.x < -500) {
      onSwipeLeft(profile);
    }
  };

  const handlePhotoTap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (photos.length <= 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    if (clickX > rect.width / 2) {
      setPhotoIdx((prev) => (prev + 1) % photos.length);
    } else {
      setPhotoIdx((prev) => (prev - 1 + photos.length) % photos.length);
    }
  };

  const scaleOffset = 1 - stackIndex * 0.04;
  const yOffset = stackIndex * 10;
  const intentionLabel = profile.relationshipIntention
    ? INTENTION_LABELS[profile.relationshipIntention]
    : '';

  return (
    <motion.div
      style={{
        x: isTop ? x : 0,
        rotate: isTop ? rotate : 0,
        zIndex: 20 - stackIndex,
        scale: scaleOffset,
        y: yOffset,
      }}
      drag={isTop ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.85}
      onDragEnd={handleDragEnd}
      initial={{ scale: 0.94, opacity: 0 }}
      animate={{ scale: scaleOffset, y: yOffset, opacity: 1 }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.18 } }}
      transition={{ type: 'spring', stiffness: 280, damping: 26 }}
      className={`absolute inset-0 rounded-[24px] overflow-hidden bg-[#1A1A2E] select-none shadow-[0_16px_38px_rgba(108,99,255,0.16)] ${
        isTop ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'
      }`}
    >
      {/* Photo & Tap zones */}
      <div className="relative w-full h-full" onClick={handlePhotoTap}>
        <SmartImage
          src={photos[photoIdx]}
          alt={profile.name}
          draggable={false}
          className="w-full h-full object-cover"
        />

        {/* Photo progress bars */}
        {photos.length > 1 && (
          <div className="absolute top-3 left-4 right-16 flex gap-1.5 z-20">
            {photos.map((_, idx) => (
              <div
                key={idx}
                className={`h-1 flex-1 rounded-full transition-all ${
                  idx === photoIdx ? 'bg-white shadow' : 'bg-white/35'
                }`}
              />
            ))}
          </div>
        )}

        {/* Top gradient */}
        <div
          className="absolute inset-x-0 top-0 h-24 pointer-events-none"
          style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.42) 0%, transparent 100%)' }}
        />

        {/* Bottom gradient */}
        <div
          className="absolute inset-x-0 bottom-0 h-[55%] pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.18) 32%, rgba(0,0,0,0.68) 70%, rgba(13,13,26,0.92) 100%)',
          }}
        />

        {/* LIKE stamp */}
        {isTop && (
          <motion.div
            style={{ opacity: likeOpacity }}
            className="absolute top-14 left-6 z-30 -rotate-12 pointer-events-none"
          >
            <div
              className="px-5 py-2 rounded-2xl border-[3px] border-white/50 shadow-xl"
              style={{ background: 'linear-gradient(135deg, #4ECDC4 0%, #2DB5AA 100%)' }}
            >
              <span className="text-2xl font-black tracking-[0.18em] text-white">LIKE</span>
            </div>
          </motion.div>
        )}

        {/* NOPE stamp */}
        {isTop && (
          <motion.div
            style={{ opacity: nopeOpacity }}
            className="absolute top-14 right-6 z-30 rotate-12 pointer-events-none"
          >
            <div
              className="px-5 py-2 rounded-2xl border-[3px] border-white/50 shadow-xl"
              style={{ background: 'linear-gradient(135deg, #FF6B6B 0%, #F43F5E 100%)' }}
            >
              <span className="text-2xl font-black tracking-[0.18em] text-white">NOPE</span>
            </div>
          </motion.div>
        )}

        {/* Glass Info button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onViewProfile(profile);
          }}
          aria-label={`View ${profile.name}'s full profile`}
          className="absolute top-4 right-4 z-30 w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md border border-white/30 flex items-center justify-center text-white transition cursor-pointer"
        >
          <Info className="w-5 h-5" />
        </button>

        {/* Bottom Info Container */}
        <div className="absolute inset-x-0 bottom-0 p-6 z-20 text-white">
          <div className="flex items-center gap-2.5 mb-1.5">
            <h2 className="text-3xl font-extrabold tracking-tight drop-shadow">
              {profile.name}
            </h2>
            <span className="text-2xl font-normal text-white/90">{profile.age}</span>
            {profile.isVerified ? (
              <span
                title="Verified Photo & Age"
                className="w-6 h-6 rounded-full flex items-center justify-center border border-white/60 shadow"
                style={{ background: 'linear-gradient(135deg, #4ECDC4 0%, #2DB5AA 100%)' }}
              >
                <Check className="w-3.5 h-3.5 text-white stroke-[3]" />
              </span>
            ) : (
              <span
                title="Self-declared age (not moderator verified)"
                className="px-2 py-0.5 rounded-full bg-white/15 border border-white/25 text-[10px] font-semibold text-white/85"
              >
                Self-declared
              </span>
            )}
            {profile.isOnline && (
              <span className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#10B981]/25 border border-[#10B981]/50 text-[11px] font-semibold text-[#6EE7B7]">
                <span className="w-2 h-2 rounded-full bg-[#10B981]" />
                Active
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-white/80 mb-2">
            <MapPin className="w-3.5 h-3.5 text-[#4ECDC4]" />
            <span>
              {profile.locationName || 'India'}
              {profile.distance === 0
                ? ' • Same city'
                : typeof profile.distance === 'number'
                  ? ` • ~${profile.distance} km away`
                  : ''}
            </span>
            {profile.occupation && <span>• {profile.occupation}</span>}
            {intentionLabel && <span>• {intentionLabel}</span>}
          </div>

          <p className="text-sm text-white/90 leading-snug line-clamp-2 mb-3">
            {profile.bio}
          </p>

          {profile.interests && profile.interests.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {profile.interests.slice(0, 4).map((interest) => (
                <span
                  key={interest}
                  className="px-2.5 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-xs font-medium text-white/95 capitalize"
                >
                  {interest}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};
