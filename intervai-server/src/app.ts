import http from 'http';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Server as SocketIOServer } from 'socket.io';
import interviewSetRoutes from './routes/InterviewSetRoutes.js';
import sessionRoutes from './routes/session.routes.js';
import questionBankRoutes from './routes/questionBank.routes.js';
import authRoutes from './routes/auth.routes.js';
import profileRoutes from './routes/profile.routes.js';
import InterviewSession from './models/InterviewSession.model.js';
import InteractionLog from './models/InteractionLog.model.js';
import { redis } from './config/redis.js';
import { generateNextTurn } from './utils/interviewEngine.js';
import { verifyAuthToken } from './middleware/auth.js';
import { uploadsRoot } from './controllers/profile.controller.js';

dotenv.config();

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  credentials: true,
}));
app.use(express.json());
app.use('/uploads', express.static(uploadsRoot));

app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/interview-sets', interviewSetRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/question-bank', questionBankRoutes);

app.get('/api/health', (req, res) => res.status(200).json({ success: true, message: 'IntervAI backend is healthy.' }));

const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

io.on('connection', (socket) => {
  console.log(`🟢 Socket connected: ${socket.id}`);

  const getSocketUserId = () => {
    try {
      const token = String(socket.handshake.auth?.token || '');
      if (!token) return null;
      return verifyAuthToken(token).id;
    } catch {
      return null;
    }
  };

  socket.on('join_interview', async (sessionId: string) => {
    if (!sessionId) {
      socket.emit('ai_error', { message: 'sessionId is required to join interview room.' });
      return;
    }

    const userId = getSocketUserId();
    if (!userId) {
      socket.emit('ai_error', { message: 'Authentication required to join interview.' });
      return;
    }

    const session = await InterviewSession.findOne({ _id: sessionId, candidate_id: userId }).lean();
    if (!session) {
      socket.emit('ai_error', { message: 'Interview session not found.' });
      return;
    }

    socket.join(sessionId);
    console.log(`🔷 Socket ${socket.id} joined session room ${sessionId}`);
  });

  socket.on('submit_audio_transcript', async (payload: { sessionId: string; transcript: string }) => {
    try {
      const { sessionId, transcript } = payload || {};
      if (!sessionId || !transcript) {
        socket.emit('ai_error', { message: 'sessionId and transcript are required.' });
        return;
      }

      const userId = getSocketUserId();
      if (!userId) {
        socket.emit('ai_error', { message: 'Authentication required.' });
        return;
      }

      const session = await InterviewSession.findOne({ _id: sessionId, candidate_id: userId });
      if (!session) {
        socket.emit('ai_error', { message: 'Interview session not found.' });
        return;
      }

      const history = await InteractionLog.find({ session_id: sessionId }).sort({ turn_number: 1 }).lean();
      const answeredTurns = history.filter((turn) => turn.turn_number >= 1);
      const historyText = history
        .map((turn: { ai_question: string; user_answer_transcript: string; ai_feedback: string; score?: number; turn_number: number }) => {
          return `Turn ${turn.turn_number}:
Question: ${turn.ai_question}
Answer: ${turn.user_answer_transcript || '(opening)'}
Feedback: ${turn.ai_feedback}
Score: ${turn.score ?? 0}`;
        })
        .join('\n\n');

      const turnNumber = answeredTurns.length + 1;
      const next = await generateNextTurn(
        {
          profession: session.profession || 'IT',
          jobTitle: session.job_title,
          jobDescription: session.job_description,
          difficulty: session.difficulty,
          cvText: session.cv_text || '',
          questionPrompts: session.question_prompts || [],
          candidateProfile: session.candidate_profile,
          interviewStrategy: session.interview_strategy,
        },
        historyText,
        transcript,
        turnNumber
      );

      await InteractionLog.create({
        session_id: session._id,
        turn_number: turnNumber,
        ai_question: next.nextQuestion,
        user_answer_transcript: transcript,
        ai_feedback: next.feedback,
        score: next.score,
      });

      const updatedOverall =
        ((session.overall_score || 0) * answeredTurns.length + next.score) / turnNumber;
      session.overall_score = Number(updatedOverall.toFixed(2));
      await session.save();

      try {
        await redis.set(
          `session_state_${sessionId}`,
          JSON.stringify({
            sessionId,
            status: session.status,
            overall_score: session.overall_score,
            last_turn: turnNumber,
          }),
          { ex: 86400 }
        );
      } catch (cacheError) {
        console.warn('Unable to cache session state after transcript:', cacheError);
      }

      io.to(sessionId).emit('ai_response', {
        nextQuestion: next.nextQuestion,
        feedback: next.feedback,
        score: next.score,
        usedFallbackAi: next.usedFallback,
      });
    } catch (error: any) {
      console.error('❌ Socket submit_audio_transcript error:', error);
      socket.emit('ai_error', { message: error.message || 'Internal server error' });
    }
  });

  socket.on('disconnect', (reason) => {
    console.log(`🔴 Socket disconnected: ${socket.id} (${reason})`);
  });
});

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error('❌ Missing MONGODB_URI in environment variables.');
  process.exit(1);
}

mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ Connected to MongoDB Atlas'))
  .catch((err) => {
    console.error('❌ MongoDB Connection Error:', err);
    process.exit(1);
  });

const PORT = process.env.PORT ? Number(process.env.PORT) : 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
});
