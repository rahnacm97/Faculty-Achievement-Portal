const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const cloudinary = require('cloudinary').v2;
const env = require('../config/env');

const UPLOADS_ROOT = path.resolve(__dirname, '../uploads');

if (env.storageProvider === 'cloudinary' && env.cloudinary.cloudName) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
}

function sanitizeSegment(value = 'unknown') {
  return String(value)
    .trim()
    .replace(/[–—]/g, '-')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'unknown';
}

async function saveFile({ buffer, originalName, mimeType, yearLabel, semesterLabel, facultyCode, categorySlug }) {
  const ext = path.extname(originalName || '').toLowerCase() || '.bin';
  const storedFileName = `${uuidv4()}${ext}`;

  const relFolder = path.join(
    sanitizeSegment(yearLabel),
    sanitizeSegment(semesterLabel),
    sanitizeSegment(facultyCode),
    sanitizeSegment(categorySlug)
  );

  if (env.storageProvider === 'cloudinary' && env.cloudinary.cloudName) {
    const resourceType = mimeType === 'application/pdf' ? 'raw' : 'image';
    const folder = `faculty_achievements/${relFolder.replace(/\\/g, '/')}`;
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          public_id: path.basename(storedFileName, ext),
          resource_type: resourceType,
          type: 'authenticated',
        },
        (error, res) => (error ? reject(error) : resolve(res))
      );
      stream.end(buffer);
    });

    return {
      storedFileName,
      fileExtension: ext.replace('.', ''),
      storageProvider: 'cloudinary',
      storagePath: result.secure_url,
      cloudinaryPublicId: result.public_id,
    };
  }

  // Local private file storage outside public web root
  const targetDir = path.join(UPLOADS_ROOT, relFolder);
  await fsp.mkdir(targetDir, { recursive: true });
  const absPath = path.join(targetDir, storedFileName);
  await fsp.writeFile(absPath, buffer);

  const normalizedRelPath = path.join(relFolder, storedFileName).replace(/\\/g, '/');

  return {
    storedFileName,
    fileExtension: ext.replace('.', ''),
    storageProvider: 'local',
    storagePath: normalizedRelPath,
    cloudinaryPublicId: '',
  };
}

function resolveLocalAbsolutePath(storagePath) {
  const resolved = path.resolve(UPLOADS_ROOT, storagePath);
  if (!resolved.startsWith(UPLOADS_ROOT + path.sep) && resolved !== UPLOADS_ROOT) {
    throw new Error('Invalid file storage path');
  }
  return resolved;
}

async function getFileStream(doc) {
  if (doc.storageProvider === 'local') {
    const absPath = resolveLocalAbsolutePath(doc.storagePath);
    await fsp.access(absPath, fs.constants.R_OK);
    return fs.createReadStream(absPath);
  }
  throw new Error('Remote cloudinary stream should be fetched via signed URL');
}

async function getFileBuffer(doc) {
  if (doc.storageProvider === 'local') {
    const absPath = resolveLocalAbsolutePath(doc.storagePath);
    return fsp.readFile(absPath);
  }
  const res = await fetch(doc.storagePath);
  if (!res.ok) throw new Error('Failed to retrieve remote file');
  const arr = await res.arrayBuffer();
  return Buffer.from(arr);
}

async function deleteFile(doc) {
  if (doc.storageProvider === 'cloudinary' && doc.cloudinaryPublicId) {
    const resourceType = doc.fileType === 'application/pdf' ? 'raw' : 'image';
    await cloudinary.uploader.destroy(doc.cloudinaryPublicId, {
      resource_type: resourceType,
      type: 'authenticated',
    }).catch(() => {});
    return;
  }

  if (doc.storageProvider === 'local' && doc.storagePath) {
    try {
      const absPath = resolveLocalAbsolutePath(doc.storagePath);
      await fsp.unlink(absPath);
    } catch {
      // Ignore if already removed
    }
  }
}

module.exports = {
  UPLOADS_ROOT,
  sanitizeSegment,
  saveFile,
  resolveLocalAbsolutePath,
  getFileStream,
  getFileBuffer,
  deleteFile,
};

