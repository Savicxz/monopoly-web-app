'use client';

import { useState } from 'react';

type Message = { id: string; text: string };

type Props = {
  onSend: (message: string) => void;
};

export default function ChatPanel({ onSend }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');

  const send = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setMessages((prev) => [...prev, { id: crypto.randomUUID(), text: trimmed }]);
    setInput('');
  };

  return (
    <div className="flex h-full flex-col rounded-3xl bg-slate-900/80 p-4 shadow-2xl ring-1 ring-slate-800">
      <h2 className="text-lg font-bold">Chat</h2>
      <div className="mt-2 flex-1 space-y-2 overflow-y-auto rounded-xl bg-slate-800/60 p-2 text-sm">
        {messages.length === 0 && <p className="text-slate-400">No messages yet.</p>}
        {messages.map((m) => (
          <div key={m.id} className="rounded bg-slate-700/80 px-2 py-1">
            {m.text}
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          className="flex-1 rounded-lg bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          placeholder="Say something..."
        />
        <button
          onClick={send}
          className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold hover:bg-indigo-500"
        >
          Send
        </button>
      </div>
    </div>
  );
}
