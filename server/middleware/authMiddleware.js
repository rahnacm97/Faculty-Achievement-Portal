const Admin = require('../models/Admin');
const CollectionSession = require('../models/CollectionSession');
const { verifyAdminToken, verifyFacultySessionToken } = require('../utils/tokens');

async function requireAdminAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Admin authentication required.' });
    }
    const token = authHeader.slice(7).trim();
    const decoded = verifyAdminToken(token);
    const admin = await Admin.findById(decoded.adminId);
    if (!admin) {
      return res.status(401).json({ message: 'Admin account not found.' });
    }
    req.admin = admin;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired admin session.' });
  }
}

async function requireFacultySession(req, res, next) {
  try {
    const headerToken = req.headers['x-session-token'];
    const authHeader = req.headers.authorization || '';
    const token =
      headerToken ||
      (authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '');

    if (!token) {
      return res.status(401).json({ message: 'Collection session token is required.' });
    }

    const decoded = verifyFacultySessionToken(token);
    const session = await CollectionSession.findById(decoded.collectionSessionId)
      .populate('facultyId')
      .populate('academicYearId')
      .populate('semesterId')
      .populate('selectedCategories');

    if (!session) {
      return res.status(401).json({ message: 'Collection session not found.' });
    }
    if (session.sessionStatus === 'closed') {
      return res.status(403).json({ message: 'This collection session has been closed.' });
    }

    req.collectionSession = session;
    req.sessionAuth = {
      verifiedViaResume: Boolean(decoded.verifiedViaResume),
    };
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired faculty collection session.' });
  }
}

module.exports = {
  requireAdminAuth,
  requireFacultySession,
};

