import mongoose from 'mongoose';

const dsaProblemSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Problem title is required'],
      trim: true,
      maxlength: 160,
    },
    topic: {
      type: String,
      required: [true, 'Topic is required'],
      trim: true,
      maxlength: 60,
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium',
    },
    status: {
      type: String,
      enum: ['solved', 'attempted', 'needs_revision'],
      default: 'solved',
    },
    language: {
      type: String,
      trim: true,
      default: 'Java',
      maxlength: 40,
    },
    timeSpentMinutes: {
      type: Number,
      min: 1,
      max: 600,
      default: 25,
    },
    platform: {
      type: String,
      trim: true,
      default: 'Practice',
      maxlength: 40,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2000,
    },
    practicedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  { timestamps: true }
);

dsaProblemSchema.index({ userId: 1, practicedAt: -1 });
dsaProblemSchema.index({ userId: 1, topic: 1 });

dsaProblemSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const DsaProblem = mongoose.model('DsaProblem', dsaProblemSchema);
export default DsaProblem;
