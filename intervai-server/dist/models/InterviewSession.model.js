import mongoose, { Schema, Document } from 'mongoose';
const InterviewSessionSchema = new Schema({
    candidate_id: { type: String, required: true, default: 'guest' },
    job_title: { type: String, required: true },
    job_description: { type: String, required: true },
    difficulty: { type: String, required: true },
    status: {
        type: String,
        enum: ['pending', 'in_progress', 'completed'],
        default: 'pending',
    },
    overall_score: { type: Number, default: 0 },
    created_at: { type: Date, default: Date.now },
});
export default mongoose.model('InterviewSession', InterviewSessionSchema);
//# sourceMappingURL=InterviewSession.model.js.map