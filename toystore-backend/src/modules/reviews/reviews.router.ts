import { Router } from 'express';
import { reviewsController } from './reviews.controller';
import { authMiddleware } from '../../middleware/auth.middleware';
import { upload } from '../../config/multer';

// mergeParams: true so :productId from parent router is accessible
const router = Router({ mergeParams: true });

// Public
router.get('/', reviewsController.getReviews.bind(reviewsController));

// Auth required
router.post(
  '/',
  authMiddleware,
  upload.array('images', 5),
  reviewsController.createReview.bind(reviewsController)
);
router.put('/:reviewId', authMiddleware, reviewsController.updateReview.bind(reviewsController));
router.delete('/:reviewId', authMiddleware, reviewsController.deleteReview.bind(reviewsController));

export default router;
