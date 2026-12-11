const mongoose = require('mongoose');

const achievementSchema = new mongoose.Schema(
  {
    collectionSessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CollectionSession',
      required: true,
    },
    facultyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Faculty',
      required: true,
    },
    academicYearId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AcademicYear',
      required: true,
    },
    semesterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Semester',
      required: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AchievementCategory',
      required: true,
    },
    entries: [
      {
        type: mongoose.Schema.Types.Mixed,
      },
    ],
    submissionStatus: {
      type: String,
      enum: ['Not Started', 'Draft', 'Submitted', 'Under Review', 'Approved', 'Rejected'],
      default: 'Not Started',
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
    rejectionRemarks: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent accidental duplicate category submissions per collection session
achievementSchema.index({ collectionSessionId: 1, categoryId: 1 }, { unique: true });
achievementSchema.index({ academicYearId: 1, semesterId: 1, categoryId: 1, submissionStatus: 1 });
achievementSchema.index({ facultyId: 1, semesterId: 1 });

module.exports = mongoose.model('Achievement', achievementSchema);

