import { Router, type Request, type Response } from 'express';
import {
  generateHtmlCss,
  generateReactTsx,
  PixelShiftDocumentSchema
} from '@pixelshift/shared';
import {
  deleteSavedProject,
  getSavedProject,
  listSavedProjects,
  saveProject
} from '../storage/projectStore.js';

export const documentsRouter = Router();

documentsRouter.post('/validate', (req: Request, res: Response) => {
  const parsed = PixelShiftDocumentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      valid: false,
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message
      }))
    });
    return;
  }

  res.status(200).json({
    valid: true,
    schemaVersion: parsed.data.schemaVersion,
    documentId: parsed.data.id
  });
});

documentsRouter.post('/export', (req: Request, res: Response) => {
  const parsed = PixelShiftDocumentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Invalid document schema',
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message
      }))
    });
    return;
  }

  res.status(200).json({
    htmlCss: generateHtmlCss(parsed.data),
    reactTsx: generateReactTsx(parsed.data)
  });
});

export const projectsRouter = Router();

projectsRouter.get('/', async (_req: Request, res: Response) => {
  const projects = await listSavedProjects();
  res.status(200).json({ projects });
});

projectsRouter.post('/', async (req: Request, res: Response) => {
  const parsed = PixelShiftDocumentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Invalid project document',
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message
      }))
    });
    return;
  }

  const saved = await saveProject(parsed.data);
  res.status(200).json({ project: saved });
});

const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,80}$/;

projectsRouter.get('/:id', async (req: Request, res: Response) => {
  const id = String(req.params.id ?? '');
  if (!SAFE_ID_RE.test(id)) {
    res.status(400).json({ error: 'Invalid project ID format' });
    return;
  }
  const project = await getSavedProject(id);
  if (!project) {
    res.status(404).json({ error: 'Project not found' });
    return;
  }
  res.status(200).json({ project });
});

projectsRouter.delete('/:id', async (req: Request, res: Response) => {
  const id = String(req.params.id ?? '');
  if (!SAFE_ID_RE.test(id)) {
    res.status(400).json({ error: 'Invalid project ID format' });
    return;
  }
  const deleted = await deleteSavedProject(id);
  if (!deleted) {
    res.status(404).json({ error: 'Project not found' });
    return;
  }
  res.status(200).json({ deleted: true });
});
