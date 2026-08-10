"use client";

import { useState } from "react";
import type { Draft } from "@/lib/types";

interface Props {
  drafts: Draft[];
}

export default function DraftCards({ drafts }: Props) {
  const [open, setOpen] = useState<string | null>(drafts[0]?.id ?? null);

  if (drafts.length === 0) return null;

  const active = drafts.find((d) => d.id === open) ?? drafts[0];

  return (
    <div className="mx-auto max-w-3xl px-6 pb-2">
      <div className="overflow-hidden rounded-xl ring-1 ring-zinc-800">
        <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Drafts ready for review
            </span>
            <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] font-medium text-blue-400">
              {drafts.length}
            </span>
          </div>
        </div>
        <div className="flex gap-2 overflow-x-auto bg-zinc-950 px-3 pt-3">
          {drafts.map((d) => (
            <button
              key={d.id}
              onClick={() => setOpen(d.id)}
              className={`shrink-0 rounded-md px-3 py-1.5 font-mono text-xs transition ${
                d.id === active.id
                  ? "bg-zinc-800 text-emerald-300"
                  : "bg-zinc-900 text-zinc-400 hover:bg-zinc-800/60"
              }`}
            >
              {d.path}
            </button>
          ))}
        </div>
        <div className="max-h-72 overflow-auto bg-zinc-900/50 p-4">
          <pre className="whitespace-pre-wrap font-mono text-xs leading-5 text-zinc-300">
            {active.content}
          </pre>
        </div>
      </div>
    </div>
  );
}
