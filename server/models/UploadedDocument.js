const mongoose = require('mongoose');

const uploadedDocumentSchema = new mongoose.Schema(
  {
    facultyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Faculty',
      required: true,
    },
    collectionSessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CollectionSession',
      required: true,
    },
    achievementId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Achievement',
      required: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AchievementCategory',
      required: true,
    },
    entryId: {
      type: String,
      required: true,
    },
    fieldName: {
      type: String,
      default: '',
      trim: true,
    },
    originalFileName: {
      type: String,
      required: true,
    },
    storedFileName: {
      type: String,
      required: true,
    },
    fileType: {
      type: String,
      required: true,
    },
    fileExtension: {
      type: String,
      required: true,
    },
    fileSize: {
      type: Number,
      required: true,
    },
    storageProvider: {
      type: String,
      enum: ['local', 'cloudinary', 'gridfs'],
      default: 'local',
    },
    storagePath: {
      type: String,
      required: true,
    },
    cloudinaryPublicId: {
      type: String,
      default: '',
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  }
);

uploadedDocumentSchema.index({ achievementId: 1, entryId: 1 });
uploadedDocumentSchema.index({ collectionSessionId: 1 });

module.exports = mongoose.model('UploadedDocument', uploadedDocumentSchema);

