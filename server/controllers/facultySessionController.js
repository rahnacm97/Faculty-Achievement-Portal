const Achievement = require('../models/Achievement');
const AchievementCategory = require('../models/AchievementCategory');
const CollectionSession = require('../models/CollectionSession');
const UploadedDocument = require('../models/UploadedDocument');
const ReviewHistory = require('../models/ReviewHistory');
const { validateCategoryEntries, summarizeEntry } = require('../utils/categoryDefinitions');
const { saveFile, getFileStream, getFileBuffer, deleteFile } = require('../services/storageService');
const { signFacultySessionToken } = require('../utils/tokens');

const EDITABLE_STATUSES = new Set(['Not Started', 'Draft', 'Rejected']);

function isSemesterOpenForEdit(semester, currentStatus) {
  // Always allow faculty to fix a Rejected or Draft record reopened by admin
  if (currentStatus === 'Rejected') return true;
  if (!semester || !semester.isActive) return false;
  const now = new Date();
  if (semester.openingDate && now < new Date(semester.openingDate)) return false;
  if (semester.closingDate && now > new Date(semester.closingDate)) return false;
  return true;
}

async function buildDashboardPayload(session) {
  const achievements = await Achievement.find({
    collectionSessionId: session._id,
    categoryId: { $in: session.selectedCategories.map((c) => c._id || c) },
  })
    .populate('categoryId')
    .sort({ 'categoryId.displayOrder': 1 })
    .lean();

  const docs = await UploadedDocument.find({
    collectionSessionId: session._id,
  }).lean();

  const docsByAchievement = new Map();
  for (const doc of docs) {
    const key = String(doc.achievementId);
    if (!docsByAchievement.has(key)) docsByAchievement.set(key, []);
    docsByAchievement.get(key).push(doc);
  }

  const orderedCategories = [...(session.selectedCategories || [])].sort(
    (a, b) => (a.displayOrder || 0) - (b.displayOrder || 0)
  );

  const achMap = new Map(achievements.map((a) => [String(a.categoryId._id || a.categoryId), a]));

  const categories = orderedCategories.map((cat) => {
    const ach = achMap.get(String(cat._id));
    const attachedDocs = ach ? docsByAchievement.get(String(ach._id)) || [] : [];
    return {
      achievementId: ach?._id || null,
      category: cat,
      entryCount: Array.isArray(ach?.entries) ? ach.entries.length : 0,
      submissionStatus: ach?.submissionStatus || 'Not Started',
      submittedAt: ach?.submittedAt || null,
      reviewedAt: ach?.reviewedAt || null,
      rejectionRemarks: ach?.rejectionRemarks || '',
      documentCount: attachedDocs.length,
    };
  });

  const stats = {
    totalSelected: categories.length,
    notStarted: 0,
    draft: 0,
    submitted: 0,
    underReview: 0,
    approved: 0,
    rejected: 0,
  };

  for (const item of categories) {
    switch (item.submissionStatus) {
      case 'Not Started':
        stats.notStarted += 1;
        break;
      case 'Draft':
        stats.draft += 1;
        break;
      case 'Submitted':
        stats.submitted += 1;
        break;
      case 'Under Review':
        stats.underReview += 1;
        break;
      case 'Approved':
        stats.approved += 1;
        break;
      case 'Rejected':
        stats.rejected += 1;
        break;
      default:
        break;
    }
  }

  const completedCount = stats.submitted + stats.underReview + stats.approved;
  stats.completionPercentage =
    stats.totalSelected > 0 ? Math.round((completedCount / stats.totalSelected) * 100) : 0;

  return {
    session: {
      _id: session._id,
      referenceId: session.referenceId,
      sessionStatus: session.sessionStatus,
      faculty: session.facultySnapshot || session.facultyId,
      academicYear: session.academicYearId,
      semester: session.semesterId,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
    },
    stats,
    categories,
  };
}

exports.getSessionDashboard = async (req, res, next) => {
  try {
    const payload = await buildDashboardPayload(req.collectionSession);
    res.json({
      ...payload,
      verifiedViaResume: Boolean(req.sessionAuth?.verifiedViaResume),
      semesterOpen: isSemesterOpenForEdit(req.collectionSession.semesterId, 'Draft'),
    });
  } catch (err) {
    next(err);
  }
};

