// Browser-native, free: Web Speech API (STT + TTS). Works best in Chrome/Edge.

export function speak(text) {
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.0; u.pitch = 1.0;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch {}
}

export function startListening({ onText, onEnd, onError }) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    onError?.('SpeechRecognition not supported');
    return { stop: () => {} };
  }
  const rec = new SR();
  rec.lang = 'en-IN';
  rec.interimResults = true;
  rec.continuous = false;

  let finalText = '';
  rec.onresult = (e) => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; ++i) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) finalText += t;
      else interim += t;
    }
    onText?.(finalText || interim, !!finalText);
  };
  rec.onerror = (e) => onError?.(e.error || 'stt_error');
  rec.onend = () => onEnd?.(finalText);

  rec.start();
  return { stop: () => rec.stop() };
}
