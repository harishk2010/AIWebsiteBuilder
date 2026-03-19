export type BuildStatus =
  | 'pending'
  | 'planning'
  | 'architecting'
  | 'coding'
  | 'deploying'
  | 'done'
  | 'error';

export interface GeneratedFile {
  path: string;
  content: string;
}

export interface BuildPlan {
  appName: string;
  description: string;
  pages: string[];
  features: string[];
  components: string[];
  styling: string;
}

export interface Project {
  id: string;
  name: string;
  prompt: string;
  status: BuildStatus;
  plan: BuildPlan | null;
  files: GeneratedFile[] | null;
  deployUrl: string | null;
  error: string | null;
  created_at: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  hasVercelToken: boolean;
  vercelTokenHint: string | null;
  created_at: string;
  updated_at: string;
}
