import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { UserModel } from '../models/User';

// ─────────────────────────────────────────────────────────────────────────────
// Profile routes — all require auth
//
// GET    /profile           → get current user profile + vercel token status
// PUT    /profile           → update name / email
// PUT    /profile/password  → change password
// PUT    /profile/vercel    → save personal Vercel token
// DELETE /profile/vercel    → remove Vercel token (revert to mock/server token)
// ─────────────────────────────────────────────────────────────────────────────

const router = Router();
router.use(authMiddleware);

// GET /profile
router.get('/', async (req: AuthRequest, res: Response) => {
  const user = await UserModel.findById(req.user!.id);
  if (!user) return res.status(404).json({ detail: 'User not found' });
  return res.json({
    id:           user.id,
    name:         user.name,
    email:        user.email,
    // Never return the actual token — just whether it's set
    hasVercelToken: !!user.vercel_token,
    // Show last 4 chars so user can identify which token is saved
    vercelTokenHint: user.vercel_token
      ? '••••••••' + user.vercel_token.slice(-4)
      : null,
    created_at: user.created_at,
    updated_at: user.updated_at,
  });
});

// PUT /profile — update name and/or email
router.put('/', async (req: AuthRequest, res: Response) => {
  try {
    const { name, email } = req.body;
    if (!name?.trim() || !email?.trim())
      return res.status(400).json({ detail: 'Name and email are required' });

    // Check email not taken by another user
    const existing = await UserModel.findByEmail(email.trim());
    if (existing && existing.id !== req.user!.id)
      return res.status(409).json({ detail: 'Email already in use by another account' });

    const updated = await UserModel.updateProfile(req.user!.id, name.trim(), email.trim());
    return res.json({
      id:    updated.id,
      name:  updated.name,
      email: updated.email,
      hasVercelToken: !!updated.vercel_token,
      updated_at: updated.updated_at,
    });
  } catch (err: any) {
    return res.status(500).json({ detail: err.message });
  }
});

// PUT /profile/password — change password
router.put('/password', async (req: AuthRequest, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword)
      return res.status(400).json({ detail: 'currentPassword and newPassword are required' });
    if (newPassword.length < 8)
      return res.status(400).json({ detail: 'New password must be at least 8 characters' });

    // Verify current password
    const user = await UserModel.findByEmail(req.user!.email);
    if (!user) return res.status(404).json({ detail: 'User not found' });
    const valid = await bcrypt.compare(currentPassword, user.password);
    if (!valid) return res.status(401).json({ detail: 'Current password is incorrect' });

    await UserModel.updatePassword(req.user!.id, await bcrypt.hash(newPassword, 12));
    return res.json({ message: 'Password updated successfully' });
  } catch (err: any) {
    return res.status(500).json({ detail: err.message });
  }
});

// PUT /profile/vercel — save personal Vercel token
router.put('/vercel', async (req: AuthRequest, res: Response) => {
  try {
    const { token } = req.body;
    if (!token?.trim())
      return res.status(400).json({ detail: 'token is required' });

    // Quick sanity check — Vercel tokens start with specific prefixes
    const t = token.trim();
    if (t.length < 20)
      return res.status(400).json({ detail: 'Invalid Vercel token — must be at least 20 characters' });

    await UserModel.updateVercelToken(req.user!.id, t);
    return res.json({
      message: 'Vercel token saved — your deployments will now go to your own Vercel account',
      hint: '••••••••' + t.slice(-4),
    });
  } catch (err: any) {
    return res.status(500).json({ detail: err.message });
  }
});

// DELETE /profile/vercel — remove Vercel token
router.delete('/vercel', async (req: AuthRequest, res: Response) => {
  try {
    await UserModel.updateVercelToken(req.user!.id, null);
    return res.json({ message: 'Vercel token removed — builds will use mock deploy mode' });
  } catch (err: any) {
    return res.status(500).json({ detail: err.message });
  }
});

export default router;
