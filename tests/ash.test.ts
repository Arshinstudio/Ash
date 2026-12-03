import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import {
  SlidingWindowRateLimiter,
  isPaymentProviderConfigured,
  sanitizePlainText,
  validateImageDataUrl,
} from '../server/security';
import { createApp } from '../server';
import {
  calculateAgeFromDob,
  calculateProfileCompletion,
  getMaxAdultDob,
  getTierEntitlements,
  isAdultDob,
  isSafeImageSource,
  sanitizeText,
} from '../src/utils/validation';
import {
  calculateApproxCityDistanceKm,
  findNearestKnownCity,
  getCitiesForState,
  getCountryNames,
  getStatesForCountry,
} from '../src/data/locations';
import { SUPPORTED_LANGUAGES, TRANSLATIONS, translate } from '../src/i18n/translations';

const ROOT = path.resolve(import.meta.dir, '..');

describe('1. 18+ Age & Date-of-Birth Enforcement', () => {
  const refDate = new Date('2026-06-15T00:00:00Z');

  test('accepts exact 18th birthday and adult ages', () => {
    expect(calculateAgeFromDob('2008-06-15', refDate)).toBe(18);
    expect(isAdultDob('2008-06-15', refDate)).toBe(true);
    expect(isAdultDob('1996-11-20', refDate)).toBe(true);
    expect(getMaxAdultDob(refDate)).toBe('2008-06-15');
  });

  test('rejects underage DOBs even 1 day short of 18', () => {
    expect(calculateAgeFromDob('2008-06-16', refDate)).toBe(17);
    expect(isAdultDob('2008-06-16', refDate)).toBe(false);
    expect(isAdultDob('2012-01-01', refDate)).toBe(false);
  });

  test('rejects invalid calendar dates, leap-day errors, future dates, and >100', () => {
    expect(calculateAgeFromDob('2001-02-29', refDate)).toBeNull();
    expect(calculateAgeFromDob('2000-02-29', refDate)).toBe(26);
    expect(isAdultDob('2028-01-01', refDate)).toBe(false);
    expect(isAdultDob('1900-01-01', refDate)).toBe(false);
    expect(isAdultDob('not-a-date', refDate)).toBe(false);
  });
});

describe('2. Server Magic-Byte Photo Security & Sanitization', () => {
  test('accepts genuine JPEG, PNG, and WebP headers and computes SHA-256', () => {
    const jpegBytes = Buffer.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, 0x00, 0x48,
      0xff, 0xd9,
    ]);
    const jpegRes = validateImageDataUrl(`data:image/jpeg;base64,${jpegBytes.toString('base64')}`);
    expect(jpegRes.mimeType).toBe('image/jpeg');
    expect(jpegRes.byteSize).toBe(jpegBytes.length);
    expect(jpegRes.sha256).toHaveLength(64);

    const pngBytes = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    ]);
    const pngRes = validateImageDataUrl(`data:image/png;base64,${pngBytes.toString('base64')}`);
    expect(pngRes.mimeType).toBe('image/png');

    const webpBytes = Buffer.from('RIFF\x24\x00\x00\x00WEBPVP8 \x18\x00\x00\x00', 'ascii');
    const webpRes = validateImageDataUrl(`data:image/webp;base64,${webpBytes.toString('base64')}`);
    expect(webpRes.mimeType).toBe('image/webp');
  });

  test('rejects SVG, HTML script payloads, and MIME mismatches', () => {
    const svg = Buffer.from('<svg onload="alert(1)"></svg>').toString('base64');
    expect(() => validateImageDataUrl(`data:image/svg+xml;base64,${svg}`)).toThrow();
    expect(() => validateImageDataUrl(`data:image/jpeg;base64,${svg}`)).toThrow();
    expect(() => validateImageDataUrl('javascript:alert(1)')).toThrow();
  });

  test('sanitizes control characters and HTML angle brackets', () => {
    expect(sanitizePlainText('  <script>alert(1)</script>Hello\u0007  ', 50)).toBe(
      'scriptalert(1)/scriptHello'
    );
    expect(sanitizeText('<b>Namaste</b>', 30)).toBe('bNamaste/b');
  });

  test('validates safe client image sources strictly', () => {
    expect(isSafeImageSource('asset:photo_123_abc')).toBe(true);
    expect(isSafeImageSource('https://example.com/pic.jpg')).toBe(true);
    expect(isSafeImageSource('http://insecure.example.com/pic.jpg')).toBe(false);
    expect(isSafeImageSource('javascript:alert(1)')).toBe(false);
    expect(isSafeImageSource('data:text/html;base64,PHNjcmlwdD4=')).toBe(false);
  });
});

