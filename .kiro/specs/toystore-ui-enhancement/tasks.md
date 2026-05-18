# Kế hoạch triển khai: ToyStore UI Enhancement

## Tổng quan

Triển khai 5 tính năng nâng cấp UI/UX theo thứ tự phụ thuộc: Theme System trước tiên (vì tất cả components cần `useTheme()`), tiếp theo là Backend (Prisma + API), rồi đến các tính năng mobile (Search, Wishlist, Carousel, Reviews), và cuối cùng là Property-Based Tests.

Ngôn ngữ triển khai: **TypeScript** (React Native/Expo cho mobile, Node.js/Express cho backend).

---

## Tasks

- [x] 1. Theme System (Light/Dark Mode)
  - [x] 1.1 Định nghĩa types và color palettes
    - Tạo file `toystore-mobile/src/theme/theme.types.ts` với interface `ColorPalette`, `ThemeMode`, `ThemeContextValue`
    - Cập nhật `toystore-mobile/src/theme/colors.ts`: export thêm `LightColors: ColorPalette` và `DarkColors: ColorPalette` theo đúng giá trị trong design (giữ nguyên `Colors` cũ để không break code hiện tại)
    - `DarkColors`: background `#121212`, backgroundCard `#1E1E1E`, backgroundGray `#2C2C2C`, textPrimary `#FFFFFF`, textSecondary `#B0B0B0`, border `#333333`
    - Brand colors (primary, secondary, accent) giống hệt nhau giữa light và dark
    - _Yêu cầu: 5.6, 5.7, 5.8_

  - [x] 1.2 Tạo Theme Store (Zustand)
    - Tạo file `toystore-mobile/src/store/theme.store.ts` với interface `ThemeState`
    - Implement `loadTheme()`: đọc từ `SecureStore` với key `'app_theme_mode'`, fallback về `'system'` nếu lỗi
    - Implement `saveTheme(mode)`: ghi vào `SecureStore`
    - Implement `setMode(mode)`: cập nhật state + gọi `saveTheme`
    - _Yêu cầu: 5.4_

  - [x] 1.3 Tạo ThemeProvider và useTheme hook
    - Tạo file `toystore-mobile/src/theme/ThemeProvider.tsx`
    - `ThemeProvider` đọc `initialMode` từ `ThemeStore.loadTheme()` trước khi render (tránh FOUC)
    - Dùng `useColorScheme()` từ React Native để resolve `'system'` mode
    - Export `useTheme()` hook trả về `{ colors, mode, resolvedMode, setTheme }`
    - Wrap toàn bộ app trong `ThemeProvider` tại `App.tsx` hoặc root navigator
    - _Yêu cầu: 5.1, 5.2, 5.3, 5.4, 5.5, 5.9_

  - [x] 1.4 Tạo ThemeToggle component và tích hợp vào ProfileScreen
    - Tạo `toystore-mobile/src/components/ThemeToggle.tsx`: nút 3 trạng thái (Sáng / Tối / Theo hệ thống)
    - Gọi `useTheme().setTheme(mode)` khi người dùng chọn
    - Tích hợp `ThemeToggle` vào `toystore-mobile/src/screens/profile/ProfileScreen.tsx`
    - _Yêu cầu: 5.1, 5.10_

  - [x] 1.5 Cập nhật các màn hình và components hiện có để dùng useTheme()
    - Thay thế import `Colors` bằng `useTheme().colors` trong: `MainTabs.tsx`, `HomeScreen.tsx`, `CartScreen.tsx`, `ProductListScreen.tsx`, `ProductDetailScreen.tsx`, `OrderListScreen.tsx`, `OrderDetailScreen.tsx`, `ProfileScreen.tsx`
    - Đảm bảo tabBar, header, và tất cả components phản ánh theme ngay lập tức khi chuyển đổi
    - _Yêu cầu: 5.2, 5.3, 5.10_

  - [x] 1.6 Checkpoint — Theme System
    - Chạy `npx tsc --noEmit` trong `toystore-mobile/` để kiểm tra type errors
    - Đảm bảo app khởi động không bị FOUC (flash trắng trước khi theme load)
    - Hỏi người dùng nếu có vấn đề cần làm rõ


