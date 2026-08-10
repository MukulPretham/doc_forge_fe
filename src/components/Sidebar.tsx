"use client";

import type { Conversation, User } from "@/lib/types";

interface Props {
  user: User;
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) {
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return d.toLocaleDateString([], { month: "short", day: "numeric" });
}

const statusBadge: Record<string, { label: string; cls: string }> = {
  active: { label: "new", cls: "bg-zinc-800 text-zinc-300" },
  running: { label: "running", cls: "bg-amber-500/15 text-amber-400" },
  review: { label: "review", cls: "bg-blue-500/15 text-blue-400" },
  pr_open: { label: "PR open", cls: "bg-emerald-500/15 text-emerald-400" },
  error: { label: "error", cls: "bg-red-500/15 text-red-400" },
};

export default function Sidebar({ user, conversations, activeId, onSelect, onNew }: Props) {
  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r border-zinc-800 bg-zinc-950">
      <div className="flex items-center justify-between px-4 pb-2 pt-4">
        <span className="text-sm font-semibold tracking-tight text-emerald-400">DocForge</span>
        <button
          onClick={onNew}
          className="rounded-md bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700"
        >
          + New
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-2 pb-2">
        {conversations.length === 0 ? (
          <p className="px-2 pt-6 text-center text-xs text-zinc-600">
            No sessions yet.
            <br />
            Pick a repo and a model to begin.
          </p>
        ) : (
          <ul className="space-y-1">
            {conversations.map((c) => {
              const badge = statusBadge[c.status] ?? { label: c.status, cls: "bg-zinc-800 text-zinc-400" };
              const active = c.id === activeId;
              return (
                <li key={c.id}>
                  <button
                    onClick={() => onSelect(c.id)}
                    className={`w-full rounded-lg px-3 py-2 text-left transition ${
                      active ? "bg-zinc-800" : "hover:bg-zinc-900"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium text-zinc-100">
                        {c.repoOwner}/{c.repoName}
                      </span>
                      <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <span className="truncate text-xs text-zinc-500">
                        {c.model} · {c._count?.messages ?? 0} msgs
                      </span>
                      <span className="shrink-0 text-[10px] text-zinc-600">{formatTime(c.updatedAt)}</span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div className="border-t border-zinc-800 px-4 py-3">
        <div className="flex items-center gap-2">
          {user.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={user.avatarUrl} alt={user.login} className="h-7 w-7 rounded-full" />
          ) : (
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-zinc-800 text-xs font-semibold text-zinc-300">
              {user.login[0]?.toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-zinc-200">{user.name ?? user.login}</p>
            <p className="truncate text-xs text-zinc-500">@{user.login}</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
