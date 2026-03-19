import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { UserModel } from '../models/User';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { config } from '../config/env';

const router = Router();

function signToken(userId: string, email: string): string {
  return jwt.sign({ userId, email }, config.jwtSecret, { expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'] });
}

router.post('/register', async (req: Request, res: Response) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ detail: 'All fields required' });
    if (password.length < 8) return res.status(400).json({ detail: 'Password must be at least 8 characters' });
    if (await UserModel.findByEmail(email)) return res.status(409).json({ detail: 'Email already registered' });
    const user = await UserModel.create(name, email, await bcrypt.hash(password, 12));
    return res.status(201).json({ access_token: signToken(user.id, user.email), token_type: 'bearer', user: { id: user.id, name: user.name, email: user.email } });
  } catch { return res.status(500).json({ detail: 'Registration failed' }); }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ detail: 'Email and password required' });
    const user = await UserModel.findByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(401).json({ detail: 'Invalid email or password' });
    return res.json({ access_token: signToken(user.id, user.email), token_type: 'bearer', user: { id: user.id, name: user.name, email: user.email } });
  } catch { return res.status(500).json({ detail: 'Login failed' }); }
});

router.get('/me', authMiddleware, async (req: AuthRequest, res: Response) => {
  const user = await UserModel.findById(req.user!.id);
  if (!user) return res.status(404).json({ detail: 'User not found' });
  return res.json({ id: user.id, name: user.name, email: user.email });
});

export default router;
