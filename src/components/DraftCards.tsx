"use client";

import { useState } from "react";
import type { Draft } from "@/lib/types";

interface Props {
  drafts: Draft[];
}

export default function DraftCards({ drafts }: Props) {
  const [selected, setSelected] = useState<string | null>(drafts[0]?.id ?? null);
  const [sheetOpen, setSheetOpen] = useState(true);

  if (drafts.length === 0) return null;

  const active = drafts.find((d) => d.id === selected) ?? drafts[0];

  const tabs = (
    <div className="flex gap-2 overflow-x-auto border-b border-zinc-800 px-3 py-2.5">
      {drafts.map((d) => (
        <button
          key={d.id}
          onClick={() => setSelected(d.id)}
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
  );

  const content = (
    <div className="min-h-0 flex-1 overflow-y-auto p-4">
      <pre className="whitespace-pre-wrap font-mono text-xs leading-5 text-zinc-300">
        {active.content}
      </pre>
    </div>
  );

  return (
    <>
      <aside className="hidden w-96 shrink-0 flex-col border-r border-zinc-800 bg-zinc-950 md:flex">
        <div className="flex items-center gap-2 border-b border-zinc-800 px-4 py-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            Drafts ready for review
          </span>
          <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] font-medium text-blue-400">
            {drafts.length}
          </span>
        </div>
        {tabs}
        {content}
      </aside>

      {sheetOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            aria-label="Close drafts"
            onClick={() => setSheetOpen(false)}
            className="absolute inset-0 bg-black/60"
          />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[75vh] flex-col overflow-hidden rounded-t-2xl border-t border-x border-zinc-800 bg-zinc-950">
            <div className="flex items-center justify-between gap-2 border-b border-zinc-800 px-4 py-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Drafts ready for review
              </span>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] font-medium text-blue-400">
                  {drafts.length}
                </span>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setSheetOpen(false)}
                  className="rounded-md p-1 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-200"
                >
                  <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden>
                    <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                  </svg>
                </button>
              </div>
            </div>
            {tabs}
            {content}
          </div>
        </div>
      )}
    </>
  );
}