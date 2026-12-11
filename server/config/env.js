const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/faculty_achievement_portal',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  jwtAdminSecret: process.env.JWT_ADMIN_SECRET || 'dev_admin_secret_change_me',
  jwtFacultySecret: process.env.JWT_FACULTY_SECRET || 'dev_faculty_secret_change_me',
  captchaSecret: process.env.CAPTCHA_SECRET || 'dev_captcha_secret_change_me',
  adminName: (process.env.ADMIN_NAME || 'Portal Administrator').trim(),
  adminEmail: (process.env.ADMIN_EMAIL || 'admin@college.edu').trim().toLowerCase(),
  adminPassword: (process.env.ADMIN_PASSWORD || 'Admin@2026!ChangeMe').trim(),
  storageProvider: (process.env.STORAGE_PROVIDER || 'local').trim().toLowerCase(),
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB) || 10,
  cloudinary: {
    url: (process.env.CLOUDINARY_URL || '').trim(),
    cloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    apiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
    apiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'Faculty Achievement Portal <noreply@college.edu>',
  },
};

module.exports = env;

