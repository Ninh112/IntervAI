import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const apiKey = process.env.INTERVAI_API_KEY || process.env.OPENAI_API_KEY || process.env.BAZAARLINK_API_KEY;
const baseURL = process.env.INTERVAI_BASE_URL || 'https://bazaarlink.ai/api/v1';

if (!apiKey) {
  console.warn('⚠️ Missing INTERVAI_API_KEY (or OPENAI_API_KEY) in environment.');
}

export const AI_CHAT_MODEL = process.env.INTERVAI_CHAT_MODEL || 'auto:free';
export const AI_STRONG_MODEL = process.env.INTERVAI_STRONG_MODEL || 'auto:free';
export const AI_TRANSCRIBE_MODEL = process.env.INTERVAI_TRANSCRIBE_MODEL || 'whisper-1';

export const openai = new OpenAI({
  apiKey,
  baseURL,
});
