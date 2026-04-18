import { Router } from 'express';
import { postController } from '../controllers/post.controller';
import { authenticate, optionalAuth } from '../middleware/auth.middleware';
import { likeController } from '../controllers/like.controller';
import { commentController } from '../controllers/comment.controller';

const router = Router();

// ── Statik / özel route'lar (parametreli route'lardan ÖNCE tanımlanmalı) ──────
router.get('/saved', authenticate, postController.getSavedPosts);
router.get('/feed', optionalAuth, postController.getFeed);
router.get('/explore', optionalAuth, postController.getExplore);
router.get('/search', optionalAuth, postController.searchPosts);
router.get('/reels', optionalAuth, postController.getReels);

// ── CRUD ──────────────────────────────────────────────────────────────────────
router.post('/', authenticate, postController.createPost);
router.post('/video', authenticate, postController.createVideoPost);
router.get('/:id', optionalAuth, postController.getPostById);
router.patch('/:id', authenticate, postController.updatePost);
router.delete('/:id', authenticate, postController.deletePost);

// ── Etkileşim (Like / Comment / Share / Save / View) ─────────────────────────
router.post('/:postId/like', authenticate, likeController.toggleLike);
router.get('/:postId/likers', likeController.getPostLikers);

router.post('/:postId/comments', authenticate, commentController.createComment);
router.get('/:postId/comments', commentController.getPostComments);
router.delete('/comments/:commentId', authenticate, commentController.deleteComment);

router.post('/:postId/share', optionalAuth, postController.sharePost);
router.post('/:postId/save', authenticate, postController.toggleSave);
router.post('/:postId/view', optionalAuth, postController.viewPost);

export default router;
