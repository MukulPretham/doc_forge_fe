"use client";

import { useState } from "react";
import type { ChatStatus } from "@/lib/types";

interface Props {
  status: ChatStatus;
  busy: boolean;
  onSend: (text: string) => Promise<boolean>;
  onPush: () => void;
  hasDrafts: boolean;
}

export default function Composer({ status, busy, onSend, onPush, hasDrafts }: Props) {
  const [text, setText] = useState("");
  const running = busy || status === "running";
  const review = status === "review" && hasDrafts;
  const locked = status === "pr_open";

  const submit = async () => {
    const trimmed = text.trim();
    if (!trimmed || running || locked) return;
    if (await onSend(trimmed)) setText("");
  };

  return (
    <div className="border-t border-zinc-800 bg-zinc-950 px-4 py-3 sm:px-6">
      <div className="mx-auto flex max-w-3xl items-end gap-2">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
          rows={2}
          placeholder={
            locked
              ? "Pull request is open — start a new conversation"
              : review
                ? "Give feedback to revise the drafts, or type 'push' to open the PR…"
                : running
                  ? "DocForge is working…"
                  : "Message DocForge — e.g. \"generate documentation for this repo\"…"
          }
          disabled={running || locked}
          className="max-h-40 flex-1 resize-none rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-zinc-600 disabled:opacity-50"
        />
        <button
          onClick={submit}
          disabled={running || locked || text.trim() === ""}
          className="flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-40"
        >
          {running && (
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-zinc-950/30 border-t-zinc-950" />
          )}
          {running ? "Working…" : "Send"}
        </button>
        {review && (
          <button
            onClick={onPush}
            className="rounded-xl bg-blue-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-400"
          >
            Open PR
          </button>
        )}
      </div>
      <p className="mx-auto mt-2 max-w-3xl text-[11px] text-zinc-600">
        {review
          ? "Type feedback to revise drafts, or press \"Open PR\" to commit them and create a pull request."
          : "DocForge reads your code, drafts docs, and opens a PR for your review."}
      </p>
    </div>
  );
}
