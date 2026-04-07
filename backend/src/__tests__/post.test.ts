import request from 'supertest';
import app from '../app';
import * as postService from '../services/post.service';
import { likeService } from '../services/like.service';

jest.mock('../services/post.service');
jest.mock('../services/like.service', () => ({
  likeService: {
    toggleLike: jest.fn()
  }
}));
jest.mock('../middleware/auth.middleware', () => ({
  authenticate: (req: any, res: any, next: any) => {
    req.user = { userId: 'testId' };
    next();
  }
}));

describe('Post & Interaction Endpoints', () => {
  it('should get post feed', async () => {
    (postService.getFeed as jest.Mock).mockResolvedValue({
      data: [{ id: 'post1' }],
      nextCursor: null,
      hasMore: false
    });

    const res = await request(app).get('/api/v1/posts/feed');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.data).toHaveLength(1);
  });

  it('should toggle like on a post', async () => {
    (likeService.toggleLike as jest.Mock).mockResolvedValue({ liked: true, likeCount: 1 });

    const res = await request(app).post('/api/v1/posts/post1/like');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Gönderi beğenildi');
  });
});
