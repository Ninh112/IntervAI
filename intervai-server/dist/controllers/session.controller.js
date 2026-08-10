import OpenAI from 'openai';
import InterviewSession from '../models/InterviewSession.model.js';
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
export const startInterviewSession = async (req, res) => {
    try {
        const { jobTitle, jobDescription, difficulty } = req.body;
        if (!jobTitle || !jobDescription || !difficulty) {
            res.status(400).json({ success: false, message: 'jobTitle, jobDescription, and difficulty are required.' });
            return;
        }
        const prompt = `You are an intelligent interview coach that will later act as a dynamic AI interviewer. Analyze the following job title and job description, then produce a candidate profile and interview strategy that will guide future interview turns. Do NOT generate the full interview questions yet. Provide an initial greeting or opening prompt to begin the interview.

Job Title: ${jobTitle}
Job Description:
${jobDescription}

Return the response as a JSON object with these keys:
- profile: a short candidate persona summary
- strategy: the interview approach and what to focus on during the interview
- initial_greeting: a friendly opening message or first question to kick off the session
`;
        const aiResponse = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [
                {
                    role: 'system',
                    content: 'You are an expert AI interviewer coach. Your goal is to analyze a job description and produce a candidate profile and interview strategy to guide a future interactive interview.',
                },
                { role: 'user', content: prompt },
            ],
            response_format: { type: 'json_object' },
        });
        const rawContent = aiResponse.choices?.[0]?.message?.content;
        if (!rawContent) {
            throw new Error('OpenAI returned an empty response.');
        }
        const parsed = typeof rawContent === 'string' ? JSON.parse(rawContent) : rawContent;
        const profile = parsed.profile || '';
        const strategy = parsed.strategy || '';
        const initialGreeting = parsed.initial_greeting || 'Hi there! Let us begin your interview.';
        const interviewSession = await InterviewSession.create({
            candidate_id: 'guest',
            job_title: jobTitle,
            job_description: jobDescription,
            difficulty,
            status: 'in_progress',
            overall_score: 0,
        });
        res.status(201).json({
            success: true,
            data: {
                sessionId: interviewSession._id,
                profile,
                strategy,
                initialGreeting,
            },
        });
    }
    catch (error) {
        console.error('❌ Error starting interview session:', error);
        res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
    }
};
//# sourceMappingURL=session.controller.js.map