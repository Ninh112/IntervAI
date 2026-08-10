import http from 'http';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Server as SocketIOServer } from 'socket.io';
import OpenAI from 'openai';
import interviewSetRoutes from './routes/InterviewSetRoutes.js';
import sessionRoutes from './routes/session.routes.js';
import InterviewSession from './models/InterviewSession.model.js';
import InteractionLog from './models/InteractionLog.model.js';
dotenv.config();
const app = express();
app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
}));
app.use(express.json());
app.use('/api/interview-sets', interviewSetRoutes);
app.use('/api/sessions', sessionRoutes);
const server = http.createServer(app);
const io = new SocketIOServer(server, {
    cors: {
        origin: process.env.CLIENT_URL || 'http://localhost:5173',
        methods: ['GET', 'POST'],
        credentials: true,
    },
});
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
io.on('connection', (socket) => {
    console.log(`🟢 Socket connected: ${socket.id}`);
    socket.on('join_interview', async (sessionId) => {
        if (!sessionId) {
            socket.emit('ai_error', { message: 'sessionId is required to join interview room.' });
            return;
        }
        socket.join(sessionId);
        console.log(`🔷 Socket ${socket.id} joined session room ${sessionId}`);
    });
    socket.on('submit_audio_transcript', async (payload) => {
        try {
            const { sessionId, transcript } = payload || {};
            if (!sessionId || !transcript) {
                socket.emit('ai_error', { message: 'sessionId and transcript are required.' });
                return;
            }
            const session = await InterviewSession.findById(sessionId);
            if (!session) {
                socket.emit('ai_error', { message: 'Interview session not found.' });
                return;
            }
            const history = await InteractionLog.find({ session_id: sessionId }).sort({ turn_number: 1 }).lean();
            const historyText = history.map((turn) => {
                return `Turn ${turn.turn_number}:
Question: ${turn.ai_question}
Answer: ${turn.user_answer_transcript}
Feedback: ${turn.ai_feedback}
Score: ${turn.score ?? 0}`;
            }).join('\n\n');
            const systemPrompt = `Act as an expert technical interviewer. You are conducting a timed mock interview with a candidate. Use the job context and previous interview history to evaluate the latest answer, provide constructive feedback, score the answer on a scale of 1 to 10, and produce the next question to continue the interview.

Job Title: ${session.job_title}
Job Description: ${session.job_description}
Difficulty: ${session.difficulty}

Your response must be valid JSON with keys: feedback, score, next_question. Do not include any explanatory text outside of the JSON object.`;
            const userPrompt = `Here is the conversation history so far:\n${historyText || 'No prior turns.'}\n\nCandidate transcript for this turn:\n${transcript}\n\nEvaluate the answer and return only JSON.`;
            const aiResponse = await openai.chat.completions.create({
                model: 'gpt-4o',
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt },
                ],
                temperature: 0.7,
                max_tokens: 500,
                response_format: { type: 'json_object' },
            });
            const content = aiResponse.choices?.[0]?.message?.content;
            if (!content) {
                throw new Error('OpenAI returned an empty response.');
            }
            const parsed = typeof content === 'string' ? JSON.parse(content) : content;
            const feedback = parsed.feedback || 'No feedback generated.';
            const score = Number.isFinite(parsed.score) ? Number(parsed.score) : 0;
            const nextQuestion = parsed.next_question || 'Thank you. What would you like to discuss next?';
            const turnNumber = history.length + 1;
            await InteractionLog.create({
                session_id: session._id,
                turn_number: turnNumber,
                ai_question: nextQuestion,
                user_answer_transcript: transcript,
                ai_feedback: feedback,
                score,
            });
            const updatedOverall = ((session.overall_score || 0) * history.length + score) / (history.length + 1);
            session.overall_score = Number(updatedOverall.toFixed(2));
            await session.save();
            io.to(sessionId).emit('ai_response', {
                nextQuestion,
                feedback,
                score,
            });
        }
        catch (error) {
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
//# sourceMappingURL=app.js.map