import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { ProjectModel } from '../models/Project';
import { BuildPipeline } from '../agents/pipeline';

const router = Router();

// POST /build — start a new build
router.post('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { prompt } = req.body;
    if (!prompt?.trim()) return res.status(400).json({ detail: 'Prompt is required' });
    if (prompt.trim().length < 10) return res.status(400).json({ detail: 'Prompt too short — describe your app in more detail' });

    const name    = prompt.trim().split(' ').slice(0, 5).join(' ');
    const project = await ProjectModel.create(req.user!.id, name, prompt.trim());

    // Pass userId so pipeline can look up the user's Vercel token
    new BuildPipeline().run(project.id, prompt.trim(), req.user!.id).catch(err =>
      console.error(`[Pipeline crash] ${project.id}:`, err)
    );

    return res.status(202).json({
      projectId: project.id,
      status:    project.status,
      message:   'Build started — poll GET /build/:id/status for updates',
    });
  } catch (err: any) {
    return res.status(500).json({ detail: err.message });
  }
});

// GET /build/:id/status
router.get('/:id/status', authMiddleware, async (req: AuthRequest, res: Response) => {
  const project = await ProjectModel.findById(req.params.id);
  if (!project || project.user_id !== req.user!.id)
    return res.status(404).json({ detail: 'Project not found' });
  return res.json({
    projectId:  project.id,
    status:     project.status,
    plan:       project.plan,
    files:      project.files,
    deployUrl:  project.deploy_url,
    error:      project.error,
  });
});

// GET /build — list all projects
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  const projects = await ProjectModel.findByUser(req.user!.id);
  return res.json(projects);
});

// DELETE /build/:id
router.delete('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  const project = await ProjectModel.findById(req.params.id);
  if (!project || project.user_id !== req.user!.id)
    return res.status(404).json({ detail: 'Project not found' });
  await ProjectModel.delete(req.params.id, req.user!.id);
  return res.json({ message: 'Project deleted' });
});

export default router;
