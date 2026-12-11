const express = require('express');
const publicController = require('../controllers/publicController');
const { publicLimiter, sessionAuthLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

router.get('/config', publicLimiter, publicController.getConfig);
router.get('/captcha', publicLimiter, publicController.getCaptcha);
router.get('/faculty-submissions', publicLimiter, publicController.getFacultySubmissionsByFacultyId);
router.post('/sessions', sessionAuthLimiter, publicController.createSession);
router.post('/sessions/open', publicLimiter, publicController.openFacultySessionDirect);
router.post('/sessions/resume', sessionAuthLimiter, publicController.resumeSession);

module.exports = router;

