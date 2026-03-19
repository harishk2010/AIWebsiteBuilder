import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { callLLM } from '../services/llmService';

const router = Router();

const SYSTEM = `You are a helpful AI assistant for an app builder platform. 
Help users plan their app ideas. Ask clarifying questions about pages, features, and design.
When they have a clear idea, tell them to use the Build feature.`;

router.post('/message', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { message, history = [] } = req.body;
    if (!message?.trim()) return res.status(400).json({ detail: 'Message required' });
    const messages = [
      { role: 'system' as const, content: SYSTEM },
      ...(history as { role: 'user' | 'assistant'; content: string }[]).slice(-10),
      { role: 'user' as const, content: message.trim() },
    ];
    const response = await callLLM(messages, 0.7);
    return res.json({ response, role: 'assistant' });
  } catch (err: any) {
    return res.status(500).json({ detail: err.message || 'Chat failed' });
  }
});

export default router;