- [x] 2. Backend: Prisma Migrations + Wishlist API + Reviews API + Search Suggestions API
  - [x] 2.1 Cập nhật Prisma schema
    - Mở `toystore-backend/prisma/schema.prisma`
    - Thêm fields vào model `Product`: `averageRating Decimal @default(0)`, `reviewCount Int @default(0)`, `videoUrl String?`
    - Thêm relations vào `Product`: `wishlists WishlistItem[]`, `reviews Review[]`
    - Thêm relations vào `User`: `wishlist Wishlist?`, `reviews Review[]`
    - Thêm 4 model mới: `Wishlist`, `WishlistItem`, `Review`, `ReviewImage` theo đúng schema trong design
    - `WishlistItem`: constraint `@@unique([wishlistId, productId])`
    - `Review`: constraint `@@unique([productId, userId])`
    - _Yêu cầu: 6.1, 6.4, 7.2_

  - [x] 2.2 Chạy Prisma migration
    - Chạy `npx prisma migrate dev --name add_wishlist_review_video` trong `toystore-backend/`
    - Chạy `npx prisma generate` để cập nhật Prisma Client
    - Kiểm tra migration file được tạo trong `toystore-backend/prisma/migrations/`
    - _Yêu cầu: 6.1, 7.1_

  - [x] 2.3 Implement Wishlist Service
    - Tạo `toystore-backend/src/modules/wishlist/wishlist.service.ts`
    - Implement `getWishlist(userId)`: trả về danh sách WishlistItem kèm product info (name, price, stockQuantity, images, category)
    - Implement `addItem(userId, productId)`: tạo Wishlist nếu chưa có, thêm WishlistItem; throw 409 nếu đã tồn tại
    - Implement `removeItem(userId, productId)`: xóa WishlistItem; throw 404 nếu không tìm thấy
    - Implement `checkItem(userId, productId)`: trả về `{ isWishlisted: boolean }`
    - _Yêu cầu: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [x] 2.4 Implement Wishlist Controller và Router
    - Tạo `toystore-backend/src/modules/wishlist/wishlist.validation.ts`: validate `productId` là số nguyên dương
    - Tạo `toystore-backend/src/modules/wishlist/wishlist.controller.ts`: 4 handlers (GET, POST, DELETE wishlist, GET check)
    - Tạo `toystore-backend/src/modules/wishlist/wishlist.router.ts`: mount routes với `authMiddleware`
    - Đăng ký router trong `toystore-backend/src/app.ts`: `app.use('/api/wishlist', wishlistRouter)`
    - _Yêu cầu: 6.1, 6.2, 6.3, 6.6, 6.7_

  - [x] 2.5 Implement Reviews Service
    - Tạo `toystore-backend/src/modules/reviews/reviews.service.ts`
    - Implement `getReviews(productId, page, limit)`: phân trang 10/trang, trả về reviews kèm `averageRating` và `ratingDistribution`
    - Implement `createReview(userId, productId, data)`: validate rating [1-5] và comment >= 10 ký tự; dùng Prisma transaction để INSERT Review + UPDATE Product.averageRating + Product.reviewCount; throw 409 nếu user đã review
    - Implement `updateReview(userId, productId, reviewId, data)`: kiểm tra ownership (throw 403 nếu không phải của mình); cập nhật averageRating sau khi update
    - Implement `deleteReview(userId, productId, reviewId)`: kiểm tra ownership; cập nhật averageRating sau khi xóa
    - Implement helper `computeAverageRating(ratings: number[])`: tổng / count, làm tròn 1 chữ số thập phân
    - _Yêu cầu: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.8_

  - [x] 2.6 Implement Reviews Controller và Router
    - Tạo `toystore-backend/src/modules/reviews/reviews.validation.ts`: validate rating, comment, file upload
    - Tạo `toystore-backend/src/modules/reviews/reviews.controller.ts`: 4 handlers (GET list, POST create, PUT update, DELETE)
    - Tạo `toystore-backend/src/modules/reviews/reviews.router.ts`: GET không cần auth, POST/PUT/DELETE cần `authMiddleware`
    - Cấu hình multer cho upload ảnh: chấp nhận JPEG/PNG/WebP, tối đa 5MB/file, tối đa 5 files
    - Đăng ký router trong `toystore-backend/src/app.ts`: `app.use('/api/products', reviewsRouter)` (nested route)
    - _Yêu cầu: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 7.9_

  - [x] 2.7 Thêm endpoint Search Suggestions vào Products module
    - Mở `toystore-backend/src/modules/products/products.service.ts`
    - Thêm method `getSuggestions(query: string)`: validate query >= 2 ký tự (throw 400 nếu không); query Prisma với `name contains query (case-insensitive)`, limit 8, trả về `{ id, name, categoryName }`
    - Mở `toystore-backend/src/modules/products/products.controller.ts`: thêm handler `getSuggestions`
    - Mở `toystore-backend/src/modules/products/products.router.ts`: thêm route `GET /suggestions` (phải đặt TRƯỚC route `/:id` để tránh conflict)
    - _Yêu cầu: 1.2, 1.3_

  - [x] 2.8 Checkpoint — Backend
    - Chạy `npx tsc --noEmit` trong `toystore-backend/` để kiểm tra type errors
    - Chạy `npm test` trong `toystore-backend/` để đảm bảo các tests hiện có vẫn pass
    - Hỏi người dùng nếu có vấn đề cần làm rõ


