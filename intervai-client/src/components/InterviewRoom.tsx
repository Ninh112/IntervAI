import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { io, type Socket } from 'socket.io-client';
import axios from 'axios';
import { Camera, CameraOff, ChevronDown, Mic, MicOff } from 'lucide-react';
import { preloadLocalTranscriber, transcribeAudioBlobLocally } from '../utils/localTranscribe';
import { authHeaders, getStoredToken } from '../auth/storage';

type ChatSender = 'ai' | 'user' | 'system';

type ChatMessage = {
  id: number;
  sender: ChatSender;
  text: string;
  time: string;
};

type LocationState = {
  initialGreeting?: string;
  jobTitle?: string;
  profession?: string;
  usedFallbackAi?: boolean;
};

type MediaDeviceOption = {
  deviceId: string;
  label: string;
};

type MediaSettingsPanel = 'camera' | 'mic' | null;

const BACKEND_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:5000';
const getTimestamp = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const SEGMENT_MS = 3500;

const pickRecorderMimeType = () => {
  const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
  return candidates.find((type) => window.MediaRecorder?.isTypeSupported?.(type)) || '';
};

const guessSpeechLang = () => {
  const lang = (navigator.language || 'en-US').toLowerCase();
  if (lang.startsWith('vi')) return 'vi-VN';
  return 'en-US';
};

