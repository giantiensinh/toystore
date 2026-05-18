import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // Clear existing data
  await prisma.reviewImage.deleteMany();
  await prisma.review.deleteMany();
  await prisma.wishlistItem.deleteMany();
  await prisma.wishlist.deleteMany();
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

  // ── Users ──────────────────────────────────────────────────────────────────
  const adminPassword = await bcrypt.hash('admin123', 10);
  const userPassword = await bcrypt.hash('user123', 10);

  const admin = await prisma.user.create({
    data: {
      name: 'Admin ToyStore',
      email: 'admin@toystore.com',
      passwordHash: adminPassword,
      phone: '0901234567',
      address: '123 Nguyễn Huệ, Quận 1, TP.HCM',
      role: 'admin',
      status: 'active',
    },
  });

  await prisma.user.create({
    data: {
      name: 'Nguyễn Văn A',
      email: 'user@toystore.com',
      passwordHash: userPassword,
      phone: '0912345678',
      address: '456 Lê Lợi, Quận 3, TP.HCM',
      role: 'user',
      status: 'active',
    },
  });

  console.log('✅ Created users:', admin.email);

  // ── Categories ─────────────────────────────────────────────────────────────
  const [catXe, catBupBe, catXepHinh, catNgoaiTroi, catGiaoTiep] = await Promise.all([
    prisma.category.create({
      data: {
        name: 'Xe mô hình & RC',
        description: 'Xe mô hình, xe điều khiển từ xa, xe đua',
        imageUrl: 'https://images.unsplash.com/photo-1594736797933-d0501ba2fe65?w=400',
      },
    }),
    prisma.category.create({
      data: {
        name: 'Búp bê & Nhân vật',
        description: 'Búp bê, nhân vật hoạt hình, action figure',
        imageUrl: 'https://images.unsplash.com/photo-1603356033288-acfcb54801e6?w=400',
      },
    }),
    prisma.category.create({
      data: {
        name: 'Xếp hình & Puzzle',
        description: 'LEGO, puzzle, đồ chơi lắp ráp',
        imageUrl: 'https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=400',
      },
    }),
    prisma.category.create({
      data: {
        name: 'Đồ chơi ngoài trời',
        description: 'Bóng, xe đạp, trượt patin, đồ chơi vận động',
        imageUrl: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400',
      },
    }),
    prisma.category.create({
      data: {
        name: 'Giáo dục & Sáng tạo',
        description: 'Đồ chơi giáo dục, tô màu, khoa học',
        imageUrl: 'https://images.unsplash.com/photo-1611996575749-79a3a250f948?w=400',
      },
    }),
  ]);

  console.log('✅ Created 5 categories');

  // ── Products ───────────────────────────────────────────────────────────────
  const products = [
    // Xe mô hình & RC
    {
      name: 'Xe đua Ferrari F1 điều khiển từ xa',
      description: 'Xe đua Ferrari F1 điều khiển từ xa tốc độ cao, pin sạc USB, tầm điều khiển 30m. Có đèn LED phía trước và sau. Chất liệu nhựa ABS cao cấp, an toàn cho trẻ. Phù hợp từ 6 tuổi trở lên.',
      price: 680000,
      stockQuantity: 25,
      categoryId: catXe.id,
      averageRating: 4.7,
      reviewCount: 42,
      images: [
        'https://images.unsplash.com/photo-1594736797933-d0501ba2fe65?w=800&q=80',
        'https://images.unsplash.com/photo-1581235720704-06d3acfcb36f?w=800&q=80',
      ],
    },
    {
      name: 'Xe tải Monster Truck RC',
      description: 'Xe tải Monster Truck điều khiển từ xa 4 bánh, có thể leo dốc 45°. Pin sạc 1200mAh, chạy liên tục 30 phút. Bánh xe cao su chống trượt. Phù hợp từ 4 tuổi.',
      price: 850000,
      stockQuantity: 18,
      categoryId: catXe.id,
      averageRating: 4.5,
      reviewCount: 28,
      images: [
        'https://images.unsplash.com/photo-1581235720704-06d3acfcb36f?w=800&q=80',
        'https://images.unsplash.com/photo-1594736797933-d0501ba2fe65?w=800&q=80',
      ],
    },
    {
      name: 'Bộ xe Hot Wheels 20 chiếc',
      description: 'Bộ sưu tập 20 xe Hot Wheels đủ màu sắc và kiểu dáng. Chất liệu hợp kim kẽm cao cấp, sơn bóng đẹp. Kèm đường đua cơ bản. Phù hợp từ 3 tuổi.',
      price: 420000,
      stockQuantity: 35,
      categoryId: catXe.id,
      averageRating: 4.8,
      reviewCount: 65,
      images: [
        'https://images.unsplash.com/photo-1594736797933-d0501ba2fe65?w=800&q=80',
      ],
    },
    {
      name: 'Xe cảnh sát có đèn và còi',
      description: 'Xe cảnh sát đồ chơi với đèn LED xanh đỏ và âm thanh còi hú thực tế. Cửa xe mở được. Chất liệu nhựa ABS an toàn. Kích thước 25cm. Phù hợp từ 3 tuổi.',
      price: 185000,
      stockQuantity: 50,
      categoryId: catXe.id,
      averageRating: 4.3,
      reviewCount: 31,
      images: [
        'https://images.unsplash.com/photo-1581235720704-06d3acfcb36f?w=800&q=80',
      ],
    },
    {
      name: 'Xe máy bay trực thăng RC',
      description: 'Máy bay trực thăng điều khiển từ xa 4 cánh quạt, bay ổn định trong nhà. Có đèn LED, pin sạc USB. Tầm bay 15m. Phù hợp từ 8 tuổi.',
      price: 520000,
      stockQuantity: 20,
      categoryId: catXe.id,
      averageRating: 4.2,
      reviewCount: 19,
      images: [
        'https://images.unsplash.com/photo-1581235720704-06d3acfcb36f?w=800&q=80',
      ],
    },

    // Búp bê & Nhân vật
    {
      name: 'Búp bê Barbie Công chúa Váy Hồng',
      description: 'Búp bê Barbie công chúa với váy hồng lộng lẫy, tóc vàng dài có thể tạo kiểu. Kèm vương miện, đôi giày và túi xách. Chiều cao 30cm. Phù hợp từ 3 tuổi.',
      price: 320000,
      stockQuantity: 45,
      categoryId: catBupBe.id,
      averageRating: 4.9,
      reviewCount: 87,
      images: [
        'https://images.unsplash.com/photo-1603356033288-acfcb54801e6?w=800&q=80',
        'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?w=800&q=80',
      ],
    },
    {
      name: 'Búp bê Elsa Frozen có nhạc',
      description: 'Búp bê Elsa từ phim Frozen, nhấn nút phát nhạc "Let It Go". Váy xanh lấp lánh, tóc bạch kim. Chiều cao 32cm. Pin AA x 3. Phù hợp từ 3 tuổi.',
      price: 450000,
      stockQuantity: 30,
      categoryId: catBupBe.id,
      averageRating: 4.8,
      reviewCount: 73,
      images: [
        'https://images.unsplash.com/photo-1566576912321-d58ddd7a6088?w=800&q=80',
      ],
    },
    {
      name: 'Nhà búp bê 3 tầng đầy đủ nội thất',
      description: 'Nhà búp bê 3 tầng với 6 phòng đầy đủ nội thất: phòng ngủ, phòng khách, bếp, phòng tắm. Kèm 2 búp bê và 30+ phụ kiện. Kích thước: 60x30x80cm. Phù hợp từ 3 tuổi.',
      price: 1450000,
      stockQuantity: 8,
      categoryId: catBupBe.id,
      averageRating: 4.6,
      reviewCount: 24,
      images: [
        'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80',
      ],
    },
    {
      name: 'Action Figure Spider-Man 30cm',
      description: 'Mô hình Spider-Man khớp nối linh hoạt 30 điểm, có thể tạo nhiều tư thế. Kèm phụ kiện tơ nhện và đế đứng. Chất liệu PVC cao cấp. Phù hợp từ 4 tuổi.',
      price: 380000,
      stockQuantity: 22,
      categoryId: catBupBe.id,
      averageRating: 4.7,
      reviewCount: 56,
      images: [
        'https://images.unsplash.com/photo-1608889175123-8ee362201f81?w=800&q=80',
      ],
    },
    {
      name: 'Bộ nhân vật Avengers 6 món',
      description: 'Bộ 6 nhân vật Avengers: Iron Man, Captain America, Thor, Hulk, Black Widow, Hawkeye. Chiều cao 15cm mỗi nhân vật. Chất liệu PVC an toàn. Phù hợp từ 4 tuổi.',
      price: 650000,
      stockQuantity: 15,
      categoryId: catBupBe.id,
      averageRating: 4.8,
      reviewCount: 44,
      images: [
        'https://images.unsplash.com/photo-1608889175123-8ee362201f81?w=800&q=80',
      ],
    },

    // Xếp hình & Puzzle
    {
      name: 'LEGO City - Trạm Cứu Hỏa',
      description: 'Bộ LEGO City trạm cứu hỏa với 509 chi tiết. Bao gồm xe cứu hỏa, thang leo, vòi phun nước và 4 nhân vật lính cứu hỏa. Phù hợp từ 6 tuổi.',
      price: 980000,
      stockQuantity: 20,
      categoryId: catXepHinh.id,
      averageRating: 4.9,
      reviewCount: 62,
      images: [
        'https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=800&q=80',
        'https://images.unsplash.com/photo-1611996575749-79a3a250f948?w=800&q=80',
      ],
    },
    {
      name: 'LEGO Technic - Xe Cần Cẩu',
      description: 'Bộ LEGO Technic xe cần cẩu với 1292 chi tiết. Cần cẩu có thể xoay 360° và nâng hạ thực tế. Phù hợp từ 10 tuổi. Kích thước sau lắp: 42cm.',
      price: 1850000,
      stockQuantity: 10,
      categoryId: catXepHinh.id,
      averageRating: 4.8,
      reviewCount: 35,
      images: [
        'https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=800&q=80',
      ],
    },
    {
      name: 'Puzzle 500 mảnh - Bản đồ Việt Nam',
      description: 'Tranh ghép puzzle 500 mảnh hình bản đồ Việt Nam với các địa danh nổi tiếng. Kích thước hoàn chỉnh: 50x70cm. Chất liệu giấy dày, màu sắc tươi sáng. Phù hợp từ 6 tuổi.',
      price: 145000,
      stockQuantity: 60,
      categoryId: catXepHinh.id,
      averageRating: 4.5,
      reviewCount: 38,
      images: [
        'https://images.unsplash.com/photo-1611996575749-79a3a250f948?w=800&q=80',
      ],
    },
    {
      name: 'Rubik 3x3 Speed Cube',
      description: 'Rubik 3x3 chuyên nghiệp tốc độ cao, xoay mượt mà với hệ thống lò xo điều chỉnh. Góc xoay 45°, chống kẹt. Chất liệu ABS cao cấp. Phù hợp từ 6 tuổi.',
      price: 135000,
      stockQuantity: 80,
      categoryId: catXepHinh.id,
      averageRating: 4.6,
      reviewCount: 91,
      images: [
        'https://images.unsplash.com/photo-1591991731833-b4807cf7ef94?w=800&q=80',
      ],
    },
    {
      name: 'Bộ xếp hình gỗ 100 khối',
      description: 'Bộ 100 khối gỗ tự nhiên đủ hình dạng: hình vuông, tam giác, trụ, cung. Màu sắc tươi sáng, sơn an toàn. Kèm túi vải đựng. Phù hợp từ 2 tuổi.',
      price: 280000,
      stockQuantity: 40,
      categoryId: catXepHinh.id,
      averageRating: 4.7,
      reviewCount: 53,
      images: [
        'https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=800&q=80',
      ],
    },

    // Đồ chơi ngoài trời
    {
      name: 'Xe đạp trẻ em 16 inch',
      description: 'Xe đạp trẻ em 16 inch với bánh phụ tháo được, khung thép chắc chắn. Có đèn LED phía trước, chuông và giỏ xe. Phù hợp cho bé 4-7 tuổi, chiều cao 100-120cm.',
      price: 1250000,
      stockQuantity: 12,
      categoryId: catNgoaiTroi.id,
      averageRating: 4.6,
      reviewCount: 29,
      images: [
        'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80',
      ],
    },
    {
      name: 'Trượt patin 4 bánh điều chỉnh size',
      description: 'Giày trượt patin 4 bánh có thể điều chỉnh size 30-33, 34-37. Bánh PU trong suốt phát sáng khi lăn. Kèm bộ bảo hộ đầu gối và khuỷu tay. Phù hợp từ 5 tuổi.',
      price: 480000,
      stockQuantity: 25,
      categoryId: catNgoaiTroi.id,
      averageRating: 4.4,
      reviewCount: 47,
      images: [
        'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80',
      ],
    },
    {
      name: 'Bộ cầu lông trẻ em',
      description: 'Bộ cầu lông trẻ em gồm 2 vợt nhôm nhẹ, 3 quả cầu lông và lưới di động. Vợt dài 55cm, phù hợp cho bé 5-12 tuổi. Túi đựng tiện lợi.',
      price: 165000,
      stockQuantity: 55,
      categoryId: catNgoaiTroi.id,
      averageRating: 4.3,
      reviewCount: 22,
      images: [
        'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80',
      ],
    },
    {
      name: 'Bể bơi phao trẻ em 2m',
      description: 'Bể bơi phao trẻ em hình tròn đường kính 2m, cao 50cm. Chất liệu PVC dày 0.3mm, bền chắc. Kèm bơm tay. Phù hợp cho 2-4 trẻ cùng chơi. Từ 2 tuổi.',
      price: 380000,
      stockQuantity: 20,
      categoryId: catNgoaiTroi.id,
      averageRating: 4.5,
      reviewCount: 33,
      images: [
        'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&q=80',
      ],
    },

    // Giáo dục & Sáng tạo
    {
      name: 'Bộ thí nghiệm khoa học 50 thí nghiệm',
      description: 'Bộ thí nghiệm khoa học với 50 thí nghiệm thú vị: núi lửa, cầu vồng, nam châm, điện. Kèm sách hướng dẫn tiếng Việt. An toàn, không độc hại. Phù hợp từ 8 tuổi.',
      price: 520000,
      stockQuantity: 30,
      categoryId: catGiaoTiep.id,
      averageRating: 4.8,
      reviewCount: 58,
      images: [
        'https://images.unsplash.com/photo-1611996575749-79a3a250f948?w=800&q=80',
      ],
    },
    {
      name: 'Bộ tô màu 120 bút + 50 tranh',
      description: 'Bộ tô màu cao cấp gồm 120 bút màu (sáp, dạ, chì) và 50 tranh tô màu chủ đề thiên nhiên, động vật, xe cộ. Màu sắc tươi sáng, không phai. Phù hợp từ 3 tuổi.',
      price: 245000,
      stockQuantity: 70,
      categoryId: catGiaoTiep.id,
      averageRating: 4.7,
      reviewCount: 84,
      images: [
        'https://images.unsplash.com/photo-1611996575749-79a3a250f948?w=800&q=80',
      ],
    },
    {
      name: 'Đàn piano điện tử 61 phím',
      description: 'Đàn piano điện tử 61 phím với 128 âm sắc, 100 nhịp điệu. Có chức năng ghi âm, kết nối USB. Kèm giá đỡ nhạc và tai nghe. Phù hợp từ 5 tuổi.',
      price: 1680000,
      stockQuantity: 8,
      categoryId: catGiaoTiep.id,
      averageRating: 4.6,
      reviewCount: 27,
      images: [
        'https://images.unsplash.com/photo-1611996575749-79a3a250f948?w=800&q=80',
      ],
    },
    {
      name: 'Bộ đất nặn 24 màu không độc',
      description: 'Bộ đất nặn 24 màu sắc tươi sáng, không độc hại, không dính tay. Chất liệu mềm mịn, dễ tạo hình. Kèm 10 khuôn tạo hình và dụng cụ. Phù hợp từ 2 tuổi.',
      price: 125000,
      stockQuantity: 90,
      categoryId: catGiaoTiep.id,
      averageRating: 4.5,
      reviewCount: 112,
      images: [
        'https://images.unsplash.com/photo-1611996575749-79a3a250f948?w=800&q=80',
      ],
    },
    {
      name: 'Bảng học chữ số điện tử',
      description: 'Bảng học chữ và số điện tử 2 mặt: mặt trước học chữ cái A-Z, mặt sau học số 0-9. Có âm thanh phát âm tiếng Việt và tiếng Anh. Pin AA x 3. Phù hợp từ 2 tuổi.',
      price: 195000,
      stockQuantity: 65,
      categoryId: catGiaoTiep.id,
      averageRating: 4.4,
      reviewCount: 76,
      images: [
        'https://images.unsplash.com/photo-1611996575749-79a3a250f948?w=800&q=80',
      ],
    },
  ];

  for (const productData of products) {
    const { images, averageRating, reviewCount, ...productInfo } = productData;
    const product = await prisma.product.create({
      data: {
        ...productInfo,
        averageRating: 0,
        reviewCount: 0,
        images: {
          create: images.map((url, index) => ({
            imageUrl: url,
            isPrimary: index === 0,
          })),
        },
      },
    });
    console.log(`✅ Created: ${product.name}`);
  }

  console.log('\n🎉 Seed completed!');
  console.log('   👤 Admin: admin@toystore.com / admin123');
  console.log('   👤 User:  user@toystore.com  / user123');
  console.log(`   📦 ${products.length} sản phẩm với ảnh thật`);
  console.log('   🗂️  5 danh mục');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
