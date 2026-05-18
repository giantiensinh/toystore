import { prisma } from '../../config/database';

export class WishlistService {
  async getWishlist(userId: number) {
    const wishlist = await prisma.wishlist.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: { where: { isPrimary: true }, take: 1 },
                category: { select: { id: true, name: true } },
              },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    return wishlist?.items || [];
  }

  async addItem(userId: number, productId: number) {
    const product = await prisma.product.findFirst({ where: { id: productId, isActive: true } });
    if (!product) throw { status: 404, message: 'Sản phẩm không tồn tại' };

    // Kiểm tra user tồn tại — tránh foreign key error khi token cũ
    const userExists = await prisma.user.findUnique({ where: { id: userId } });
    if (!userExists) throw { status: 401, message: 'Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.' };

    let wishlist = await prisma.wishlist.findUnique({ where: { userId } });
    if (!wishlist) {
      wishlist = await prisma.wishlist.create({ data: { userId } });
    }

    const existing = await prisma.wishlistItem.findUnique({
      where: { wishlistId_productId: { wishlistId: wishlist.id, productId } },
    });
    if (existing) throw { status: 409, message: 'Sản phẩm đã có trong danh sách yêu thích' };

    await prisma.wishlistItem.create({ data: { wishlistId: wishlist.id, productId } });
  }

  async removeItem(userId: number, productId: number) {
    const wishlist = await prisma.wishlist.findUnique({ where: { userId } });
    if (!wishlist) throw { status: 404, message: 'Sản phẩm không có trong danh sách yêu thích' };

    const item = await prisma.wishlistItem.findUnique({
      where: { wishlistId_productId: { wishlistId: wishlist.id, productId } },
    });
    if (!item) throw { status: 404, message: 'Sản phẩm không có trong danh sách yêu thích' };

    await prisma.wishlistItem.delete({ where: { id: item.id } });
  }

  async checkItem(userId: number, productId: number): Promise<{ isWishlisted: boolean }> {
    const wishlist = await prisma.wishlist.findUnique({ where: { userId } });
    if (!wishlist) return { isWishlisted: false };

    const item = await prisma.wishlistItem.findUnique({
      where: { wishlistId_productId: { wishlistId: wishlist.id, productId } },
    });
    return { isWishlisted: !!item };
  }
}

export const wishlistService = new WishlistService();
