'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { ArrowLeft, Send } from 'lucide-react';
import { Avatar, Empty, PageHeader } from '@/components/ui';
import { useStore } from '@/lib/store';
import { timeAgo } from '@/lib/utils';

function Messages() {
  const params = useSearchParams();
  const users = useStore((s) => s.users);
  const conversations = useStore((s) => s.conversations);
  const act = useStore((s) => s.act);
  const startWith = Object.values(users).find((u) => u.handle === params.get('u'))?.id ?? null;
  const [activeUser, setActiveUser] = useState<string | null>(startWith);
  const [text, setText] = useState('');
  const end = useRef<HTMLDivElement>(null);

  const conv = conversations.find((c) => c.userId === activeUser);
  const other = activeUser ? users[activeUser] : null;
  const count = conv?.messages.length ?? 0;
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [count, activeUser]);
  const unread = conv?.unread ?? 0;
  useEffect(() => { if (unread && activeUser) void act('readConversation', { userId: activeUser }); }, [unread, activeUser, act]);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUser || !text.trim()) return;
    const body = text;
    setText('');
    void act('message', { userId: activeUser, text: body }).then((ok) => { if (!ok) setText(body); });
  };

  return (
    <div className="grid h-[calc(100dvh-8.5rem)] lg:h-screen lg:grid-cols-[18rem_1fr]">
      <div className={clsx('overflow-y-auto border-line lg:border-r', activeUser && 'hidden lg:block')}>
        <PageHeader title="Messages" />
        {conversations.length === 0 && <Empty title="No messages yet" hint="Open someone’s profile and tap the envelope to start a conversation." />}
        {conversations.map((c) => {
          const u = users[c.userId];
          if (!u) return null;
          const last = c.messages[c.messages.length - 1];
          return (
            <button key={c.id} onClick={() => setActiveUser(c.userId)} className={clsx('flex w-full items-center gap-3 border-b border-line px-5 py-4 text-left transition hover:bg-surface', activeUser === c.userId && 'bg-surface')}>
              <Avatar seed={u.seed} name={u.name} src={u.avatar} />
              <span className="min-w-0 flex-1">
                <span className="flex justify-between gap-2"><b className="truncate">{u.name}</b><span className="shrink-0 text-xs text-dim">{timeAgo(last.createdAt)}</span></span>
                <span className="block truncate text-sm text-dim">{last.fromMe && 'You: '}{last.text}</span>
              </span>
              {c.unread > 0 && <span className="num grid h-5 min-w-5 place-items-center rounded-full bg-shout px-1 text-[11px] font-bold text-white">{c.unread}</span>}
            </button>
          );
        })}
      </div>

      <div className={clsx('flex min-h-0 flex-col', !activeUser && 'hidden lg:flex')}>
        {!other ? <div className="m-auto"><Empty title="Pick a conversation" hint="Your direct messages open here." /></div> : (
          <>
            <div className="flex items-center gap-3 border-b border-line px-5 py-3.5">
              <button className="btn-quiet !p-2 lg:hidden" onClick={() => setActiveUser(null)} aria-label="Back to conversations"><ArrowLeft size={18} /></button>
              <Avatar seed={other.seed} name={other.name} src={other.avatar} size={36} />
              <span><b>{other.name}</b><span className="block text-xs text-dim">@{other.handle}</span></span>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto p-5">
              <AnimatePresence initial={false}>
                {(conv?.messages ?? []).map((m) => (
                  <motion.div key={m.id} initial={{ opacity: 0, y: 12, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={clsx('flex', m.fromMe && 'justify-end')}>
                    <p className={clsx('max-w-[78%] rounded-3xl px-4 py-2.5', m.fromMe ? 'rounded-br-md bg-yolk text-night' : 'rounded-bl-md bg-raised')}>{m.text}</p>
                  </motion.div>
                ))}
              </AnimatePresence>
              {!conv && <p className="pt-10 text-center text-sm text-dim">This is the start of your conversation with {other.name}.</p>}
              <div ref={end} />
            </div>
            <form onSubmit={send} className="flex gap-2 border-t border-line p-4">
              <input className="input !rounded-full" placeholder={`Message ${other.name}`} value={text} onChange={(e) => setText(e.target.value)} aria-label="Message" />
              <button className="btn-primary !px-4" disabled={!text.trim()} aria-label="Send message"><Send size={17} /></button>
            </form>
            <p className="px-5 pb-3 text-xs text-dim">Never share a seed phrase or private key in messages. Nobody from Yawp will ask for one.</p>
          </>
        )}
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return <Suspense><Messages /></Suspense>;
}
