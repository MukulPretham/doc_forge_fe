"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, streamChat, streamPush, type SseEvent } from "@/lib/api";
import ChatWindow from "@/components/ChatWindow";
import Composer from "@/components/Composer";
import DraftCards from "@/components/DraftCards";
import ModelSelect from "@/components/ModelSelect";
import PrCard from "@/components/PrCard";
import ProfileMenu from "@/components/ProfileMenu";
import RepoSelect, { type Selection } from "@/components/RepoSelect";
import Sidebar from "@/components/Sidebar";
import type {
  ActivityEntry,
  ChatStatus,
  Conversation,
  Draft,
  Message,
  ProviderDef,
  QuotaInfo,
  User,
} from "@/lib/types";

export default function ChatPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [providers, setProviders] = useState<ProviderDef[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selection, setSelection] = useState<Selection>({ repo: null, provider: null, model: null });
  const [active, setActive] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [streaming, setStreaming] = useState("");
  const [activity, setActivity] = useState<ActivityEntry[]>([]);
  const [status, setStatus] = useState<ChatStatus>("idle");
  const [quota, setQuota] = useState<QuotaInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const runningRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    api
      .me()
      .then((u) => {
        if (cancelled) return;
        setUser(u);
        return Promise.all([api.models(), api.conversations()]).then(([p, c]) => {
          if (cancelled) return;
          setProviders(p.providers);
          setConversations(c.conversations);
        });
      })
      .catch(() => {
        if (!cancelled) router.replace("/");
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const setRunning = (v: boolean) => {
    runningRef.current = v;
    setBusy(v);
  };

  const applySse = useCallback(
    (ev: SseEvent, convId: string) => {
      switch (ev.event) {
        case "token":
          setStreaming((s) => s + ev.data.content);
          break;
        case "node": {
          const node = ev.data.node;
          setActivity((a) => [...a, { node, at: Date.now() }]);
          break;
        }
        case "interrupt":
          if (Array.isArray(ev.data.drafts)) {
            setDrafts(
              ev.data.drafts.map((d, i) => ({
                id: `${convId}-${i}-${d.path}`,
                conversationId: convId,
                path: d.path,
                content: d.content,
                status: "draft",
                createdAt: new Date().toISOString(),
              })),
            );
          }
          setStatus("review");
          break;
        case "done":
          setStatus((ev.data.status as ChatStatus) ?? "idle");
          if (ev.data.prUrl) {
            setActive((a) =>
              a
                ? { ...a, status: "pr_open", prUrl: ev.data.prUrl ?? null, prNumber: ev.data.prNumber ?? null }
                : a,
            );
          }
          if (ev.data.status === "pr_open") setDrafts([]);
          setActivity([]);
          break;
        case "error":
          if (ev.data.quota) setQuota({ quota: true, provider: ev.data.provider, model: ev.data.model, message: ev.data.message });
          setStatus("error");
          break;
        default:
          break;
      }
    },
    [],
  );

  const refreshConversations = useCallback(async () => {
    const c = await api.conversations();
    setConversations(c.conversations);
  }, []);

  const resyncStatus = useCallback(
    async (convId: string) => {
      const c = await api.conversations();
      setConversations(c.conversations);
      const conv = c.conversations.find((x) => x.id === convId);
      if (conv) {
        setActive((a) => (a ? { ...a, status: conv.status } : a));
        setStatus(conv.status as ChatStatus);
      }
      return conv?.status ?? "running";
    },
    [],
  );

  const pollUntilSettled = useCallback(
    async (convId: string) => {
      const deadline = Date.now() + 60_000;
      let current = "running";
      while (Date.now() < deadline && current === "running") {
        await new Promise((r) => setTimeout(r, 5_000));
        current = await resyncStatus(convId);
      }
    },
    [resyncStatus],
  );

  const send = useCallback(
    async (text: string, convId?: string): Promise<boolean> => {
      const id = convId ?? active?.id;
      if (!id || runningRef.current) return false;
      setRunning(true);
      setStatus("running");
      setQuota(null);
      setStreaming("");
      setActivity([]);
      setMessages((m) => [
        ...m,
        {
          id: `local-${Date.now()}`,
          conversationId: id,
          role: "user",
          content: { text },
          createdAt: new Date().toISOString(),
        },
      ]);
      let finished = false;
      try {
        await streamChat(id, text, (ev) => {
          if (ev.event === "token") setStreaming((s) => s + ev.data.content);
          else {
            if (ev.event === "done" || ev.event === "error") finished = true;
            applySse(ev, id);
          }
        });
        setStreaming("");
        if (!finished) {
          await pollUntilSettled(id);
        }
        const m = await api.messages(id);
        setMessages(m.messages);
        const d = await api.drafts(id);
        setDrafts(d.drafts);
        setStatus((s) => {
          if (d.drafts.length > 0) return "review";
          return s;
        });
        await refreshConversations();
        return true;
      } catch (err) {
        setStatus("error");
        setQuota({ quota: false, message: (err as Error).message });
        return false;
      } finally {
        setRunning(false);
        await refreshConversations();
      }
    },
    [active, applySse, refreshConversations, pollUntilSettled],
  );

  const push = useCallback(async () => {
    if (!active || runningRef.current) return;
    setRunning(true);
    setStatus("running");
    setQuota(null);
    setStreaming("");
    setActivity([]);
    let finished = false;
    try {
      await streamPush(active.id, (ev) => {
        if (ev.event === "done" || ev.event === "error") finished = true;
        applySse(ev, active.id);
      });
      if (!finished) {
        await pollUntilSettled(active.id);
      }
      await refreshConversations();
    } catch (err) {
      setStatus("error");
      setQuota({ quota: false, message: (err as Error).message });
    } finally {
      setRunning(false);
      await refreshConversations();
    }
  }, [active, applySse, refreshConversations, pollUntilSettled]);

  const startConversation = useCallback(
    async (message: string): Promise<boolean> => {
      if (!selection.repo || !selection.provider || !selection.model || busy) return false;
      setQuota(null);
      setBusy(true);
      try {
        const { conversation } = await api.createConversation({
          repoOwner: selection.repo.owner,
          repoName: selection.repo.name,
          branch: selection.repo.defaultBranch,
          provider: selection.provider,
          model: selection.model,
        });
        setBusy(false);
        setActive(conversation);
        setMessages([]);
        setDrafts([]);
        setStreaming("");
        setActivity([]);
        setStatus("running");
        setSelection({ repo: null, provider: null, model: null });
        await send(message, conversation.id);
        return true;
      } catch (err) {
        setBusy(false);
        setQuota({ quota: false, message: (err as Error).message });
        return false;
      }
    },
    [selection, busy, send],
  );

  const newConversationSend = useCallback(
    async (text: string): Promise<boolean> => {
      if (active) return send(text, active.id);
      if (busy) return false;
      if (!selection.repo || !selection.provider || !selection.model) {
        setQuota({
          quota: false,
          message: "Pick a repository and a model first, then send your message.",
        });
        return false;
      }
      return startConversation(text);
    },
    [active, busy, selection, send, startConversation],
  );

  const loadConversation = useCallback(
    async (id: string) => {
      if (runningRef.current) return;
      const conv = conversations.find((c) => c.id === id);
      if (!conv) return;
      setActive(conv);
      setQuota(null);
      setActivity([]);
      setStreaming("");
      setSidebarOpen(false);
      try {
        const [m, d] = await Promise.all([api.messages(id), api.drafts(id)]);
        setMessages(m.messages);
        setDrafts(d.drafts);
        setStatus(conv.status as ChatStatus);
      } catch (err) {
        setQuota({ quota: false, message: (err as Error).message });
      }
    },
    [conversations],
  );

  if (!user) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-700 border-t-zinc-300" />
      </main>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-1 overflow-hidden">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 md:hidden"
        />
      )}
      <div
        className={`fixed inset-y-0 left-0 z-40 flex w-72 transform transition-transform duration-200 md:static md:z-auto md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Sidebar
          user={user}
          conversations={conversations}
          activeId={active?.id ?? null}
          onSelect={loadConversation}
          onNew={() => {
            setActive(null);
            setMessages([]);
            setDrafts([]);
            setStatus("idle");
            setQuota(null);
            setSidebarOpen(false);
          }}
        />
      </div>

      <DraftCards key={drafts.map((d) => d.id).join("|")} drafts={drafts} />

      <main className="flex min-w-0 min-h-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-950 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              aria-label="Toggle sidebar"
              onClick={() => setSidebarOpen((o) => !o)}
              className="shrink-0 rounded-md p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-200 md:hidden"
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-5 w-5" aria-hidden>
                <path strokeLinecap="round" d="M3 5.5h14M3 10h14M3 14.5h14" />
              </svg>
            </button>
            {active ? (
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-zinc-100">
                  {active.repoOwner}/{active.repoName}
                </p>
                <p className="truncate text-xs text-zinc-500">
                  {active.branch} · {active.model}
                  {active.prUrl ? " · PR open" : ""}
                </p>
              </div>
            ) : (
              <div className="min-w-0">
                <p className="text-sm font-semibold text-zinc-100">New conversation</p>
                <p className="truncate text-xs text-zinc-500">Pick a repository and model to begin</p>
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <ProfileMenu user={user} />
          </div>
        </header>

        {quota && (
          <div className="border-b border-amber-600/30 bg-amber-500/10 px-4 py-2.5 text-sm text-amber-300 sm:px-6">
            {quota.quota ? (
              <>
                The model <span className="font-semibold">{quota.model}</span> ({quota.provider}) has
                reached its quota and is currently unavailable. Select a different model to continue.
              </>
            ) : (
              <>{quota.message}</>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2 border-b border-zinc-800 bg-zinc-950 px-4 py-1.5 sm:px-6">
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${
              status === "running"
                ? "bg-amber-500/10 text-amber-300"
                : status === "review"
                  ? "bg-blue-500/10 text-blue-300"
                  : status === "pr_open"
                    ? "bg-emerald-500/10 text-emerald-300"
                    : status === "error"
                      ? "bg-red-500/10 text-red-300"
                      : "bg-zinc-800/60 text-zinc-400"
            }`}
          >
            {status === "running" && (
              <span className="h-2.5 w-2.5 animate-spin rounded-full border-2 border-amber-300/30 border-t-amber-300" />
            )}
            {status === "idle" && "Idle"}
            {status === "active" && "Ready"}
            {status === "running" && "Running — generating docs…"}
            {status === "review" && "Reviewing drafts"}
            {status === "pr_open" && "Pull request open"}
            {status === "error" && "Error — see banner"}
          </span>
        </div>

        <ChatWindow
          messages={messages}
          streaming={streaming}
          activity={activity}
          providers={providers}
          provider={active?.provider ?? null}
          model={active?.model ?? null}
        />

        {status === "pr_open" && active?.prUrl && (
          <PrCard url={active.prUrl} number={active.prNumber} repo={`${active.repoOwner}/${active.repoName}`} />
        )}

        {!active && (
          <div className="flex flex-wrap items-end gap-x-4 gap-y-2 border-t border-zinc-800 bg-zinc-950 px-4 py-2.5 sm:px-6">
            <span className="pb-2 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
              New conversation
            </span>
            <RepoSelect value={selection} onChange={setSelection} disabled={busy} />
            <ModelSelect value={selection} onChange={setSelection} disabled={busy} />
          </div>
        )}

        <Composer status={status} busy={busy} onSend={newConversationSend} onPush={push} hasDrafts={drafts.length > 0} />
      </main>
    </div>
  );
}
