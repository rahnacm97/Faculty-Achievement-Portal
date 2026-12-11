const mongoose = require('mongoose');

const collectionSessionSchema = new mongoose.Schema(
  {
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
    selectedCategories: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'AchievementCategory',
      },
    ],
    referenceId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    resumeTokenHash: {
      type: String,
      required: true,
      select: false,
    },
    facultySnapshot: {
      facultyName: String,
      facultyId: String,
      designation: String,
      department: String,
      email: String,
      contactNumber: String,
    },
    sessionStatus: {
      type: String,
      enum: ['active', 'completed', 'closed'],
      default: 'active',
    },
  },
  {
    timestamps: true,
  }
);

// Enforces one collection session per faculty member per academic year and semester
collectionSessionSchema.index({ facultyId: 1, academicYearId: 1, semesterId: 1 }, { unique: true });

module.exports = mongoose.model('CollectionSession', collectionSessionSchema);

