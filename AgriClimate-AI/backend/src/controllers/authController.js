import bcrypt from 'bcryptjs';
import { db, ensureSeedData } from '../services/dataStore.js';
import { signToken } from '../middleware/auth.js';

const sanitizeUser = (u) => ({
  id: String(u._id),
  name: u.name,
  email: u.email,
  role: u.role,
  languagePreference: u.languagePreference || 'en',
  preferences: u.preferences || { unitSystem: 'metric', notificationsEnabled: true },
});

export async function register(req, res) {
  try {
    const { name, email, password, languagePreference = 'en' } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }
    const existing = await db.findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ message: 'Email is already registered' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await db.createUser({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: 'farmer',
      languagePreference,
    });
    const token = signToken(user);
    return res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ message: 'Registration failed', error: err.message });
  }
}

export async function login(req, res) {
  try {
    await ensureSeedData();
    const { email, password } = req.body;
    const user = await db.findUserByEmail(email || '');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    const valid = await bcrypt.compare(password || '', user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    const token = signToken(user);
    return res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ message: 'Login failed', error: err.message });
  }
}

export async function demoLogin(req, res) {
  try {
    await ensureSeedData();
    const user = await db.findUserByEmail('farmer@agriclimate.ai');
    if (!user) {
      return res.status(500).json({ message: 'Demo user unavailable' });
    }
    const token = signToken(user);
    return res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    return res.status(500).json({ message: 'Demo login failed', error: err.message });
  }
}

export async function getProfile(req, res) {
  const user = await db.findUserById(req.user.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  return res.json({ user: sanitizeUser(user) });
}

export async function updatePreferences(req, res) {
  const { languagePreference, name } = req.body;
  const updates = {};
  if (languagePreference) updates.languagePreference = languagePreference;
  if (name) updates.name = name;
  const user = await db.updateUser(req.user.id, updates);
  if (!user) return res.status(404).json({ message: 'User not found' });
  return res.json({ user: sanitizeUser(user) });
}