- [x] 3. Search Bar + Voice Search (Mobile)
  - [x] 3.1 Tạo API layer cho Search Suggestions
    - Tạo hoặc cập nhật `toystore-mobile/src/api/products.api.ts`: thêm method `getSuggestions(query: string): Promise<ProductSuggestion[]>`
    - Định nghĩa interface `ProductSuggestion { id: number; name: string; categoryName: string; imageUrl?: string }`
    - _Yêu cầu: 1.2, 1.3_

  - [x] 3.2 Tạo useVoiceSearch hook
    - Tạo `toystore-mobile/src/hooks/useVoiceSearch.ts`
    - Implement `start()`: yêu cầu quyền microphone, bắt đầu lắng nghe với `@react-native-voice/voice`
    - Implement `stop()`: dừng lắng nghe
    - Xử lý timeout 5 giây: nếu không nhận diện được → set error `{ type: 'TIMEOUT' }`
    - Xử lý permission denied → set error `{ type: 'NO_PERMISSION' }`
    - Export interface `UseVoiceSearchReturn` với `{ isListening, transcript, error, start, stop, hasPermission, requestPermission }`
    - _Yêu cầu: 1.11, 1.12, 1.13, 1.14, 1.15_

  - [x] 3.3 Tạo useSearch hook
    - Tạo `toystore-mobile/src/hooks/useSearch.ts`
    - Implement debounce 500ms cho query (dùng `useRef` + `setTimeout`)
    - Dùng React Query (`useQuery`) để fetch suggestions khi query >= 2 ký tự
    - Implement `addToHistory(keyword)`: lưu vào `AsyncStorage` key `'search_history'`, giữ tối đa 5 mục, mới nhất ở đầu, không trùng lặp
    - Implement `clearHistory()`
    - Tích hợp `useVoiceSearch` để expose `isVoiceListening`, `startVoiceSearch`, `stopVoiceSearch`
    - _Yêu cầu: 1.2, 1.3, 1.10, 1.11_

  - [x] 3.4 Tạo FilterSheet component
    - Tạo `toystore-mobile/src/components/FilterSheet.tsx`
    - Hiển thị bottom sheet với: input giá tối thiểu, input giá tối đa, picker danh mục
    - Props: `visible`, `onClose`, `filters`, `onApply`, `categories`
    - Dùng `useTheme()` cho tất cả màu sắc
    - _Yêu cầu: 1.7, 1.8_

  - [x] 3.5 Tạo SearchBar component
    - Tạo `toystore-mobile/src/components/SearchBar.tsx`
    - Hiển thị TextInput + icon tìm kiếm + icon microphone
    - Khi focus và query rỗng: hiển thị lịch sử tìm kiếm (từ `useSearch().history`)
    - Khi query >= 2 ký tự: hiển thị `SuggestionList` (tối đa 8 mục, mỗi mục có tên + danh mục)
    - Khi chọn gợi ý: gọi `onSuggestionSelect(product)` → navigate đến `ProductDetail`
    - Khi nhấn Enter/Submit: gọi `onSubmit(query)` → navigate đến `ProductListScreen`
    - Khi xóa hết text: ẩn suggestions, hiển thị lại nội dung mặc định
    - Khi nhấn microphone: gọi `useVoiceSearch().start()`, hiển thị trạng thái đang nghe
    - Khi voice nhận diện xong: điền transcript vào input, tự động submit
    - Khi voice lỗi: hiển thị Toast thông báo lỗi tương ứng
    - Dùng `useTheme()` cho tất cả màu sắc
    - _Yêu cầu: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.9, 1.10, 1.11, 1.12, 1.13, 1.14, 1.15_

  - [x] 3.6 Tích hợp SearchBar vào HomeScreen và ProductListScreen
    - Mở `toystore-mobile/src/screens/home/HomeScreen.tsx`: thêm `SearchBar` cố định ở đầu màn hình
    - Mở `toystore-mobile/src/screens/products/ProductListScreen.tsx`: thêm `SearchBar` + `FilterSheet`, hiển thị số kết quả, hiển thị EmptyState khi không có kết quả kèm nút xóa bộ lọc
    - Cập nhật navigation params để truyền `query` và `filters` từ SearchBar sang ProductListScreen
    - _Yêu cầu: 1.1, 1.5, 1.7, 1.8, 1.9_


