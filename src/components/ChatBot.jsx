import React, { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { speak, startListening } from '../utils/voice.js';

export default function ChatBot() {
  const [messages, setMessages] = useState([
    { role: 'bot', text: 'Hi! I’m your assistant. Ask me anything about Infobyte.' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [streaming, setStreaming] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);
  const abortRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, streaming]);

  async function ensureSeed() {
    // auto-seed company data once on first load (idempotent)
    try { await api.post('/ingest/seed'); } catch {}
  }
  useEffect(() => { ensureSeed(); }, []);

  async function send() {
    if (!input.trim()) return;
    const userMsg = input.trim();
    setMessages(m => [...m, { role: 'user', text: userMsg }]);
    setInput('');
    streamResponse(userMsg);
  }

  async function streamResponse(userMsg) {
    setStreaming(true);
    const controller = new AbortController();
    abortRef.current = controller;
    const res = await fetch(`/api/chat/stream?message=${encodeURIComponent(userMsg)}`, {
      signal: controller.signal,
      headers: { Accept: 'text/event-stream' }
    });
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let botText = '';
    setMessages(m => [...m, { role: 'bot', text: '' }]);

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      const chunk = dec.decode(value, { stream: true });
      for (const line of chunk.split('\n\n')) {
        if (!line.startsWith('data:')) continue;
        const data = JSON.parse(line.slice(5));
        if (data.chunk) {
          botText += data.chunk;
          setMessages(m => {
            const cp = [...m];
            cp[cp.length - 1] = { role: 'bot', text: botText };
            return cp;
          });
        }
        if (data.done) {
          setStreaming(false);
          if (voiceOn) speak(botText);
        }
        if (data.error) {
          setStreaming(false);
        }
      }
    }
  }

  function mic() {
    if (streaming || loading) return;
    const h = startListening({
      onText: (t, isFinal) => setInput(t),
      onEnd: async (final) => {
        if (final?.trim()) {
          const txt = final.trim();
          setInput('');
          setMessages(m => [...m, { role: 'user', text: txt }]);
          await streamResponse(txt);
        }
      },
      onError: () => alert('Mic not supported or permission denied')
    });
    return () => h.stop();
  }

  return (
    <div style={{ border: '1px solid #ddd', borderRadius: 12, padding: 16 }}>
      <div ref={listRef} style={{ height: 420, overflowY: 'auto', padding: 8, background: '#fafafa', borderRadius: 8 }}>
        {messages.map((m, i) => (
          <div key={i} style={{
            display: 'flex',
            justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start',
            margin: '8px 0'
          }}>
            <div style={{
              maxWidth: '78%',
              padding: '10px 12px',
              borderRadius: 12,
              background: m.role === 'user' ? '#e6f0ff' : '#fff',
              boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
              whiteSpace: 'pre-wrap'
            }}>
              {m.text}
            </div>
          </div>
        ))}
        {streaming && <div style={{ color: '#666', fontSize: 12 }}>assistant is typing…</div>}
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about services, pricing, support hours…"
          onKeyDown={(e) => e.key === 'Enter' && send()}
          style={{ flex: 1, padding: '10px 12px', borderRadius: 10, border: '1px solid #ccc' }}
        />
        <button onClick={send} disabled={streaming} style={{ padding: '10px 14px', borderRadius: 10 }}>
          Send
        </button>
        <button onClick={mic} title="Hold to speak" style={{ padding: '10px 14px', borderRadius: 10 }}>
          🎤
        </button>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
          <input type="checkbox" checked={voiceOn} onChange={(e) => setVoiceOn(e.target.checked)} /> Speak replies
        </label>
      </div>
    </div>
  );
}
