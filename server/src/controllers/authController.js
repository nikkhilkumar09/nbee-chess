import {
  signupUser,
  signinUser,
  signinWithGoogleUser,
  createGuestSession,
  refreshUserToken,
} from '../services/authService.js';

export const signup = async (req, res, next) => {
  try {
    const result = await signupUser(req.body);
    res.status(201).json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};

export const signin = async (req, res, next) => {
  try {
    const result = await signinUser(req.body);
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};

export const signinWithGoogle = async (req, res, next) => {
  try {
    const result = await signinWithGoogleUser(req.body);
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};

export const guestLogin = (req, res) => {
  const result = createGuestSession();
  res.status(200).json({ success: true, ...result });
};

export const refreshToken = async (req, res, next) => {
  try {
    const result = await refreshUserToken(req.body.refreshToken);
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};
