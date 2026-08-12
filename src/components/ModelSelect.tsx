"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import type { ProviderDef } from "@/lib/types";
import Dropdown from "./Dropdown";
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

  const groups = useMemo(
    () =>
      providers.map((p) => ({
        label: p.label,
        options: p.models.map((m) => {
          const blocked = m.status && !m.status.available;
          return {
            value: `${p.id}:${m.id}`,
            label: m.label,
            disabled: !!blocked,
            hint: blocked ? "quota reached" : undefined,
          };
        }),
      })),
    [providers],
  );

  const currentUnavailable = providers
    .flatMap((p) => p.models.map((m) => ({ provider: p.id, model: m })))
    .some((x) => x.provider === value.provider && x.model.id === value.model && x.model.status && !x.model.status.available);

  const noModels = providers.every((p) => p.models.length === 0);

  return (
    <div className="w-full max-w-72">
      <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-zinc-500">
        Model
      </label>
      <Dropdown
        ariaLabel="Select model"
        placeholder={loading ? "Loading models…" : error ? "Failed to load models" : "Select a model"}
        disabled={disabled || loading}
        warn={currentUnavailable}
        value={value.model && value.provider ? `${value.provider}:${value.model}` : ""}
        groups={groups}
        onSelect={(v) => {
          const [provider, ...rest] = v.split(":");
          onChange({ ...value, provider, model: rest.join(":") });
        }}
      />
      {currentUnavailable && (
        <p className="mt-1 text-xs text-amber-400">
          This model is currently unavailable (quota reached). Pick another one.
        </p>
      )}
      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
      {noModels && !loading && !error && (
        <p className="mt-1 text-xs text-zinc-500">No API keys configured on the server.</p>
      )}
    </div>
  );
}
