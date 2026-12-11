const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { getNextSequence } = require('../models/Counter');

async function generateReferenceId(yearLabel = '2026') {
  const yearPrefix = String(yearLabel).match(/\d{4}/)?.[0] || String(new Date().getFullYear());
  const seq = await getNextSequence(`ref_${yearPrefix}`);
  return `FAP-${yearPrefix}-${String(seq).padStart(5, '0')}`;
}

function generateResumeToken() {
  const raw = crypto.randomBytes(8).toString('hex').toUpperCase();
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}`;
}

function normalizeResumeToken(token = '') {
  return String(token).trim().toUpperCase();
}

function hashResumeToken(token) {
  return crypto.createHash('sha256').update(normalizeResumeToken(token)).digest('hex');
}

function verifyResumeTokenHash(plainToken, storedHash) {
  if (!plainToken || !storedHash) return false;
  const candidateHash = hashResumeToken(plainToken);
  const a = Buffer.from(candidateHash, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function signFacultySessionToken(session, { verifiedViaResume = false } = {}) {
  return jwt.sign(
    {
      type: 'faculty_session',
      collectionSessionId: String(session._id),
      facultyId: String(session.facultyId?._id || session.facultyId),
      referenceId: session.referenceId,
      verifiedViaResume: Boolean(verifiedViaResume),
    },
    env.jwtFacultySecret,
    { expiresIn: '12h' }
  );
}

function verifyFacultySessionToken(token) {
  const decoded = jwt.verify(token, env.jwtFacultySecret);
  if (decoded.type !== 'faculty_session') {
    throw new Error('Invalid session token type');
  }
  return decoded;
}

function signAdminToken(admin) {
  return jwt.sign(
    {
      type: 'admin',
      adminId: String(admin._id),
      email: admin.email,
      role: admin.role,
    },
    env.jwtAdminSecret,
    { expiresIn: '8h' }
  );
}

function verifyAdminToken(token) {
  const decoded = jwt.verify(token, env.jwtAdminSecret);
  if (decoded.type !== 'admin') {
    throw new Error('Invalid admin token type');
  }
  return decoded;
}

module.exports = {
  generateReferenceId,
  generateResumeToken,
  normalizeResumeToken,
  hashResumeToken,
  verifyResumeTokenHash,
  signFacultySessionToken,
  verifyFacultySessionToken,
  signAdminToken,
  verifyAdminToken,
};

