const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const cloudinary = require('cloudinary').v2;
const env = require('../config/env');

const UPLOADS_ROOT = path.resolve(__dirname, '../uploads');

function isCloudinaryConfigured() {
  if (env.storageProvider !== 'cloudinary') return false;
  if (env.cloudinary.url) return true;
  return Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);
}

if (isCloudinaryConfigured() && !env.cloudinary.url) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

function sanitizeSegment(value = 'unknown') {
  return (
    String(value)
      .trim()
      .replace(/[–—]/g, '-')
      .replace(/[^a-zA-Z0-9._-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'unknown'
  );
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

  if (env.storageProvider === 'cloudinary') {
    if (!isCloudinaryConfigured()) {
      const err = new Error(
        'Cloudinary storage is enabled, but CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET (or CLOUDINARY_URL) are not set.'
      );
      err.statusCode = 500;
      throw err;
    }

    const folder = `faculty_achievements/${relFolder.replace(/\\/g, '/')}`;
    const publicId = path.basename(storedFileName, ext);

    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          public_id: publicId,
          resource_type: 'auto',
        },
        (error, res) => {
          if (error) {
            console.error('[Cloudinary Upload Error]', error);
            const wrapped = new Error(`Cloudinary error: ${error.message || 'Upload failed'}`);
            wrapped.statusCode = error.http_code && error.http_code >= 400 ? error.http_code : 502;
            return reject(wrapped);
          }
          resolve(res);
        }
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
  throw new Error('Remote cloudinary stream should be fetched via getFileBuffer');
}

function detectCloudinaryResourceType(doc) {
  if (doc.storagePath && doc.storagePath.includes('/raw/')) return 'raw';
  return 'image';
}

function getSignedCloudinaryUrl(doc) {
  if (!doc.cloudinaryPublicId) return doc.storagePath;
  const resourceType = detectCloudinaryResourceType(doc);
  return cloudinary.url(doc.cloudinaryPublicId, {
    resource_type: resourceType,
    sign_url: true,
    secure: true,
  });
}

async function getFileBuffer(doc) {
  if (doc.storageProvider === 'local') {
    const absPath = resolveLocalAbsolutePath(doc.storagePath);
    return fsp.readFile(absPath);
  }

  const urlsToTry = [doc.storagePath, getSignedCloudinaryUrl(doc)].filter(Boolean);
  let lastStatus = 500;
  for (const url of urlsToTry) {
    const res = await fetch(url);
    if (res.ok) {
      const arr = await res.arrayBuffer();
      return Buffer.from(arr);
    }
    lastStatus = res.status;
  }
  throw new Error(`Failed to retrieve remote file (status ${lastStatus})`);
}

async function deleteFile(doc) {
  if (doc.storageProvider === 'cloudinary' && doc.cloudinaryPublicId) {
    const resourceType = detectCloudinaryResourceType(doc);
    await cloudinary.uploader
      .destroy(doc.cloudinaryPublicId, {
        resource_type: resourceType,
      })
      .catch(() => {});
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
