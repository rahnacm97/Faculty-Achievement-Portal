const archiver = require('archiver');
const { z } = require('zod');
const Achievement = require('../models/Achievement');
const CollectionSession = require('../models/CollectionSession');
const Faculty = require('../models/Faculty');
const UploadedDocument = require('../models/UploadedDocument');
const ReviewHistory = require('../models/ReviewHistory');
const { buildExcelBuffer, buildCsvString } = require('../services/exportService');
const { getFileStream, getFileBuffer, sanitizeSegment } = require('../services/storageService');
const { generateResumeToken, hashResumeToken } = require('../utils/tokens');

async function buildAchievementFilter(query) {
  const filter = {};
  if (query.academicYearId) filter.academicYearId = query.academicYearId;
  if (query.semesterId) filter.semesterId = query.semesterId;
  if (query.categoryId) filter.categoryId = query.categoryId;

  if (query.preset === 'approved') {
    filter.submissionStatus = 'Approved';
  } else if (query.preset === 'pending') {
    filter.submissionStatus = { $in: ['Submitted', 'Under Review'] };
  } else if (query.submissionStatus) {
    if (query.submissionStatus === 'PENDING_REVIEW') {
      filter.submissionStatus = { $in: ['Submitted', 'Under Review'] };
    } else {
      filter.submissionStatus = query.submissionStatus;
    }
  }

  // Faculty-level filtering (department, facultyName, facultyId, search)
  const facultyFilter = {};
  if (query.department) {
    facultyFilter.department = query.department;
  }
  if (query.facultyCode) {
    facultyFilter.facultyId = new RegExp(query.facultyCode.trim(), 'i');
  }
  if (query.facultyName) {
    facultyFilter.facultyName = new RegExp(query.facultyName.trim(), 'i');
  }
  if (query.search) {
    const regex = new RegExp(query.search.trim(), 'i');
    facultyFilter.$or = [
      { facultyName: regex },
      { facultyId: regex },
      { email: regex },
      { department: regex },
    ];
  }

  if (Object.keys(facultyFilter).length > 0) {
    const matchingFaculty = await Faculty.find(facultyFilter).select('_id').lean();
    filter.facultyId = { $in: matchingFaculty.map((f) => f._id) };
  } else if (query.facultyId) {
    filter.facultyId = query.facultyId;
  }

  return filter;
}

