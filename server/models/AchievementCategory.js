const mongoose = require('mongoose');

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
  },
  {
    timestamps: true,
  }
);

achievementCategorySchema.index({ displayOrder: 1 });

module.exports = mongoose.model('AchievementCategory', achievementCategorySchema);

