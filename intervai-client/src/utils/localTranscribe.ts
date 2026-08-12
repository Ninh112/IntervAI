type Transcriber = (
  input: string | Float32Array,
  options?: Record<string, unknown>
) => Promise<{ text?: string }>;

type TransformersModule = {
  pipeline: (
    task: string,
    model: string,
    options?: Record<string, unknown>
  ) => Promise<Transcriber>;
  env: {
    allowLocalModels: boolean;
    useBrowserCache: boolean;
  };
};

let transformersPromise: Promise<TransformersModule> | null = null;
let transcriberPromise: Promise<Transcriber> | null = null;

const loadTransformers = async () => {
  if (!transformersPromise) {
    // Load from CDN to avoid native sharp install issues on Windows.
    transformersPromise = import(
      /* @vite-ignore */ 'https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/+esm'
    ) as Promise<TransformersModule>;
  }

  const transformers = await transformersPromise;
  transformers.env.allowLocalModels = false;
  transformers.env.useBrowserCache = true;
  return transformers;
};

const getTranscriber = async () => {
  if (!transcriberPromise) {
    transcriberPromise = (async () => {
      const transformers = await loadTransformers();
      return transformers.pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny', {
        // quantized model is smaller/faster in-browser
        quantized: true,
      });
    })();
  }
  return transcriberPromise;
};

export const preloadLocalTranscriber = async () => {
  await getTranscriber();
};

const languageFromSpeechLang = (speechLang: string) => {
  const normalized = (speechLang || 'en-US').toLowerCase();
  if (normalized.startsWith('vi')) return 'vietnamese';
  if (normalized.startsWith('en')) return 'english';
  return undefined;
};

export const transcribeAudioBlobLocally = async (blob: Blob, speechLang = 'en-US') => {
  if (!blob?.size) return '';

  const url = URL.createObjectURL(blob);
  try {
    const transcriber = await getTranscriber();
    const language = languageFromSpeechLang(speechLang);
    const result = await transcriber(url, {
      language,
      task: 'transcribe',
      chunk_length_s: 20,
      stride_length_s: 3,
    });
    return String(result?.text || '').trim();
  } finally {
    URL.revokeObjectURL(url);
  }
};
