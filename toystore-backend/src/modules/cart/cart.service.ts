import { prisma as db } from '../../config/database';
import { Cart, CartItem, Product } from '@prisma/client';

export interface CartItemWithProduct extends CartItem {
  product: Product;
}

export interface CartWithItems extends Cart {
  items: CartItemWithProduct[];
}

export interface CartResponse {
  id: number;
  userId: number;
  items: Array<{
    id: number;
    productId: number;
    quantity: number;
    product: {
      id: number;
      name: string;
      price: number;
      stockQuantity: number;
    };
  }>;
  total: number;
  createdAt: Date;
  updatedAt: Date;
}

export class CartService {
  /**
   * Get or create cart for user
   */
  private async getOrCreateCart(userId: number): Promise<Cart> {
    let cart = await db.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      cart = await db.cart.create({
        data: {
          userId,
        },
      });
    }

    return cart;
  }

  /**
   * Get cart with items and product info
   */
  async getCart(userId: number): Promise<CartResponse | null> {
    const cart = await db.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                price: true,
                stockQuantity: true,
                images: {
                  where: { isPrimary: true },
                  select: { imageUrl: true },
                  take: 1,
                },
              },
            },
          },
        },
      },
    });

    if (!cart) {
      return null;
    }

    // Calculate total
    const total = cart.items.reduce((sum, item) => {
      return sum + Number(item.product.price) * item.quantity;
    }, 0);

    return {
      ...cart,
      items: cart.items.map(item => ({
        id: item.id,
        productId: item.productId,
        quantity: item.quantity,
        product: {
          id: item.product.id,
          name: item.product.name,
          price: Number(item.product.price),
          stockQuantity: item.product.stockQuantity,
          imageUrl: (item.product as any).images?.[0]?.imageUrl || null,
        },
      })),
      total,
    };
  }

  /**
   * Add item to cart or increase quantity if exists
   * Validates stock availability
   */
  async addItem(userId: number, productId: number, quantity: number): Promise<CartResponse> {
    // Validate product exists and is active
    const product = await db.product.findFirst({
      where: {
        id: productId,
        isActive: true,
      },
    });

    if (!product) {
      throw new Error('Product not found');
    }

    // Check if quantity exceeds stock
    if (quantity > product.stockQuantity) {
      throw new Error('Số lượng vượt quá tồn kho');
    }

    // Get or create cart
    const cart = await this.getOrCreateCart(userId);

    // Check if item already exists in cart
    const existingItem = await db.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
    });

    if (existingItem) {
      // Item exists, increase quantity
      const newQuantity = existingItem.quantity + quantity;

      // Check if new quantity exceeds stock
      if (newQuantity > product.stockQuantity) {
        throw new Error('Số lượng vượt quá tồn kho');
      }

      await db.cartItem.update({
        where: {
          id: existingItem.id,
        },
        data: {
          quantity: newQuantity,
        },
      });
    } else {
      // Create new cart item
      await db.cartItem.create({
        data: {
          cartId: cart.id,
          productId,
          quantity,
        },
      });
    }

    // Update cart updatedAt
    await db.cart.update({
      where: { id: cart.id },
      data: { updatedAt: new Date() },
    });

    // Return updated cart
    const updatedCart = await this.getCart(userId);
    if (!updatedCart) {
      // Cart was just created, return empty cart structure
      return {
        id: cart.id,
        userId,
        items: [],
        total: 0,
        createdAt: cart.createdAt,
        updatedAt: new Date(),
      };
    }

    return updatedCart;
  }

  /**
   * Update item quantity in cart
   * If quantity = 0, delete the item
   */
  async updateItem(userId: number, productId: number, quantity: number): Promise<CartResponse> {
    // Get cart
    const cart = await db.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      throw new Error('Cart not found');
    }

    // Find cart item
    const cartItem = await db.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
    });

    if (!cartItem) {
      throw new Error('Item not found in cart');
    }

    if (quantity === 0) {
      // Delete item
      await db.cartItem.delete({
        where: { id: cartItem.id },
      });
    } else {
      // Validate product exists and check stock
      const product = await db.product.findFirst({
        where: {
          id: productId,
          isActive: true,
        },
      });

      if (!product) {
        throw new Error('Product not found');
      }

      if (quantity > product.stockQuantity) {
        throw new Error('Số lượng vượt quá tồn kho');
      }

      // Update quantity
      await db.cartItem.update({
        where: { id: cartItem.id },
        data: { quantity },
      });
    }

    // Update cart updatedAt
    await db.cart.update({
      where: { id: cart.id },
      data: { updatedAt: new Date() },
    });

    // Return updated cart
    const updatedCart = await this.getCart(userId);
    if (!updatedCart) {
      throw new Error('Failed to retrieve cart');
    }

    return updatedCart;
  }

  /**
   * Remove item from cart
   */
  async removeItem(userId: number, productId: number): Promise<CartResponse> {
    // Get cart
    const cart = await db.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      throw new Error('Cart not found');
    }

    // Find and delete cart item
    const cartItem = await db.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
    });

    if (!cartItem) {
      throw new Error('Item not found in cart');
    }

    await db.cartItem.delete({
      where: { id: cartItem.id },
    });

    // Update cart updatedAt
    await db.cart.update({
      where: { id: cart.id },
      data: { updatedAt: new Date() },
    });

    // Return updated cart
    const updatedCart = await this.getCart(userId);
    if (!updatedCart) {
      throw new Error('Failed to retrieve cart');
    }

    return updatedCart;
  }

  /**
   * Clear all items from cart
   */
  async clearCart(userId: number): Promise<CartResponse> {
    // Get cart
    const cart = await db.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      throw new Error('Cart not found');
    }

    // Delete all items
    await db.cartItem.deleteMany({
      where: { cartId: cart.id },
    });

    // Update cart updatedAt
    await db.cart.update({
      where: { id: cart.id },
      data: { updatedAt: new Date() },
    });

    // Return updated cart
    const updatedCart = await this.getCart(userId);
    if (!updatedCart) {
      throw new Error('Failed to retrieve cart');
    }

    return updatedCart;
  }
}

export const cartService = new CartService();
