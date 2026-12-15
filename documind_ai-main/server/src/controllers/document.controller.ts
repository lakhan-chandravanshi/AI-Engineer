import type { RequestHandler } from "express";
import { createDocuments } from "../services/document.service.js";
import { DocumentQueryService } from "../services/document-query.service.js";
import type {
  ApiResponse,
  PaginatedApiResponse,
  UploadedDocumentResponse,
} from "../types/api.js";
import type { DocumentMetadataResponse } from "../types/document.js";
import { parsePaginationQuery } from "../validation/pagination.validation.js";
import { getAuthenticatedUser } from "../middleware/authentication.js";

const documentQueryService = new DocumentQueryService();

export const uploadDocuments: RequestHandler = async (req, res, next) => {
  try {
    const files = Array.isArray(req.files) ? req.files : [];
    const { userId } = getAuthenticatedUser(req);
    const documents = await createDocuments(files, userId);
    const response: ApiResponse<UploadedDocumentResponse[]> = {
      success: true,
      data: documents,
    };

    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
};

export const getDocuments: RequestHandler<
  Record<string, string>,
  PaginatedApiResponse<DocumentMetadataResponse>
> = async (req, res, next) => {
  try {
    const pagination = parsePaginationQuery(req.query);
    const { userId } = getAuthenticatedUser(req);
    const result = await documentQueryService.getAll(pagination, userId);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getDocumentById: RequestHandler<
  { id: string },
  ApiResponse<DocumentMetadataResponse>
> = async (req, res, next) => {
  try {
    const { userId } = getAuthenticatedUser(req);
    const document = await documentQueryService.getById(req.params.id, userId);
    const response: ApiResponse<DocumentMetadataResponse> = {
      success: true,
      data: document,
    };

    res.status(200).json(response);
  } catch (error) {
    next(error);
  }
};
