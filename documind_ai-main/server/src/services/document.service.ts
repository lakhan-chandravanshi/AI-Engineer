import { open, rm } from "node:fs/promises";
import type { Express } from "express";
import type { Prisma } from "@prisma/client";
import { prisma } from "../config/database.js";
import { UploadError } from "../errors/upload-error.js";
import {
  sanitizeOriginalName,
} from "../middleware/document-upload.middleware.js";
import { getAllowedDocumentType } from "./document-file-type.js";
import { processStoredDocument } from "./document-processing.service.js";
import type { UploadedDocumentResponse } from "../types/api.js";

const uploadDocumentSelect = {
  id: true,
  originalName: true,
  storedName: true,
  mimeType: true,
  fileSize: true,
  extractionStatus: true,
  createdAt: true,
} satisfies Prisma.DocumentSelect;

type UploadedDocumentRecord = Prisma.DocumentGetPayload<{
  select: typeof uploadDocumentSelect;
}>;

const removeUploadedFiles = async (files: Express.Multer.File[]): Promise<void> => {
  const removals = await Promise.allSettled(
    files.map((file) => rm(file.path, { force: true })),
  );

  for (const result of removals) {
    if (result.status === "rejected") {
      console.error("Failed to remove an incomplete upload:", result.reason);
    }
  }
};

const validateFileContent = async (file: Express.Multer.File): Promise<void> => {
  if (file.size === 0) {
    throw new UploadError("Empty files are not allowed");
  }

  const type = getAllowedDocumentType(file.originalname, file.mimetype);

  if (!type) {
    throw new UploadError("Unsupported file type or MIME type does not match extension");
  }

  const handle = await open(file.path, "r");

  try {
    const header = Buffer.alloc(1024);
    const { bytesRead } = await handle.read(header, 0, header.length, 0);
    const contents = header.subarray(0, bytesRead);

    if (type.extension === ".pdf" && contents.indexOf(Buffer.from("%PDF-")) === -1) {
      throw new UploadError("File content does not match its PDF type");
    }

    if (
      type.extension === ".png" &&
      !contents.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    ) {
      throw new UploadError("File content does not match its PNG type");
    }

    if (
      (type.extension === ".jpg" || type.extension === ".jpeg") &&
      !(contents[0] === 0xff && contents[1] === 0xd8 && contents[2] === 0xff)
    ) {
      throw new UploadError("File content does not match its JPEG type");
    }

    if ((type.extension === ".txt" || type.extension === ".csv") && contents.includes(0)) {
      throw new UploadError("Text files cannot contain binary data");
    }
  } finally {
    await handle.close();
  }
};

export const createDocuments = async (
  files: Express.Multer.File[],
  userId: string,
): Promise<UploadedDocumentResponse[]> => {
  if (files.length === 0) {
    throw new UploadError("Attach at least one file using the 'files' field");
  }

  const records = [];
  let documents: UploadedDocumentRecord[];

  try {
    for (const file of files) {
      await validateFileContent(file);
      records.push({
        userId,
        originalName: sanitizeOriginalName(file.originalname),
        storedName: file.filename,
        mimeType: file.mimetype,
        fileSize: file.size,
      });
    }

    documents = await prisma.$transaction(
      records.map((data) =>
        prisma.document.create({
          data,
          select: uploadDocumentSelect,
        }),
      ),
    );
  } catch (error) {
    await removeUploadedFiles(files);
    throw error;
  }

  const uploadedFilesByName = new Map(files.map((file) => [file.filename, file]));
  const processedDocuments: UploadedDocumentResponse[] = [];

  for (const document of documents) {
    const file = uploadedFilesByName.get(document.storedName);

    if (file === undefined) {
      throw new Error(`Uploaded file is missing for document ${document.id}`);
    }

    processedDocuments.push(await processStoredDocument(document, file.path));
  }

  return processedDocuments;
};
