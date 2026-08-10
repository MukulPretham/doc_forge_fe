"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type { PullRequest, User } from "@/lib/types";

interface Props {
  user: User;
}

export default function ProfileMenu({ user }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [showPrs, setShowPrs] = useState(false);
  const [prs, setPrs] = useState<PullRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const openPrs = async () => {
    setShowPrs(true);
    setLoading(true);
    setError(null);
    try {
      const r = await api.pullRequests();
      setPrs(r.pullRequests);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await api.logout().catch(() => {});
    router.replace("/");
    router.refresh();
  };

  return (
    <div ref={menuRef} className="relative">
      <button onClick={() => setOpen(!open)} className="flex items-center gap-2">
        {user.avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.avatarUrl} alt={user.login} className="h-8 w-8 rounded-full ring-1 ring-zinc-700" />
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-800 text-sm font-semibold text-zinc-200 ring-1 ring-zinc-700">
            {user.login[0]?.toUpperCase()}
          </div>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-20 w-56 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 shadow-xl">
          <div className="border-b border-zinc-800 px-4 py-3">
            <p className="truncate text-sm font-medium text-zinc-100">{user.name ?? user.login}</p>
            <p className="truncate text-xs text-zinc-500">@{user.login}</p>
            {user.email && <p className="mt-0.5 truncate text-xs text-zinc-600">{user.email}</p>}
          </div>
          <button
            onClick={openPrs}
            className="w-full px-4 py-2.5 text-left text-sm text-zinc-200 transition hover:bg-zinc-800"
          >
            Pull requests history
          </button>
          <button
            onClick={logout}
            className="w-full px-4 py-2.5 text-left text-sm text-red-400 transition hover:bg-zinc-800"
          >
            Sign out
          </button>
        </div>
      )}

      {showPrs && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowPrs(false);
          }}
        >
          <div className="flex max-h-[70vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
            <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
              <h2 className="text-sm font-semibold text-zinc-100">Pull requests</h2>
              <button
                onClick={() => setShowPrs(false)}
                className="rounded-md px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-800"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {loading && <p className="px-3 py-4 text-center text-sm text-zinc-500">Loading…</p>}
              {error && <p className="px-3 py-4 text-center text-sm text-red-400">{error}</p>}
              {!loading && !error && prs.length === 0 && (
                <p className="px-3 py-6 text-center text-sm text-zinc-500">
                  No pull requests yet — generate docs to create one.
                </p>
              )}
              {prs.map((pr) => (
                <a
                  key={pr.id}
                  href={pr.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block rounded-lg px-3 py-2.5 transition hover:bg-zinc-800"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium text-zinc-100">
                      {pr.repoOwner}/{pr.repoName}#{pr.number}
                    </span>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                        pr.state === "open"
                          ? "bg-emerald-500/15 text-emerald-400"
                          : pr.state === "closed"
                            ? "bg-zinc-800 text-zinc-400"
                            : "bg-purple-500/15 text-purple-400"
                      }`}
                    >
                      {pr.state}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-zinc-500">{pr.title}</p>
                  {pr.stale && <p className="mt-0.5 text-[10px] text-amber-400">Could not refresh status</p>}
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
