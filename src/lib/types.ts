export interface User {
  id: string;
  login: string;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
}

export interface Repo {
  id: number;
  name: string;
  fullName: string;
  owner: string;
  private: boolean;
  defaultBranch: string;
  description: string | null;
  language: string | null;
  updatedAt: string;
}

export interface ModelHealthStatus {
  available: boolean;
  reason?: string;
}

export interface ModelDef {
  id: string;
  label: string;
  status?: ModelHealthStatus;
}

export interface ProviderDef {
  id: string;
  label: string;
  models: ModelDef[];
}

export interface Conversation {
  id: string;
  repoOwner: string;
  repoName: string;
  branch: string;
  workBranch: string | null;
  provider: string;
  model: string;
  status: string;
  prUrl: string | null;
  prNumber: number | null;
  createdAt: string;
  updatedAt: string;
  _count?: { messages: number; drafts: number };
}

export interface Message {
  id: string;
  conversationId: string;
  role: string;
  content: { type?: string; text?: string };
  provider?: string | null;
  model?: string | null;
  createdAt: string;
}

export interface Draft {
  id: string;
  conversationId: string;
  path: string;
  content: string;
  status: string;
  createdAt: string;
}

export interface PullRequest {
  id: string;
  repoOwner: string;
  repoName: string;
  number: number;
  url: string;
  branch: string;
  title: string;
  state: string;
  createdAt: string;
  stale?: boolean;
}

export type ChatStatus = "idle" | "active" | "running" | "review" | "pr_open" | "error";

export interface ActivityEntry {
  node?: string;
  summary?: string;
  at: number;
}

export interface QuotaInfo {
  quota: boolean;
  provider?: string;
  model?: string;
  message?: string;
}
