export interface JwtPayload {
  userId: string;
  email: string;
}

export interface GeneratedFile {
  path: string;       // e.g. "app/page.tsx"
  content: string;    // full file content
}

export interface BuildPlan {
  appName: string;
  description: string;
  pages: string[];
  features: string[];
  components: string[];
  styling: string;
}

export type BuildStatus =
  | 'pending'
  | 'planning'
  | 'architecting'
  | 'coding'
  | 'deploying'
  | 'done'
  | 'error';

export interface BuildResult {
  projectId: string;
  status: BuildStatus;
  plan?: BuildPlan;
  files?: GeneratedFile[];
  deployUrl?: string;
  error?: string;
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  prompt: string;
  status: BuildStatus;
  plan: BuildPlan | null;
  files: GeneratedFile[] | null;
  deploy_url: string | null;
  vercel_id: string | null;
  error: string | null;
  created_at: string;
  updated_at: string;
}