exports.updateSelectedCategories = async (req, res, next) => {
  try {
    const session = req.collectionSession;
    const { selectedCategories } = req.body;

    if (!Array.isArray(selectedCategories) || selectedCategories.length === 0) {
      return res.status(400).json({ message: 'Please select at least one category.' });
    }

    const validCats = await AchievementCategory.find({
      _id: { $in: selectedCategories },
      isActive: true,
    });

    if (validCats.length === 0) {
      return res.status(400).json({ message: 'No valid active categories provided.' });
    }

    const requestedIds = new Set(validCats.map((c) => String(c._id)));

    // Prevent removing categories that are already Submitted/Under Review/Approved or have entries
    const existingAchievements = await Achievement.find({ collectionSessionId: session._id });
    for (const ach of existingAchievements) {
      const catStr = String(ach.categoryId);
      if (!requestedIds.has(catStr)) {
        const hasEntries = Array.isArray(ach.entries) && ach.entries.length > 0;
        if (!EDITABLE_STATUSES.has(ach.submissionStatus) || hasEntries) {
          requestedIds.add(catStr);
        }
      }
    }

    const finalCategoryIds = [...requestedIds];
    session.selectedCategories = finalCategoryIds;
    await session.save();

    // Ensure Achievement records exist for newly added categories
    const existingCatIds = new Set(existingAchievements.map((a) => String(a.categoryId)));
    const newCatIds = finalCategoryIds.filter((id) => !existingCatIds.has(id));
    if (newCatIds.length > 0) {
      await Achievement.insertMany(
        newCatIds.map((catId) => ({
          collectionSessionId: session._id,
          facultyId: session.facultyId._id || session.facultyId,
          academicYearId: session.academicYearId._id || session.academicYearId,
          semesterId: session.semesterId._id || session.semesterId,
          categoryId: catId,
          entries: [],
          submissionStatus: 'Not Started',
        }))
      );
    }

    await session.populate('selectedCategories');
    const payload = await buildDashboardPayload(session);
    res.json({
      message: 'Selected categories updated.',
      ...payload,
    });
  } catch (err) {
    next(err);
  }
};

exports.getCategoryDetails = async (req, res, next) => {
  try {
    const session = req.collectionSession;
    const { categoryId } = req.params;

    const category = await AchievementCategory.findById(categoryId).lean();
    if (!category) {
      return res.status(404).json({ message: 'Achievement category not found.' });
    }

    const isSelected = session.selectedCategories.some(
      (c) => String(c._id || c) === String(categoryId)
    );
    if (!isSelected) {
      return res.status(403).json({ message: 'This category is not part of your collection session.' });
    }

    let achievement = await Achievement.findOne({
      collectionSessionId: session._id,
      categoryId,
    }).lean();

    if (!achievement) {
      achievement = await Achievement.create({
        collectionSessionId: session._id,
        facultyId: session.facultyId._id || session.facultyId,
        academicYearId: session.academicYearId._id || session.academicYearId,
        semesterId: session.semesterId._id || session.semesterId,
        categoryId,
        entries: [],
        submissionStatus: 'Not Started',
      });
      achievement = achievement.toObject();
    }

    const [documents, reviewHistory] = await Promise.all([
      UploadedDocument.find({ achievementId: achievement._id }).lean(),
      ReviewHistory.find({ achievementId: achievement._id }).sort({ reviewedAt: -1 }).lean(),
    ]);

    const semesterOpen = isSemesterOpenForEdit(session.semesterId, achievement.submissionStatus);
    const canEdit = EDITABLE_STATUSES.has(achievement.submissionStatus) && semesterOpen;
    const canReopenToEdit =
      achievement.submissionStatus === 'Submitted' &&
      isSemesterOpenForEdit(session.semesterId, 'Draft');

    res.json({
      category,
      achievement,
      documents,
      reviewHistory,
      canEdit,
      canReopenToEdit,
    });
  } catch (err) {
    next(err);
  }
};

