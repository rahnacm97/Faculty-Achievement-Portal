const { z } = require('zod');
const AcademicYear = require('../models/AcademicYear');
const Semester = require('../models/Semester');
const AchievementCategory = require('../models/AchievementCategory');
const Department = require('../models/Department');
const Faculty = require('../models/Faculty');
const CollectionSession = require('../models/CollectionSession');
const Achievement = require('../models/Achievement');
const UploadedDocument = require('../models/UploadedDocument');
const { createCaptchaChallenge, verifyCaptchaChallenge } = require('../utils/captcha');
const { summarizeEntry } = require('../utils/categoryDefinitions');
const {
  generateReferenceId,
  generateResumeToken,
  hashResumeToken,
  verifyResumeTokenHash,
  signFacultySessionToken,
} = require('../utils/tokens');
const { sendSessionAcknowledgementEmail } = require('../services/emailService');

const facultyDetailsSchema = z.object({
  facultyName: z.string().trim().min(2, 'Faculty Name must be at least 2 characters'),
  facultyId: z
    .string()
    .trim()
    .min(2, 'Faculty ID is required')
    .max(30, 'Faculty ID is too long')
    .regex(/^[A-Za-z0-9_-]+$/, 'Faculty ID may only contain letters, numbers, hyphens, and underscores'),
  designation: z.string().trim().min(2, 'Designation is required'),
  department: z.string().trim().min(2, 'Department is required'),
  email: z.string().trim().email('Please enter a valid email address'),
  contactNumber: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine((val) => !val || /^[+\d\s()-]{7,20}$/.test(val), 'Please enter a valid contact number'),
});

const createSessionSchema = z.object({
  faculty: facultyDetailsSchema,
  academicYearId: z.string().min(1, 'Academic Year is required'),
  semesterId: z.string().min(1, 'Semester is required'),
  selectedCategories: z.array(z.string()).min(1, 'Please select at least one achievement category'),
  captchaToken: z.string().optional().default(''),
  captchaAnswer: z.union([z.string(), z.number()]).optional().default(''),
  website: z.string().optional().default(''), // honeypot
});

const resumeSessionSchema = z.object({
  referenceId: z.string().trim().min(3, 'Reference ID is required'),
  resumeToken: z.string().trim().min(4, 'Resume Token is required'),
  captchaToken: z.string().min(1, 'Verification challenge is required'),
  captchaAnswer: z.union([z.string(), z.number()]),
  website: z.string().optional().default(''), // honeypot
});

function isSemesterOpen(semester) {
  if (!semester || !semester.isActive) return false;
  const now = new Date();
  if (semester.openingDate && now < new Date(semester.openingDate)) return false;
  if (semester.closingDate && now > new Date(semester.closingDate)) return false;
  return true;
}

exports.getConfig = async (req, res, next) => {
  try {
    const [academicYears, semesters, categories, departments] = await Promise.all([
      AcademicYear.find({ isActive: true }).sort({ yearLabel: 1 }).lean(),
      Semester.find({ isActive: true }).sort({ semesterLabel: 1 }).lean(),
      AchievementCategory.find({ isActive: true }).sort({ displayOrder: 1 }).lean(),
      Department.find({ isActive: true }).sort({ displayOrder: 1, name: 1 }).lean(),
    ]);

    const enrichedSemesters = semesters.map((sem) => ({
      ...sem,
      isOpen: isSemesterOpen(sem),
    }));

    res.json({
      academicYears,
      semesters: enrichedSemesters,
      categories,
      departments,
    });
  } catch (err) {
    next(err);
  }
};

exports.getCaptcha = (req, res) => {
  const challenge = createCaptchaChallenge();
  res.json(challenge);
};

