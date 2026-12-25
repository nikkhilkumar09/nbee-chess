import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/userModel.js';
import {
  JWT_SECRET,
  JWT_EXPIRES_IN,
  JWT_REFRESH_EXPIRES_IN,
  GOOGLE_CLIENT_ID,
} from '../config/env.js';

const googleClient = new OAuth2Client(GOOGLE_CLIENT_ID || undefined);

const createHttpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};

const generateToken = (user) =>
  jwt.sign(
    { id: user._id, email: user.email, role: user.role || 'user', isGuest: false },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

const generateRefreshToken = (payload) =>
  jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_REFRESH_EXPIRES_IN });

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  avatar: user.avatar,
  role: user.role || 'user',
});

export const signupUser = async ({ name, email, password }) => {
  if (!name || !email || !password) {
    throw createHttpError(400, 'All fields are required');
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw createHttpError(409, 'Email already in use');
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, password: hashedPassword });
  return {
    token: generateToken(user),
    refreshToken: generateRefreshToken({ id: user._id, email: user.email, isGuest: false }),
    user: formatUser(user),
  };
};

export const signinUser = async ({ email, password }) => {
  if (!email || !password) {
    throw createHttpError(400, 'Email and password required');
  }

  const user = await User.findOne({ email });
  if (!user || !user.password) {
    throw createHttpError(401, 'Invalid credentials');
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw createHttpError(401, 'Invalid credentials');
  }
  if (user.isActive === false) {
    throw createHttpError(403, 'Account is inactive');
  }

  return {
    token: generateToken(user),
    refreshToken: generateRefreshToken({ id: user._id, email: user.email, isGuest: false }),
    user: formatUser(user),
  };
};

export const signinWithGoogleUser = async ({ credential, name, email, googleId, avatar }) => {
  if (credential) {
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: GOOGLE_CLIENT_ID || undefined,
      });
      const payload = ticket.getPayload();
      googleId = payload.sub;
      email = payload.email;
      name = payload.name;
      avatar = payload.picture;
    } catch {
      throw createHttpError(401, 'Invalid Google token');
    }
  }

  if (!googleId || !email) {
    throw createHttpError(400, 'Google credentials required');
  }

  let user = await User.findOne({ $or: [{ googleId }, { email }] });

  if (!user) {
    user = await User.create({ name: name || 'Google User', email, googleId, avatar: avatar || '' });
  } else {
    if (user.isActive === false) {
      throw createHttpError(403, 'Account is inactive');
    }
    if (!user.googleId) {
      user.googleId = googleId;
      if (avatar && !user.avatar) user.avatar = avatar;
      await user.save();
    }
  }

  return {
    token: generateToken(user),
    refreshToken: generateRefreshToken({ id: user._id, email: user.email, isGuest: false }),
    user: formatUser(user),
  };
};

export const createGuestSession = () => {
  const guestId = `guest_${Date.now()}`;
  const token = jwt.sign({ id: guestId, isGuest: true }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
  const refreshToken = generateRefreshToken({ id: guestId, isGuest: true });
  return {
    token,
    refreshToken,
    user: { id: guestId, name: 'Guest', isGuest: true },
  };
};

export const refreshUserToken = async (refreshToken) => {
  if (!refreshToken) {
    throw createHttpError(401, 'Refresh token required');
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, JWT_SECRET);
  } catch {
    throw createHttpError(401, 'Invalid or expired refresh token');
  }

  if (decoded.isGuest) {
    const token = jwt.sign({ id: decoded.id, isGuest: true }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
    const nextRefresh = generateRefreshToken({ id: decoded.id, isGuest: true });
    return { token, refreshToken: nextRefresh };
  }

  const user = await User.findById(decoded.id);
  if (!user || user.isActive === false) {
    throw createHttpError(401, 'Account unavailable');
  }

  return {
    token: generateToken(user),
    refreshToken: generateRefreshToken({ id: user._id, email: user.email, isGuest: false }),
  };
};
