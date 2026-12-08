import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    theme: {
      type: String,
      enum: ['dark', 'light'],
      default: 'dark',
    },
    defaultModel: {
      type: String,
      trim: true,
      default: '',
    },
    systemInstructions: {
      type: String,
      trim: true,
      maxlength: [2000, 'System instructions cannot exceed 2000 characters'],
      default: '',
    },
    streamResponses: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

settingsSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const Settings = mongoose.model('Settings', settingsSchema);
export default Settings;
