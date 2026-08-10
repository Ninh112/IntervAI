import mongoose, { Schema, Document } from 'mongoose';
const InteractionLogSchema = new Schema({
    session_id: { type: Schema.Types.ObjectId, ref: 'InterviewSession', required: true },
    turn_number: { type: Number, required: true },
    ai_question: { type: String, required: true },
    user_answer_transcript: { type: String, default: '' },
    ai_feedback: { type: String, default: '' },
    score: { type: Number, default: 0 },
});
export default mongoose.model('InteractionLog', InteractionLogSchema);
//# sourceMappingURL=InteractionLog.model.js.map