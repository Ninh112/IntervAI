import mongoose, { Schema, Document } from 'mongoose';

export interface IQuestion extends Document {
  set_id: mongoose.Types.ObjectId;
  question_text: string;
  category: 'Technical' | 'Behavioral' | 'System Design';
  expected_keywords: string[];
}

const QuestionSchema: Schema = new Schema({
  set_id: { type: Schema.Types.ObjectId, ref: 'InterviewSet', required: true },
  question_text: { type: String, required: true },
  category: { type: String, required: true },
  expected_keywords: { type: [String], default: [] }
});

export default mongoose.model<IQuestion>('Question', QuestionSchema);