- [x] 4. Wishlist (Mobile)
  - [x] 4.1 Tạo Wishlist API layer
    - Tạo `toystore-mobile/src/api/wishlist.api.ts`
    - Implement `getWishlist()`, `addItem(productId)`, `removeItem(productId)`, `checkItem(productId)` dùng Axios instance hiện có
    - Định nghĩa interfaces: `WishlistItem`, `WishlistResponse`, `WishlistCheckResponse`
    - _Yêu cầu: 6.1, 6.2, 6.3, 6.7_

  - [x] 4.2 Tạo Wishlist Store (Zustand)
    - Tạo `toystore-mobile/src/store/wishlist.store.ts`
    - Implement `fetchWishlist()`: gọi API, cập nhật `items`
    - Implement `addItem(productId)`: optimistic update (thêm ngay vào `items`), gọi API, rollback nếu lỗi
    - Implement `removeItem(productId)`: optimistic update (xóa ngay khỏi `items`), gọi API, rollback nếu lỗi
    - Implement `isWishlisted(productId)`: kiểm tra trong `items`
    - Implement `syncOnAppStart()`: gọi `fetchWishlist()` nếu user đã đăng nhập
    - Gọi `syncOnAppStart()` trong root component khi app khởi động
    - _Yêu cầu: 2.2, 2.3, 2.9, 2.10_

  - [x] 4.3 Tạo WishlistButton component
    - Tạo `toystore-mobile/src/components/WishlistButton.tsx`
    - Đọc trạng thái từ `useWishlistStore().isWishlisted(productId)`
    - Khi nhấn và đã đăng nhập: gọi `addItem` hoặc `removeItem`
    - Khi nhấn và chưa đăng nhập: hiển thị Alert yêu cầu đăng nhập với nút điều hướng
    - Animation thêm (600ms): dùng `react-native-reanimated` — hiệu ứng scale + opacity (trái tim bắn tung tóe)
    - Animation xóa (300ms): hiệu ứng scale thu nhỏ
    - Props: `productId`, `size?: 'small' | 'medium' | 'large'`, `style?: ViewStyle`
    - Dùng `useTheme()` cho màu sắc
    - _Yêu cầu: 2.1, 2.2, 2.3, 2.4, 2.11, 2.12_

  - [x] 4.4 Tích hợp WishlistButton vào ProductCard và ProductDetailScreen
    - Mở component `ProductCard` (hoặc tạo nếu chưa có): thêm `WishlistButton` size `'small'` ở góc trên phải
    - Mở `toystore-mobile/src/screens/products/ProductDetailScreen.tsx`: thêm `WishlistButton` size `'large'`
    - _Yêu cầu: 2.1_

  - [x] 4.5 Tạo WishlistScreen
    - Tạo `toystore-mobile/src/screens/wishlist/WishlistScreen.tsx`
    - Hiển thị danh sách `WishlistItem` từ `useWishlistStore().items`
    - Mỗi item: ảnh, tên, giá, badge "Hết hàng" nếu `stockQuantity === 0`, nút "Thêm vào giỏ", nút xóa khỏi wishlist
    - Hiển thị `EmptyState` nếu wishlist rỗng
    - Dùng `useTheme()` cho màu sắc
    - _Yêu cầu: 2.5, 2.6, 2.7, 2.8_

  - [x] 4.6 Thêm WishlistScreen vào Navigation
    - Mở `toystore-mobile/src/navigation/MainTabs.tsx`: thêm tab Wishlist (biểu tượng heart) hoặc thêm vào ProfileStack
    - Đăng ký `WishlistScreen` trong navigator tương ứng
    - _Yêu cầu: 2.5_


