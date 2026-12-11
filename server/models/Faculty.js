const mongoose = require('mongoose');

const facultySchema = new mongoose.Schema(
  {
    facultyName: {
      type: String,
      required: true,
      trim: true,
    },
    facultyId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    designation: {
      type: String,
      required: true,
      trim: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    contactNumber: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

facultySchema.index({ department: 1, facultyName: 1 });
facultySchema.index({ email: 1 });

module.exports = mongoose.model('Faculty', facultySchema);

