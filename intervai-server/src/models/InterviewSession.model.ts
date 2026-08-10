import mongoose, { Schema, Document } from 'mongoose';

export interface IInterviewSession extends Document {
  candidate_id: string;
  job_title: string;
  job_description: string;
  difficulty: string;
  status: 'pending' | 'in_progress' | 'completed';
  overall_score?: number;
  created_at: Date;
}

const InterviewSessionSchema: Schema = new Schema({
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

export default mongoose.model<IInterviewSession>('InterviewSession', InterviewSessionSchema);
