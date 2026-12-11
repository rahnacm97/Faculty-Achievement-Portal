const nodemailer = require('nodemailer');
const env = require('../config/env');

let transporter = null;

function getTransporter() {
  if (!env.smtp.host || !env.smtp.user) {
    return null;
  }
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }
  return transporter;
}

async function sendSessionAcknowledgementEmail({ to, facultyName, referenceId, semesterLabel }) {
  const mailer = getTransporter();
  if (!mailer || !to) {
    return { sent: false, reason: 'SMTP not configured' };
  }

  try {
    await mailer.sendMail({
      from: env.smtp.from,
      to,
      subject: `Faculty Achievement Portal — Reference ID ${referenceId}`,
      text: `Dear ${facultyName},\n\nYour Faculty Achievement Collection session for ${semesterLabel} has been created.\n\nReference ID: ${referenceId}\n\nPlease retain your Reference ID and the Resume Token shown on your acknowledgement screen to resume and complete your remaining achievement categories.\n\nRegards,\nFaculty Achievement Collection Portal`,
    });
    return { sent: true };
  } catch (err) {
    console.warn('Email notification skipped:', err.message);
    return { sent: false, reason: err.message };
  }
}

module.exports = {
  sendSessionAcknowledgementEmail,
};

