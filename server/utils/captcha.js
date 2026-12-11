const crypto = require('crypto');
const env = require('../config/env');

function createCaptchaChallenge() {
  const a = crypto.randomInt(2, 19);
  const b = crypto.randomInt(2, 15);
  const answer = String(a + b);
  const expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes
  const nonce = crypto.randomBytes(6).toString('hex');
  const payload = `${answer}:${expiresAt}:${nonce}`;
  const signature = crypto
    .createHmac('sha256', env.captchaSecret)
    .update(payload)
    .digest('hex');

  const captchaToken = Buffer.from(`${expiresAt}:${nonce}:${signature}`).toString('base64url');

  return {
    question: `What is ${a} + ${b}?`,
    captchaToken,
    expiresAt,
  };
}

function verifyCaptchaChallenge(captchaToken, userAnswer) {
  if (!captchaToken || userAnswer === undefined || userAnswer === null) {
    return { valid: false, message: 'Human verification answer is required.' };
  }

  let decoded;
  try {
    decoded = Buffer.from(String(captchaToken), 'base64url').toString('utf8');
  } catch {
    return { valid: false, message: 'Invalid verification token.' };
  }

  const parts = decoded.split(':');
  if (parts.length !== 3) {
    return { valid: false, message: 'Malformed verification token.' };
  }

  const [expiresAtStr, nonce, signature] = parts;
  const expiresAt = Number(expiresAtStr);
  if (!Number.isFinite(expiresAt) || Date.now() > expiresAt) {
    return { valid: false, message: 'Verification challenge expired. Please refresh the challenge.' };
  }

  const normalizedAnswer = String(userAnswer).trim();
  const expectedPayload = `${normalizedAnswer}:${expiresAtStr}:${nonce}`;
  const expectedSig = crypto
    .createHmac('sha256', env.captchaSecret)
    .update(expectedPayload)
    .digest('hex');

  const sigBuf = Buffer.from(signature, 'hex');
  const expBuf = Buffer.from(expectedSig, 'hex');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, message: 'Incorrect verification answer. Please try again.' };
  }

  return { valid: true };
}

module.exports = {
  createCaptchaChallenge,
  verifyCaptchaChallenge,
};

