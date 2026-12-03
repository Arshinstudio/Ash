import express from 'express';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import {
  DISCOVERY_PROFILES,
  createEvent,
  findProfileById,
  getDiscoverableProfiles,
  getEvents,
  getUserRecordByToken,
  isMutualLikeTarget,
  loginDemoUser,
  loginUser,
  registerUser,
  type UserRecord,
} from './server/store.ts';
import type { ChatMessage, MatchConversation, SwipeAction } from './src/types/dating.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '5mb' }));

function extractToken(req: express.Request): string | null {
  const auth = req.headers.authorization;
  if (!auth?.startsWith('Bearer ')) return null;
  return auth.slice(7).trim();
}

function requireAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const token = extractToken(req);
  const record = getUserRecordByToken(token);
  if (!record) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  (req as express.Request & { userRecord: UserRecord }).userRecord = record;
  next();
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Auth routes
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body ?? {};
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }
  const result = loginUser(email, password);
  if (!result) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }
  res.json(result);
});

app.post('/api/auth/demo', (_req, res) => {
  const result = loginDemoUser();
  res.json(result);
});

app.post('/api/auth/register', (req, res) => {
  const { email, password, name, age, gender } = req.body ?? {};
  if (!email || !password || !name || !age || !gender) {
    res.status(400).json({ error: 'All registration fields are required' });
    return;
  }
  if (String(password).length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters' });
    return;
  }
  const ageNum = Number(age);
  if (Number.isNaN(ageNum) || ageNum < 18 || ageNum > 100) {
    res.status(400).json({ error: 'Age must be between 18 and 100' });
    return;
  }
  const result = registerUser({ email, password, name, age: ageNum, gender });
  if ('error' in result) {
    res.status(409).json(result);
    return;
  }
  res.status(201).json(result);
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  res.json({ user: userRecord.user });
});

// Discovery & Explore
app.get('/api/discovery', (req, res) => {
  const token = extractToken(req);
  const record = getUserRecordByToken(token);
  const minAge = req.query.minAge ? Number(req.query.minAge) : undefined;
  const maxAge = req.query.maxAge ? Number(req.query.maxAge) : undefined;
  const maxDistance = req.query.maxDistance ? Number(req.query.maxDistance) : undefined;
  const gender = typeof req.query.gender === 'string' ? req.query.gender : undefined;
  const city = typeof req.query.city === 'string' ? req.query.city : undefined;
  const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : undefined;

  const profiles = getDiscoverableProfiles(record, {
    minAge,
    maxAge,
    maxDistance,
    gender,
    city,
    sortBy,
  });
  res.json({ users: profiles });
});

app.get('/api/discovery/top-picks', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  const topPicks = DISCOVERY_PROFILES.filter(
    (p) => p.isVerified && !userRecord.blockedIds.has(p.id)
  ).slice(0, 6);
  res.json({ users: topPicks });
});

// Swipes
app.post('/api/swipe', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  const { targetId, action } = req.body as { targetId?: string; action?: SwipeAction };

  if (!targetId || !action || !['like', 'pass', 'superlike'].includes(action)) {
    res.status(400).json({ error: 'Valid targetId and action are required' });
    return;
  }

  const dailySwipeLimit = userRecord.user.isPremium ? Infinity : 50;
  const dailySuperLimit = userRecord.user.isPremium ? 5 : 1;

  if (action !== 'superlike' && userRecord.user.swipesUsedToday >= dailySwipeLimit) {
    res.status(429).json({ error: 'Daily swipe limit reached. Upgrade to Premium for unlimited swipes!' });
    return;
  }
  if (action === 'superlike' && userRecord.user.superLikesUsedToday >= dailySuperLimit) {
    res.status(429).json({ error: 'Daily super like limit reached' });
    return;
  }

  const swipeId = `swipe_${crypto.randomBytes(6).toString('hex')}`;
  userRecord.swipes.push({
    swipeId,
    targetId,
    action,
    timestamp: new Date().toISOString(),
  });

  userRecord.user.swipesUsedToday += 1;
  if (action === 'superlike') {
    userRecord.user.superLikesUsedToday += 1;
  }

  const targetProfile = findProfileById(targetId);
  let isMatch = false;
  let newMatch: MatchConversation | undefined;

  if (targetProfile && isMutualLikeTarget(targetId, action)) {
    const existing = userRecord.matches.find((m) => m.otherUser.id === targetId);
    if (!existing) {
      isMatch = true;
      const matchId = `match_${crypto.randomBytes(5).toString('hex')}`;
      const welcomeMsg: ChatMessage = {
        id: `msg_${crypto.randomBytes(4).toString('hex')}`,
        matchId,
        senderId: targetProfile.id,
        content:
          action === 'superlike'
            ? `Whoa, thanks for the Super Like! ✨ What's your weekend looking like?`
            : `Hey ${userRecord.user.name.split(' ')[0]}! Excited we matched 😊`,
        type: 'text',
        timestamp: new Date().toISOString(),
        read: false,
      };
      newMatch = {
        matchId,
        otherUser: targetProfile,
        latestMessage: welcomeMsg,
        unreadCount: 1,
        matchedAt: new Date().toISOString(),
        chatThemeId: 'default',
      };
      userRecord.matches.unshift(newMatch);
      userRecord.messages[matchId] = [welcomeMsg];
    }
  }

  res.json({
    success: true,
    swipeId,
    isMatch,
    match: newMatch,
    swipesUsedToday: userRecord.user.swipesUsedToday,
    superLikesUsedToday: userRecord.user.superLikesUsedToday,
  });
});