exports.saveCategoryDraft = async (req, res, next) => {
  try {
    const session = req.collectionSession;
    const { categoryId } = req.params;
    const { entries } = req.body;

    const achievement = await Achievement.findOne({
      collectionSessionId: session._id,
      categoryId,
    }).populate('categoryId');

    if (!achievement) {
      return res.status(404).json({ message: 'Achievement category record not found.' });
    }

    if (!EDITABLE_STATUSES.has(achievement.submissionStatus)) {
      return res.status(403).json({
        message: `This category is currently "${achievement.submissionStatus}" and cannot be edited unless reopened by the administrator.`,
      });
    }

    if (!isSemesterOpenForEdit(session.semesterId, achievement.submissionStatus)) {
      return res.status(403).json({ message: 'The submission window for this semester is closed.' });
    }

    const validation = validateCategoryEntries(
      achievement.categoryId.slug,
      entries || [],
      true,
      achievement.categoryId.formFields
    );
    if (!validation.valid) {
      return res.status(400).json({ message: validation.errors[0], errors: validation.errors });
    }

    achievement.entries = validation.data;
    if (achievement.submissionStatus === 'Not Started') {
      achievement.submissionStatus = 'Draft';
    } else if (achievement.submissionStatus === 'Rejected') {
      // Keep Rejected or move to Draft while preserving remarks? Move to Draft so progress distinguishes draft saved, keep rejectionRemarks visible
      achievement.submissionStatus = 'Draft';
    }
    await achievement.save();

    res.json({
      message: `${achievement.categoryId.categoryName} saved as draft.`,
      achievement,
    });
  } catch (err) {
    next(err);
  }
};

exports.submitCategory = async (req, res, next) => {
  try {
    const session = req.collectionSession;
    const { categoryId } = req.params;
    const { entries } = req.body;

    const achievement = await Achievement.findOne({
      collectionSessionId: session._id,
      categoryId,
    }).populate('categoryId');

    if (!achievement) {
      return res.status(404).json({ message: 'Achievement category record not found.' });
    }

    if (!EDITABLE_STATUSES.has(achievement.submissionStatus)) {
      return res.status(409).json({
        message: `${achievement.categoryId.categoryName} has already been submitted (${achievement.submissionStatus}).`,
      });
    }

    if (!isSemesterOpenForEdit(session.semesterId, achievement.submissionStatus)) {
      return res.status(403).json({ message: 'The submission window for this semester is closed.' });
    }

    const validation = validateCategoryEntries(
      achievement.categoryId.slug,
      entries || [],
      false,
      achievement.categoryId.formFields
    );
    if (!validation.valid) {
      return res.status(400).json({
        message: validation.errors[0],
        errors: validation.errors,
      });
    }

    achievement.entries = validation.data;
    achievement.submissionStatus = 'Submitted';
    achievement.submittedAt = new Date();
    achievement.rejectionRemarks = '';
    await achievement.save();

    // Check if all selected categories are submitted/under review/approved
    const allAchievements = await Achievement.find({
      collectionSessionId: session._id,
      categoryId: { $in: session.selectedCategories.map((c) => c._id || c) },
    });
    const allDone = allAchievements.every((a) =>
      ['Submitted', 'Under Review', 'Approved'].includes(a.submissionStatus)
    );
    await CollectionSession.updateOne(
      { _id: session._id },
      { $set: { sessionStatus: allDone ? 'completed' : 'active' } }
    );

    res.json({
      message: `${achievement.categoryId.categoryName} submitted successfully.`,
      achievement,
    });
  } catch (err) {
    next(err);
  }
};

