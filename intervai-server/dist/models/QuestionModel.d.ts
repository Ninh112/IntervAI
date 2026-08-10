import mongoose, { Document } from 'mongoose';
export interface IQuestion extends Document {
    set_id: mongoose.Types.ObjectId;
    question_text: string;
    category: 'Technical' | 'Behavioral' | 'System Design';
    expected_keywords: string[];
}
declare const _default: mongoose.Model<IQuestion, {}, {}, {}, Document<unknown, {}, IQuestion, {}, mongoose.DefaultSchemaOptions> & IQuestion & Required<{
    _id: mongoose.Types.ObjectId;
}> & {
    __v: number;
} & {
    id: string;
}, any, IQuestion>;
export default _default;
//# sourceMappingURL=QuestionModel.d.ts.map