- [x] 5. Image/Video Carousel (Mobile)
  - [x] 5.1 Tạo useImageCarousel hook
    - Tạo `toystore-mobile/src/hooks/useImageCarousel.ts`
    - Quản lý state: `currentIndex`, `isLightboxOpen`, `zoomScale` (clamp [1.0, 3.0]), `isVideoPlaying`, `isVideoMuted`
    - Implement `goNext()`, `goPrev()`, `openLightbox(index)`, `closeLightbox()`, `toggleMute()`
    - `setZoomScale(scale)`: clamp giá trị vào [1.0, 3.0] trước khi set
    - _Yêu cầu: 3.2, 3.5, 3.7, 3.12, 3.13_

  - [x] 5.2 Tạo ImageCarousel component
    - Tạo `toystore-mobile/src/components/ImageCarousel.tsx`
    - Dùng `FlatList` horizontal với `pagingEnabled` để swipe ảnh
    - Hiển thị dots indicator (hoặc số thứ tự) — ẩn nếu chỉ có 1 ảnh
    - Hiển thị hàng thumbnail bên dưới — ẩn nếu chỉ có 1 ảnh
    - Nếu `media` rỗng: hiển thị placeholder với biểu tượng đồ chơi
    - Prefetch ảnh kế tiếp và ảnh trước bằng `Image.prefetch()`
    - Nếu có video (`type === 'video'`): đặt ở vị trí đầu tiên, dùng `expo-av` để phát; autoplay muted khi swipe đến, dừng khi swipe đi; hiển thị nút bật/tắt âm thanh
    - Khi video lỗi: hiển thị thumbnail + icon play + text "Không thể tải video"
    - Khi nhấn ảnh chính: gọi `openLightbox(index)`
    - Props: `media: CarouselMedia[]`, `height?: number`, `onMediaPress?`, `showThumbnails?`
    - Dùng `useTheme()` cho màu sắc
    - _Yêu cầu: 3.1, 3.2, 3.3, 3.4, 3.8, 3.9, 3.10, 3.11, 3.12, 3.13, 3.14_

  - [x] 5.3 Tạo ImageLightbox component
    - Tạo `toystore-mobile/src/components/ImageLightbox.tsx`
    - Modal toàn màn hình với nền tối
    - Dùng `react-native-gesture-handler` (PinchGestureHandler) cho pinch-to-zoom, clamp scale [1.0, 3.0]
    - Dùng `react-native-reanimated` cho animation mượt mà
    - Cho phép swipe ngang để chuyển ảnh
    - Nút đóng (X) và vuốt xuống để thoát
    - Props: `visible`, `media`, `initialIndex`, `onClose`
    - _Yêu cầu: 3.5, 3.6, 3.7_

  - [x] 5.4 Tích hợp ImageCarousel vào ProductDetailScreen
    - Mở `toystore-mobile/src/screens/products/ProductDetailScreen.tsx`
    - Thay thế phần hiển thị ảnh hiện tại bằng `ImageCarousel`
    - Map `product.images` và `product.videoUrl` thành `CarouselMedia[]`
    - Render `ImageLightbox` khi `isLightboxOpen === true`
    - _Yêu cầu: 3.1, 3.6_

