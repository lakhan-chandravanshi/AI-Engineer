import type { RequestHandler } from "express";
import { AnalysisQueryService } from "../services/analysis-query.service.js";
import { AnalysisService } from "../services/analysis.service.js";
import type {
  AnalysisDetailResponse,
  AnalysisHistoryItem,
  AnalysisResponse,
} from "../types/analysis.js";
import type {
  ApiResponse,
  PaginatedApiResponse,
} from "../types/api.js";
import type { CreateAnalysisRequest } from "../validation/analysis.validation.js";
import { parsePaginationQuery } from "../validation/pagination.validation.js";
import { getAuthenticatedUser } from "../middleware/authentication.js";

const analysisService = new AnalysisService();
const analysisQueryService = new AnalysisQueryService();

export const createAnalysis: RequestHandler<
  Record<string, string>,
  ApiResponse<AnalysisResponse>,
  CreateAnalysisRequest
> = async (req, res, next) => {
  try {
    const { userId } = getAuthenticatedUser(req);
    const analysis = await analysisService.createAnalysis(req.body, userId);
    const response: ApiResponse<AnalysisResponse> = {
      success: true,
      data: analysis,
    };

    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
};

export const getAnalysisHistory: RequestHandler<
  Record<string, string>,
  PaginatedApiResponse<AnalysisHistoryItem>
> = async (req, res, next) => {
  try {
    const pagination = parsePaginationQuery(req.query);
    const { userId } = getAuthenticatedUser(req);
    const result = await analysisQueryService.getHistory(pagination, userId);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getPendingAnalyses: RequestHandler<
  Record<string, string>,
  PaginatedApiResponse<AnalysisHistoryItem>
> = async (req, res, next) => {
  try {
    const pagination = parsePaginationQuery(req.query);
    const { userId } = getAuthenticatedUser(req);
    const result = await analysisQueryService.getPending(pagination, userId);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getAnalysisById: RequestHandler<
  { id: string },
  ApiResponse<AnalysisDetailResponse>
> = async (req, res, next) => {
  try {
    const { userId } = getAuthenticatedUser(req);
    const analysis = await analysisQueryService.getById(req.params.id, userId);
    const response: ApiResponse<AnalysisDetailResponse> = {
      success: true,
      data: analysis,
    };

    res.status(200).json(response);
  } catch (error) {
    next(error);
  }
};
