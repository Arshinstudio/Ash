import React from 'react';
import { motion } from 'motion/react';
import { Heart, MessageCircle, Sparkles } from 'lucide-react';
import { SmartImage } from './SmartImage';
import type { MatchConversation } from '../types/dating';

interface MatchModalProps {
  match: MatchConversation | null;
  currentUserPhoto: string;
  onSendMessage: (match: MatchConversation) => void;
  onKeepSwiping: () => void;
}

export const MatchModal: React.FC<MatchModalProps> = ({
  match,
  currentUserPhoto,
  onSendMessage,
  onKeepSwiping,
}) => {
  if (!match) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D0D1A]/85 backdrop-blur-md p-6">
      <motion.div
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        className="w-full max-w-md rounded-3xl p-8 text-center text-white relative overflow-hidden shadow-2xl"
        style={{ background: 'linear-gradient(135deg, #6C63FF 0%, #EC4899 55%, #F43F5E 100%)' }}
      >
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/20 text-xs font-bold uppercase tracking-wider mb-4">
          <Sparkles className="w-3.5 h-3.5 text-[#FFE66D]" />
          Mutual Spark
        </div>

        <h2 className="text-4xl font-black tracking-tight mb-2">It&apos;s a Match!</h2>
        <p className="text-white/90 text-sm mb-8">
          You and <span className="font-bold">{match.otherUser.name}</span> liked each other.
        </p>

        <div className="flex items-center justify-center gap-4 mb-8 relative">
          <SmartImage
            src={currentUserPhoto}
            alt="You"
            className="w-28 h-28 rounded-full object-cover border-4 border-white shadow-xl -rotate-6"
          />
          <div className="w-12 h-12 rounded-full bg-white text-[#F43F5E] flex items-center justify-center shadow-lg z-10 -mx-5">
            <Heart className="w-6 h-6 fill-current" />
          </div>
          <SmartImage
            src={match.otherUser.photoURL}
            alt={match.otherUser.name}
            className="w-28 h-28 rounded-full object-cover border-4 border-white shadow-xl rotate-6"
          />
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => onSendMessage(match)}
            className="w-full py-3.5 rounded-2xl bg-white text-[#6C63FF] font-bold shadow-lg flex items-center justify-center gap-2 hover:bg-white/95 transition cursor-pointer"
          >
            <MessageCircle className="w-5 h-5" />
            <span>Send a Message</span>
          </button>

          <button
            type="button"
            onClick={onKeepSwiping}
            className="w-full py-3.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-semibold border border-white/25 transition cursor-pointer"
          >
            Keep Discovering
          </button>
        </div>
      </motion.div>
    </div>
  );
};
