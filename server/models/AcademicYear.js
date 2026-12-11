const mongoose = require('mongoose');

const academicYearSchema = new mongoose.Schema(
  {
    yearLabel: {
      type: String,
      required: true,
      unique: true,
      trim: true,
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

module.exports = mongoose.model('AcademicYear', academicYearSchema);