exports.getDashboardStats = async (req, res, next) => {
  try {
    const baseFilter = {};
    if (req.query.academicYearId) baseFilter.academicYearId = req.query.academicYearId;
    if (req.query.semesterId) baseFilter.semesterId = req.query.semesterId;

    const [totalFacultyMembers, achievements] = await Promise.all([
      Faculty.countDocuments(),
      Achievement.find(baseFilter)
        .populate('facultyId', 'facultyName facultyId department designation')
        .populate('categoryId', 'categoryName slug formFields')
        .populate('semesterId', 'semesterLabel')
        .populate('academicYearId', 'yearLabel')
        .sort({ updatedAt: -1 })
        .lean(),
    ]);

    let totalAchievementEntries = 0;
    let totalSubmittedCategories = 0;
    let pendingReviews = 0;
    let approvedRecords = 0;
    let rejectedRecords = 0;

    const statusCounts = {
      'Not Started': 0,
      Draft: 0,
      Submitted: 0,
      'Under Review': 0,
      Approved: 0,
      Rejected: 0,
    };

    const categoryMap = new Map();
    const departmentMap = new Map();

    for (const ach of achievements) {
      const entryCount = Array.isArray(ach.entries) ? ach.entries.length : 0;
      totalAchievementEntries += entryCount;

      statusCounts[ach.submissionStatus] = (statusCounts[ach.submissionStatus] || 0) + 1;

      if (['Submitted', 'Under Review', 'Approved'].includes(ach.submissionStatus)) {
        totalSubmittedCategories += 1;
      }
      if (['Submitted', 'Under Review'].includes(ach.submissionStatus)) {
        pendingReviews += 1;
      }
      if (ach.submissionStatus === 'Approved') approvedRecords += 1;
      if (ach.submissionStatus === 'Rejected') rejectedRecords += 1;

      const catName = ach.categoryId?.categoryName || 'Unknown';
      if (!categoryMap.has(catName)) {
        categoryMap.set(catName, { category: catName, submissions: 0, entries: 0 });
      }
      const cStat = categoryMap.get(catName);
      if (ach.submissionStatus !== 'Not Started') cStat.submissions += 1;
      cStat.entries += entryCount;

      const dept = ach.facultyId?.department || 'Unknown';
      if (!departmentMap.has(dept)) {
        departmentMap.set(dept, { department: dept, submissions: 0, approved: 0, pending: 0 });
      }
      const dStat = departmentMap.get(dept);
      if (['Submitted', 'Under Review', 'Approved', 'Rejected'].includes(ach.submissionStatus)) {
        dStat.submissions += 1;
      }
      if (ach.submissionStatus === 'Approved') dStat.approved += 1;
      if (['Submitted', 'Under Review'].includes(ach.submissionStatus)) dStat.pending += 1;
    }

    const recentSubmissions = achievements
      .filter((a) => ['Submitted', 'Under Review', 'Approved', 'Rejected'].includes(a.submissionStatus))
      .slice(0, 8);

    res.json({
      summary: {
        totalFacultyMembers,
        totalAchievementRecords: achievements.length,
        totalAchievementEntries,
        totalSubmittedCategories,
        pendingReviews,
        approvedRecords,
        rejectedRecords,
      },
      charts: {
        byStatus: Object.entries(statusCounts).map(([status, count]) => ({ status, count })),
        byCategory: Array.from(categoryMap.values()).sort((a, b) => b.entries - a.entries),
        byDepartment: Array.from(departmentMap.values()),
      },
      recentSubmissions,
    });
  } catch (err) {
    next(err);
  }
};

exports.getFacultyRecords = async (req, res, next) => {
  try {
    const facultyQuery = {};
    if (req.query.department) {
      facultyQuery.department = req.query.department;
    }
    if (req.query.search) {
      const regex = new RegExp(req.query.search.trim(), 'i');
      facultyQuery.$or = [
        { facultyName: regex },
        { facultyId: regex },
        { email: regex },
      ];
    }

    const faculties = await Faculty.find(facultyQuery).sort({ facultyName: 1 }).lean();
    const facultyIds = faculties.map((f) => f._id);

    const sessionFilter = { facultyId: { $in: facultyIds } };
    if (req.query.academicYearId) sessionFilter.academicYearId = req.query.academicYearId;
    if (req.query.semesterId) sessionFilter.semesterId = req.query.semesterId;

    const [sessions, achievements] = await Promise.all([
      CollectionSession.find(sessionFilter)
        .populate('academicYearId', 'yearLabel')
        .populate('semesterId', 'semesterLabel')
        .sort({ createdAt: -1 })
        .lean(),
      Achievement.find(sessionFilter).select('facultyId collectionSessionId submissionStatus entries').lean(),
    ]);

    const achBySession = new Map();
    for (const a of achievements) {
      const key = String(a.collectionSessionId);
      if (!achBySession.has(key)) achBySession.set(key, []);
      achBySession.get(key).push(a);
    }

    const sessionsByFaculty = new Map();
    for (const s of sessions) {
      const fKey = String(s.facultyId);
      if (!sessionsByFaculty.has(fKey)) sessionsByFaculty.set(fKey, []);
      const sAchs = achBySession.get(String(s._id)) || [];
      sessionsByFaculty.get(fKey).push({
        _id: s._id,
        referenceId: s.referenceId,
        academicYear: s.academicYearId,
        semester: s.semesterId,
        sessionStatus: s.sessionStatus,
        selectedCount: s.selectedCategories?.length || 0,
        submittedCount: sAchs.filter((a) => ['Submitted', 'Under Review', 'Approved'].includes(a.submissionStatus)).length,
        approvedCount: sAchs.filter((a) => a.submissionStatus === 'Approved').length,
        rejectedCount: sAchs.filter((a) => a.submissionStatus === 'Rejected').length,
        totalEntries: sAchs.reduce((sum, a) => sum + (a.entries?.length || 0), 0),
        createdAt: s.createdAt,
      });
    }

    const records = faculties
      .map((f) => ({
        ...f,
        sessions: sessionsByFaculty.get(String(f._id)) || [],
      }))
      .filter((f) => {
        if (req.query.academicYearId || req.query.semesterId) {
          return f.sessions.length > 0;
        }
        return true;
      });

    res.json({ records });
  } catch (err) {
    next(err);
  }
};