export default function InterviewRoom() {
  const { sessionId = '' } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const state = (location.state || {}) as LocationState;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const micCaptureStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const shouldListenRef = useRef(false);
  const finalTranscriptRef = useRef('');
  const liveTranscriptRef = useRef('');
  const flushTimerRef = useRef<number | null>(null);
  const speechLangRef = useRef('en-US');
  const micTestStreamRef = useRef<MediaStream | null>(null);
  const micAudioContextRef = useRef<AudioContext | null>(null);
  const micAnalyserRef = useRef<AnalyserNode | null>(null);
  const micRafRef = useRef<number | null>(null);
  const selectedVideoDeviceIdRef = useRef('');
  const selectedAudioDeviceIdRef = useRef('');
  const cameraEnabledRef = useRef(true);

  const [micError, setMicError] = useState<string | null>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [micEnabled, setMicEnabled] = useState(true);
  const [micLevel, setMicLevel] = useState(0);
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isModelLoading, setIsModelLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isTestingMic, setIsTestingMic] = useState(false);
  const [mediaSettings, setMediaSettings] = useState<MediaSettingsPanel>(null);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceOption[]>([]);
  const [audioDevices, setAudioDevices] = useState<MediaDeviceOption[]>([]);
  const [selectedVideoDeviceId, setSelectedVideoDeviceId] = useState('');
  const [selectedAudioDeviceId, setSelectedAudioDeviceId] = useState('');
  const [speechLang, setSpeechLang] = useState(guessSpeechLang);
  const [evaluationLoading, setEvaluationLoading] = useState(false);
  const [evaluationError, setEvaluationError] = useState<string | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [typedAnswer, setTypedAnswer] = useState('');
  const [jobTitle, setJobTitle] = useState(state.jobTitle || 'Interview');
  const [profession, setProfession] = useState(state.profession || '');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [ready, setReady] = useState(false);

  selectedVideoDeviceIdRef.current = selectedVideoDeviceId;
  selectedAudioDeviceIdRef.current = selectedAudioDeviceId;
  cameraEnabledRef.current = cameraEnabled;
  speechLangRef.current = speechLang;

  const appendMessage = (message: ChatMessage) => {
    setChatMessages((current) => [...current, message]);
  };

  const speakText = (text: string) => {
    if (!window || !('speechSynthesis' in window)) {
      setSpeechError('Speech synthesis is not supported in this browser.');
      return;
    }

    try {
      setIsSpeaking(true);
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => {
        setSpeechError('Speech synthesis failed.');
        setIsSpeaking(false);
      };
      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeechError('Speech synthesis failed.');
      setIsSpeaking(false);
    }
  };

  const appendAIMessage = (text: string) => {
    appendMessage({ id: Date.now(), sender: 'ai', text, time: getTimestamp() });
    speakText(text);
  };

  const clearFlushTimer = () => {
    if (flushTimerRef.current != null) {
      window.clearInterval(flushTimerRef.current);
      flushTimerRef.current = null;
    }
  };

  const appendTranscribedText = (text: string) => {
    if (!text) return;
    finalTranscriptRef.current = `${finalTranscriptRef.current} ${text}`.trim();
    liveTranscriptRef.current = finalTranscriptRef.current;
    setCurrentTranscript(finalTranscriptRef.current);
  };

  const refreshMediaDevices = async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;

    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cameras = devices
        .filter((device) => device.kind === 'videoinput')
        .map((device, index) => ({
          deviceId: device.deviceId,
          label: device.label || `Camera ${index + 1}`,
        }));
      const mics = devices
        .filter((device) => device.kind === 'audioinput')
        .map((device, index) => ({
          deviceId: device.deviceId,
          label: device.label || `Microphone ${index + 1}`,
        }));

      setVideoDevices(cameras);
      setAudioDevices(mics);

      if (cameras.length && !selectedVideoDeviceIdRef.current) {
        setSelectedVideoDeviceId(cameras[0].deviceId);
      }
      if (mics.length && !selectedAudioDeviceIdRef.current) {
        setSelectedAudioDeviceId(mics[0].deviceId);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const stopCameraStream = () => {
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
    cameraStreamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsStreaming(false);
  };

  const startCamera = async (deviceId?: string) => {
    // Camera only. Do not hold the microphone here — Chrome gives the mic exclusively
    // to whichever API grabs it first, and that blocks speech recognition.
    const preferredId = deviceId || selectedVideoDeviceIdRef.current;
    const videoConstraint: MediaTrackConstraints | boolean = preferredId
      ? { deviceId: { ideal: preferredId } }
      : true;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraint,
        audio: false,
      });

      stopCameraStream();
      cameraStreamRef.current = stream;

      const activeTrack = stream.getVideoTracks()[0];
      const activeDeviceId = activeTrack?.getSettings?.().deviceId;
      if (activeDeviceId) {
        setSelectedVideoDeviceId(activeDeviceId);
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setIsStreaming(true);
      setCameraEnabled(true);
      await refreshMediaDevices();
    } catch (error) {
      console.error(error);
      setIsStreaming(false);
      setCameraEnabled(false);
    }
  };

  const stopMicTest = () => {
    if (micRafRef.current !== null) {
      cancelAnimationFrame(micRafRef.current);
      micRafRef.current = null;
    }
    micAnalyserRef.current = null;
    if (micAudioContextRef.current) {
      void micAudioContextRef.current.close().catch(() => undefined);
      micAudioContextRef.current = null;
    }
    micTestStreamRef.current?.getTracks().forEach((track) => track.stop());
    micTestStreamRef.current = null;
    setIsTestingMic(false);
    if (!shouldListenRef.current) {
      setMicLevel(0);
    }
  };

  const startMicLevelMonitor = (stream: MediaStream, ownsStream = true) => {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) {
      setMicError('Audio analysis is not supported in this browser.');
      if (ownsStream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      return;
    }

    if (micRafRef.current !== null) {
      cancelAnimationFrame(micRafRef.current);
      micRafRef.current = null;
    }
    if (micAudioContextRef.current) {
      void micAudioContextRef.current.close().catch(() => undefined);
      micAudioContextRef.current = null;
    }

    const audioContext = new AudioContextClass();
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 256;
    const source = audioContext.createMediaStreamSource(stream);
    source.connect(analyser);

    micAudioContextRef.current = audioContext;
    micAnalyserRef.current = analyser;
    micTestStreamRef.current = ownsStream ? stream : null;
    setIsTestingMic(Boolean(ownsStream));

    const data = new Uint8Array(analyser.frequencyBinCount);
    const tick = () => {
      const currentAnalyser = micAnalyserRef.current;
      if (!currentAnalyser) return;
      currentAnalyser.getByteFrequencyData(data);
      const average = data.reduce((sum, value) => sum + value, 0) / data.length;
      setMicLevel(Math.min(100, Math.round((average / 255) * 140)));
      micRafRef.current = requestAnimationFrame(tick);
    };
    tick();
  };

  const testMicrophone = async () => {
    if (isListening) {
      setMicError('Stop answering before testing the microphone.');
      return;
    }

    stopMicTest();
    setMicError(null);

    try {
      const preferredId = selectedAudioDeviceIdRef.current;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: preferredId ? { deviceId: { ideal: preferredId } } : true,
        video: false,
      });

      const activeTrack = stream.getAudioTracks()[0];
      const activeDeviceId = activeTrack?.getSettings?.().deviceId;
      if (activeDeviceId) {
        setSelectedAudioDeviceId(activeDeviceId);
      }

      startMicLevelMonitor(stream);
      setMicEnabled(true);
      await refreshMediaDevices();
    } catch (error) {
      console.error(error);
      setMicError('Unable to access microphone. Check browser permissions.');
      setMicEnabled(false);
    }
  };

  const toggleCamera = async () => {
    if (cameraEnabled && isStreaming) {
      stopCameraStream();
      setCameraEnabled(false);
      return;
    }
    await startCamera(selectedVideoDeviceIdRef.current);
  };

  const toggleMicrophone = () => {
    if (micEnabled) {
      stopMicTest();
      if (isListening) {
        shouldListenRef.current = false;
        clearFlushTimer();
        try {
          mediaRecorderRef.current?.stop();
        } catch {
          // ignore
        }
        micCaptureStreamRef.current?.getTracks().forEach((track) => track.stop());
        micCaptureStreamRef.current = null;
        mediaRecorderRef.current = null;
        setIsListening(false);
      }
      setMicEnabled(false);
      setMicLevel(0);
      setMicError(null);
      return;
    }

    setMicEnabled(true);
    setMicError(null);
  };

  const handleVideoDeviceChange = async (deviceId: string) => {
    setSelectedVideoDeviceId(deviceId);
    if (cameraEnabledRef.current) {
      await startCamera(deviceId);
    }
  };

  const handleAudioDeviceChange = async (deviceId: string) => {
    setSelectedAudioDeviceId(deviceId);
    if (isTestingMic) {
      stopMicTest();
      selectedAudioDeviceIdRef.current = deviceId;
      await testMicrophone();
    }
  };

  useEffect(() => {
    if (!sessionId) {
      navigate('/interview', { replace: true });
      return;
    }

    let cancelled = false;

    const boot = async () => {
      if (!cancelled) {
        await startCamera();
      }

      try {
        const response = await axios.get(`${BACKEND_URL}/api/sessions/${sessionId}`, {
          headers: authHeaders(),
        });
        if (cancelled) return;
        const session = response.data?.data?.session;
        const greeting =
          state.initialGreeting ||
          response.data?.data?.initialGreeting ||
          'Welcome to your interview. Press Start Answering when you are ready.';

        setJobTitle(session?.job_title || state.jobTitle || 'Interview');
        setProfession(session?.profession || state.profession || '');
        setChatMessages([
          {
            id: Date.now(),
            sender: 'ai',
            text: greeting,
            time: getTimestamp(),
          },
        ]);
        speakText(greeting);
        setReady(true);
      } catch (error: any) {
        console.error(error);
        setEvaluationError(error?.response?.data?.message || 'Unable to load interview session.');
      }
    };

    boot();

    const onDeviceChange = () => {
      void refreshMediaDevices();
    };
    navigator.mediaDevices?.addEventListener?.('devicechange', onDeviceChange);

    return () => {
      cancelled = true;
      shouldListenRef.current = false;
      clearFlushTimer();
      try {
        mediaRecorderRef.current?.stop();
      } catch {
        // ignore
      }
      micCaptureStreamRef.current?.getTracks().forEach((track) => track.stop());
      micCaptureStreamRef.current = null;
      stopMicTest();
      stopCameraStream();
      navigator.mediaDevices?.removeEventListener?.('devicechange', onDeviceChange);
      window.speechSynthesis?.cancel();
    };
  }, [sessionId]);

  useEffect(() => {
    if (!sessionId) return;

    const socket = io(BACKEND_URL, {
      transports: ['websocket'],
      auth: { token: getStoredToken() },
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketConnected(true);
      socket.emit('join_interview', sessionId);
    });

    socket.on('disconnect', () => setSocketConnected(false));

    socket.on('ai_response', (payload: { nextQuestion: string; feedback: string; score: number }) => {
      appendMessage({
        id: Date.now() + 2,
        sender: 'system',
        text: `Feedback: ${payload.feedback} • Score: ${payload.score}/10`,
        time: getTimestamp(),
      });
      appendAIMessage(payload.nextQuestion);
    });

    socket.on('ai_error', (payload: { message: string }) => {
      setSpeechError(payload?.message || 'AI error received.');
    });

    return () => {
      socket.disconnect();
    };
  }, [sessionId]);

  const handleTranscriptSubmit = (transcript: string) => {
    const cleaned = transcript.trim();
    if (!cleaned || !sessionId) return;
    appendMessage({ id: Date.now() + 1, sender: 'user', text: cleaned, time: getTimestamp() });
    setCurrentTranscript('');
    setTypedAnswer('');
    finalTranscriptRef.current = '';
    liveTranscriptRef.current = '';
    socketRef.current?.emit('submit_audio_transcript', {
      sessionId,
      transcript: cleaned,
    });
  };

  const startRecorderSegment = () => {
    if (!micCaptureStreamRef.current || !shouldListenRef.current) return;
    if (typeof MediaRecorder === 'undefined') {
      setMicError('Audio recording is not supported in this browser. Use the typed answer box.');
      return;
    }

    recordedChunksRef.current = [];
    const mimeType = pickRecorderMimeType();
    const recorder = mimeType
      ? new MediaRecorder(micCaptureStreamRef.current, { mimeType })
      : new MediaRecorder(micCaptureStreamRef.current);

    recorder.ondataavailable = (event) => {
      if (event.data?.size) {
        recordedChunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      const chunks = recordedChunksRef.current;
      recordedChunksRef.current = [];
      const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });

      // Resume recording immediately so speech during transcription is not lost.
      if (shouldListenRef.current) {
        startRecorderSegment();
      }

      if (blob.size > 900) {
        void (async () => {
          try {
            setIsTranscribing(true);
            const text = await transcribeAudioBlobLocally(blob, speechLangRef.current);
            if (text) {
              appendTranscribedText(text);
              setMicError(null);
            }
          } catch (error: any) {
            console.error(error);
            setMicError(
              error?.message ||
                'Local transcription failed. Check your internet for the first model download, or type your answer.'
            );
          } finally {
            setIsTranscribing(false);
          }
        })();
      }
    };

    mediaRecorderRef.current = recorder;
    recorder.start();
  };

  const flushRecorderSegment = () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state !== 'recording') return;
    try {
      recorder.requestData();
    } catch {
      // ignore
    }
    recorder.stop();
  };

  const stopListeningAndSubmit = async () => {
    shouldListenRef.current = false;
    clearFlushTimer();

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state === 'recording') {
      await new Promise<void>((resolve) => {
        recorder.ondataavailable = (event) => {
          if (event.data?.size) {
            recordedChunksRef.current.push(event.data);
          }
        };
        recorder.onstop = async () => {
          const chunks = recordedChunksRef.current;
          recordedChunksRef.current = [];
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
          if (blob.size > 900) {
            try {
              setIsTranscribing(true);
              const text = await transcribeAudioBlobLocally(blob, speechLangRef.current);
              if (text) {
                appendTranscribedText(text);
                setMicError(null);
              }
            } catch (error: any) {
              console.error(error);
              setMicError(
                error?.message ||
                  'Local transcription failed. Check your internet for the first model download, or type your answer.'
              );
            } finally {
              setIsTranscribing(false);
            }
          }
          resolve();
        };
        try {
          recorder.requestData();
        } catch {
          // ignore
        }
        recorder.stop();
      });
    }

    micCaptureStreamRef.current?.getTracks().forEach((track) => track.stop());
    micCaptureStreamRef.current = null;
    mediaRecorderRef.current = null;
    stopMicTest();
    setIsListening(false);

    const pending = (finalTranscriptRef.current || liveTranscriptRef.current || currentTranscript).trim();
    if (pending) {
      handleTranscriptSubmit(pending);
    } else {
      setMicError('No speech captured yet. Keep speaking for a few seconds while the mic level moves, then submit.');
    }
  };

  const startListening = async () => {
    if (!micEnabled) {
      setMicError('Microphone is turned off. Turn it on to answer with your voice.');
      return;
    }

    if (typeof MediaRecorder === 'undefined') {
      setMicError('Audio recording is not supported here. Use the typed answer box.');
      return;
    }

    if (isListening) {
      await stopListeningAndSubmit();
      return;
    }

    // Mic test holds an audio track — release it before answer recording.
    stopMicTest();
    window.speechSynthesis?.cancel();
    setIsSpeaking(false);
    setMicError(null);
    setSpeechError(null);
    finalTranscriptRef.current = '';
    liveTranscriptRef.current = '';
    setCurrentTranscript('');

    try {
      setIsModelLoading(true);
      await preloadLocalTranscriber();
    } catch (error: any) {
      console.error(error);
      setMicError(
        'Could not load the on-device speech model. Allow network access once to download it, or type your answer.'
      );
      setIsModelLoading(false);
      return;
    } finally {
      setIsModelLoading(false);
    }

    try {
      const preferredId = selectedAudioDeviceIdRef.current;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: preferredId
          ? {
              deviceId: { ideal: preferredId },
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            }
          : {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
        video: false,
      });

      micCaptureStreamRef.current = stream;
      shouldListenRef.current = true;
      setIsListening(true);
      startMicLevelMonitor(stream, false);
      startRecorderSegment();
      clearFlushTimer();
      flushTimerRef.current = window.setInterval(() => {
        if (shouldListenRef.current) {
          flushRecorderSegment();
        }
      }, SEGMENT_MS);
    } catch (error) {
      console.error(error);
      shouldListenRef.current = false;
      setIsListening(false);
      setMicError('Unable to access microphone. Allow mic permission and try again.');
    }
  };

  const endInterview = async () => {
    if (!sessionId) return;
    shouldListenRef.current = false;
    clearFlushTimer();
    try {
      mediaRecorderRef.current?.stop();
    } catch {
      // ignore
    }
    micCaptureStreamRef.current?.getTracks().forEach((track) => track.stop());
    micCaptureStreamRef.current = null;
    stopMicTest();
    window.speechSynthesis?.cancel();
    try {
      setEvaluationLoading(true);
      setEvaluationError(null);
      const response = await axios.post(
        `${BACKEND_URL}/api/sessions/evaluate`,
        { sessionId },
        { headers: authHeaders() }
      );
      if (response.data?.success) {
        navigate(`/result/${sessionId}`);
      } else {
        setEvaluationError(response.data?.message || 'Evaluation failed.');
      }
    } catch (error: any) {
      setEvaluationError(error?.response?.data?.message || 'Evaluation API call failed.');
    } finally {
      setEvaluationLoading(false);
    }
  };

  return (
    <div className="flex w-full flex-col gap-8 lg:gap-10">
      <header className="flex w-full flex-col gap-6 rounded-[2rem] border border-slate-800 bg-slate-900/50 p-8 sm:p-10 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-3xl space-y-3 text-left">
          <p className="text-xs font-semibold uppercase tracking-widest text-cyan-400">Interview Room</p>
          <h1 className="text-3xl font-bold text-white sm:text-4xl">{jobTitle}</h1>
          <p className="text-base text-slate-400">
            {profession ? `${profession} interview` : 'Live AI interview'} · Speak your answers, then
            end early anytime for an AI review.
          </p>
        </div>
        <div className="shrink-0 rounded-2xl border border-slate-700/80 bg-slate-950/80 px-6 py-5">
          <p className="text-[11px] uppercase tracking-widest text-slate-500">Status</p>
          <p className={`mt-2 text-lg font-semibold ${socketConnected ? 'text-emerald-400' : 'text-rose-400'}`}>
            {socketConnected ? 'Connected' : 'Connecting...'}
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Camera {cameraEnabled && isStreaming ? 'on' : 'off'} · Mic{' '}
            {micEnabled ? (isTestingMic ? `testing ${micLevel}%` : isListening ? 'listening' : 'on') : 'off'}
          </p>
        </div>
      </header>

      <section className="grid w-full gap-8 xl:grid-cols-[1.2fr_1fr]">
        <div className="flex flex-col gap-6 rounded-[2rem] border border-slate-800 bg-slate-900/40 p-6 sm:p-8">
          <div className="flex flex-col items-center rounded-2xl border border-cyan-500/20 bg-cyan-500/5 px-6 py-8 text-center">
            <div
              className={`mb-4 flex h-20 w-20 items-center justify-center rounded-full border border-cyan-500/30 bg-slate-950 text-2xl text-cyan-300 ${
                isSpeaking ? 'ring-4 ring-cyan-400/40' : ''
              }`}
            >
              AI
            </div>
            <h2 className="text-xl font-semibold text-white">AI Interviewer</h2>
            <p className="mt-2 text-sm text-slate-400">
              {isSpeaking ? 'Speaking...' : ready ? 'Listening for your answer when you are ready.' : 'Preparing session...'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-700/80 bg-slate-950/70 p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <div className="flex items-center overflow-hidden rounded-full border border-slate-600/80 bg-slate-900">
                <button
                  type="button"
                  onClick={() => void toggleCamera()}
                  aria-pressed={cameraEnabled && isStreaming}
                  aria-label={cameraEnabled && isStreaming ? 'Turn camera off' : 'Turn camera on'}
                  className={`flex h-11 items-center gap-2 px-4 text-sm font-medium transition ${
                    cameraEnabled && isStreaming
                      ? 'bg-slate-800 text-white hover:bg-slate-700'
                      : 'bg-rose-500 text-white hover:bg-rose-400'
                  }`}
                >
                  {cameraEnabled && isStreaming ? <Camera size={16} /> : <CameraOff size={16} />}
                  Camera
                </button>
                <button
                  type="button"
                  onClick={() => setMediaSettings((current) => (current === 'camera' ? null : 'camera'))}
                  aria-label="Camera settings"
                  className={`flex h-11 items-center border-l border-slate-700 px-2 text-slate-300 transition hover:bg-slate-800 hover:text-white ${
                    mediaSettings === 'camera' ? 'bg-slate-800 text-white' : ''
                  }`}
                >
                  <ChevronDown size={16} />
                </button>
              </div>

              <div className="flex items-center overflow-hidden rounded-full border border-slate-600/80 bg-slate-900">
                <button
                  type="button"
                  onClick={toggleMicrophone}
                  aria-pressed={micEnabled}
                  aria-label={micEnabled ? 'Turn microphone off' : 'Turn microphone on'}
                  className={`flex h-11 items-center gap-2 px-4 text-sm font-medium transition ${
                    micEnabled
                      ? isTestingMic || isListening
                        ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                        : 'bg-slate-800 text-white hover:bg-slate-700'
                      : 'bg-rose-500 text-white hover:bg-rose-400'
                  }`}
                >
                  {micEnabled ? <Mic size={16} /> : <MicOff size={16} />}
                  Mic
                </button>
                <button
                  type="button"
                  onClick={() => setMediaSettings((current) => (current === 'mic' ? null : 'mic'))}
                  aria-label="Microphone settings"
                  className={`flex h-11 items-center border-l border-slate-700 px-2 text-slate-300 transition hover:bg-slate-800 hover:text-white ${
                    mediaSettings === 'mic' ? 'bg-slate-800 text-white' : ''
                  }`}
                >
                  <ChevronDown size={16} />
                </button>
              </div>
            </div>

            {mediaSettings === 'camera' && (
              <div className="mb-4 space-y-3 rounded-xl border border-slate-800 bg-slate-950 px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[11px] uppercase tracking-widest text-slate-500">Camera setup</p>
                  <button
                    type="button"
                    onClick={() => setMediaSettings(null)}
                    className="text-xs text-slate-400 transition hover:text-slate-200"
                  >
                    Close
                  </button>
                </div>
                <label className="block space-y-2 text-sm text-slate-300">
                  <span>Select camera</span>
                  <select
                    value={selectedVideoDeviceId}
                    onChange={(event) => void handleVideoDeviceChange(event.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-cyan-500/50"
                  >
                    {videoDevices.length === 0 && <option value="">No cameras found</option>}
                    {videoDevices.map((device) => (
                      <option key={device.deviceId} value={device.deviceId}>
                        {device.label}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => void startCamera(selectedVideoDeviceId)}
                  className="w-full rounded-full border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-100 transition hover:border-cyan-500/40 hover:bg-slate-800"
                >
                  Apply camera
                </button>
              </div>
            )}

            {mediaSettings === 'mic' && (
              <div className="mb-4 space-y-3 rounded-xl border border-slate-800 bg-slate-950 px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[11px] uppercase tracking-widest text-slate-500">Microphone setup</p>
                  <button
                    type="button"
                    onClick={() => {
                      stopMicTest();
                      setMediaSettings(null);
                    }}
                    className="text-xs text-slate-400 transition hover:text-slate-200"
                  >
                    Close
                  </button>
                </div>
                <label className="block space-y-2 text-sm text-slate-300">
                  <span>Select microphone</span>
                  <select
                    value={selectedAudioDeviceId}
                    onChange={(event) => void handleAudioDeviceChange(event.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none focus:border-cyan-500/50"
                  >
                    {audioDevices.length === 0 && <option value="">No microphones found</option>}
                    {audioDevices.map((device) => (
                      <option key={device.deviceId} value={device.deviceId}>
                        {device.label}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{isTestingMic ? 'Speak to test your mic' : 'Mic level'}</span>
                    <span>{micLevel}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all ${isTestingMic ? 'bg-emerald-400' : 'bg-slate-500'}`}
                      style={{ width: `${micLevel}%` }}
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => void (isTestingMic ? stopMicTest() : testMicrophone())}
                    disabled={isListening}
                    className="flex-1 rounded-full bg-emerald-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isTestingMic ? 'Stop test' : 'Test microphone'}
                  </button>
                  <button
                    type="button"
                    onClick={toggleMicrophone}
                    className={`flex-1 rounded-full px-4 py-2.5 text-sm font-semibold transition ${
                      micEnabled
                        ? 'border border-slate-700 bg-slate-900 text-slate-100 hover:bg-slate-800'
                        : 'bg-rose-500 text-white hover:bg-rose-400'
                    }`}
                  >
                    {micEnabled ? 'Mute mic' : 'Unmute mic'}
                  </button>
                </div>
                <p className="text-xs leading-relaxed text-slate-500">
                  Stop the mic test before answering so speech recognition can start cleanly.
                </p>
              </div>
            )}

            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-[11px] font-medium uppercase tracking-widest text-slate-500">Your camera</h3>
              <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-800">
                <div className="h-full rounded-full bg-emerald-400 transition-all" style={{ width: `${micLevel}%` }} />
              </div>
            </div>
            <div className="relative overflow-hidden rounded-2xl bg-black">
              <video ref={videoRef} muted playsInline className="h-[280px] w-full object-cover lg:h-[360px]" />
              {!isStreaming && cameraEnabled && (
                <div className="absolute inset-0 grid place-items-center bg-slate-950/70 text-sm text-slate-300">
                  Starting camera...
                </div>
              )}
              {!cameraEnabled && (
                <div className="absolute inset-0 grid place-items-center bg-slate-950/80 text-sm text-slate-300">
                  Camera is off
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6 rounded-[2rem] border border-slate-800 bg-slate-900/40 p-6 sm:p-8">
          <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium text-slate-200">Answer with your mic</p>
                <p className="text-xs text-slate-500">
                  {micEnabled
                    ? 'Click Start Answering, speak for a few seconds, wait for text to appear, then Submit Answer.'
                    : 'Microphone is off. Turn it on with the Mic button above Your camera to answer by voice.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  void startListening();
                }}
                disabled={!ready || !micEnabled || isModelLoading}
                className={`shrink-0 rounded-full px-5 py-3 text-sm font-semibold transition disabled:opacity-50 ${
                  isListening ? 'bg-rose-500 text-white' : 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                }`}
              >
                {isModelLoading
                  ? 'Loading speech model...'
                  : isListening
                    ? isTranscribing
                      ? 'Transcribing...'
                      : 'Submit Answer'
                    : 'Start Answering'}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="text-[11px] uppercase tracking-widest text-slate-500" htmlFor="speech-lang">
                Speech language
              </label>
              <select
                id="speech-lang"
                value={speechLang}
                disabled={isListening}
                onChange={(event) => setSpeechLang(event.target.value)}
                className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-100 outline-none disabled:opacity-50"
              >
                <option value="en-US">English (US)</option>
                <option value="en-GB">English (UK)</option>
                <option value="vi-VN">Vietnamese</option>
              </select>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950 px-4 py-4">
              <p className="text-[11px] uppercase tracking-widest text-slate-500">Live transcript</p>
              <p className="mt-3 min-h-[72px] text-sm leading-relaxed text-slate-100">
                {currentTranscript ||
                  (isModelLoading
                    ? 'Downloading on-device speech model (first time only)...'
                    : isListening
                      ? isTranscribing
                        ? 'Transcribing your speech...'
                        : 'Recording... keep speaking. Text updates every few seconds.'
                      : 'Your spoken answer will appear here.')}
              </p>
            </div>

            <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950 px-4 py-4">
              <p className="text-[11px] uppercase tracking-widest text-slate-500">Or type your answer</p>
              <textarea
                value={typedAnswer}
                onChange={(event) => setTypedAnswer(event.target.value)}
                rows={3}
                placeholder="If live transcript stays empty, type here and send."
                className="w-full resize-y rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-cyan-500/50"
              />
              <button
                type="button"
                disabled={!ready || !typedAnswer.trim()}
                onClick={() => handleTranscriptSubmit(typedAnswer)}
                className="w-full rounded-full bg-cyan-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Send Typed Answer
              </button>
            </div>

            <button
              type="button"
              onClick={endInterview}
              disabled={evaluationLoading || !ready}
              className="w-full rounded-full bg-rose-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {evaluationLoading ? 'Generating review...' : 'End Interview Early & Get Review'}
            </button>
          </div>

          {(speechError || micError || evaluationError) && (
            <div className="rounded-2xl border border-rose-700/60 bg-rose-950/50 p-4 text-sm text-rose-200">
              {speechError || micError || evaluationError}
            </div>
          )}

          <div className="flex max-h-[520px] min-h-[280px] flex-col gap-3 overflow-y-auto rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
            {chatMessages.map((message) => (
              <div
                key={message.id}
                className={`rounded-2xl p-4 text-sm ${
                  message.sender === 'ai'
                    ? 'border border-cyan-500/20 bg-slate-900 text-cyan-100'
                    : message.sender === 'user'
                      ? 'ml-auto max-w-[92%] border border-slate-700 bg-slate-800 text-slate-200'
                      : 'border border-slate-700/60 bg-slate-800/50 text-slate-400'
                }`}
              >
                <div className="flex items-center justify-between gap-4 text-[10px] uppercase tracking-widest text-slate-500">
                  <span>
                    {message.sender === 'ai' ? 'AI Interviewer' : message.sender === 'user' ? 'You' : 'System'}
                  </span>
                  <span>{message.time}</span>
                </div>
                <p className="mt-2 whitespace-pre-line leading-relaxed">{message.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