app.post('/api/swipe/undo', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  const last = userRecord.swipes.pop();
  if (!last) {
    res.status(400).json({ error: 'No swipe to undo' });
    return;
  }
  userRecord.user.swipesUsedToday = Math.max(0, userRecord.user.swipesUsedToday - 1);
  if (last.action === 'superlike') {
    userRecord.user.superLikesUsedToday = Math.max(0, userRecord.user.superLikesUsedToday - 1);
  }
  res.json({
    success: true,
    undoneTargetId: last.targetId,
    swipesUsedToday: userRecord.user.swipesUsedToday,
    superLikesUsedToday: userRecord.user.superLikesUsedToday,
  });
});

// Matches & Received Likes
app.get('/api/matches', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  res.json({
    matches: userRecord.matches,
    receivedLikes: userRecord.receivedLikes,
  });
});

app.post('/api/likes/:likeId/respond', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  const { likeId } = req.params;
  const { action } = req.body as { action: 'like' | 'pass' };

  const idx = userRecord.receivedLikes.findIndex((l) => l.id === likeId);
  if (idx === -1) {
    res.status(404).json({ error: 'Like not found' });
    return;
  }

  const [likedItem] = userRecord.receivedLikes.splice(idx, 1);
  if (action === 'like') {
    const matchId = `match_${crypto.randomBytes(5).toString('hex')}`;
    const msg: ChatMessage = {
      id: `msg_${crypto.randomBytes(4).toString('hex')}`,
      matchId,
      senderId: likedItem.user.id,
      content: `So glad we matched! How's your week going? 😊`,
      type: 'text',
      timestamp: new Date().toISOString(),
      read: false,
    };
    const match: MatchConversation = {
      matchId,
      otherUser: likedItem.user,
      latestMessage: msg,
      unreadCount: 1,
      matchedAt: new Date().toISOString(),
      chatThemeId: 'default',
    };
    userRecord.matches.unshift(match);
    userRecord.messages[matchId] = [msg];
    res.json({ success: true, isMatch: true, match });
    return;
  }

  res.json({ success: true, isMatch: false });
});

app.delete('/api/matches/:matchId', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  const { matchId } = req.params;
  userRecord.matches = userRecord.matches.filter((m) => m.matchId !== matchId);
  delete userRecord.messages[matchId];
  res.json({ success: true });
});

// Chat Messages
app.get('/api/chat/:matchId/messages', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  const { matchId } = req.params;
  const msgs = userRecord.messages[matchId] || [];
  msgs.forEach((m) => {
    if (m.senderId !== userRecord.user.id) {
      m.read = true;
    }
  });
  const match = userRecord.matches.find((m) => m.matchId === matchId);
  if (match) {
    match.unreadCount = 0;
  }
  res.json({ messages: msgs, themeId: match?.chatThemeId || 'default' });
});

