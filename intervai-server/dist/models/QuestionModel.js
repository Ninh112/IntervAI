import mongoose, { Schema, Document } from 'mongoose';
const QuestionSchema = new Schema({
    set_id: { type: Schema.Types.ObjectId, ref: 'InterviewSet', required: true },
    question_text: { type: String, required: true },
    category: { type: String, required: true },
    expected_keywords: { type: [String], default: [] }
});
export default mongoose.model('Question', QuestionSchema);
//# sourceMappingURL=QuestionModel.js.map