exports.uploadCategoryDocuments = async (req, res, next) => {
  try {
    const session = req.collectionSession;
    const { categoryId } = req.params;
    const { entryId, fieldName = '' } = req.body;

    if (!entryId) {
      return res.status(400).json({ message: 'entryId is required to attach files.' });
    }
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No files selected for upload.' });
    }

    const achievement = await Achievement.findOne({
      collectionSessionId: session._id,
      categoryId,
    }).populate('categoryId');

    if (!achievement) {
      return res.status(404).json({ message: 'Achievement record not found.' });
    }

    if (!EDITABLE_STATUSES.has(achievement.submissionStatus)) {
      return res.status(403).json({
        message: 'Cannot upload files to a submitted or approved category.',
      });
    }

    const savedDocs = [];
    for (const file of req.files) {
      const saved = await saveFile({
        buffer: file.buffer,
        originalName: file.originalname,
        mimeType: file.mimetype,
        yearLabel: session.academicYearId?.yearLabel || 'year',
        semesterLabel: session.semesterId?.semesterLabel || 'semester',
        facultyCode: session.facultyId?.facultyId || session.facultySnapshot?.facultyId || 'faculty',
        categorySlug: achievement.categoryId?.slug || 'category',
      });

      const doc = await UploadedDocument.create({
        facultyId: session.facultyId?._id || session.facultyId,
        collectionSessionId: session._id,
        achievementId: achievement._id,
        categoryId: achievement.categoryId._id,
        entryId,
        fieldName: String(fieldName || '').trim(),
        originalFileName: file.originalname,
        storedFileName: saved.storedFileName,
        fileType: file.mimetype,
        fileExtension: saved.fileExtension,
        fileSize: file.size,
        storageProvider: saved.storageProvider,
        storagePath: saved.storagePath,
        cloudinaryPublicId: saved.cloudinaryPublicId,
      });
      savedDocs.push(doc);
    }

    res.status(201).json({
      message: `${savedDocs.length} file(s) uploaded successfully.`,
      documents: savedDocs,
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteDocument = async (req, res, next) => {
  try {
    const session = req.collectionSession;
    const { documentId } = req.params;

    const doc = await UploadedDocument.findOne({
      _id: documentId,
      collectionSessionId: session._id,
    });

    if (!doc) {
      return res.status(404).json({ message: 'Document not found.' });
    }

    const achievement = await Achievement.findById(doc.achievementId);
    if (achievement && !EDITABLE_STATUSES.has(achievement.submissionStatus)) {
      return res.status(403).json({
        message: 'Cannot remove files after category submission.',
      });
    }

    await deleteFile(doc);
    await UploadedDocument.deleteOne({ _id: doc._id });

    if (achievement && Array.isArray(achievement.entries)) {
      achievement.entries = achievement.entries.map((entry) => {
        if (entry.entryId === doc.entryId) {
          const updated = { ...entry };
          if (Array.isArray(updated.attachments)) {
            updated.attachments = updated.attachments.filter((id) => String(id) !== String(doc._id));
          }
          if (doc.fieldName && Array.isArray(updated[doc.fieldName])) {
            updated[doc.fieldName] = updated[doc.fieldName].filter(
              (id) => String(id) !== String(doc._id)
            );
          }
          return updated;
        }
        return entry;
      });
      await achievement.save();
    }

    res.json({ message: 'Document removed successfully.', documentId: doc._id });
  } catch (err) {
    next(err);
  }
};

exports.downloadDocument = async (req, res, next) => {
  try {
    const session = req.collectionSession;
    const { documentId } = req.params;

    const doc = await UploadedDocument.findOne({
      _id: documentId,
      collectionSessionId: session._id,
    });

    if (!doc) {
      return res.status(404).json({ message: 'Document not found.' });
    }

    const disposition = req.query.download === '1' ? 'attachment' : 'inline';
    res.setHeader('Content-Type', doc.fileType);
    res.setHeader(
      'Content-Disposition',
      `${disposition}; filename="${encodeURIComponent(doc.originalFileName)}"`
    );

    if (doc.storageProvider === 'cloudinary') {
      const buffer = await getFileBuffer(doc);
      return res.send(buffer);
    }

    const stream = await getFileStream(doc);
    stream.on('error', next);
    stream.pipe(res);
  } catch (err) {
    next(err);
  }
};

exports.getSessionSummary = async (req, res, next) => {
  try {
    const session = req.collectionSession;
    const dashboard = await buildDashboardPayload(session);
    const achievements = await Achievement.find({
      collectionSessionId: session._id,
      categoryId: { $in: session.selectedCategories.map((c) => c._id || c) },
    })
      .populate('categoryId')
      .lean();

    const docs = await UploadedDocument.find({
      collectionSessionId: session._id,
    }).lean();

    res.json({
      ...dashboard,
      achievements,
      documents: docs,
    });
  } catch (err) {
    next(err);
  }
};

exports.reopenSubmittedCategory = async (req, res, next) => {
  try {
    const session = req.collectionSession;
    const { categoryId } = req.params;

    const achievement = await Achievement.findOne({
      collectionSessionId: session._id,
      categoryId,
    }).populate('categoryId');

    if (!achievement) {
      return res.status(404).json({ message: 'Achievement category record not found.' });
    }

    if (achievement.submissionStatus !== 'Submitted') {
      return res.status(403).json({
        message: `Only categories with status "Submitted" can be reopened by faculty (current status: ${achievement.submissionStatus}).`,
      });
    }

    if (!isSemesterOpenForEdit(session.semesterId, 'Draft')) {
      return res.status(403).json({
        message: 'The submission window for this semester is closed. Contact the administrator to reopen this record.',
      });
    }

    achievement.submissionStatus = 'Draft';
    await achievement.save();

    if (session.sessionStatus === 'completed') {
      await CollectionSession.updateOne({ _id: session._id }, { $set: { sessionStatus: 'active' } });
    }

    res.json({
      message: `${achievement.categoryId.categoryName} reopened to Draft. You can now edit or add more entries and resubmit.`,
      achievement,
    });
  } catch (err) {
    next(err);
  }
};

exports.getPreviousSemestersHistory = async (req, res, next) => {
  try {
    const facultyObjectId = req.collectionSession.facultyId._id || req.collectionSession.facultyId;

    const sessions = await CollectionSession.find({ facultyId: facultyObjectId })
      .populate('academicYearId')
      .populate('semesterId')
      .populate('selectedCategories')
      .sort({ createdAt: -1 })
      .lean();

    const sessionIds = sessions.map((s) => s._id);
    const achievements = await Achievement.find({ collectionSessionId: { $in: sessionIds } })
      .populate('categoryId')
      .lean();

    const achBySession = new Map();
    for (const a of achievements) {
      const key = String(a.collectionSessionId);
      if (!achBySession.has(key)) achBySession.set(key, []);
      achBySession.get(key).push({
        _id: a._id,
        category: a.categoryId,
        submissionStatus: a.submissionStatus,
        submittedAt: a.submittedAt,
        rejectionRemarks: a.rejectionRemarks || '',
        entryCount: Array.isArray(a.entries) ? a.entries.length : 0,
        entries: (a.entries || []).map((entry) => ({
          entryId: entry.entryId,
          ...summarizeEntry(a.categoryId?.slug, entry, a.categoryId?.formFields),
        })),
      });
    }

    const history = sessions.map((s) => {
      const sAchs = achBySession.get(String(s._id)) || [];
      const semesterOpen = isSemesterOpenForEdit(s.semesterId, 'Draft');
      const hasEditableCategories = sAchs.some(
        (a) =>
          a.submissionStatus === 'Rejected' ||
          (semesterOpen && ['Not Started', 'Draft', 'Submitted'].includes(a.submissionStatus))
      );

      return {
        _id: s._id,
        referenceId: s.referenceId,
        isCurrentSession: String(s._id) === String(req.collectionSession._id),
        sessionStatus: s.sessionStatus,
        academicYear: s.academicYearId,
        semester: s.semesterId,
        semesterOpen,
        hasEditableCategories,
        createdAt: s.createdAt,
        categories: sAchs,
      };
    });

    res.json({
      faculty: req.collectionSession.facultySnapshot || req.collectionSession.facultyId,
      history,
    });
  } catch (err) {
    next(err);
  }
};

exports.switchToSession = async (req, res, next) => {
  try {
    const { targetSessionId } = req.body;
    const facultyObjectId = req.collectionSession.facultyId._id || req.collectionSession.facultyId;

    const target = await CollectionSession.findOne({
      _id: targetSessionId,
      facultyId: facultyObjectId,
    })
      .populate('academicYearId')
      .populate('semesterId');

    if (!target) {
      return res.status(404).json({ message: 'Target semester collection session not found.' });
    }
    if (target.sessionStatus === 'closed') {
      return res.status(403).json({ message: 'This collection session has been closed by the administrator.' });
    }

    const sessionToken = signFacultySessionToken(target, { verifiedViaResume: true });
    res.json({
      message: `Switched to ${target.semesterId?.semesterLabel || target.referenceId}`,
      sessionToken,
      referenceId: target.referenceId,
    });
  } catch (err) {
    next(err);
  }
};