exports.getAchievements = async (req, res, next) => {
  try {
    const filter = await buildAchievementFilter(req.query);

    const achievements = await Achievement.find(filter)
      .populate('facultyId', 'facultyName facultyId designation department email contactNumber')
      .populate('academicYearId', 'yearLabel')
      .populate('semesterId', 'semesterLabel')
      .populate('categoryId', 'categoryName slug categoryIcon')
      .populate('collectionSessionId', 'referenceId sessionStatus')
      .populate('reviewedBy', 'name email')
      .sort({ updatedAt: -1 })
      .lean();

    res.json({ achievements });
  } catch (err) {
    next(err);
  }
};

exports.getAchievementDetail = async (req, res, next) => {
  try {
    const achievement = await Achievement.findById(req.params.id)
      .populate('facultyId')
      .populate('academicYearId')
      .populate('semesterId')
      .populate('categoryId')
      .populate('collectionSessionId', 'referenceId sessionStatus createdAt')
      .populate('reviewedBy', 'name email')
      .lean();

    if (!achievement) {
      return res.status(404).json({ message: 'Achievement record not found.' });
    }

    const [documents, reviewHistory] = await Promise.all([
      UploadedDocument.find({ achievementId: achievement._id }).lean(),
      ReviewHistory.find({ achievementId: achievement._id }).sort({ reviewedAt: -1 }).lean(),
    ]);

    res.json({
      achievement,
      documents,
      reviewHistory,
    });
  } catch (err) {
    next(err);
  }
};

const reviewSchema = z.object({
  status: z.enum(['Under Review', 'Approved', 'Rejected', 'Draft']),
  remarks: z.string().trim().optional().default(''),
});

exports.reviewAchievement = async (req, res, next) => {
  try {
    const parsed = reviewSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid review input' });
    }

    const { status, remarks } = parsed.data;
    if (status === 'Rejected' && !remarks) {
      return res.status(400).json({ message: 'Rejection remarks are required when rejecting a submission.' });
    }

    const achievement = await Achievement.findById(req.params.id);
    if (!achievement) {
      return res.status(404).json({ message: 'Achievement record not found.' });
    }

    const previousStatus = achievement.submissionStatus;
    achievement.submissionStatus = status;
    achievement.reviewedAt = new Date();
    achievement.reviewedBy = req.admin._id;
    achievement.rejectionRemarks = status === 'Rejected' || status === 'Draft' ? remarks : '';

    await achievement.save();

    await ReviewHistory.create({
      achievementId: achievement._id,
      adminId: req.admin._id,
      adminName: req.admin.name,
      previousStatus,
      newStatus: status,
      remarks,
      reviewedAt: new Date(),
    });

    // Update parent CollectionSession status
    const session = await CollectionSession.findById(achievement.collectionSessionId);
    if (session) {
      const siblingAchievements = await Achievement.find({
        collectionSessionId: session._id,
        categoryId: { $in: session.selectedCategories },
      });
      const allDone = siblingAchievements.every((a) =>
        ['Submitted', 'Under Review', 'Approved'].includes(a.submissionStatus)
      );
      if (session.sessionStatus !== 'closed') {
        session.sessionStatus = allDone ? 'completed' : 'active';
        await session.save();
      }
    }

    const updated = await Achievement.findById(achievement._id)
      .populate('facultyId')
      .populate('academicYearId')
      .populate('semesterId')
      .populate('categoryId')
      .populate('reviewedBy', 'name email')
      .lean();

    const reviewHistory = await ReviewHistory.find({ achievementId: achievement._id })
      .sort({ reviewedAt: -1 })
      .lean();

    res.json({
      message: `Submission status updated to ${status}.`,
      achievement: updated,
      reviewHistory,
    });
  } catch (err) {
    next(err);
  }
};

