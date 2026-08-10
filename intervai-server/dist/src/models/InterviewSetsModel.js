import mongoose, { Schema, Document } from 'mongoose';
const InterviewSetSchema = new Schema({
    user_id: { type: String, required: true, default: 'anonymous_user' },
    title: { type: String, required: true },
    job_description: { type: String, required: true },
    difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' },
    questions_count: { type: Number, default: 0 },
    created_at: { type: Date, default: Date.now }
});
export default mongoose.model('InterviewSet', InterviewSetSchema);
//# sourceMappingURL=InterviewSetsModel.js.map