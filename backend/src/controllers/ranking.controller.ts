import { Request, Response, NextFunction } from 'express';
import { rankingService } from '../services/ranking.service';
import { sendResponse } from '../utils/response';
import { ArtCategory } from '@prisma/client';

export const getCurrentMonthRankings = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const category = req.params.category as ArtCategory;
    const result = await rankingService.getCurrentMonthRankings(category);
    return sendResponse(res, 200, true, result);
  } catch (error) {
    next(error);
  }
};

export const getRankingHistory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const category = req.params.category as ArtCategory;
    const year = parseInt(req.params.year as string);
    const month = parseInt(req.params.month as string);
    
    const result = await rankingService.getRankingHistory(category, month, year);
    return sendResponse(res, 200, true, result);
  } catch (error) {
    next(error);
  }
};

export const calculateRankings = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await rankingService.calculateMonthlyRankings();
    return sendResponse(res, 200, true, null, 'Sıralamalar hesaplandı');
  } catch (error) {
    next(error);
  }
};