app.post('/api/chat/:matchId/messages', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  const { matchId } = req.params;
  const { content, type = 'text', imageUrl, scheduledFor } = req.body ?? {};

  const match = userRecord.matches.find((m) => m.matchId === matchId);
  if (!match) {
    res.status(404).json({ error: 'Match not found' });
    return;
  }
  if (!content && !imageUrl) {
    res.status(400).json({ error: 'Message content is required' });
    return;
  }

  const newMsg: ChatMessage = {
    id: `msg_${crypto.randomBytes(5).toString('hex')}`,
    matchId,
    senderId: userRecord.user.id,
    content: String(content || ''),
    type,
    imageUrl,
    scheduledFor,
    timestamp: new Date().toISOString(),
    read: true,
  };

  if (!userRecord.messages[matchId]) {
    userRecord.messages[matchId] = [];
  }
  userRecord.messages[matchId].push(newMsg);
  match.latestMessage = newMsg;

  res.status(201).json({ message: newMsg });
});

app.post('/api/chat/:matchId/reply-sim', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  const { matchId } = req.params;
  const match = userRecord.matches.find((m) => m.matchId === matchId);
  if (!match) {
    res.status(404).json({ error: 'Match not found' });
    return;
  }

  const replies = [
    `Haha love that! Tell me more 😊`,
    `That sounds awesome! Are you free for chai or coffee later this week?`,
    `Wait, no way — I was literally just thinking about that! ✨`,
    `Let's definitely plan a Sector 17 walk or coffee soon ☕`,
    `You've got great taste 😄`,
  ];
  const content = replies[Math.floor(Math.random() * replies.length)];
  const replyMsg: ChatMessage = {
    id: `msg_${crypto.randomBytes(5).toString('hex')}`,
    matchId,
    senderId: match.otherUser.id,
    content,
    type: 'text',
    timestamp: new Date().toISOString(),
    read: true,
  };

  if (!userRecord.messages[matchId]) userRecord.messages[matchId] = [];
  userRecord.messages[matchId].push(replyMsg);
  match.latestMessage = replyMsg;
  res.json({ message: replyMsg });
});

app.post('/api/chat/:matchId/react', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  const { matchId } = req.params;
  const { messageId, emoji } = req.body ?? {};
  const msgs = userRecord.messages[matchId] || [];
  const msg = msgs.find((m) => m.id === messageId);
  if (!msg) {
    res.status(404).json({ error: 'Message not found' });
    return;
  }
  if (!msg.reactions) msg.reactions = {};
  const list = msg.reactions[emoji] || [];
  if (list.includes(userRecord.user.id)) {
    msg.reactions[emoji] = list.filter((id) => id !== userRecord.user.id);
    if (msg.reactions[emoji].length === 0) delete msg.reactions[emoji];
  } else {
    msg.reactions[emoji] = [...list, userRecord.user.id];
  }
  res.json({ message: msg });
});

app.put('/api/chat/:matchId/theme', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  const { matchId } = req.params;
  const { themeId } = req.body ?? {};
  const match = userRecord.matches.find((m) => m.matchId === matchId);
  if (!match) {
    res.status(404).json({ error: 'Match not found' });
    return;
  }
  match.chatThemeId = themeId || 'default';
  res.json({ themeId: match.chatThemeId });
});

// Profile & Preferences
app.get('/api/profile/:userId', (req, res) => {
  const profile = findProfileById(req.params.userId);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  res.json({ profile });
});

app.put('/api/profile', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  const { name, age, bio, photoURL, photos, interests, occupation, locationName, isVerified } =
    req.body ?? {};

  if (name !== undefined) userRecord.user.name = String(name).trim();
  if (age !== undefined) userRecord.user.age = Number(age);
  if (bio !== undefined) userRecord.user.bio = String(bio).trim();
  if (occupation !== undefined) userRecord.user.occupation = String(occupation).trim();
  if (locationName !== undefined) userRecord.user.locationName = String(locationName).trim();
  if (photoURL !== undefined) {
    userRecord.user.photoURL = String(photoURL);
    if (!userRecord.user.photos.includes(String(photoURL)) && String(photoURL)) {
      userRecord.user.photos = [String(photoURL), ...userRecord.user.photos];
    }
  }
  if (Array.isArray(photos)) {
    userRecord.user.photos = photos;
    if (photos[0]) userRecord.user.photoURL = photos[0];
  }
  if (Array.isArray(interests)) {
    userRecord.user.interests = interests;
  }
  if (typeof isVerified === 'boolean') {
    userRecord.user.isVerified = isVerified;
  }

  res.json({ user: userRecord.user });
});

