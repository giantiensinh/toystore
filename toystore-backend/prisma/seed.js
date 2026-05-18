"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('🌱 Starting database seed...');
    // Clear existing data (in reverse order of dependencies)
    await prisma.payment.deleteMany();
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.cartItem.deleteMany();
    await prisma.cart.deleteMany();
    await prisma.productImage.deleteMany();
    await prisma.product.deleteMany();
    await prisma.category.deleteMany();
    await prisma.user.deleteMany();
    console.log('✅ Cleared existing data');
    // Create admin user
    const adminPassword = await bcryptjs_1.default.hash('admin123', 10);
    const admin = await prisma.user.create({
        data: {
            name: 'Admin User',
            email: 'admin@toystore.com',
            passwordHash: adminPassword,
            phone: '0901234567',
            address: '123 Admin Street, District 1, Ho Chi Minh City',
            role: 'admin',
            status: 'active',
        },
    });
    console.log('✅ Created admin user:', admin.email);
    // Create 3 categories
    const categories = await Promise.all([
        prisma.category.create({
            data: {
                name: 'Xe mô hình',
                description: 'Các loại xe mô hình, xe điều khiển từ xa',
                imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400',
            },
        }),
        prisma.category.create({
            data: {
                name: 'Búp bê',
                description: 'Búp bê, nhân vật hoạt hình',
                imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400',
            },
        }),
        prisma.category.create({
            data: {
                name: 'Xếp hình',
                description: 'Đồ chơi xếp hình, LEGO, puzzle',
                imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400',
            },
        }),
    ]);
    console.log('✅ Created 3 categories');
    // Create 10 products
    const products = [
        {
            name: 'Xe đua Ferrari F1',
            description: 'Mô hình xe đua Ferrari F1 tỉ lệ 1:18, chất liệu hợp kim cao cấp',
            price: 450000,
            stockQuantity: 25,
            categoryId: categories[0].id,
            images: [
                'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800',
                'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80',
            ],
        },
        {
            name: 'Xe tải điều khiển từ xa',
            description: 'Xe tải điều khiển từ xa, pin sạc, tốc độ cao',
            price: 680000,
            stockQuantity: 15,
            categoryId: categories[0].id,
            images: ['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'],
        },
        {
            name: 'Xe cảnh sát Lamborghini',
            description: 'Mô hình xe cảnh sát Lamborghini, có đèn và âm thanh',
            price: 320000,
            stockQuantity: 30,
            categoryId: categories[0].id,
            images: ['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'],
        },
        {
            name: 'Búp bê Barbie công chúa',
            description: 'Búp bê Barbie công chúa với váy dạ hội lộng lẫy',
            price: 280000,
            stockQuantity: 40,
            categoryId: categories[1].id,
            images: ['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'],
        },
        {
            name: 'Búp bê Elsa Frozen',
            description: 'Búp bê Elsa từ phim Frozen, có nhạc và đèn',
            price: 350000,
            stockQuantity: 35,
            categoryId: categories[1].id,
            images: ['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'],
        },
        {
            name: 'Bộ nhà búp bê 3 tầng',
            description: 'Bộ nhà búp bê 3 tầng với đầy đủ nội thất',
            price: 1200000,
            stockQuantity: 10,
            categoryId: categories[1].id,
            images: ['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'],
        },
        {
            name: 'LEGO City - Trạm cảnh sát',
            description: 'Bộ LEGO City trạm cảnh sát với 500 chi tiết',
            price: 890000,
            stockQuantity: 20,
            categoryId: categories[2].id,
            images: ['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'],
        },
        {
            name: 'LEGO Technic - Siêu xe',
            description: 'Bộ LEGO Technic siêu xe với 1200 chi tiết',
            price: 1500000,
            stockQuantity: 12,
            categoryId: categories[2].id,
            images: ['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'],
        },
        {
            name: 'Puzzle 1000 mảnh - Phong cảnh',
            description: 'Tranh ghép puzzle 1000 mảnh với hình ảnh phong cảnh đẹp',
            price: 180000,
            stockQuantity: 50,
            categoryId: categories[2].id,
            images: ['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'],
        },
        {
            name: 'Rubik 3x3 tốc độ cao',
            description: 'Rubik 3x3 chuyên nghiệp, xoay mượt mà',
            price: 120000,
            stockQuantity: 60,
            categoryId: categories[2].id,
            images: ['https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800'],
        },
    ];
    for (const productData of products) {
        const { images, ...productInfo } = productData;
        const product = await prisma.product.create({
            data: {
                ...productInfo,
                images: {
                    create: images.map((url, index) => ({
                        imageUrl: url,
                        isPrimary: index === 0,
                    })),
                },
            },
        });
        console.log(`✅ Created product: ${product.name}`);
    }
    console.log('🎉 Database seed completed successfully!');
    console.log('\n📝 Summary:');
    console.log(`   - 1 admin user (email: admin@toystore.com, password: admin123)`);
    console.log(`   - 3 categories`);
    console.log(`   - 10 products with images`);
}
main()
    .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map