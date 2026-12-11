const express = require('express');
const facultySessionController = require('../controllers/facultySessionController');
const { requireFacultySession } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');
const { publicLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

router.use(publicLimiter);
router.use(requireFacultySession);

router.get('/session', facultySessionController.getSessionDashboard);
router.patch('/session/categories', facultySessionController.updateSelectedCategories);
router.get('/summary', facultySessionController.getSessionSummary);
router.get('/history', facultySessionController.getPreviousSemestersHistory);
router.post('/history/switch', facultySessionController.switchToSession);

router.get('/categories/:categoryId', facultySessionController.getCategoryDetails);
router.put('/categories/:categoryId/draft', facultySessionController.saveCategoryDraft);
router.post('/categories/:categoryId/submit', facultySessionController.submitCategory);
router.post('/categories/:categoryId/reopen', facultySessionController.reopenSubmittedCategory);
router.post(
  '/categories/:categoryId/upload',
  upload.array('files', 5),
  facultySessionController.uploadCategoryDocuments
);

router.get('/documents/:documentId/download', facultySessionController.downloadDocument);
router.delete('/documents/:documentId', facultySessionController.deleteDocument);

module.exports = router;

