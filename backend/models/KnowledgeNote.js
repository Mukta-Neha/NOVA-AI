import mongoose from 'mongoose';

const knowledgeNoteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Note title is required'],
      trim: true,
      maxlength: 160,
    },
    subject: {
      type: String,
      trim: true,
      default: 'General CS',
      maxlength: 60,
    },
    tags: {
      type: [String],
      default: [],
    },
    content: {
      type: String,
      required: [true, 'Note content is required'],
      maxlength: 30000,
    },
    source: {
      type: String,
      enum: ['study', 'summarizer', 'resume', 'manual'],
      default: 'manual',
    },
    timeSpentMinutes: {
      type: Number,
      min: 1,
      max: 300,
      default: 15,
    },
  },
  { timestamps: true }
);

knowledgeNoteSchema.index({ userId: 1, updatedAt: -1 });

knowledgeNoteSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const KnowledgeNote = mongoose.model('KnowledgeNote', knowledgeNoteSchema);
export default KnowledgeNote;