- [x] 6. Rating & Reviews (Mobile)
  - [x] 6.1 Tạo Reviews API layer
    - Tạo `toystore-mobile/src/api/reviews.api.ts`
    - Implement `getReviews(productId, page?)`, `createReview(productId, data)`, `updateReview(productId, reviewId, data)`, `deleteReview(productId, reviewId)`
    - `createReview` dùng `multipart/form-data` khi có ảnh đính kèm
    - Định nghĩa interfaces: `Review`, `ReviewImage`, `ReviewsListResponse`, `CreateReviewDto`, `UpdateReviewDto`
    - _Yêu cầu: 4.3, 4.4, 4.5, 4.9_

  - [x] 6.2 Tạo useReviews hook
    - Tạo `toystore-mobile/src/hooks/useReviews.ts`
    - Dùng React Query `useInfiniteQuery` để fetch reviews theo trang (10/trang)
    - Expose `reviews`, `total`, `averageRating`, `ratingDistribution`, `isLoading`, `fetchNextPage`, `hasNextPage`
    - Implement `createReview(data)`: gọi API, invalidate query `['reviews', productId]`
    - Implement `updateReview(reviewId, data)` và `deleteReview(reviewId)`
    - Expose `userReview`: review của user hiện tại trong danh sách (nếu có)
    - _Yêu cầu: 4.4, 4.5, 4.9_

  - [x] 6.3 Tạo StarRating component
    - Tạo `toystore-mobile/src/components/StarRating.tsx`
    - Hiển thị 5 ngôi sao, hỗ trợ half-star (rating = 3.5 → 3 sao đầy + 1 nửa sao)
    - Khi `interactive === true`: cho phép người dùng nhấn để chọn rating, gọi `onRatingChange(rating)`
    - Props: `rating`, `size?`, `interactive?`, `onRatingChange?`, `color?`
    - Dùng `useTheme()` cho màu sắc mặc định
    - _Yêu cầu: 4.1, 4.3_

  - [x] 6.4 Tạo ReviewForm component
    - Tạo `toystore-mobile/src/components/ReviewForm.tsx`
    - Form gồm: `StarRating` interactive (chọn 1-5 sao), TextInput cho comment (tối thiểu 10 ký tự), picker ảnh (tối đa 5 ảnh từ thư viện/camera)
    - Hiển thị thumbnail preview của ảnh đã chọn với nút xóa từng ảnh
    - Validate trước khi submit: rating > 0 và comment.trim().length >= 10; hiển thị inline error nếu không hợp lệ
    - Validate ảnh: kích thước <= 5MB, định dạng JPEG/PNG/WebP; hiển thị Alert nếu vi phạm
    - Nếu `existingReview` được truyền vào: pre-fill form và gọi `updateReview` thay vì `createReview`
    - Props: `productId`, `existingReview?`, `onSuccess`, `onCancel`
    - Dùng `useTheme()` cho màu sắc
    - _Yêu cầu: 4.3, 4.5, 4.7, 4.11, 4.12, 4.13, 4.14_

  - [x] 6.5 Tạo ReviewSection component
    - Tạo `toystore-mobile/src/components/ReviewSection.tsx`
    - Hiển thị: điểm trung bình (số + sao), tổng số reviews, tối đa 5 reviews gần nhất, nút "Xem tất cả đánh giá"
    - Mỗi review item: tên người dùng, StarRating (readonly), comment, hàng thumbnail ảnh đính kèm (nếu có), ngày tạo
    - Khi nhấn thumbnail ảnh: mở `ImageLightbox` với ảnh của review đó
    - Nút "Viết đánh giá": nếu chưa đăng nhập → Alert yêu cầu đăng nhập; nếu đã đăng nhập → mở `ReviewForm`
    - Props: `productId`, `averageRating`, `reviewCount`, `onViewAll`
    - Dùng `useTheme()` cho màu sắc
    - _Yêu cầu: 4.1, 4.2, 4.3, 4.6, 4.15, 4.16_

  - [x] 6.6 Tạo ReviewsScreen (xem tất cả đánh giá)
    - Tạo `toystore-mobile/src/screens/reviews/ReviewsScreen.tsx`
    - Hiển thị biểu đồ phân bố số sao (5 thanh ngang cho 5→1 sao)
    - Hiển thị danh sách đầy đủ reviews với infinite scroll (load thêm khi cuộn đến cuối)
    - Đăng ký screen trong navigator (từ `ProductDetailScreen` navigate đến `ReviewsScreen`)
    - Dùng `useTheme()` cho màu sắc
    - _Yêu cầu: 4.8, 4.9_

  - [x] 6.7 Tích hợp ReviewSection vào ProductDetailScreen
    - Mở `toystore-mobile/src/screens/products/ProductDetailScreen.tsx`
    - Thêm `ReviewSection` bên dưới thông tin sản phẩm
    - Truyền `productId`, `averageRating`, `reviewCount` từ product data
    - Xử lý navigation đến `ReviewsScreen` khi nhấn "Xem tất cả"
    - _Yêu cầu: 4.1, 4.2_

  - [x] 6.8 Checkpoint — Mobile Features
    - Chạy `npx tsc --noEmit` trong `toystore-mobile/` để kiểm tra type errors
    - Hỏi người dùng nếu có vấn đề cần làm rõ