exports.createSession = async (req, res, next) => {
  try {
    const parsed = createSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid submission data',
        errors: parsed.error.issues.map((i) => i.message),
      });
    }

    const { faculty: facultyInput, academicYearId, semesterId, selectedCategories, captchaToken, captchaAnswer, website } =
      parsed.data;

    if (website && website.trim().length > 0) {
      return res.status(400).json({ message: 'Bot verification failed.' });
    }

    if (captchaToken) {
      const captchaResult = verifyCaptchaChallenge(captchaToken, captchaAnswer);
      if (!captchaResult.valid) {
        return res.status(400).json({ message: captchaResult.message });
      }
    }

    const [academicYear, semester, validCategories] = await Promise.all([
      AcademicYear.findOne({ _id: academicYearId, isActive: true }),
      Semester.findOne({ _id: semesterId, academicYearId }),
      AchievementCategory.find({ _id: { $in: selectedCategories }, isActive: true }),
    ]);

    if (!academicYear) {
      return res.status(400).json({ message: 'Selected academic year is invalid or inactive.' });
    }
    if (!semester) {
      return res.status(400).json({ message: 'Selected semester does not belong to the chosen academic year.' });
    }
    if (!isSemesterOpen(semester)) {
      return res.status(403).json({ message: 'Submissions are currently closed for this semester.' });
    }
    if (validCategories.length === 0) {
      return res.status(400).json({ message: 'No valid active categories selected.' });
    }

    const normalizedFacultyId = facultyInput.facultyId.trim().toUpperCase();
    const uniqueCategoryIds = [...new Set(validCategories.map((c) => String(c._id)))];

    // Store/update central faculty record without creating a faculty account
    const facultyDoc = await Faculty.findOneAndUpdate(
      { facultyId: normalizedFacultyId },
      {
        $set: {
          facultyName: facultyInput.facultyName.trim(),
          facultyId: normalizedFacultyId,
          designation: facultyInput.designation.trim(),
          department: facultyInput.department.trim(),
          email: facultyInput.email.trim().toLowerCase(),
          contactNumber: (facultyInput.contactNumber || '').trim(),
        },
      },
      { new: true, upsert: true }
    );

    // If a session already exists for this faculty and semester, resume it seamlessly and add any new categories
    const existingSession = await CollectionSession.findOne({
      facultyId: facultyDoc._id,
      academicYearId: academicYear._id,
      semesterId: semester._id,
    });

    if (existingSession) {
      const existingCatSet = new Set(existingSession.selectedCategories.map((id) => String(id)));
      const newCatIds = uniqueCategoryIds.filter((id) => !existingCatSet.has(id));

      if (newCatIds.length > 0) {
        existingSession.selectedCategories = [...existingSession.selectedCategories, ...newCatIds];
        await Achievement.insertMany(
          newCatIds.map((catId) => ({
            collectionSessionId: existingSession._id,
            facultyId: facultyDoc._id,
            academicYearId: academicYear._id,
            semesterId: semester._id,
            categoryId: catId,
            entries: [],
            submissionStatus: 'Not Started',
          }))
        );
      }

      existingSession.facultySnapshot = {
        facultyName: facultyDoc.facultyName,
        facultyId: facultyDoc.facultyId,
        designation: facultyDoc.designation,
        department: facultyDoc.department,
        email: facultyDoc.email,
        contactNumber: facultyDoc.contactNumber,
      };
      await existingSession.save();

      const sessionToken = signFacultySessionToken(existingSession, { verifiedViaResume: true });
      return res.status(200).json({
        message: 'Existing semester collection loaded.',
        resumedExisting: true,
        referenceId: existingSession.referenceId,
        sessionToken,
        session: {
          _id: existingSession._id,
          referenceId: existingSession.referenceId,
          faculty: existingSession.facultySnapshot,
          academicYear,
          semester,
          sessionStatus: existingSession.sessionStatus,
        },
      });
    }

    const referenceId = await generateReferenceId(academicYear.yearLabel);
    const plainResumeToken = generateResumeToken();
    const resumeTokenHash = hashResumeToken(plainResumeToken);

    const session = await CollectionSession.create({
      facultyId: facultyDoc._id,
      academicYearId: academicYear._id,
      semesterId: semester._id,
      selectedCategories: uniqueCategoryIds,
      referenceId,
      resumeTokenHash,
      facultySnapshot: {
        facultyName: facultyDoc.facultyName,
        facultyId: facultyDoc.facultyId,
        designation: facultyDoc.designation,
        department: facultyDoc.department,
        email: facultyDoc.email,
        contactNumber: facultyDoc.contactNumber,
      },
      sessionStatus: 'active',
    });

    // Initialize independent Achievement records for each selected category
    await Achievement.insertMany(
      uniqueCategoryIds.map((catId) => ({
        collectionSessionId: session._id,
        facultyId: facultyDoc._id,
        academicYearId: academicYear._id,
        semesterId: semester._id,
        categoryId: catId,
        entries: [],
        submissionStatus: 'Not Started',
      }))
    );

    // Optional email notification
    sendSessionAcknowledgementEmail({
      to: facultyDoc.email,
      facultyName: facultyDoc.facultyName,
      referenceId,
      semesterLabel: semester.semesterLabel,
    }).catch(() => {});

    const sessionToken = signFacultySessionToken(session, { verifiedViaResume: true });

    res.status(201).json({
      message: 'Collection session created successfully.',
      referenceId,
      resumeToken: plainResumeToken,
      sessionToken,
      session: {
        _id: session._id,
        referenceId: session.referenceId,
        faculty: session.facultySnapshot,
        academicYear,
        semester,
        sessionStatus: session.sessionStatus,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.resumeSession = async (req, res, next) => {
  try {
    const parsed = resumeSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: parsed.error.issues[0]?.message || 'Invalid resume credentials',
      });
    }

    const { referenceId, resumeToken, captchaToken, captchaAnswer, website } = parsed.data;

    if (website && website.trim().length > 0) {
      return res.status(400).json({ message: 'Bot verification failed.' });
    }

    const captchaResult = verifyCaptchaChallenge(captchaToken, captchaAnswer);
    if (!captchaResult.valid) {
      return res.status(400).json({ message: captchaResult.message });
    }

    const session = await CollectionSession.findOne({
      referenceId: referenceId.trim().toUpperCase(),
    })
      .select('+resumeTokenHash')
      .populate('academicYearId')
      .populate('semesterId')
      .populate('facultyId');

    if (!session || !verifyResumeTokenHash(resumeToken, session.resumeTokenHash)) {
      return res.status(401).json({
        message: 'Invalid Reference ID or Resume Token. Please check your credentials and try again.',
      });
    }

    if (session.sessionStatus === 'closed') {
      return res.status(403).json({
        message: 'This collection session has been closed by the administrator.',
      });
    }

    const sessionToken = signFacultySessionToken(session, { verifiedViaResume: true });

    res.json({
      message: 'Collection session resumed successfully.',
      sessionToken,
      verifiedViaResume: true,
      session: {
        _id: session._id,
        referenceId: session.referenceId,
        faculty: session.facultySnapshot || session.facultyId,
        academicYear: session.academicYearId,
        semester: session.semesterId,
        sessionStatus: session.sessionStatus,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getFacultySubmissionsByFacultyId = async (req, res, next) => {
  try {
    const rawId = String(req.query.facultyId || '').trim().toUpperCase();
    if (!rawId) {
      return res.status(400).json({ message: 'Please enter your Faculty ID.' });
    }

    const faculty = await Faculty.findOne({ facultyId: rawId }).lean();
    if (!faculty) {
      return res.status(404).json({ message: `No submitted details found for Faculty ID "${rawId}".` });
    }

    const sessions = await CollectionSession.find({ facultyId: faculty._id })
      .populate('academicYearId')
      .populate('semesterId')
      .populate('selectedCategories')
      .sort({ createdAt: -1 })
      .lean();

    const sessionIds = sessions.map((s) => s._id);
    const [achievements, documents] = await Promise.all([
      Achievement.find({ collectionSessionId: { $in: sessionIds } })
        .populate('categoryId')
        .lean(),
      UploadedDocument.find({ collectionSessionId: { $in: sessionIds } }).lean(),
    ]);

    const docsByAch = new Map();
    for (const d of documents) {
      const key = String(d.achievementId);
      if (!docsByAch.has(key)) docsByAch.set(key, []);
      docsByAch.get(key).push(d);
    }

    const achBySession = new Map();
    for (const a of achievements) {
      const key = String(a.collectionSessionId);
      if (!achBySession.has(key)) achBySession.set(key, []);
      const achDocs = docsByAch.get(String(a._id)) || [];
      achBySession.get(key).push({
        _id: a._id,
        category: a.categoryId,
        submissionStatus: a.submissionStatus,
        submittedAt: a.submittedAt,
        reviewedAt: a.reviewedAt,
        rejectionRemarks: a.rejectionRemarks || '',
        entryCount: Array.isArray(a.entries) ? a.entries.length : 0,
        entries: (a.entries || []).map((entry) => ({
          ...entry,
          _summary: summarizeEntry(a.categoryId?.slug, entry, a.categoryId?.formFields),
        })),
        documents: achDocs,
      });
    }

    const formattedSessions = sessions.map((s) => ({
      _id: s._id,
      referenceId: s.referenceId,
      sessionStatus: s.sessionStatus,
      academicYear: s.academicYearId,
      semester: s.semesterId,
      semesterOpen: isSemesterOpen(s.semesterId),
      createdAt: s.createdAt,
      categories: achBySession.get(String(s._id)) || [],
    }));

    res.json({
      faculty,
      sessions: formattedSessions,
    });
  } catch (err) {
    next(err);
  }
};

exports.openFacultySessionDirect = async (req, res, next) => {
  try {
    const { sessionId } = req.body;
    if (!sessionId) {
      return res.status(400).json({ message: 'sessionId is required.' });
    }

    const session = await CollectionSession.findById(sessionId)
      .populate('academicYearId')
      .populate('semesterId')
      .populate('facultyId');

    if (!session) {
      return res.status(404).json({ message: 'Collection session not found.' });
    }
    if (session.sessionStatus === 'closed') {
      return res.status(403).json({ message: 'This collection session has been closed by the administrator.' });
    }

    const sessionToken = signFacultySessionToken(session, { verifiedViaResume: true });
    res.json({
      message: 'Session opened.',
      sessionToken,
      session: {
        _id: session._id,
        referenceId: session.referenceId,
        faculty: session.facultySnapshot || session.facultyId,
        academicYear: session.academicYearId,
        semester: session.semesterId,
        sessionStatus: session.sessionStatus,
      },
    });
  } catch (err) {
    next(err);
  }
};

