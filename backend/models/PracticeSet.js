import mongoose from 'mongoose';

const practiceSetSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  subject: { type: String, required: true, trim: true, maxlength: 120 },
  topic: { type: String, required: true, trim: true, maxlength: 180 },
  difficulty: { type: String, enum: ['Easy', 'Beginner', 'Medium', 'Hard'], default: 'Medium' },
  language: { type: String, default: 'English', maxlength: 40 },
  questions: { type: [mongoose.Schema.Types.Mixed], required: true },
}, { timestamps: true, versionKey: false, toJSON: { transform(_doc, result) { result.id = result._id.toString(); delete result._id; delete result.userId; } } });

practiceSetSchema.index({ userId: 1, createdAt: -1 });
export default mongoose.models.PracticeSet || mongoose.model('PracticeSet', practiceSetSchema);
