const express = require('express');
const adminAuthController = require('../controllers/adminAuthController');
const adminRecordsController = require('../controllers/adminRecordsController');
const adminManagementController = require('../controllers/adminManagementController');
const { requireAdminAuth } = require('../middleware/authMiddleware');
const { adminLoginLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

// Public admin login
router.post('/auth/login', adminLoginLimiter, adminAuthController.login);

// Protected admin routes
router.use(requireAdminAuth);

router.get('/auth/me', adminAuthController.getMe);
router.get('/dashboard', adminRecordsController.getDashboardStats);
router.get('/faculty', adminRecordsController.getFacultyRecords);
router.post('/sessions/:sessionId/regenerate-token', adminRecordsController.regenerateSessionToken);
router.get('/achievements', adminRecordsController.getAchievements);
router.get('/achievements/:id', adminRecordsController.getAchievementDetail);
router.patch('/achievements/:id/review', adminRecordsController.reviewAchievement);
router.get('/documents/:documentId', adminRecordsController.downloadAdminDocument);

// Exports
router.get('/export/excel', adminRecordsController.exportExcel);
router.get('/export/csv', adminRecordsController.exportCsv);
router.get('/export/zip', adminRecordsController.exportZip);

// Academic Year & Semester Management
router.get('/academic-years', adminManagementController.listAcademicYears);
router.post('/academic-years', adminManagementController.createAcademicYear);
router.patch('/academic-years/:id', adminManagementController.updateAcademicYear);

router.get('/semesters', adminManagementController.listSemesters);
router.post('/semesters', adminManagementController.createSemester);
router.patch('/semesters/:id', adminManagementController.updateSemester);

// Category & Department Management
router.get('/categories', adminManagementController.listCategories);
router.post('/categories', adminManagementController.createCategory);
router.get('/categories/:id', adminManagementController.getCategoryById);
router.patch('/categories/:id', adminManagementController.updateCategory);
router.put('/categories/:id/form', adminManagementController.updateCategoryForm);
router.post('/categories/:id/form/reset', adminManagementController.resetCategoryForm);

router.get('/departments', adminManagementController.listDepartments);
router.post('/departments', adminManagementController.createDepartment);
router.patch('/departments/:id', adminManagementController.updateDepartment);

module.exports = router;

