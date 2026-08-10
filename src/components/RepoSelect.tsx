"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Repo } from "@/lib/types";

export interface Selection {
  repo: Repo | null;
  provider: string | null;
  model: string | null;
}

interface Props {
  value: Selection;
  onChange: (s: Selection) => void;
  disabled: boolean;
}

export default function RepoSelect({ value, onChange, disabled }: Props) {
  const [repos, setRepos] = useState<Repo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .repos()
      .then((r) => setRepos(r))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const selected = repos.find((r) => r.id === value.repo?.id);

  return (
    <div className="relative">
      <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-zinc-500">
        Repository
      </label>
      <select
        disabled={disabled || loading}
        value={selected?.id ?? ""}
        onChange={(e) => {
          const repo = repos.find((r) => r.id === Number(e.target.value)) ?? null;
          onChange({ ...value, repo });
        }}
        className="w-full max-w-72 appearance-none rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none transition focus:border-zinc-600 disabled:opacity-50"
      >
        <option value="" disabled>
          {loading ? "Loading repos…" : error ? "Failed to load repos" : "Select a repository"}
        </option>
        {repos.map((r) => (
          <option key={r.id} value={r.id}>
            {r.fullName}
            {r.private ? " (private)" : ""}
          </option>
        ))}
      </select>
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}
