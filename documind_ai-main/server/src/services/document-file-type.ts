import { extname } from "node:path";
import type { AllowedDocumentType } from "../types/document.js";

const fileTypes: Record<
  string,
  { kind: AllowedDocumentType["kind"]; mimeTypes: readonly string[]; storedExtension: string }
> = {
  ".pdf": { kind: "pdf", mimeTypes: ["application/pdf"], storedExtension: ".pdf" },
  ".txt": { kind: "text", mimeTypes: ["text/plain"], storedExtension: ".txt" },
  ".csv": {
    kind: "csv",
    mimeTypes: ["text/csv", "application/csv", "application/vnd.ms-excel"],
    storedExtension: ".csv",
  },
  ".png": { kind: "image", mimeTypes: ["image/png"], storedExtension: ".png" },
  ".jpg": { kind: "image", mimeTypes: ["image/jpeg"], storedExtension: ".jpg" },
  ".jpeg": { kind: "image", mimeTypes: ["image/jpeg"], storedExtension: ".jpg" },
};

export const getAllowedDocumentType = (
  originalName: string,
  mimeType: string,
): AllowedDocumentType | undefined => {
  const extension = extname(originalName).toLowerCase();
  const fileType = fileTypes[extension];

  if (!fileType || !fileType.mimeTypes.includes(mimeType.toLowerCase())) {
    return undefined;
  }

  return {
    kind: fileType.kind,
    extension,
    storedExtension: fileType.storedExtension,
  };
};
