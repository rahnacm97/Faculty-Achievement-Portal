const { z } = require('zod');
const AcademicYear = require('../models/AcademicYear');
const Semester = require('../models/Semester');
const AchievementCategory = require('../models/AchievementCategory');
const Department = require('../models/Department');
const { DEFAULT_CATEGORY_FORMS } = require('../utils/defaultCategoryForms');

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
    const defaultForm = DEFAULT_CATEGORY_FORMS[slug] || {
      documentLabel: 'Supporting Document',
      fields: [
        { name: 'achievementTitle', label: 'Title', type: 'text', required: true, placeholder: 'Enter title' },
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'description', label: 'Description', type: 'textarea', required: true, fullWidth: true, placeholder: 'Enter details' },
      ],
    };

    const category = await AchievementCategory.create({
      ...parsed.data,
      slug,
      displayOrder: parsed.data.displayOrder ?? count + 1,
      allowSupportingDocuments: true,
      documentLabel: defaultForm.documentLabel,
      formFields: defaultForm.fields,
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

const formFieldInputSchema = z.object({
  name: z.string().trim().optional().default(''),
  label: z.string().trim().min(1, 'Field label is required'),
  type: z.enum(['text', 'textarea', 'number', 'date', 'url', 'select', 'radio', 'checkbox', 'file']),
  required: z.boolean().optional().default(false),
  options: z.array(z.string().trim()).optional().default([]),
  placeholder: z.string().trim().optional().default(''),
  fullWidth: z.boolean().optional().default(false),
});

const updateCategoryFormSchema = z.object({
  allowSupportingDocuments: z.boolean().optional().default(true),
  documentLabel: z.string().trim().optional().default('Supporting Document'),
  formFields: z.array(formFieldInputSchema).min(1, 'At least one question/field is required'),
});

function toFieldSlug(label, usedNames) {
  const base =
    String(label || 'field')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'field';
  let candidate = base;
  let counter = 2;
  while (usedNames.has(candidate)) {
    candidate = `${base}_${counter}`;
    counter += 1;
  }
  usedNames.add(candidate);
  return candidate;
}

exports.getCategoryById = async (req, res, next) => {
  try {
    const category = await AchievementCategory.findById(req.params.id).lean();
    if (!category) return res.status(404).json({ message: 'Category not found.' });
    res.json({
      category,
      hasBuiltInDefault: Boolean(DEFAULT_CATEGORY_FORMS[category.slug]),
    });
  } catch (err) {
    next(err);
  }
};

exports.updateCategoryForm = async (req, res, next) => {
  try {
    const parsed = updateCategoryFormSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.issues[0]?.message || 'Invalid form fields' });
    }

    const category = await AchievementCategory.findById(req.params.id);
    if (!category) return res.status(404).json({ message: 'Category not found.' });

    const usedNames = new Set(['entryId', 'attachments']);
    const normalizedFields = parsed.data.formFields.map((f) => {
      const cleanName = f.name && !usedNames.has(f.name) ? (usedNames.add(f.name), f.name) : toFieldSlug(f.label, usedNames);
      const needsOptions = ['select', 'radio', 'checkbox'].includes(f.type);
      const cleanOptions = needsOptions
        ? [...new Set((f.options || []).map((o) => o.trim()).filter(Boolean))]
        : [];
      return {
        name: cleanName,
        label: f.label.trim(),
        type: f.type,
        required: Boolean(f.required),
        options: cleanOptions,
        placeholder: f.placeholder || '',
        fullWidth: Boolean(f.fullWidth) || ['textarea', 'checkbox', 'radio', 'file'].includes(f.type),
      };
    });

    for (const f of normalizedFields) {
      if (['select', 'radio', 'checkbox'].includes(f.type) && f.options.length === 0) {
        return res.status(400).json({
          message: `Please provide at least one choice option for "${f.label}".`,
        });
      }
    }

    category.allowSupportingDocuments = Boolean(parsed.data.allowSupportingDocuments);
    category.documentLabel = parsed.data.documentLabel || 'Supporting Document';
    category.formFields = normalizedFields;
    await category.save();

    res.json({
      message: `Form questions updated for ${category.categoryName}.`,
      category,
    });
  } catch (err) {
    next(err);
  }
};

exports.resetCategoryForm = async (req, res, next) => {
  try {
    const category = await AchievementCategory.findById(req.params.id);
    if (!category) return res.status(404).json({ message: 'Category not found.' });

    const defaultForm = DEFAULT_CATEGORY_FORMS[category.slug];
    if (!defaultForm) {
      return res.status(400).json({ message: 'This custom category does not have a built-in default template.' });
    }

    category.allowSupportingDocuments = true;
    category.documentLabel = defaultForm.documentLabel;
    category.formFields = defaultForm.fields;
    await category.save();

    res.json({
      message: `${category.categoryName} form reset to default questions.`,
      category,
    });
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

