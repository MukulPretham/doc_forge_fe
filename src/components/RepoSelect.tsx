"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { Repo } from "@/lib/types";
import Dropdown from "./Dropdown";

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

  return (
    <div className="w-full max-w-72">
      <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-zinc-500">
        Repository
      </label>
      <Dropdown
        ariaLabel="Select repository"
        placeholder={loading ? "Loading repos…" : error ? "Failed to load repos" : "Select a repository"}
        disabled={disabled || loading}
        value={value.repo ? String(value.repo.id) : ""}
        options={repos.map((r) => ({
          value: String(r.id),
          label: r.fullName,
          hint: r.private ? "private" : undefined,
        }))}
        onSelect={(v) => {
          const repo = repos.find((r) => String(r.id) === v) ?? null;
          onChange({ ...value, repo });
        }}
      />
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}