describe('3. Sliding-Window Rate Limiter & Membership Entitlements', () => {
  test('enforces request quota and recovers after window expires', () => {
    const limiter = new SlidingWindowRateLimiter();
    const base = 1_700_000_000_000;
    expect(limiter.check('u1:chat', 2, 10_000, base).allowed).toBe(true);
    expect(limiter.check('u1:chat', 2, 10_000, base + 500).allowed).toBe(true);

    const blocked = limiter.check('u1:chat', 2, 10_000, base + 1000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBeGreaterThan(0);

    const recovered = limiter.check('u1:chat', 2, 10_000, base + 10_001);
    expect(recovered.allowed).toBe(true);
  });

  test('payment readiness stays disabled when env secrets are absent', () => {
    const status = isPaymentProviderConfigured({});
    expect(status.configured).toBe(false);
    expect(status.provider).toBeNull();
  });

  test('returns accurate tier entitlements for Free, Plus, and Premium', () => {
    const free = getTierEntitlements('free');
    const plus = getTierEntitlements('plus');
    const premium = getTierEntitlements('premium');

    expect(free.dailyLikes).toBe(25);
    expect(free.canUndo).toBe(false);
    expect(free.canSeeLikes).toBe(false);

    expect(plus.dailyLikes).toBe(150);
    expect(plus.canUndo).toBe(true);
    expect(plus.canIncognito).toBe(true);
    expect(plus.canSeeLikes).toBe(false);

    expect(premium.dailyLikes).toBe(Number.POSITIVE_INFINITY);
    expect(premium.dailySuperLikes).toBe(5);
    expect(premium.canSeeLikes).toBe(true);
    expect(premium.canBoost).toBe(true);
  });

  test('computes profile completion percentage and missing items', () => {
    const empty = calculateProfileCompletion({});
    expect(empty.percent).toBe(0);
    expect(empty.missing.length).toBe(9);

    const full = calculateProfileCompletion({
      name: 'Aman',
      age: 26,
      country: 'India',
      state: 'Maharashtra',
      city: 'Mumbai',
      photoURL: 'asset:p1',
      photos: ['asset:p1', 'asset:p2'],
      bio: 'Architect who loves coastal road trips and filter coffee.',
      interests: ['Travel', 'Coffee', 'Architecture'],
      occupation: 'Architect',
      languages: ['English', 'Hindi'],
      relationshipIntention: 'long-term',
    });
    expect(full.percent).toBe(100);
    expect(full.missing).toEqual([]);
  });
});

describe('4. Pan-India + Overseas Locations & EN/HI/PA i18n', () => {
  test('supports India + international locations without forcing Punjab', () => {
    const countries = getCountryNames();
    expect(countries).toContain('India');
    expect(countries).toContain('Canada');
    expect(countries).toContain('United Kingdom');
    expect(countries).toContain('United States');

    const states = getStatesForCountry('India');
    expect(states.length).toBeGreaterThanOrEqual(28);
    expect(states).toContain('Maharashtra');
    expect(states).toContain('Karnataka');
    expect(states).toContain('Punjab');
    expect(states).toContain('Kerala');

    expect(getCitiesForState('India', 'Maharashtra')).toContain('Mumbai');
    expect(getCitiesForState('India', 'Karnataka')).toContain('Bengaluru');
  });

  test('computes city-center distance accurately and snaps GPS to nearest known city', () => {
    const mumbaiDelhi = calculateApproxCityDistanceKm(
      { country: 'India', state: 'Maharashtra', city: 'Mumbai' },
      { country: 'India', state: 'Delhi', city: 'New Delhi' }
    );
    expect(mumbaiDelhi).not.toBeNull();
    expect(mumbaiDelhi!).toBeGreaterThan(1100);
    expect(mumbaiDelhi!).toBeLessThan(1220);

    const unknown = calculateApproxCityDistanceKm(
      { country: 'India', state: 'Maharashtra', city: 'Mumbai' },
      { country: 'India', state: 'Unknown', city: 'NowhereCity' }
    );
    expect(unknown).toBeNull();

    const snapped = findNearestKnownCity(12.9716, 77.5946);
    expect(snapped?.city).toBe('Bengaluru');
  });

  test('has complete EN, HI, and PA translation parity', () => {
    expect(SUPPORTED_LANGUAGES.map((l) => l.code)).toEqual(['en', 'hi', 'pa']);
    const enKeys = Object.keys(TRANSLATIONS.en);
    for (const key of enKeys) {
      expect(translate('en', key).length).toBeGreaterThan(0);
      expect(translate('hi', key).length).toBeGreaterThan(0);
      expect(translate('pa', key).length).toBeGreaterThan(0);
    }
  });
});

describe('5. Express Server Security Endpoints (Fail-Closed Auth)', () => {
  test('health endpoint is ok and protected routes reject unauthenticated requests with 401', async () => {
    const app = createApp();
    const server = app.listen(0, '127.0.0.1');
    await new Promise<void>((resolve) => server.once('listening', () => resolve()));

    try {
      const addr = server.address() as AddressInfo;
      const baseUrl = `http://127.0.0.1:${addr.port}`;

      const healthRes = await fetch(`${baseUrl}/api/health`);
      expect(healthRes.status).toBe(200);
      const healthBody = (await healthRes.json()) as {
        status: string;
        persistence: string;
        paymentsConfigured: boolean;
      };
      expect(healthBody.status).toBe('ok');
      expect(healthBody.persistence).toBe('firebase-firestore');
      expect(healthBody.paymentsConfigured).toBe(false);

      const photoRes = await fetch(`${baseUrl}/api/media/validate-photo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl: 'invalid' }),
      });
      expect(photoRes.status).toBe(401);

      const rateRes = await fetch(`${baseUrl}/api/security/rate-check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'swipe' }),
      });
      expect(rateRes.status).toBe(401);

      const payCfgRes = await fetch(`${baseUrl}/api/payments/config`);
      expect(payCfgRes.status).toBe(401);

      const checkoutRes = await fetch(`${baseUrl}/api/payments/create-checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier: 'premium', plan: 'monthly' }),
      });
      expect(checkoutRes.status).toBe(401);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});

describe('6. Firestore Security Rules & Blueprint Invariants', () => {
  test('firestore.rules enforces default-deny, 18+, anti-spoof, mutual match, and admin isolation', () => {
    const rules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
    expect(rules).toContain('allow read, write: if false;');
    expect(rules).toContain('data.age >= 18');
    expect(rules).toContain('incoming().isVerified == false');
    expect(rules).toContain('incoming().isPremium == existing().isPremium');
    expect(rules).toContain('isBlockedEitherWay');
    expect(rules).toContain('isPrimaryAdmin()');
    expect(rules).toContain("request.auth.token.email == 'arshhpreet2@gmail.com'");
    expect(rules).toContain('existsAfter(/databases/$(database)/documents/matches/');
    expect(rules).toContain('match /auditLogs/{logId}');
    expect(rules).toContain('match /subscriptions/{subscriptionId}');
  });

  test('firebase-blueprint.json parses as valid JSON with expected entities', () => {
    const raw = fs.readFileSync(path.join(ROOT, 'firebase-blueprint.json'), 'utf8');
    const bp = JSON.parse(raw) as { entities: Record<string, unknown> };
    expect(bp.entities).toBeDefined();
    expect(Object.keys(bp.entities)).toContain('PublicProfile');
    expect(Object.keys(bp.entities)).toContain('PrivateUser');
    expect(Object.keys(bp.entities)).toContain('MatchConversation');
    expect(Object.keys(bp.entities)).toContain('VerificationRequest');
  });
});
