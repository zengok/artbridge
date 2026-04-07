import cron from 'node-cron';
import { rankingService } from '../services/ranking.service';
import logger from '../utils/logger';

export const initRankingJob = () => {
  // Her ayın son günü gece 23:59'da çalıştır:
  cron.schedule('59 23 28-31 * *', async () => {
    const today = new Date();
    // find out if today is the last day of the month
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
    
    if (today.getDate() === lastDay) {
      logger.info('Aylık sıralamalar hesaplanıyor...');
      try {
        await rankingService.calculateMonthlyRankings();
        logger.info('Aylık sıralamalar başarıyla hesaplandı');
      } catch (error) {
        logger.error('Aylık sıralama hesaplanırken hata oluştu:', error);
      }
    }
  });
};
