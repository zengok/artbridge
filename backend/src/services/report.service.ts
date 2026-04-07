import prisma from '../config/database';

export const reportService = {
  async reportPost(reporterId: string, postId: string, reason: string, details?: string) {
    const post = await prisma.post.findUnique({
      where: { id: postId }
    });

    if (!post) throw new Error('Gönderi bulunamadı');
    if (post.userId === reporterId) throw new Error('Kendi gönderinizi raporlayamazsınız');

    const existingReport = await prisma.report.findFirst({
      where: { reporterId, postId }
    });

    if (existingReport) throw new Error('Bu gönderiyi zaten raporladınız');

    const report = await prisma.report.create({
      data: {
        reporterId,
        postId,
        reason,
        details,
        status: 'PENDING'
      }
    });

    const reportCount = await prisma.report.count({
      where: { postId }
    });

    if (reportCount >= 5) {
      await prisma.post.update({
        where: { id: postId },
        data: { isActive: false } // Auto-hide
      });
      console.log(`WARN: Post ${postId} auto-hidden due to ${reportCount} reports`);
      // Here usually we would notify admins
    }

    return report;
  },

  async reportComment(reporterId: string, commentId: string, reason: string, details?: string) {
    const comment = await prisma.comment.findUnique({
      where: { id: commentId }
    });

    if (!comment) throw new Error('Yorum bulunamadı');
    if (comment.userId === reporterId) throw new Error('Kendi yorumunuzu raporlayamazsınız');

    const existingReport = await prisma.report.findFirst({
      where: { reporterId, commentId }
    });

    if (existingReport) throw new Error('Bu yorumu zaten raporladınız');

    const report = await prisma.report.create({
      data: {
        reporterId,
        commentId,
        reason,
        details,
        status: 'PENDING'
      }
    });

    const reportCount = await prisma.report.count({
      where: { commentId }
    });

    if (reportCount >= 3) {
      await prisma.comment.update({
        where: { id: commentId },
        data: { isActive: false }
      });
    }

    return report;
  },

  async getUserReports(userId: string) {
    return prisma.report.findMany({
      where: { reporterId: userId },
      orderBy: { createdAt: 'desc' }
    });
  }
};