- [-] 7. Property-Based Tests
  - [x]* 7.1 Viết PBT cho Property 1 — Ngưỡng ký tự tìm kiếm
    - File: `toystore-mobile/src/hooks/__tests__/useSearch.pbt.test.ts`
    - Dùng `fast-check`: với bất kỳ string nào, hàm lọc gợi ý trả về danh sách không rỗng khi và chỉ khi `query.trim().length >= 2`
    - **Property 1: Ngưỡng ký tự tìm kiếm**
    - **Validates: Requirements 1.2, 1.6**

  - [x]* 7.2 Viết PBT cho Property 2 — Giới hạn số gợi ý tìm kiếm
    - File: `toystore-mobile/src/hooks/__tests__/useSearch.pbt.test.ts`
    - Dùng `fast-check`: với bất kỳ danh sách sản phẩm và từ khóa nào, `suggestions.length <= 8`
    - **Property 2: Giới hạn số gợi ý tìm kiếm**
    - **Validates: Requirements 1.3**

  - [x]* 7.3 Viết PBT cho Property 3 — Bộ lọc sản phẩm đúng đắn
    - File: `toystore-mobile/src/hooks/__tests__/useSearch.pbt.test.ts`
    - Dùng `fast-check`: với bất kỳ danh sách sản phẩm, query, minPrice, maxPrice, categoryId nào, tất cả sản phẩm trong kết quả phải thỏa mãn đồng thời tất cả điều kiện lọc
    - **Property 3: Bộ lọc sản phẩm đúng đắn**
    - **Validates: Requirements 1.7, 1.8**

  - [x]* 7.4 Viết PBT cho Property 4 — Giới hạn lịch sử tìm kiếm
    - File: `toystore-mobile/src/hooks/__tests__/useSearch.pbt.test.ts`
    - Dùng `fast-check`: với bất kỳ chuỗi nào được thêm vào lịch sử, `history.length <= 5` và từ khóa mới nhất ở index 0
    - **Property 4: Giới hạn lịch sử tìm kiếm**
    - **Validates: Requirements 1.10**

  - [x]* 7.5 Viết PBT cho Property 5 — Wishlist round-trip
    - File: `toystore-mobile/src/store/__tests__/wishlist.store.pbt.test.ts`
    - Dùng `fast-check`: với bất kỳ trạng thái wishlist ban đầu và productId nào, `addItem(id)` rồi `removeItem(id)` trả về đúng trạng thái ban đầu
    - **Property 5: Wishlist round-trip (thêm rồi xóa)**
    - **Validates: Requirements 2.2, 2.3**

  - [x]* 7.6 Viết PBT cho Property 6 — Wishlist persistence round-trip
    - File: `toystore-mobile/src/store/__tests__/wishlist.store.pbt.test.ts`
    - Dùng `fast-check`: với bất kỳ tập productIds nào, sau khi serialize và deserialize, danh sách chứa đúng các productIds đó
    - **Property 6: Wishlist persistence round-trip**
    - **Validates: Requirements 2.9**

  - [x]* 7.7 Viết PBT cho Property 7 — Số lượng ảnh carousel
    - File: `toystore-mobile/src/hooks/__tests__/useImageCarousel.pbt.test.ts`
    - Dùng `fast-check`: với bất kỳ danh sách media nào, số items render bằng `media.length`
    - **Property 7: Số lượng ảnh carousel**
    - **Validates: Requirements 3.1, 3.8, 3.9**

  - [x]* 7.8 Viết PBT cho Property 8 — Giới hạn zoom scale
    - File: `toystore-mobile/src/hooks/__tests__/useImageCarousel.pbt.test.ts`
    - Dùng `fast-check`: với bất kỳ giá trị scale đầu vào nào, `zoomScale` sau khi set luôn nằm trong `[1.0, 3.0]`
    - **Property 8: Giới hạn zoom scale**
    - **Validates: Requirements 3.5**

  - [x]* 7.9 Viết PBT cho Property 9 — Tính đúng đắn của averageRating
    - File: `toystore-backend/src/modules/reviews/reviews.pbt.test.ts`
    - Dùng `fast-check`: với bất kỳ mảng ratings hợp lệ (mỗi phần tử trong [1,5], minLength 1), `computeAverageRating(ratings)` bằng `Math.round(sum/count * 10) / 10` và kết quả trong `[1.0, 5.0]`
    - **Property 9: Tính đúng đắn của averageRating**
    - **Validates: Requirements 4.1, 4.4, 4.10, 7.8**

  - [x]* 7.10 Viết PBT cho Property 10 — Phân bố số sao nhất quán
    - File: `toystore-backend/src/modules/reviews/reviews.pbt.test.ts`
    - Dùng `fast-check`: với bất kỳ danh sách reviews nào, `sum(ratingDistribution.values) === reviews.length`
    - **Property 10: Phân bố số sao nhất quán**
    - **Validates: Requirements 4.8**

  - [x]* 7.11 Viết PBT cho Property 11 — Giới hạn reviews preview
    - File: `toystore-mobile/src/hooks/__tests__/useReviews.pbt.test.ts`
    - Dùng `fast-check`: với bất kỳ danh sách reviews nào, số reviews hiển thị trong preview `<= 5`
    - **Property 11: Giới hạn reviews preview**
    - **Validates: Requirements 4.2**

  - [x]* 7.12 Viết PBT cho Property 12 — Validation review
    - File: `toystore-backend/src/modules/reviews/reviews.pbt.test.ts`
    - Dùng `fast-check`: với bất kỳ cặp (rating, comment) không hợp lệ nào (rating ngoài [1,5] HOẶC comment.trim().length < 10), `validateReview` phải trả về `isValid: false`
    - **Property 12: Validation review (rating và comment)**
    - **Validates: Requirements 4.7, 7.5, 7.6**

  - [x]* 7.13 Viết PBT cho Property 13 — Giới hạn phân trang reviews
    - File: `toystore-backend/src/modules/reviews/reviews.pbt.test.ts`
    - Dùng `fast-check`: với bất kỳ trang nào được yêu cầu, số reviews trả về `<= 10`
    - **Property 13: Giới hạn phân trang reviews**
    - **Validates: Requirements 4.9**

  - [x]* 7.14 Viết PBT cho Property 14 — Validation ảnh đính kèm review
    - File: `toystore-backend/src/modules/reviews/reviews.pbt.test.ts`
    - Dùng `fast-check`: với bất kỳ file có `fileSize > 5MB` hoặc `mimeType` không phải JPEG/PNG/WebP, `validateReviewImage` phải trả về lỗi
    - **Property 14: Validation ảnh đính kèm review**
    - **Validates: Requirements 4.13, 4.14**

  - [x]* 7.15 Viết PBT cho Property 15 — Theme mapping đúng đắn
    - File: `toystore-mobile/src/theme/__tests__/theme.pbt.test.ts`
    - Dùng `fast-check`: với `mode='light'` → trả về `LightColors`; `mode='dark'` → trả về `DarkColors`; `mode='system'` → trả về palette theo `systemColorScheme`
    - **Property 15: Theme mapping đúng đắn**
    - **Validates: Requirements 5.2, 5.3, 5.5**

  - [x]* 7.16 Viết PBT cho Property 16 — Theme persistence round-trip
    - File: `toystore-mobile/src/theme/__tests__/theme.pbt.test.ts`
    - Dùng `fast-check`: với bất kỳ `ThemeMode` nào trong `['light', 'dark', 'system']`, `saveTheme(mode)` rồi `loadTheme()` trả về đúng `mode` đó
    - **Property 16: Theme persistence round-trip**
    - **Validates: Requirements 5.4**

  - [x]* 7.17 Viết PBT cho Property 17 — Brand colors bất biến giữa các theme
    - File: `toystore-mobile/src/theme/__tests__/theme.pbt.test.ts`
    - Kiểm tra tất cả brand color keys (primary, primaryLight, primaryDark, secondary, secondaryLight, secondaryDark, accent, accentDark) có giá trị giống hệt nhau trong `LightColors` và `DarkColors`
    - **Property 17: Brand colors bất biến giữa các theme**
    - **Validates: Requirements 5.8**

  - [x]* 7.18 Viết PBT cho Property 18 — Contrast ratio dark mode
    - File: `toystore-mobile/src/theme/__tests__/theme.pbt.test.ts`
    - Implement hàm tính WCAG contrast ratio; kiểm tra tất cả cặp (textColor, backgroundColor) trong `DarkColors` có contrast ratio `>= 4.5`
    - **Property 18: Contrast ratio dark mode**
    - **Validates: Requirements 5.7**

  - [x]* 7.19 Viết PBT cho Property 19 — Wishlist uniqueness
    - File: `toystore-backend/src/modules/wishlist/wishlist.pbt.test.ts`
    - Dùng `fast-check`: với bất kỳ userId và productId nào, thêm cùng productId lần thứ hai phải throw lỗi 409
    - **Property 19: Wishlist uniqueness**
    - **Validates: Requirements 6.4**

  - [x]* 7.20 Viết PBT cho Property 20 — Review uniqueness per user per product
    - File: `toystore-backend/src/modules/reviews/reviews.pbt.test.ts`
    - Dùng `fast-check`: với bất kỳ userId và productId nào, số reviews của user đó cho product đó `<= 1`; tạo review lần thứ hai phải throw lỗi 409
    - **Property 20: Review uniqueness per user per product**
    - **Validates: Requirements 4.5, 7.2**

  - [x] 7.21 Checkpoint cuối — Tất cả tests pass
    - Chạy `npm test` trong `toystore-backend/` để đảm bảo tất cả unit tests và PBT pass
    - Chạy `npx jest --testPathPattern="pbt" --passWithNoTests` trong `toystore-mobile/` để chạy PBT mobile
    - Hỏi người dùng nếu có vấn đề cần làm rõ

---

## Ghi chú

- Tasks đánh dấu `*` là tùy chọn, có thể bỏ qua để triển khai MVP nhanh hơn
- Mỗi task tham chiếu đến yêu cầu cụ thể để đảm bảo traceability
- Thứ tự triển khai: Theme (1) → Backend (2) → Search (3) → Wishlist (4) → Carousel (5) → Reviews (6) → PBT (7)
- Tất cả components mobile phải dùng `useTheme()` thay vì import `Colors` trực tiếp
- Backend sử dụng Prisma transaction cho các thao tác cần atomic (createReview + updateAverageRating)
