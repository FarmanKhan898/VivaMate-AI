import mongoose from 'mongoose';

const flashcardDeckSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 160 },
  subject: { type: String, trim: true, maxlength: 120, default: '' },
  topic: { type: String, trim: true, maxlength: 200, default: '' },
  cards: {
    type: [{
      front: { type: String, required: true, trim: true, maxlength: 2000 },
      back: { type: String, required: true, trim: true, maxlength: 5000 },
      status: { type: String, enum: ['new', 'known', 'review'], default: 'new' },
    }],
    validate: { validator: (cards) => cards.length > 0 && cards.length <= 100, message: 'A deck must contain between 1 and 100 cards.' },
  },
}, { timestamps: true, versionKey: false });

flashcardDeckSchema.index({ userId:  1, updatedAt: -1 });

export default mongoose.models.FlashcardDeck || mongoose.model('FlashcardDeck', flashcardDeckSchema);
