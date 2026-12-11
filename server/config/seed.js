const bcrypt = require('bcrypt');
const Admin = require('../models/Admin');
const AcademicYear = require('../models/AcademicYear');
const Semester = require('../models/Semester');
const AchievementCategory = require('../models/AchievementCategory');
const Department = require('../models/Department');
const env = require('./env');
const { CATEGORIES_SEED, DEPARTMENTS_SEED } = require('../utils/categoryDefinitions');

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

  // 3. Seed 16 Achievement Categories idempotently
  for (const cat of CATEGORIES_SEED) {
    await AchievementCategory.updateOne(
      { slug: cat.slug },
      { $setOnInsert: { ...cat, isActive: true } },
      { upsert: true }
    );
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

