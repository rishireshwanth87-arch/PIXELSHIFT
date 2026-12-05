import fs from 'node:fs/promises';
import path from 'node:path';
import { PixelShiftDocumentSchema, type PixelShiftDocument } from '@pixelshift/shared';

const DATA_DIR =
  process.env.VERCEL === '1'
    ? path.join('/tmp', '.pixelshift-data')
    : path.resolve(process.cwd(), '.data');
const PROJECTS_FILE = path.join(DATA_DIR, 'projects.json');

export interface SavedProjectSummary {
  id: string;
  title: string;
  updatedAt: string;
  pageCount: number;
}

async function readAllProjects(): Promise<Record<string, PixelShiftDocument>> {
  try {
    const raw = await fs.readFile(PROJECTS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const valid: Record<string, PixelShiftDocument> = {};
    for (const [id, candidate] of Object.entries(parsed)) {
      const checked = PixelShiftDocumentSchema.safeParse(candidate);
      if (checked.success) {
        valid[id] = checked.data;
      }
    }
    return valid;
  } catch {
    return {};
  }
}

async function writeAllProjects(projects: Record<string, PixelShiftDocument>): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(PROJECTS_FILE, JSON.stringify(projects, null, 2), 'utf8');
}

export async function listSavedProjects(): Promise<SavedProjectSummary[]> {
  const all = await readAllProjects();
  return Object.values(all)
    .map((doc) => ({
      id: doc.id,
      title: doc.title,
      updatedAt: doc.updatedAt,
      pageCount: doc.pages.length
    }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function saveProject(doc: PixelShiftDocument): Promise<PixelShiftDocument> {
  const checked = PixelShiftDocumentSchema.parse(doc);
  const all = await readAllProjects();
  all[checked.id] = checked;
  await writeAllProjects(all);
  return checked;
}

export async function getSavedProject(id: string): Promise<PixelShiftDocument | null> {
  const all = await readAllProjects();
  return all[id] ?? null;
}

export async function deleteSavedProject(id: string): Promise<boolean> {
  const all = await readAllProjects();
  if (!(id in all)) return false;
  delete all[id];
  await writeAllProjects(all);
  return true;
}