exports.downloadAdminDocument = async (req, res, next) => {
  try {
    const doc = await UploadedDocument.findById(req.params.documentId);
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

exports.exportExcel = async (req, res, next) => {
  try {
    const filter = await buildAchievementFilter(req.query);
    const achievements = await Achievement.find(filter)
      .populate('facultyId', 'facultyName facultyId designation department email')
      .populate('academicYearId', 'yearLabel')
      .populate('semesterId', 'semesterLabel')
      .populate('categoryId', 'categoryName slug formFields')
      .sort({ updatedAt: -1 })
      .lean();

    const buffer = await buildExcelBuffer(achievements);
    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="faculty_achievements_${stamp}.xlsx"`);
    res.send(buffer);
  } catch (err) {
    next(err);
  }
};

exports.exportCsv = async (req, res, next) => {
  try {
    const filter = await buildAchievementFilter(req.query);
    const achievements = await Achievement.find(filter)
      .populate('facultyId', 'facultyName facultyId designation department email')
      .populate('academicYearId', 'yearLabel')
      .populate('semesterId', 'semesterLabel')
      .populate('categoryId', 'categoryName slug formFields')
      .sort({ updatedAt: -1 })
      .lean();

    const csv = buildCsvString(achievements);
    const stamp = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="faculty_achievements_${stamp}.csv"`);
    res.send(csv);
  } catch (err) {
    next(err);
  }
};

exports.exportZip = async (req, res, next) => {
  try {
    const filter = await buildAchievementFilter(req.query);
    const achievements = await Achievement.find(filter)
      .populate('facultyId', 'facultyName facultyId department')
      .populate('semesterId', 'semesterLabel')
      .populate('categoryId', 'categoryName slug formFields')
      .lean();

    const achIds = achievements.map((a) => a._id);
    const docs = await UploadedDocument.find({ achievementId: { $in: achIds } }).lean();

    if (docs.length === 0) {
      return res.status(404).json({ message: 'No supporting documents found for the selected filters.' });
    }

    const achMap = new Map(achievements.map((a) => [String(a._id), a]));
    const stamp = new Date().toISOString().slice(0, 10);

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="supporting_documents_${stamp}.zip"`);

    const archive = archiver('zip', { zlib: { level: 6 } });
    archive.on('error', (err) => next(err));
    archive.pipe(res);

    for (const doc of docs) {
      const ach = achMap.get(String(doc.achievementId));
      if (!ach) continue;
      const dept = sanitizeSegment(ach.facultyId?.department || 'Department');
      const fac = sanitizeSegment(`${ach.facultyId?.facultyId || 'FAC'}_${ach.facultyId?.facultyName || 'Faculty'}`);
      const sem = sanitizeSegment(ach.semesterId?.semesterLabel || 'Semester');
      const cat = sanitizeSegment(ach.categoryId?.categoryName || 'Category');

      try {
        const buffer = await getFileBuffer(doc);
        const zipPath = `${dept}/${fac}/${sem}/${cat}/${doc.originalFileName}`;
        archive.append(buffer, { name: zipPath });
      } catch {
        // Skip missing file gracefully
      }
    }

    await archive.finalize();
  } catch (err) {
    next(err);
  }
};

exports.regenerateSessionToken = async (req, res, next) => {
  try {
    const session = await CollectionSession.findById(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Collection session not found.' });
    }
    const newToken = generateResumeToken();
    session.resumeTokenHash = hashResumeToken(newToken);
    await session.save();

    res.json({
      message: 'A new Resume Token has been generated for this session.',
      referenceId: session.referenceId,
      resumeToken: newToken,
    });
  } catch (err) {
    next(err);
  }
};

