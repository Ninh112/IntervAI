import mongoose, { Schema, Document } from 'mongoose';

export interface IInteractionLog extends Document {
  session_id: mongoose.Types.ObjectId;
  turn_number: number;
  ai_question: string;
  user_answer_transcript: string;
  ai_feedback: string;
  score?: number;
}

const InteractionLogSchema: Schema = new Schema({
  session_id: { type: Schema.Types.ObjectId, ref: 'InterviewSession', required: true },
  turn_number: { type: Number, required: true },
  ai_question: { type: String, required: true },
  user_answer_transcript: { type: String, default: '' },
  ai_feedback: { type: String, default: '' },
  score: { type: Number, default: 0 },
});

export default mongoose.model<IInteractionLog>('InteractionLog', InteractionLogSchema);
