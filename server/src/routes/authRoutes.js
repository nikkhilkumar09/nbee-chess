import express from 'express';
import { signup, signin, signinWithGoogle, guestLogin, refreshToken } from '../controllers/authController.js';

const router = express.Router();

router.post('/signup', signup);
router.post('/signin', signin);
router.post('/google-signin', signinWithGoogle);
router.post('/guest', guestLogin);
router.post('/refresh-token', refreshToken);

export default router;
