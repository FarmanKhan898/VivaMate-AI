import mongoose from 'mongoose';

const quizSetSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  subject: { type: String, required: true, trim: true, maxlength: 160 },
  topic: { type: String, required: true, trim: true, maxlength: 200 },
  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' },
  language: { type: String, trim: true, maxlength: 40, default: 'English' },
  questions: { type: [mongoose.Schema.Types.Mixed], required: true, validate: (questions) => questions.length >= 3 && questions.length <= 15 },
}, { timestamps: true, versionKey: false });

quizSetSchema.index({ userId: 1, updatedAt: -1 });
export default mongoose.models.QuizSet || mongoose.model('QuizSet', quizSetSchema);
