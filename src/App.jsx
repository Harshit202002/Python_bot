import React, { useEffect } from 'react';
import ChatBot from './components/ChatBot.jsx';

export default function App() {
  useEffect(() => {
    document.title = 'Roxbyte Assistant';
  }, []);
  return (
    <div style={{ maxWidth: 820, margin: '2rem auto', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <h1>🤖 Infobyte Assistant</h1>
      <p style={{ color: '#555' }}>
        Ask about our services, products, pricing & support. Use the mic for voice.
      </p>
      <ChatBot />
    </div>
  );
}
