export interface LegalSection {
  heading: string;
  body: string;
}

export interface LegalDocument {
  title: string;
  lastUpdated: string;
  reviewNotice: string;
  sections: LegalSection[];
}

export const LEGAL_DOCUMENTS: Record<'guidelines' | 'privacy' | 'terms', LegalDocument> = {
  guidelines: {
    title: 'ASH Community Guidelines',
    lastUpdated: 'Draft — Pending Legal Review',
    reviewNotice:
      'Prepared for professional legal & safety compliance review before commercial publication.',
    sections: [
      {
        heading: '1. Adults 18+ Only & Honest Representation',
        body: 'ASH is strictly restricted to adults aged 18 and older. Never misrepresent your age, identity, or photos. Self-declared ages are clearly marked separately from independently reviewed verification badges.',
      },
      {
        heading: '2. Respectful Conduct & Zero Harassment',
        body: 'Treat all members across India and the global Indian community with dignity. Harassment, hate speech, non-consensual sexual content, coercion, or abusive messages result in immediate suspension or permanent ban.',
      },
      {
        heading: '3. Zero Tolerance for Scams & Solicitation',
        body: 'Financial requests, romance scams, phishing links, commercial promotion, or solicitation are strictly prohibited.',
      },
      {
        heading: '4. Reporting & Safety Tools',
        body: 'Report suspected underage users, impersonation, scams, or harassment using in-app reporting. Blocking removes all profile visibility and communication in both directions.',
      },
    ],
  },
  privacy: {
    title: 'ASH Privacy Policy',
    lastUpdated: 'Draft — Pending Legal Review',
    reviewNotice:
      'Prepared for professional review under applicable Indian data protection standards (including the Digital Personal Data Protection Act) prior to commercial launch.',
    sections: [
      {
        heading: '1. Data Separation & Minimal Collection',
        body: 'ASH separates private account records (email address, date of birth, privacy preferences, and emergency safety contacts) from your public discovery profile. Exact street addresses, pincodes, and precise GPS coordinates are never stored or shared with other users.',
      },
      {
        heading: '2. Location & Approximate Distance',
        body: 'You choose your Country, State/Region, and City manually. Distances shown on cards are approximate city-center estimates when enabled in your privacy settings.',
      },
      {
        heading: '3. Photos & Verification Submissions',
        body: 'Profile photos are visible only to verified adult members who are not blocked. Selfie verification submissions are private and visible exclusively to you and authorized safety moderators.',
      },
      {
        heading: '4. Your Data Rights (Export & Deletion)',
        body: 'You may export a copy of your account data or permanently delete your account, profile, matches, and owned records at any time from the Safety & Privacy Center.',
      },
    ],
  },
  terms: {
    title: 'ASH Terms of Service',
    lastUpdated: 'Draft — Pending Legal Review',
    reviewNotice:
      'Prepared for review by qualified legal counsel before public commercial release.',
    sections: [
      {
        heading: '1. Eligibility',
        body: 'By creating an ASH account, you confirm that you are at least 18 years old and legally able to enter into these terms.',
      },
      {
        heading: '2. Account Security & Moderation',
        body: 'You are responsible for safeguarding your login credentials. ASH reserves the right to suspend or terminate accounts that violate Community Guidelines or attempt to bypass security, age, or payment controls.',
      },
      {
        heading: '3. Membership Tiers',
        body: 'Paid memberships (ASH Plus and ASH Premium) are only activated upon verified payment processing via an authorized payment provider. No charges occur while payment processing is unconfigured.',
      },
      {
        heading: '4. Limitation of Liability',
        body: 'ASH provides online introduction tools and does not conduct criminal background checks. Exercise caution and review our First-Date Safety Guidelines before meeting anyone in person.',
      },
    ],
  },
};
