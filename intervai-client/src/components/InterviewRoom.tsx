import { useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';

type ChatSender = 'ai' | 'user' | 'system';

type ChatMessage = {
  id: number;
  sender: ChatSender;
  text: string;
  time: string;
};

const initialMessages: ChatMessage[] = [
  {
    id: 1,
    sender: 'ai',
    text: 'Welcome to your mock interview. Please join a session and press Start Answering when you are ready.',
    time: '09:00',
  },
];

const BACKEND_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:5000';

const getTimestamp = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function InterviewRoom() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const recognitionRef = useRef<any>(null);
  const socketRef = useRef<Socket | null>(null);

  const [cameraError, setCameraError] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [sessionId, setSessionId] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(initialMessages);
  const [socketConnected, setSocketConnected] = useState(false);
  const [currentTranscript, setCurrentTranscript] = useState('');

  useEffect(() => {
    let localStream: MediaStream | null = null;

    async function startMedia() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        localStream = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setIsStreaming(true);
      } catch (error) {
        console.error('Error accessing camera/microphone:', error);
        setCameraError('Unable to access camera and microphone. Please check your permissions.');
      }
    }

    startMedia();

    return () => {
      if (localStream) {
        localStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    const socket = io(BACKEND_URL, {
      transports: ['websocket'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketConnected(true);
      appendSystemMessage('Connected to backend interview server.');
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
      appendSystemMessage('Disconnected from backend interview server.');
    });

    socket.on('ai_response', (payload: { nextQuestion: string; feedback: string; score: number }) => {
      appendAIMessage(payload.nextQuestion);
      appendSystemMessage(`Feedback: ${payload.feedback} • Score: ${payload.score}`);
    });

    socket.on('ai_error', (payload: { message: string }) => {
      setSpeechError(payload?.message || 'AI error received.');
      appendSystemMessage(`AI error: ${payload?.message || 'Unknown error.'}`);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const appendMessage = (message: ChatMessage) => {
    setChatMessages((current) => [...current, message]);
  };

  const appendAIMessage = (text: string) => {
    appendMessage({ id: Date.now(), sender: 'ai', text, time: getTimestamp() });
    speakText(text);
  };

  const appendUserMessage = (text: string) => {
    appendMessage({ id: Date.now() + 1, sender: 'user', text, time: getTimestamp() });
  };

  const appendSystemMessage = (text: string) => {
    appendMessage({ id: Date.now() + 2, sender: 'system', text, time: getTimestamp() });
  };

  const speakText = (text: string) => {
    // Simple browser TTS via Web Speech API.
    // Advanced upgrade: call a backend OpenAI TTS endpoint using model "tts-1",
    // return an audio buffer, and play it through an <audio> element instead.
    if (!window || !('speechSynthesis' in window)) {
      setSpeechError('Speech synthesis is not supported in this browser.');
      return;
    }

    try {
      setIsSpeaking(true);
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.volume = 1;
      utterance.rate = 1;
      utterance.pitch = 1;

      utterance.onend = () => {
        setIsSpeaking(false);
      };
      utterance.onerror = (event) => {
        setSpeechError(`Speech synthesis error: ${event.error || 'unknown error'}`);
        setIsSpeaking(false);
      };

      window.speechSynthesis.speak(utterance);
    } catch (error) {
      console.error('Speech synthesis failed', error);
      setSpeechError('Speech synthesis failed.');
      setIsSpeaking(false);
    }
  };

  const joinSession = () => {
    if (!sessionId.trim()) {
      setSpeechError('Enter a valid session ID before joining.');
      return;
    }

    socketRef.current?.emit('join_interview', sessionId.trim());
    appendSystemMessage(`Joined session ${sessionId.trim()}.`);
    setSpeechError(null);
  };

  const handleTranscriptSubmit = (transcript: string) => {
    if (!transcript.trim()) {
      return;
    }

    if (!sessionId.trim()) {
      setSpeechError('Please enter and join a session before submitting answers.');
      return;
    }

    appendUserMessage(transcript);
    setCurrentTranscript('');
    socketRef.current?.emit('submit_audio_transcript', {
      sessionId: sessionId.trim(),
      transcript,
    });
  };

  const startListening = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechError('SpeechRecognition is not supported in this browser.');
      return;
    }

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setSpeechError(null);
    };

    recognition.onresult = (event: any) => {
      const transcriptText = Array.from(event.results)
        .map((result: any) => result[0].transcript)
        .join(' ')
        .trim();

      setCurrentTranscript(transcriptText);
      if (event.results[0].isFinal) {
        handleTranscriptSubmit(transcriptText);
      }
    };

    recognition.onerror = (event: any) => {
      setSpeechError(event.error || 'Speech recognition failed.');
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
    recognitionRef.current = recognition;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="rounded-3xl border border-slate-700 bg-slate-900/80 p-6 shadow-xl shadow-slate-950/20 backdrop-blur-xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.35em] text-cyan-300/80">IntervAI</p>
              <h1 className="mt-2 text-4xl font-semibold text-white">Live AI Interview Room</h1>
              <p className="mt-3 max-w-2xl text-slate-300">
                Turn on your camera and speak into the mic. The AI interviewer will evaluate your answer and send back feedback.
              </p>
            </div>
            <div className="rounded-3xl bg-slate-950/90 px-5 py-4 text-right shadow-inner shadow-slate-950/30">
              <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Backend</p>
              <p className="mt-2 text-lg font-semibold text-emerald-300">{socketConnected ? 'Connected' : 'Offline'}</p>
              <p className="text-sm text-slate-400">Video {isStreaming ? 'connected' : 'initializing...'}</p>
            </div>
          </div>
        </header>

        <section className="grid gap-6 xl:grid-cols-[1.3fr_0.9fr]">
          <div className="rounded-3xl border border-slate-700 bg-slate-900/80 p-6 shadow-xl shadow-slate-950/20">
            <div className="relative overflow-hidden rounded-[2rem] border border-slate-700 bg-slate-950/80 p-6">
              <div className="absolute inset-x-6 top-6 rounded-3xl border border-cyan-500/20 bg-cyan-500/5 p-5 text-center shadow-glow shadow-cyan-500/20">
                <div className={`mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full border border-cyan-500/30 bg-slate-950/90 text-cyan-300 shadow-xl shadow-cyan-500/10 transition ${isSpeaking ? 'ring-4 ring-cyan-400/40 shadow-[0_0_0_16px_rgba(14,165,233,0.12)]' : ''}`}>
                  <span className="text-3xl">🤖</span>
                </div>
                <h2 className="text-xl font-semibold text-white">AI Interviewer</h2>
                <p className="mt-2 text-sm text-slate-300">
                  {isSpeaking ? 'Speaking the next question...' : 'Your virtual interviewer will evaluate every answer and keep the session flow moving.'}
                </p>
                <div className="mx-auto mt-4 h-2.5 w-48 overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full w-2/5 animate-pulse rounded-full bg-cyan-400" />
                </div>
              </div>

              <div className="mt-40 grid gap-4 lg:grid-cols-[1fr_0.9fr]">
                <div className="rounded-3xl border border-slate-700 bg-slate-950/80 p-4 shadow-inner shadow-slate-950/20">
                  <h3 className="text-sm uppercase tracking-[0.35em] text-slate-400">Interviewer camera</h3>
                  <div className="mt-4 min-h-[220px] rounded-3xl bg-slate-900/80 p-4 text-slate-500">
                    <p className="text-sm">This area represents the AI interviewer. WebRTC camera for the interviewer will be integrated in a later step.</p>
                  </div>
                </div>
                <div className="relative rounded-3xl border border-slate-700 bg-slate-950/90 p-4 shadow-xl shadow-slate-950/20">
                  <h3 className="text-sm uppercase tracking-[0.35em] text-slate-400">Your camera</h3>
                  <div className="relative mt-4 overflow-hidden rounded-3xl bg-black/80">
                    <video ref={videoRef} muted playsInline className="h-[270px] w-full object-cover" />
                    {!isStreaming && !cameraError && (
                      <div className="absolute inset-0 grid place-items-center bg-slate-950/70 text-slate-300">
                        <p>Starting your camera...</p>
                      </div>
                    )}
                    {cameraError && (
                      <div className="absolute inset-0 grid place-items-center rounded-3xl bg-rose-950/90 p-5 text-center text-rose-200">
                        <p>{cameraError}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-700 bg-slate-900/80 p-6 shadow-xl shadow-slate-950/20">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-4">
              <div>
                <h2 className="text-xl font-semibold text-white">Live Transcript</h2>
                <p className="mt-1 text-sm text-slate-400">AI questions and your answers will appear here as the interview progresses.</p>
              </div>
              <span className="rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-300">Realtime</span>
            </div>

            <div className="grid gap-4 rounded-3xl border border-slate-800 bg-slate-950/80 p-4 shadow-inner shadow-slate-950/20">
              <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
                <label className="flex flex-col gap-2 text-sm text-slate-300">
                  Session ID
                  <input
                    value={sessionId}
                    onChange={(event) => setSessionId(event.target.value)}
                    placeholder="Enter session ID"
                    className="rounded-2xl border border-slate-700 bg-slate-950/90 px-4 py-3 text-slate-100 outline-none transition focus:border-cyan-400"
                  />
                </label>
                <button
                  type="button"
                  onClick={joinSession}
                  className="rounded-2xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400"
                >
                  Join Session
                </button>
              </div>

              <div className="grid gap-3 rounded-3xl border border-slate-800 bg-slate-900/80 p-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm text-slate-400">Voice answer</p>
                    <p className="text-xs text-slate-500">Press the button and speak your response aloud.</p>
                  </div>
                  <button
                    type="button"
                    onClick={startListening}
                    className={`rounded-2xl px-5 py-3 text-sm font-semibold transition ${isListening ? 'bg-rose-500 text-white' : 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'}`}
                  >
                    {isListening ? 'Listening...' : 'Start Answering'}
                  </button>
                </div>

                <div className="rounded-3xl border border-slate-800 bg-slate-950/90 p-4 text-slate-300">
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Transcript</p>
                  <p className="mt-3 min-h-[80px] break-words text-sm leading-6 text-slate-100">{currentTranscript || 'Your spoken answer will appear here.'}</p>
                </div>
              </div>

              {speechError && (
                <div className="rounded-3xl border border-rose-700 bg-rose-950/80 p-4 text-rose-200">
                  <p className="text-sm font-semibold">Speech / Socket warning</p>
                  <p className="mt-2 text-sm">{speechError}</p>
                </div>
              )}
            </div>

            <div className="space-y-4 overflow-y-auto rounded-3xl border border-slate-800 bg-slate-950/80 p-4 text-sm text-slate-100 shadow-inner shadow-slate-950/20 max-h-[420px]">
              {chatMessages.map((message) => (
                <div
                  key={message.id}
                  className={`rounded-3xl p-4 ${
                    message.sender === 'ai'
                      ? 'bg-slate-900 border border-cyan-500/20 text-cyan-100'
                      : message.sender === 'user'
                      ? 'ml-auto max-w-[90%] bg-slate-800 border border-slate-700 text-slate-200'
                      : 'bg-slate-800/80 border border-slate-700 text-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-4 text-[11px] uppercase tracking-[0.25em] text-slate-400">
                    <span>{message.sender === 'ai' ? 'AI Interviewer' : message.sender === 'user' ? 'You' : 'System'}</span>
                    <span>{message.time}</span>
                  </div>
                  <p className="mt-2 leading-7 whitespace-pre-line">{message.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
