import mongoose from 'mongoose';

const interviewSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    topic: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    role: {
      type: String,
      trim: true,
      default: 'Software Engineer',
      maxlength: 120,
    },
    score: {
      type: Number,
      min: 0,
      max: 100,
      required: true,
    },
    feedback: {
      type: String,
      trim: true,
      default: '',
      maxlength: 4000,
    },
    weakAreas: {
      type: [String],
      default: [],
    },
    durationMinutes: {
      type: Number,
      min: 1,
      max: 180,
      default: 15,
    },
    questionsAnswered: {
      type: Number,
      min: 1,
      default: 1,
    },
    completedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true }
);

interviewSessionSchema.index({ userId: 1, completedAt: -1 });

interviewSessionSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const InterviewSession = mongoose.model('InterviewSession', interviewSessionSchema);
export default InterviewSession;
