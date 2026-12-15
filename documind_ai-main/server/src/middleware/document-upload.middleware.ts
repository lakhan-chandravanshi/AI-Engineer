import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { basename, resolve } from "node:path";
import multer from "multer";
import { env } from "../config/env.js";
import { UploadError } from "../errors/upload-error.js";
import { getAllowedDocumentType } from "../services/document-file-type.js";

export const MAX_UPLOAD_FILES = 10;
export const uploadDirectory = resolve(__dirname, "../../uploads");

export const sanitizeOriginalName = (originalName: string): string => {
  const normalizedPath = originalName.replace(/\\/g, "/");
  const safeName = basename(normalizedPath)
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim();

  if (
    safeName.length === 0 ||
    safeName === "." ||
    safeName === ".." ||
    Buffer.byteLength(safeName, "utf8") > 255
  ) {
    throw new UploadError("Invalid filename");
  }

  return safeName;
};

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    void mkdir(uploadDirectory, { recursive: true }).then(
      () => callback(null, uploadDirectory),
      (error: NodeJS.ErrnoException) => callback(error, uploadDirectory),
    );
  },
  filename: (_req, file, callback) => {
    const type = getAllowedDocumentType(file.originalname, file.mimetype);

    if (!type) {
      callback(new UploadError("Unsupported file type or MIME type does not match extension"), "");
      return;
    }

    callback(null, `${randomUUID()}${type.storedExtension}`);
  },
});

const multerUpload = multer({
  storage,
  limits: {
    fileSize: env.MAX_UPLOAD_FILE_SIZE_BYTES,
    files: MAX_UPLOAD_FILES,
    fields: 0,
    parts: MAX_UPLOAD_FILES,
  },
  fileFilter: (_req, file, callback) => {
    if (!getAllowedDocumentType(file.originalname, file.mimetype)) {
      callback(new UploadError("Unsupported file type or MIME type does not match extension"));
      return;
    }

    callback(null, true);
  },
});

export const receiveDocumentFiles = multerUpload.array("files", MAX_UPLOAD_FILES);
