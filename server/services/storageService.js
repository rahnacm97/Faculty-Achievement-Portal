const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
const cloudinary = require('cloudinary').v2;
const env = require('../config/env');

const UPLOADS_ROOT = path.resolve(__dirname, '../uploads');

function parseCloudinaryUrl(rawUrl = '') {
  const cleaned = String(rawUrl).trim().replace(/^CLOUDINARY_URL=/i, '');
  const match = cleaned.match(/^cloudinary:\/\/([^:]+):([^@]+)@(.+)$/);
  if (!match) return null;
  return {
    apiKey: match[1].trim(),
    apiSecret: match[2].trim(),
    cloudName: match[3].trim(),
  };
}

function resolveCloudinaryCredentials() {
  if (env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret) {
    return {
      cloudName: env.cloudinary.cloudName,
      apiKey: env.cloudinary.apiKey,
      apiSecret: env.cloudinary.apiSecret,
    };
  }
  if (env.cloudinary.url) {
    return parseCloudinaryUrl(env.cloudinary.url);
  }
  return null;
}

function isCloudinaryConfigured() {
  const provider = (process.env.STORAGE_PROVIDER || env.storageProvider || 'local').trim().toLowerCase();
  if (provider !== 'cloudinary') return false;
  const creds = resolveCloudinaryCredentials();
  return Boolean(creds && creds.cloudName && creds.apiKey && creds.apiSecret);
}

function ensureCloudinaryConfig() {
  const creds = resolveCloudinaryCredentials();
  if (!creds) return false;
  cloudinary.config({
    cloud_name: creds.cloudName,
    api_key: creds.apiKey,
    api_secret: creds.apiSecret,
    secure: true,
  });
  return true;
}

ensureCloudinaryConfig();

function getGridFSBucket() {
  if (!mongoose.connection || mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    throw new Error('MongoDB connection is not ready for GridFS storage');
  }
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: 'uploads',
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

async function saveToGridFS({ buffer, storedFileName, mimeType, originalName, relFolder }) {
  const bucket = getGridFSBucket();
  const uploadStream = bucket.openUploadStream(storedFileName, {
    contentType: mimeType,
    metadata: {
      originalName,
      folder: relFolder.replace(/\\/g, '/'),
    },
  });

  await new Promise((resolve, reject) => {
    uploadStream.on('error', reject);
    uploadStream.on('finish', resolve);
    uploadStream.end(buffer);
  });

  return String(uploadStream.id);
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

  const provider = (process.env.STORAGE_PROVIDER || env.storageProvider || 'local').trim().toLowerCase();

  if (provider === 'gridfs') {
    const fileId = await saveToGridFS({ buffer, storedFileName, mimeType, originalName, relFolder });
    return {
      storedFileName,
      fileExtension: ext.replace('.', ''),
      storageProvider: 'gridfs',
      storagePath: fileId,
      cloudinaryPublicId: '',
    };
  }

  if (provider === 'cloudinary') {
    const creds = resolveCloudinaryCredentials();
    if (isCloudinaryConfigured() && creds && ensureCloudinaryConfig()) {
      const folder = `faculty_achievements/${relFolder.replace(/\\/g, '/')}`;
      const isPdf = mimeType === 'application/pdf';
      const uploadAttempts = isPdf
        ? [
            { resourceType: 'raw', publicId: storedFileName },
            { resourceType: 'auto', publicId: path.basename(storedFileName, ext) },
          ]
        : [{ resourceType: 'image', publicId: path.basename(storedFileName, ext) }];

      let lastError = null;
      for (const attempt of uploadAttempts) {
        try {
          const timestamp = Math.floor(Date.now() / 1000);
          const paramsToSign = {
            folder,
            public_id: attempt.publicId,
            timestamp,
          };
          const signature = cloudinary.utils.api_sign_request(paramsToSign, creds.apiSecret);

          const form = new FormData();
          form.append('file', new Blob([buffer], { type: mimeType || 'application/octet-stream' }), originalName || storedFileName);
          form.append('api_key', creds.apiKey);
          form.append('timestamp', String(timestamp));
          form.append('signature', signature);
          form.append('folder', folder);
          form.append('public_id', attempt.publicId);

          const uploadRes = await fetch(
            `https://api.cloudinary.com/v1_1/${encodeURIComponent(creds.cloudName)}/${attempt.resourceType}/upload`,
            {
              method: 'POST',
              body: form,
            }
          );

          const rawText = await uploadRes.text();
          let data = null;
          try {
            data = JSON.parse(rawText);
          } catch {
            data = { rawText };
          }

          if (!uploadRes.ok) {
            throw {
              http_code: uploadRes.status,
              resourceType: attempt.resourceType,
              message: data?.error?.message || rawText.slice(0, 300),
            };
          }

          return {
            storedFileName,
            fileExtension: ext.replace('.', ''),
            storageProvider: 'cloudinary',
            storagePath: data.secure_url,
            cloudinaryPublicId: data.public_id,
          };
        } catch (error) {
          lastError = error;
        }
      }

      console.error('[Cloudinary Upload Error - Falling back to MongoDB GridFS]', lastError);
    } else {
      console.warn('[Storage] STORAGE_PROVIDER=cloudinary without valid credentials — using MongoDB GridFS');
    }

    // Automatic persistent fallback to MongoDB GridFS so uploads never fail on Render
    const fileId = await saveToGridFS({ buffer, storedFileName, mimeType, originalName, relFolder });
    return {
      storedFileName,
      fileExtension: ext.replace('.', ''),
      storageProvider: 'gridfs',
      storagePath: fileId,
      cloudinaryPublicId: '',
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
  if (doc.storageProvider === 'gridfs') {
    const bucket = getGridFSBucket();
    return bucket.openDownloadStream(new mongoose.Types.ObjectId(doc.storagePath));
  }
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
  if (doc.storageProvider === 'gridfs') {
    const stream = await getFileStream(doc);
    const chunks = [];
    for await (const chunk of stream) {
      chunks.push(chunk);
    }
    return Buffer.concat(chunks);
  }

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
  if (doc.storageProvider === 'gridfs' && doc.storagePath) {
    try {
      const bucket = getGridFSBucket();
      await bucket.delete(new mongoose.Types.ObjectId(doc.storagePath));
    } catch {
      // Ignore if already removed
    }
    return;
  }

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
