import type {
  Conversation,
  Draft,
  Message,
  ModelDef,
  ProviderDef,
  PullRequest,
  Repo,
  User,
} from "./types";

const BASE = "/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    credentials: "include",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      // non-JSON error body
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  me: () => request<User>("/auth/me"),
  logout: () => request<{ ok: boolean }>("/auth/logout", { method: "POST" }),
  repos: () => request<Repo[]>("/repos"),
  models: () => request<{ providers: ProviderDef[] }>("/models"),
  conversations: () => request<{ conversations: Conversation[] }>("/conversations"),
  createConversation: (body: {
    repoOwner: string;
    repoName: string;
    branch: string;
    provider: string;
    model: string;
  }) =>
    request<{ conversation: Conversation }>("/conversations", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  messages: (id: string) => request<{ messages: Message[] }>(`/conversations/${id}/messages`),
  drafts: (id: string) =>
    request<{ drafts: Draft[]; conversation: Conversation }>(`/conversations/${id}/drafts`),
  pullRequests: () => request<{ pullRequests: PullRequest[] }>("/prs"),
};

export type SseEvent =
  | { event: "token"; data: { content: string } }
  | { event: "node"; data: { node: string; data?: unknown } }
  | { event: "interrupt"; data: { status: string; drafts?: Draft[]; message?: string } }
  | { event: "end"; data: unknown }
  | { event: "done"; data: { status: string; prUrl?: string | null; prNumber?: number | null } }
  | { event: "error"; data: { quota?: boolean; provider?: string; model?: string; message: string } };

function parseSseChunk(chunk: string): SseEvent[] {
  const events: SseEvent[] = [];
  const blocks = chunk.split("\n\n");
  for (const block of blocks) {
    let name = "message";
    const dataLines: string[] = [];
    for (const line of block.split("\n")) {
      if (line.startsWith("event:")) name = line.slice(6).trim();
      else if (line.startsWith("data:")) dataLines.push(line.slice(5).trim());
    }
    if (dataLines.length === 0) continue;
    try {
      events.push({ event: name as SseEvent["event"], data: JSON.parse(dataLines.join("\n")) });
    } catch {
      // ignore malformed frames
    }
  }
  return events;
}

export async function streamChat(
  conversationId: string,
  message: string,
  onEvent: (ev: SseEvent) => void,
): Promise<void> {
  await streamPost(`/conversations/${conversationId}/stream`, { message }, onEvent);
}

export async function streamPush(
  conversationId: string,
  onEvent: (ev: SseEvent) => void,
): Promise<void> {
  await streamPost(`/conversations/${conversationId}/push`, {}, onEvent);
}

async function streamPost(
  path: string,
  body: Record<string, unknown>,
  onEvent: (ev: SseEvent) => void,
): Promise<void> {
  const res = await fetch(`${BASE}${path}`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok || !res.body) {
    let message = `Stream failed (${res.status})`;
    try {
      const parsed = await res.json();
      if (parsed?.error) message = parsed.error;
    } catch {
      // ignore
    }
    throw new Error(message);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let idx: number;
    while ((idx = buffer.indexOf("\n\n")) !== -1) {
      const block = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      for (const ev of parseSseChunk(block)) onEvent(ev);
    }
  }
  if (buffer.trim()) for (const ev of parseSseChunk(buffer)) onEvent(ev);
}

export function describeModel(providers: ProviderDef[], provider: string, model: string): string {
  for (const p of providers) {
    if (p.id !== provider) continue;
    const m = p.models.find((x: ModelDef) => x.id === model);
    return m ? `${m.label} (${p.label})` : `${model} (${p.label})`;
  }
  return model;
}
