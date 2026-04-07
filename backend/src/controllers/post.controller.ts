import { Request, Response, NextFunction } from 'express';
import * as postService from '../services/post.service';
import { sendResponse } from '../utils/response';
import { ArtCategory } from '@prisma/client';

export const createPost = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const result = await postService.createPost(userId, req.body);
    return sendResponse(res, 201, true, result, 'Gönderi oluşturuldu');
  } catch (error) {
    next(error);
  }
};

export const getPostById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const currentUserId = req.user?.userId;
    const result = await postService.getPostById(id, currentUserId);
    return sendResponse(res, 200, true, result);
  } catch (error: any) {
    if (error.message.includes('bulunamadı')) {
      return sendResponse(res, 404, false, null, error.message);
    }
    next(error);
  }
};

export const getFeed = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const cursor = req.query.cursor as string;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
    
    const result = await postService.getFeed(userId, cursor, limit);
    return sendResponse(res, 200, true, result);
  } catch (error) {
    next(error);
  }
};

export const getExplore = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const category = req.query.category as ArtCategory | undefined;
    const cursor = req.query.cursor as string;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
    const currentUserId = req.user?.userId;
    
    const result = await postService.getExplore(category, cursor, limit, currentUserId);
    return sendResponse(res, 200, true, result);
  } catch (error) {
    next(error);
  }
};

export const getPostsByCategory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const category = req.params.category as string;
    const cursor = req.query.cursor as string;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
    const currentUserId = req.user?.userId;
    
    const result = await postService.getPostsByCategory(category, cursor, limit, currentUserId);
    return sendResponse(res, 200, true, result);
  } catch (error) {
    next(error);
  }
};

export const searchPosts = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = req.query.q as string;
    if (!query) return sendResponse(res, 400, false, null, 'Arama terimi gereklidir');
    
    const cursor = req.query.cursor as string;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
    const currentUserId = req.user?.userId;
    
    const result = await postService.searchPosts(query, cursor, limit, currentUserId);
    return sendResponse(res, 200, true, result);
  } catch (error) {
    next(error);
  }
};

export const updatePost = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.userId;
    const result = await postService.updatePost(id, userId, req.body);
    return sendResponse(res, 200, true, result, 'Gönderi güncellendi');
  } catch (error: any) {
    if (error.message.includes('Yetkisiz') || error.message.includes('bulunamadı')) {
      return sendResponse(res, error.message.includes('Yetkisiz') ? 403 : 404, false, null, error.message);
    }
    next(error);
  }
};

export const deletePost = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.userId;
    await postService.deletePost(id, userId);
    return sendResponse(res, 200, true, null, 'Gönderi silindi');
  } catch (error: any) {
    if (error.message.includes('Yetkisiz') || error.message.includes('bulunamadı')) {
      return sendResponse(res, error.message.includes('Yetkisiz') ? 403 : 404, false, null, error.message);
    }
    next(error);
  }
};

export const reportPost = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const userId = req.user!.userId;
    const { reason, details } = req.body;
    const { reportService } = require('../services/report.service');
    const result = await reportService.reportPost(userId, id, reason, details);
    return sendResponse(res, 200, true, result, 'Gönderi raporlandı');
  } catch (error) {
    next(error);
  }
};

export const incrementShareCount = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = req.params.id as string;
    const userId = req.user?.userId;
    const { shareService } = require('../services/share.service');
    const result = await shareService.incrementShareCount(id, userId);
    return sendResponse(res, 200, true, result);
  } catch (error) {
    next(error);
  }
};
