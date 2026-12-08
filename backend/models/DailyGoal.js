import mongoose from 'mongoose';

const goalTaskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    completed: {
      type: Boolean,
      default: false,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const dailyGoalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    dateKey: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/,
    },
    dsaTarget: {
      type: Number,
      min: 0,
      max: 50,
      default: 2,
    },
    dsaCompleted: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    studyMinutesTarget: {
      type: Number,
      min: 0,
      max: 720,
      default: 60,
    },
    studyMinutesCompleted: {
      type: Number,
      min: 0,
      max: 1440,
      default: 0,
    },
    tasks: {
      type: [goalTaskSchema],
      default: [],
    },
  },
  { timestamps: true }
);

dailyGoalSchema.index({ userId: 1, dateKey: 1 }, { unique: true });

dailyGoalSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const DailyGoal = mongoose.model('DailyGoal', dailyGoalSchema);
export default DailyGoal;
