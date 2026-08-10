"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import type { ProviderDef } from "@/lib/types";
import type { Selection } from "./RepoSelect";

interface Props {
  value: Selection;
  onChange: (s: Selection) => void;
  disabled: boolean;
}

export default function ModelSelect({ value, onChange, disabled }: Props) {
  const [providers, setProviders] = useState<ProviderDef[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .models()
      .then((r) => {
        setProviders(r.providers);
        if (!value.model) {
          const openrouter = r.providers.find((p) => p.id === "openrouter");
          const auto = openrouter?.models.find((m) => m.id === "auto");
          if (openrouter && auto && (!auto.status || auto.status.available)) {
            onChange({ ...value, provider: openrouter.id, model: auto.id });
          }
        }
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const available = useMemo(
    () => providers.flatMap((p) => p.models.map((m) => ({ provider: p.id, model: m.id }))),
    [providers],
  );
  const unavailable = useMemo(
    () =>
      providers
        .flatMap((p) => p.models.map((m) => ({ provider: p.id, model: m })))
        .filter((x) => x.model.status && !x.model.status.available),
    [providers],
  );

  const currentUnavailable = unavailable.some(
    (x) => x.provider === value.provider && x.model.id === value.model,
  );

  return (
    <div className="relative">
      <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-zinc-500">
        Model
      </label>
      <select
        disabled={disabled || loading}
        value={value.model && value.provider ? `${value.provider}:${value.model}` : ""}
        onChange={(e) => {
          const [provider, ...rest] = e.target.value.split(":");
          onChange({ ...value, provider, model: rest.join(":") });
        }}
        className={`w-full max-w-72 appearance-none rounded-lg border bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none transition focus:border-zinc-600 disabled:opacity-50 ${
          currentUnavailable ? "border-amber-600/60" : "border-zinc-800"
        }`}
      >
        <option value="" disabled>
          {loading ? "Loading models…" : error ? "Failed to load models" : "Select a model"}
        </option>
        {providers.map((p) => (
          <optgroup key={p.id} label={p.label}>
            {p.models.map((m) => {
              const blocked = m.status && !m.status.available;
              return (
                <option key={m.id} value={`${p.id}:${m.id}`} disabled={!!blocked}>
                  {m.label}
                  {blocked ? " — quota reached" : ""}
                </option>
              );
            })}
          </optgroup>
        ))}
      </select>
      {currentUnavailable && (
        <p className="mt-1 max-w-72 text-xs text-amber-400">
          This model is currently unavailable (quota reached). Pick another one.
        </p>
      )}
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
      {available.length === 0 && !loading && !error && (
        <p className="mt-1 text-xs text-zinc-500">No API keys configured on the server.</p>
      )}
    </div>
  );
}