app.put('/api/preferences', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  userRecord.user.preferences = {
    ...userRecord.user.preferences,
    ...req.body,
  };
  res.json({ preferences: userRecord.user.preferences });
});

// Events
app.get('/api/events', (req, res) => {
  const token = extractToken(req);
  const record = getUserRecordByToken(token);
  const category = typeof req.query.category === 'string' ? req.query.category : null;
  let events = getEvents();
  if (category && category !== 'all') {
    events = events.filter((e) => e.category === category);
  }
  res.json({
    events,
    registeredIds: record ? Array.from(record.registeredEventIds) : [],
  });
});

app.post('/api/events', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  const { title, description, category, location, startTime, maxAttendees, imageUrl } =
    req.body ?? {};
  if (!title || !location) {
    res.status(400).json({ error: 'Title and location are required' });
    return;
  }
  const ev = createEvent({
    title,
    description: description || 'Join us for a great local meetup!',
    category: category || 'social_party',
    location,
    startTime: startTime || new Date(Date.now() + 86400000 * 4).toISOString(),
    maxAttendees: Number(maxAttendees) || 30,
    hostName: userRecord.user.name,
    imageUrl: imageUrl || '',
    creatorId: userRecord.user.id,
  });
  userRecord.registeredEventIds.add(ev.id);
  res.status(201).json({ event: ev });
});

app.post('/api/events/:id/register', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  const ev = getEvents().find((e) => e.id === req.params.id);
  if (!ev) {
    res.status(404).json({ error: 'Event not found' });
    return;
  }
  if (userRecord.registeredEventIds.has(ev.id)) {
    userRecord.registeredEventIds.delete(ev.id);
    ev.attendeeIds = ev.attendeeIds.filter((id) => id !== userRecord.user.id);
    res.json({ registered: false, event: ev });
    return;
  }
  if (ev.attendeeIds.length >= ev.maxAttendees) {
    res.status(400).json({ error: 'Event is at full capacity' });
    return;
  }
  userRecord.registeredEventIds.add(ev.id);
  if (!ev.attendeeIds.includes(userRecord.user.id)) {
    ev.attendeeIds.push(userRecord.user.id);
  }
  res.json({ registered: true, event: ev });
});

// Premium
app.post('/api/premium/trial', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  userRecord.user.isPremium = true;
  userRecord.user.premiumPlan = 'trial';
  res.json({ user: userRecord.user });
});

app.post('/api/premium/upgrade', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  const { plan } = req.body ?? {};
  userRecord.user.isPremium = true;
  userRecord.user.premiumPlan = plan === 'yearly' ? 'yearly' : 'monthly';
  res.json({ user: userRecord.user });
});

// Safety
app.get('/api/safety/contacts', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  res.json({ contacts: userRecord.emergencyContacts });
});

app.post('/api/safety/contacts', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  const { name, phone, relation } = req.body ?? {};
  if (!name || !phone) {
    res.status(400).json({ error: 'Name and phone are required' });
    return;
  }
  const contact = {
    id: `ec_${crypto.randomBytes(4).toString('hex')}`,
    name: String(name),
    phone: String(phone),
    relation: String(relation || 'Friend'),
  };
  userRecord.emergencyContacts.push(contact);
  res.status(201).json({ contact, contacts: userRecord.emergencyContacts });
});

app.delete('/api/safety/contacts/:id', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  userRecord.emergencyContacts = userRecord.emergencyContacts.filter((c) => c.id !== req.params.id);
  res.json({ contacts: userRecord.emergencyContacts });
});

app.post('/api/safety/block', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  const { targetId } = req.body ?? {};
  if (targetId) {
    userRecord.blockedIds.add(targetId);
    userRecord.matches = userRecord.matches.filter((m) => m.otherUser.id !== targetId);
  }
  res.json({ success: true });
});

app.post('/api/safety/report', requireAuth, (req, res) => {
  const { userRecord } = req as express.Request & { userRecord: UserRecord };
  const { targetId, blockUser } = req.body ?? {};
  if (blockUser && targetId) {
    userRecord.blockedIds.add(targetId);
    userRecord.matches = userRecord.matches.filter((m) => m.otherUser.id !== targetId);
  }
  res.json({ success: true, message: 'Report submitted to our Trust & Safety team.' });
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ASH Dating App running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
