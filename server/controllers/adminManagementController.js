const { z } = require('zod');
const AcademicYear = require('../models/AcademicYear');
const Semester = require('../models/Semester');
const AchievementCategory = require('../models/AchievementCategory');
const Department = require('../models/Department');

const yearSchema = z.object({
  yearLabel: z.string().trim().min(4, 'Academic year label is required'),
  isActive: z.boolean().optional().default(true),
});

const semesterSchema = z.object({
  academicYearId: z.string().min(1, 'Academic Year is required'),
  semesterName: z.string().trim().min(1, 'Semester name (e.g., Odd / Even) is required'),
  semesterLabel: z.string().trim().min(2, 'Semester label is required'),
  openingDate: z.string().nullable().optional(),
  closingDate: z.string().nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

const categorySchema = z.object({
  categoryName: z.string().trim().min(2, 'Category name is required'),
  slug: z.string().trim().min(2).optional(),
  categoryDescription: z.string().trim().min(4, 'Category description is required'),
  categoryIcon: z.string().trim().optional().default('Award'),
  displayOrder: z.number().int().optional(),
  isActive: z.boolean().optional().default(true),
});

const departmentSchema = z.object({
  name: z.string().trim().min(2, 'Department name is required'),
  code: z.string().trim().optional().default(''),
  displayOrder: z.number().int().optional(),
  isActive: z.boolean().optional().default(true),
});

exports.listAcademicYears = async (req, res, next) => {
  try {
    const years = await AcademicYear.find().sort({ yearLabel: 1 }).lean();
    res.json({ academicYears: years });
  } catch (err) {
    next(err);
  }
};

exports.createAcademicYear = async (req, res, next) => {
  try {
    const parsed = yearSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message });
    }
    const year = await AcademicYear.create(parsed.data);
    res.status(201).json({ message: 'Academic year created.', academicYear: year });
  } catch (err) {
    next(err);
  }
};

exports.updateAcademicYear = async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.yearLabel !== undefined) updates.yearLabel = String(req.body.yearLabel).trim();
    if (req.body.isActive !== undefined) updates.isActive = Boolean(req.body.isActive);

    const year = await AcademicYear.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true });
    if (!year) return res.status(404).json({ message: 'Academic year not found.' });
    res.json({ message: 'Academic year updated.', academicYear: year });
  } catch (err) {
    next(err);
  }
};

exports.listSemesters = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.academicYearId) filter.academicYearId = req.query.academicYearId;
    const semesters = await Semester.find(filter)
      .populate('academicYearId', 'yearLabel isActive')
      .sort({ semesterLabel: 1 })
      .lean();
    res.json({ semesters });
  } catch (err) {
    next(err);
  }
};

exports.createSemester = async (req, res, next) => {
  try {
    const parsed = semesterSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message });
    }
    const data = {
      ...parsed.data,
      openingDate: parsed.data.openingDate ? new Date(parsed.data.openingDate) : null,
      closingDate: parsed.data.closingDate ? new Date(parsed.data.closingDate) : null,
    };
    const semester = await Semester.create(data);
    await semester.populate('academicYearId', 'yearLabel isActive');
    res.status(201).json({ message: 'Semester created.', semester });
  } catch (err) {
    next(err);
  }
};

exports.updateSemester = async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.semesterName !== undefined) updates.semesterName = String(req.body.semesterName).trim();
    if (req.body.semesterLabel !== undefined) updates.semesterLabel = String(req.body.semesterLabel).trim();
    if (req.body.isActive !== undefined) updates.isActive = Boolean(req.body.isActive);
    if (req.body.openingDate !== undefined) {
      updates.openingDate = req.body.openingDate ? new Date(req.body.openingDate) : null;
    }
    if (req.body.closingDate !== undefined) {
      updates.closingDate = req.body.closingDate ? new Date(req.body.closingDate) : null;
    }

    const semester = await Semester.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true })
      .populate('academicYearId', 'yearLabel isActive');
    if (!semester) return res.status(404).json({ message: 'Semester not found.' });
    res.json({ message: 'Semester updated.', semester });
  } catch (err) {
    next(err);
  }
};

exports.listCategories = async (req, res, next) => {
  try {
    const categories = await AchievementCategory.find().sort({ displayOrder: 1 }).lean();
    res.json({ categories });
  } catch (err) {
    next(err);
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message });
    }
    const slug =
      parsed.data.slug ||
      parsed.data.categoryName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

    const count = await AchievementCategory.countDocuments();
    const category = await AchievementCategory.create({
      ...parsed.data,
      slug,
      displayOrder: parsed.data.displayOrder ?? count + 1,
    });
    res.status(201).json({ message: 'Category created.', category });
  } catch (err) {
    next(err);
  }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.categoryName !== undefined) updates.categoryName = String(req.body.categoryName).trim();
    if (req.body.categoryDescription !== undefined) {
      updates.categoryDescription = String(req.body.categoryDescription).trim();
    }
    if (req.body.categoryIcon !== undefined) updates.categoryIcon = String(req.body.categoryIcon).trim();
    if (req.body.displayOrder !== undefined) updates.displayOrder = Number(req.body.displayOrder);
    if (req.body.isActive !== undefined) updates.isActive = Boolean(req.body.isActive);

    const category = await AchievementCategory.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true });
    if (!category) return res.status(404).json({ message: 'Category not found.' });
    res.json({ message: 'Category updated.', category });
  } catch (err) {
    next(err);
  }
};

exports.listDepartments = async (req, res, next) => {
  try {
    const departments = await Department.find().sort({ displayOrder: 1, name: 1 }).lean();
    res.json({ departments });
  } catch (err) {
    next(err);
  }
};

exports.createDepartment = async (req, res, next) => {
  try {
    const parsed = departmentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message });
    }
    const count = await Department.countDocuments();
    const department = await Department.create({
      ...parsed.data,
      displayOrder: parsed.data.displayOrder ?? count + 1,
    });
    res.status(201).json({ message: 'Department added.', department });
  } catch (err) {
    next(err);
  }
};

exports.updateDepartment = async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.name !== undefined) updates.name = String(req.body.name).trim();
    if (req.body.code !== undefined) updates.code = String(req.body.code).trim();
    if (req.body.displayOrder !== undefined) updates.displayOrder = Number(req.body.displayOrder);
    if (req.body.isActive !== undefined) updates.isActive = Boolean(req.body.isActive);

    const department = await Department.findByIdAndUpdate(req.params.id, { $set: updates }, { new: true });
    if (!department) return res.status(404).json({ message: 'Department not found.' });
    res.json({ message: 'Department updated.', department });
  } catch (err) {
    next(err);
  }
};

