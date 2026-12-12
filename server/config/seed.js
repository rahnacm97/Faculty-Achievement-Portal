const bcrypt = require('bcrypt');
const Admin = require('../models/Admin');
const AcademicYear = require('../models/AcademicYear');
const Semester = require('../models/Semester');
const AchievementCategory = require('../models/AchievementCategory');
const Department = require('../models/Department');
const env = require('./env');
const { CATEGORIES_SEED, DEPARTMENTS_SEED } = require('../utils/categoryDefinitions');
const { DEFAULT_CATEGORY_FORMS } = require('../utils/defaultCategoryForms');

async function seedInitialData() {
  // 1. Seed initial Academic Year 2026–2027
  let year = await AcademicYear.findOne({ yearLabel: '2026–2027' });
  if (!year) {
    year = await AcademicYear.create({
      yearLabel: '2026–2027',
      isActive: true,
    });
  }

  // 2. Seed Odd and Even semesters for 2026–2027
  const semestersToSeed = [
    {
      academicYearId: year._id,
      semesterName: 'Odd',
      semesterLabel: '2026–27 Odd Semester',
      isActive: true,
    },
    {
      academicYearId: year._id,
      semesterName: 'Even',
      semesterLabel: '2026–27 Even Semester',
      isActive: true,
    },
  ];

  for (const sem of semestersToSeed) {
    await Semester.updateOne(
      { academicYearId: sem.academicYearId, semesterName: sem.semesterName },
      { $setOnInsert: sem },
      { upsert: true }
    );
  }

  // 3. Seed 16 Achievement Categories idempotently (and backfill default formFields if empty)
  for (const cat of CATEGORIES_SEED) {
    const defaultForm = DEFAULT_CATEGORY_FORMS[cat.slug] || { documentLabel: 'Supporting Document', fields: [] };
    const existing = await AchievementCategory.findOne({ slug: cat.slug });
    if (!existing) {
      await AchievementCategory.create({
        ...cat,
        isActive: true,
        allowSupportingDocuments: true,
        documentLabel: defaultForm.documentLabel,
        formFields: defaultForm.fields,
      });
    } else if (!existing.formFields || existing.formFields.length === 0) {
      existing.formFields = defaultForm.fields;
      if (!existing.documentLabel) {
        existing.documentLabel = defaultForm.documentLabel;
      }
      await existing.save();
    }
  }

  // 4. Seed Departments idempotently
  for (const dept of DEPARTMENTS_SEED) {
    await Department.updateOne(
      { name: dept.name },
      { $setOnInsert: { ...dept, isActive: true } },
      { upsert: true }
    );
  }

  // 5. Seed or sync Admin account from environment variables
  const hasExplicitEnvAdmin = Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD);
  if (hasExplicitEnvAdmin) {
    const existingEnvAdmin = await Admin.findOne({ email: env.adminEmail }).select('+passwordHash');
    if (!existingEnvAdmin) {
      const passwordHash = await bcrypt.hash(env.adminPassword, 12);
      await Admin.create({
        name: env.adminName,
        email: env.adminEmail,
        passwordHash,
        role: 'super_admin',
      });
    } else {
      const matches = await bcrypt.compare(env.adminPassword, existingEnvAdmin.passwordHash);
      if (!matches || existingEnvAdmin.name !== env.adminName) {
        existingEnvAdmin.name = env.adminName;
        if (!matches) {
          existingEnvAdmin.passwordHash = await bcrypt.hash(env.adminPassword, 12);
        }
        await existingEnvAdmin.save();
      }
    }
  } else {
    const adminCount = await Admin.countDocuments();
    if (adminCount === 0) {
      const passwordHash = await bcrypt.hash(env.adminPassword, 12);
      await Admin.create({
        name: env.adminName,
        email: env.adminEmail,
        passwordHash,
        role: 'super_admin',
      });
    }
  }
}

module.exports = seedInitialData;

