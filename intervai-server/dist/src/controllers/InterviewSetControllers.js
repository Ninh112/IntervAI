import OpenAI from 'openai';
import crypto from 'crypto';
import InterviewSet from '../models/InterviewSetsModel.js';
import Question from '../models/QuestionModel.js';
import { redis } from '../config/redis.js';
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
// Hàm băm JD để tạo key cho Redis (tránh key quá dài)
const generateHash = (text) => crypto.createHash('md5').update(text).digest('hex');
export const generateSetFromJD = async (req, res) => {
    try {
        const { title, jobDescription, difficulty, numQuestions = 5 } = req.body;
        if (!jobDescription) {
            res.status(400).json({ success: false, message: 'Job Description is required' });
            return;
        }
        // 1. Tạo Hash Key cho JD để kiểm tra Cache
        const cacheKey = `jd_set_${generateHash(jobDescription)}_${difficulty}_${numQuestions}`;
        const cachedData = await redis.get(cacheKey);
        let questionsData;
        // 2. Kiểm tra Cache. Nếu có, dùng luôn để tiết kiệm tiền gọi OpenAI
        if (cachedData) {
            console.log('⚡ Fetched questions from Upstash Redis Cache');
            questionsData = typeof cachedData === 'string' ? JSON.parse(cachedData) : cachedData;
        }
        else {
            console.log('🤖 Generating new questions from OpenAI...');
            // 3. Xây dựng Prompt ép OpenAI trả về định dạng JSON chuẩn
            const prompt = `
        Bạn là một chuyên gia tuyển dụng cấp cao (Technical Interviewer). 
        Hãy đọc kỹ bản Mô tả công việc (Job Description) sau đây và tạo ra đúng ${numQuestions} câu hỏi phỏng vấn.
        Độ khó yêu cầu: ${difficulty}.
        
        Job Description:
        "${jobDescription}"
        
        YÊU CẦU ĐẦU RA BẮT BUỘC LÀ ĐỊNH DẠNG JSON. Không bao gồm markdown format (\`\`\`json).
        Cấu trúc JSON như sau:
        {
          "questions": [
            {
              "question_text": "Nội dung câu hỏi...",
              "category": "Technical" hoặc "Behavioral" hoặc "System Design",
              "expected_keywords": ["từ khóa 1", "từ khóa 2", "từ khóa 3"]
            }
          ]
        }
      `;
            // Gọi GPT-4o-mini (nhanh, rẻ và đủ thông minh cho tác vụ này)
            const aiResponse = await openai.chat.completions.create({
                model: "gpt-4o-mini",
                messages: [{ role: "user", content: prompt }],
                response_format: { type: "json_object" } // Ép model trả về JSON object
            });
            const responseContent = aiResponse.choices?.[0]?.message?.content;
            if (!responseContent)
                throw new Error('OpenAI returned empty response');
            const parsedContent = JSON.parse(responseContent);
            questionsData = parsedContent.questions;
            // 4. Lưu kết quả vào Upstash Redis Cache (Hết hạn sau 24h = 86400 giây)
            await redis.set(cacheKey, JSON.stringify(questionsData), { ex: 86400 });
        }
        // 5. Lưu vào MongoDB
        // Lưu thông tin bộ đề
        const newInterviewSet = await InterviewSet.create({
            title: title || 'AI Generated Set',
            job_description: jobDescription,
            difficulty,
            questions_count: questionsData.length
        });
        // Gắn set_id vào từng câu hỏi và lưu hàng loạt
        const questionsToInsert = questionsData.map((q) => ({
            set_id: newInterviewSet._id,
            question_text: q.question_text,
            category: q.category,
            expected_keywords: q.expected_keywords
        }));
        const savedQuestions = await Question.insertMany(questionsToInsert);
        // 6. Trả response về cho Client
        res.status(201).json({
            success: true,
            data: {
                interviewSet: newInterviewSet,
                questions: savedQuestions
            }
        });
    }
    catch (error) {
        console.error('❌ Error generating interview set:', error);
        res.status(500).json({ success: false, message: 'Internal Server Error', error: error.message });
    }
};
//# sourceMappingURL=InterviewSetControllers.js.map