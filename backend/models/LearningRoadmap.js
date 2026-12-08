import mongoose from 'mongoose';

export const DEFAULT_ROADMAP_STAGES = [
  {
    title: 'Java Fundamentals',
    category: 'Core Language',
    description: 'Syntax, data types, control flow, arrays, strings, exception handling, and collections.',
    status: 'pending',
    targetHours: 15,
  },
  {
    title: 'Object-Oriented Programming',
    category: 'Design & OOP',
    description: 'Classes, encapsulation, inheritance, polymorphism, abstraction, interfaces, and SOLID basics.',
    status: 'pending',
    targetHours: 12,
  },
  {
    title: 'Data Structures and Algorithms',
    category: 'Problem Solving',
    description: 'Arrays, linked lists, stacks, queues, trees, graphs, recursion, DP, and complexity analysis.',
    status: 'pending',
    targetHours: 40,
  },
  {
    title: 'DBMS',
    category: 'Core CS',
    description: 'ER modeling, SQL queries, joins, normalization (1NF–BCNF), indexing, ACID, and transactions.',
    status: 'pending',
    targetHours: 14,
  },
  {
    title: 'Operating Systems',
    category: 'Core CS',
    description: 'Processes, threads, CPU scheduling, synchronization, deadlocks, memory management, and paging.',
    status: 'pending',
    targetHours: 14,
  },
  {
    title: 'Computer Networks',
    category: 'Core CS',
    description: 'OSI/TCP-IP models, HTTP/HTTPS, DNS, TCP vs UDP, routing, subnetting, and security fundamentals.',
    status: 'pending',
    targetHours: 12,
  },
  {
    title: 'Technical Interview Preparation',
    category: 'Career & Placements',
    description: 'Mock interviews, resume walkthroughs, project deep dives, system design basics, and HR rounds.',
    status: 'pending',
    targetHours: 20,
  },
];

const roadmapStageSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    category: {
      type: String,
      trim: true,
      default: 'General',
      maxlength: 60,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    status: {
      type: String,
      enum: ['pending', 'in_progress', 'completed'],
      default: 'pending',
    },
    targetHours: {
      type: Number,
      min: 1,
      max: 500,
      default: 10,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { _id: true }
);

const learningRoadmapSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    stages: {
      type: [roadmapStageSchema],
      default: () => DEFAULT_ROADMAP_STAGES.map((s) => ({ ...s })),
    },
  },
  { timestamps: true }
);

learningRoadmapSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const LearningRoadmap = mongoose.model('LearningRoadmap', learningRoadmapSchema);
export default LearningRoadmap;
