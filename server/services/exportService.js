const ExcelJS = require('exceljs');
const { summarizeEntry } = require('../utils/categoryDefinitions');

const EXPORT_COLUMNS = [
  { header: 'Faculty Name', key: 'facultyName', width: 24 },
  { header: 'Faculty ID', key: 'facultyId', width: 16 },
  { header: 'Designation', key: 'designation', width: 20 },
  { header: 'Department', key: 'department', width: 30 },
  { header: 'Email', key: 'email', width: 26 },
  { header: 'Academic Year', key: 'academicYear', width: 15 },
  { header: 'Semester', key: 'semester', width: 24 },
  { header: 'Achievement Category', key: 'category', width: 32 },
  { header: 'Achievement Title', key: 'title', width: 36 },
  { header: 'Achievement Details', key: 'details', width: 55 },
  { header: 'Achievement Date', key: 'achievementDate', width: 16 },
  { header: 'Submission Date', key: 'submissionDate', width: 18 },
  { header: 'Submission Status', key: 'submissionStatus', width: 16 },
  { header: 'Review Status', key: 'reviewStatus', width: 18 },
];

function flattenAchievementsToRows(achievements) {
  const rows = [];

  for (const ach of achievements) {
    const faculty = ach.facultyId || {};
    const year = ach.academicYearId || {};
    const semester = ach.semesterId || {};
    const category = ach.categoryId || {};

    const submissionDateStr = ach.submittedAt
      ? new Date(ach.submittedAt).toISOString().slice(0, 10)
      : '';

    const reviewStatus =
      ach.submissionStatus === 'Approved'
        ? 'Approved'
        : ach.submissionStatus === 'Rejected'
        ? `Rejected${ach.rejectionRemarks ? ` (${ach.rejectionRemarks})` : ''}`
        : ach.submissionStatus === 'Under Review'
        ? 'Under Review'
        : ach.submissionStatus === 'Submitted'
        ? 'Pending Review'
        : 'Not Submitted';

    const entries = Array.isArray(ach.entries) && ach.entries.length > 0 ? ach.entries : [null];

    for (const entry of entries) {
      if (!entry) {
        rows.push({
          facultyName: faculty.facultyName || '',
          facultyId: faculty.facultyId || '',
          designation: faculty.designation || '',
          department: faculty.department || '',
          email: faculty.email || '',
          academicYear: year.yearLabel || '',
          semester: semester.semesterLabel || '',
          category: category.categoryName || '',
          title: '(No entries added yet)',
          details: '',
          achievementDate: '',
          submissionDate: submissionDateStr,
          submissionStatus: ach.submissionStatus,
          reviewStatus,
        });
      } else {
        const summary = summarizeEntry(category.slug, entry, category.formFields);
        rows.push({
          facultyName: faculty.facultyName || '',
          facultyId: faculty.facultyId || '',
          designation: faculty.designation || '',
          department: faculty.department || '',
          email: faculty.email || '',
          academicYear: year.yearLabel || '',
          semester: semester.semesterLabel || '',
          category: category.categoryName || '',
          title: summary.title,
          details: summary.details,
          achievementDate: summary.date,
          submissionDate: submissionDateStr,
          submissionStatus: ach.submissionStatus,
          reviewStatus,
        });
      }
    }
  }

  return rows;
}

async function buildExcelBuffer(achievements) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Faculty Achievement Collection Portal';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Faculty Achievements', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  sheet.columns = EXPORT_COLUMNS;
  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0F3D5E' },
  };
  headerRow.alignment = { vertical: 'middle', horizontal: 'left' };
  headerRow.height = 24;

  const rows = flattenAchievementsToRows(achievements);
  rows.forEach((row) => sheet.addRow(row));

  sheet.eachRow((row, rowNumber) => {
    if (rowNumber > 1) {
      row.alignment = { vertical: 'top', wrapText: true };
    }
  });

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsvString(achievements) {
  const rows = flattenAchievementsToRows(achievements);
  const headers = EXPORT_COLUMNS.map((c) => escapeCsvCell(c.header)).join(',');
  const body = rows.map((row) =>
    EXPORT_COLUMNS.map((c) => escapeCsvCell(row[c.key])).join(',')
  );
  return [headers, ...body].join('\r\n');
}

module.exports = {
  buildExcelBuffer,
  buildCsvString,
  flattenAchievementsToRows,
};

