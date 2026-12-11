const mongoose = require('mongoose');

const semesterSchema = new mongoose.Schema(
  {
    academicYearId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AcademicYear',
      required: true,
    },
    semesterName: {
      type: String,
      required: true,
      trim: true,
    },
    semesterLabel: {
      type: String,
      required: true,
      trim: true,
    },
    openingDate: {
      type: Date,
      default: null,
    },
    closingDate: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

semesterSchema.index({ academicYearId: 1, semesterName: 1 }, { unique: true });

module.exports = mongoose.model('Semester', semesterSchema);

