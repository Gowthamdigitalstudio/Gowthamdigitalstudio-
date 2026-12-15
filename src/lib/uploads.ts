import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, handleFirestoreError, OperationType, storage } from './firebase';
import { VALIDATION_LIMITS } from '../types/studio';

export interface UploadedFileResult {
  url: string;
  name: string;
  size: number;
  mimeType: string;
}

const ALLOWED_EXTENSIONS = new Set([
  'pdf',
  'png',
  'jpg',
  'jpeg',
  'webp',
  'xlsx',
  'xls',
  'csv',
  'pptx',
  'ppt',
  'docx',
  'doc',
  'txt',
  'zip',
]);

const ALLOWED_IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'webp']);

export function validateAttachmentFile(file: File, imagesOnly = false): string | null {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (imagesOnly && !ALLOWED_IMAGE_EXTENSIONS.has(ext)) {
    return 'Please choose a PNG, JPG, JPEG, or WEBP image file.';
  }
  if (!imagesOnly && !ALLOWED_EXTENSIONS.has(ext)) {
    return 'Unsupported file type. Allowed: PDF, PNG, JPG, WEBP, XLSX, CSV, PPTX, DOCX, TXT, ZIP.';
  }
  if (file.size <= 0) {
    return 'Selected file is empty.';
  }
  if (file.size > VALIDATION_LIMITS.MAX_ATTACHMENT_BYTES) {
    return 'File exceeds the 5 MB maximum upload limit.';
  }
  return null;
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
}

async function compressImageToDataUrl(file: File, maxBytes: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        const maxDim = 1400;
        if (width > maxDim || height > maxDim) {
          const scale = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.82;
        let dataUrl = canvas.toDataURL('image/webp', quality);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }

        while (dataUrl.length > maxBytes * 1.35 && quality > 0.35) {
          quality -= 0.12;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }

        if (dataUrl.length > 600000) {
          const shrinkCanvas = document.createElement('canvas');
          shrinkCanvas.width = Math.round(width * 0.65);
          shrinkCanvas.height = Math.round(height * 0.65);
          const sCtx = shrinkCanvas.getContext('2d');
          if (sCtx) {
            sCtx.drawImage(canvas, 0, 0, shrinkCanvas.width, shrinkCanvas.height);
            dataUrl = shrinkCanvas.toDataURL('image/jpeg', 0.68);
          }
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Upload timeout')), ms);
    promise
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

export async function uploadStudioFile(
  file: File,
  target: 'order_attachments' | 'portfolio_assets',
  uniqueId: string,
): Promise<UploadedFileResult> {
  const safeName = sanitizeFileName(file.name);
  const storageFolder = target === 'order_attachments' ? 'order-attachments' : 'portfolio-assets';
  const storageRef = ref(storage, `${storageFolder}/${uniqueId}_${safeName}`);

  // Tier 1: Try Firebase Storage first
  try {
    await withTimeout(uploadBytes(storageRef, file, { contentType: file.type || 'application/octet-stream' }), 5500);
    const url = await withTimeout(getDownloadURL(storageRef), 4000);
    return {
      url,
      name: safeName,
      size: file.size,
      mimeType: file.type || 'application/octet-stream',
    };
  } catch {
    // Fall through to size-bounded Firestore fallback when Storage rules/bucket are not initialized
  }

  // Tier 2: Size-bounded Firestore attachment fallback (images compressed automatically)
  const isImage = file.type.startsWith('image/');
  let dataUrl: string;
  let storedSize = file.size;
  let mimeType = file.type || 'application/octet-stream';

  if (isImage) {
    dataUrl = await compressImageToDataUrl(file, VALIDATION_LIMITS.MAX_FALLBACK_BYTES);
    storedSize = Math.min(file.size, VALIDATION_LIMITS.MAX_FALLBACK_BYTES);
    mimeType = dataUrl.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';
  } else {
    if (file.size > VALIDATION_LIMITS.MAX_FALLBACK_BYTES) {
      throw new Error(
        'Document exceeds the 450 KB direct cloud limit. Please upload a smaller file or share a cloud link inside the project description.',
      );
    }
    dataUrl = await readFileAsDataUrl(file);
  }

  if (dataUrl.length > 620000) {
    throw new Error('Compressed file still exceeds cloud attachment limit (450 KB). Please use a smaller file.');
  }

  const assetId = `${uniqueId}_${Date.now().toString(36)}`;
  const docPath = `${target}/${assetId}`;
  try {
    await setDoc(doc(db, target, assetId), {
      name: safeName,
      mimeType,
      size: Math.max(1, Math.min(storedSize, VALIDATION_LIMITS.MAX_FALLBACK_BYTES)),
      dataUrl,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }

  return {
    url: `firestore-asset://${target}/${assetId}`,
    name: safeName,
    size: file.size,
    mimeType,
  };
}

export async function resolveAttachmentDataUrl(attachmentUrl: string): Promise<string> {
  if (!attachmentUrl.startsWith('firestore-asset://')) {
    return attachmentUrl;
  }
  const clean = attachmentUrl.replace('firestore-asset://', '');
  const [collectionName, docId] = clean.split('/');
  if (
    (collectionName !== 'order_attachments' && collectionName !== 'portfolio_assets') ||
    !docId
  ) {
    throw new Error('Invalid attachment reference.');
  }

  try {
    const snap = await getDoc(doc(db, collectionName, docId));
    if (!snap.exists()) {
      throw new Error('Attachment not found.');
    }
    const data = snap.data() as { dataUrl?: string };
    return data.dataUrl || '';
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `${collectionName}/${docId}`);
  }
}
