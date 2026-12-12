const mongoose = require('mongoose');

const formFieldSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['text', 'textarea', 'number', 'date', 'url', 'select', 'radio', 'checkbox', 'file'],
      default: 'text',
    },
    required: { type: Boolean, default: false },
    options: [{ type: String, trim: true }],
    placeholder: { type: String, default: '', trim: true },
    fullWidth: { type: Boolean, default: false },
  },
  { _id: false }
);

const achievementCategorySchema = new mongoose.Schema(
  {
    categoryName: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    categoryDescription: {
      type: String,
      required: true,
      trim: true,
    },
    categoryIcon: {
      type: String,
      default: 'Award',
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    allowSupportingDocuments: {
      type: Boolean,
      default: true,
    },
    documentLabel: {
      type: String,
      default: 'Supporting Document',
      trim: true,
    },
    formFields: {
      type: [formFieldSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

achievementCategorySchema.index({ displayOrder: 1 });

module.exports = mongoose.model('AchievementCategory', achievementCategorySchema);

