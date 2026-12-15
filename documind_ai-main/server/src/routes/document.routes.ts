import { Router } from "express";
import {
  getDocumentById,
  getDocuments,
  uploadDocuments,
} from "../controllers/document.controller.js";
import { receiveDocumentFiles } from "../middleware/document-upload.middleware.js";
import { requireAuth } from "../middleware/authentication.js";
import { validateParams } from "../middleware/validate-request.js";
import { idParamsSchema } from "../validation/id-params.validation.js";

const documentRouter = Router();

documentRouter.use(requireAuth);
documentRouter.get("/", getDocuments);
documentRouter.get("/:id", validateParams(idParamsSchema), getDocumentById);
documentRouter.post("/upload", receiveDocumentFiles, uploadDocuments);

export { documentRouter };
