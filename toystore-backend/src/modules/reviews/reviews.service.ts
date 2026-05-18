import { prisma } from '../../config/database';

export function computeAverageRating(ratings: number[]): number {
  if (ratings.length === 0) return 0;
  const sum = ratings.reduce((a, b) => a + b, 0);
  return Math.round((sum / ratings.length) * 10) / 10;
}

export interface CreateReviewData {
  rating: number;
  comment: string;
  imageUrls?: string[];
}

export interface UpdateReviewData {
  rating?: number;
  comment?: string;
}

export class ReviewsService {
  async getReviews(productId: number, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where: { productId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true } },
          images: true,
        },
      }),
      prisma.review.count({ where: { productId } }),
    ]);

    // Compute rating distribution and average from all reviews
    const allRatings = await prisma.review.findMany({
      where: { productId },
      select: { rating: true },
    });

    const ratingValues = allRatings.map((r) => r.rating);
    const averageRating = computeAverageRating(ratingValues);

    const ratingDistribution: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const r of ratingValues) {
      ratingDistribution[r] = (ratingDistribution[r] || 0) + 1;
    }

    return { reviews, total, page, limit, averageRating, ratingDistribution };
  }

  async createReview(userId: number, productId: number, data: CreateReviewData) {
    if (data.rating < 1 || data.rating > 5) {
      throw { status: 400, message: 'Đánh giá phải từ 1 đến 5 sao' };
    }
    if (data.comment.length < 10) {
      throw { status: 400, message: 'Nhận xét phải có ít nhất 10 ký tự' };
    }

    const product = await prisma.product.findFirst({ where: { id: productId, isActive: true } });
    if (!product) throw { status: 404, message: 'Sản phẩm không tồn tại' };

    // Kiểm tra user tồn tại
    const userExists = await prisma.user.findUnique({ where: { id: userId } });
    if (!userExists) throw { status: 401, message: 'Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.' };

    const existing = await prisma.review.findUnique({
      where: { productId_userId: { productId, userId } },
    });
    if (existing) throw { status: 409, message: 'Bạn đã đánh giá sản phẩm này rồi' };

    const review = await prisma.$transaction(async (tx) => {
      const created = await tx.review.create({
        data: {
          productId,
          userId,
          rating: data.rating,
          comment: data.comment,
          images: data.imageUrls?.length
            ? { create: data.imageUrls.map((url) => ({ imageUrl: url })) }
            : undefined,
        },
        include: { images: true, user: { select: { id: true, name: true } } },
      });

      const allRatings = await tx.review.findMany({
        where: { productId },
        select: { rating: true },
      });
      const avg = computeAverageRating(allRatings.map((r) => r.rating));

      await tx.product.update({
        where: { id: productId },
        data: { averageRating: avg, reviewCount: allRatings.length },
      });

      return created;
    });

    return review;
  }

  async updateReview(userId: number, productId: number, reviewId: number, data: UpdateReviewData) {
    const review = await prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) throw { status: 404, message: 'Đánh giá không tồn tại' };
    if (review.userId !== userId) throw { status: 403, message: 'Bạn không có quyền chỉnh sửa đánh giá này' };

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.review.update({
        where: { id: reviewId },
        data: {
          ...(data.rating !== undefined && { rating: data.rating }),
          ...(data.comment !== undefined && { comment: data.comment }),
        },
        include: { images: true, user: { select: { id: true, name: true } } },
      });

      const allRatings = await tx.review.findMany({
        where: { productId },
        select: { rating: true },
      });
      const avg = computeAverageRating(allRatings.map((r) => r.rating));

      await tx.product.update({
        where: { id: productId },
        data: { averageRating: avg },
      });

      return result;
    });

    return updated;
  }

  async deleteReview(userId: number, productId: number, reviewId: number) {
    const review = await prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) throw { status: 404, message: 'Đánh giá không tồn tại' };
    if (review.userId !== userId) throw { status: 403, message: 'Bạn không có quyền xóa đánh giá này' };

    await prisma.$transaction(async (tx) => {
      await tx.review.delete({ where: { id: reviewId } });

      const allRatings = await tx.review.findMany({
        where: { productId },
        select: { rating: true },
      });
      const avg = computeAverageRating(allRatings.map((r) => r.rating));

      await tx.product.update({
        where: { id: productId },
        data: { averageRating: avg, reviewCount: allRatings.length },
      });
    });
  }
}

export const reviewsService = new ReviewsService();
