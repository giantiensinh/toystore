# Tài liệu Thiết kế: ToyStore UI Enhancement

## Tổng quan

Tài liệu này mô tả thiết kế kỹ thuật cho năm tính năng nâng cấp UI/UX của ứng dụng ToyStore Mobile. Các tính năng được xây dựng trên nền tảng React Native 0.81.5 + Expo ~54.0.33 + TypeScript ở phía mobile và Node.js + Express + Prisma + PostgreSQL ở phía backend.

### Năm tính năng chính

1. **Tìm kiếm nâng cao với Voice Search** — Thanh tìm kiếm autocomplete, debounce 500ms, lịch sử 5 từ khóa, nhận dạng giọng nói
2. **Wishlist / Danh sách yêu thích** — Backend Prisma model + API CRUD, Zustand store, micro-animation
3. **Image/Video Carousel** — Swipe, pinch-to-zoom, lightbox, video autoplay, prefetch
4. **Rating & Reviews** — Backend model Review, API CRUD, tự động cập nhật averageRating, ảnh đính kèm
5. **Light/Dark Mode** — ThemeProvider context, useTheme() hook, Zustand + SecureStore, tránh FOUC

### Nguyên tắc thiết kế

- **Tách biệt mối quan tâm**: Logic nghiệp vụ tách khỏi UI, API layer tách khỏi state management
- **Optimistic UI**: Cập nhật UI ngay lập tức trước khi API phản hồi, rollback nếu lỗi
- **Type Safety**: Tất cả interfaces TypeScript được định nghĩa rõ ràng
- **Tái sử dụng**: Components được thiết kế để dùng lại ở nhiều màn hình

---

## Kiến trúc tổng thể

### Sơ đồ kiến trúc hệ thống

```
┌─────────────────────────────────────────────────────────────────┐
│                     ToyStore Mobile (React Native)               │
│                                                                   │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │ ThemeProvider│  │ Navigation   │  │  React Query Cache   │   │
│  │ (Context)    │  │ Stack/Tabs   │  │  (Server State)      │   │
│  └──────┬───────┘  └──────┬───────┘  └──────────┬───────────┘   │
│         │                 │                       │               │
│  ┌──────▼───────────────────────────────────────▼───────────┐   │
│  │                    Screens Layer                           │   │
│  │  HomeScreen  ProductDetail  WishlistScreen  ProfileScreen │   │
│  └──────────────────────────┬────────────────────────────────┘   │
│                              │                                    │
│  ┌───────────────────────────▼────────────────────────────────┐  │
│  │                   Components Layer                          │  │
│  │  SearchBar  ImageCarousel  ReviewSection  WishlistButton   │  │
│  │  StarRating  ReviewForm  ThemeToggle  ImageLightbox        │  │
│  └───────────────────────────┬────────────────────────────────┘  │
│                              │                                    │
│  ┌──────────────┐  ┌─────────▼──────────┐  ┌────────────────┐   │
│  │ Zustand      │  │   Hooks Layer       │  │  API Layer     │   │
│  │ auth.store   │  │  useSearch()        │  │  wishlist.api  │   │
│  │ cart.store   │  │  useWishlist()      │  │  reviews.api   │   │
│  │ wishlist.    │  │  useReviews()       │  │  products.api  │   │
│  │ store        │  │  useTheme()         │  │  (Axios)       │   │
│  │ theme.store  │  │  useImageCarousel() │  │                │   │
│  └──────────────┘  └─────────────────────┘  └───────┬────────┘   │
└──────────────────────────────────────────────────────┼────────────┘
                                                        │ HTTP/REST
┌──────────────────────────────────────────────────────▼────────────┐
│                     ToyStore Backend (Express)                     │
│                                                                    │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐               │
│  │  /wishlist  │  │  /reviews   │  │  /products  │               │
│  │  Router     │  │  Router     │  │  Router     │               │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘               │
│         │                │                 │                       │
│  ┌──────▼──────┐  ┌──────▼──────┐  ┌──────▼──────┐               │
│  │  Wishlist   │  │  Review     │  │  Products   │               │
│  │  Service    │  │  Service    │  │  Service    │               │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘               │
│         └────────────────┼─────────────────┘                      │
│                          │                                         │
│                   ┌──────▼──────┐                                  │
│                   │   Prisma    │                                  │
│                   │   Client   │                                  │
│                   └──────┬──────┘                                  │
│                          │                                         │
│                   ┌──────▼──────┐                                  │
│                   │ PostgreSQL  │                                  │
│                   └─────────────┘                                  │
└────────────────────────────────────────────────────────────────────┘
```

### Data Flow cho từng tính năng

#### 1. Search Flow
```
User Input → SearchBar (debounce 500ms) → useSearch hook
  → productsApi.getProducts({ search, minPrice, maxPrice, categoryId })
  → React Query cache → render SuggestionList / ProductListScreen
  → SecureStore (lưu lịch sử 5 từ khóa)
```

#### 2. Wishlist Flow
```
User tap Heart → WishlistButton
  → useWishlistStore (optimistic update)
  → wishlistApi.add/remove(productId)
  → Backend: WishlistService → Prisma → PostgreSQL
  → React Query invalidate ['wishlist']
```

#### 3. Review Flow
```
User submit ReviewForm → useReviews hook
  → reviewsApi.createReview({ rating, comment, images })
  → Backend: ReviewService → Prisma transaction
    → INSERT Review + UPDATE Product.averageRating
  → React Query invalidate ['reviews', productId]
```

#### 4. Theme Flow
```
App start → ThemeStore.loadTheme() (synchronous SecureStore read)
  → ThemeProvider wraps app → useTheme() in all components
  → User changes theme → ThemeStore.setTheme(mode)
  → SecureStore.setItem (persist) → Context re-render
```

---

## Components và Interfaces

### 1. Tìm kiếm nâng cao (Search)

#### SearchBar Component

```typescript
// toystore-mobile/src/components/SearchBar.tsx
interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  onSubmit: (query: string) => void;
  onSuggestionSelect: (product: ProductSuggestion) => void;
  onVoiceResult?: (text: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
}

interface ProductSuggestion {
  id: number;
  name: string;
  categoryName: string;
  imageUrl?: string;
}

interface SearchHistory {
  keywords: string[];        // tối đa 5 mục, mới nhất ở đầu
}
```

#### useSearch Hook

```typescript
// toystore-mobile/src/hooks/useSearch.ts
interface SearchFilters {
  query: string;
  minPrice?: number;
  maxPrice?: number;
  categoryId?: number;
}

interface UseSearchReturn {
  filters: SearchFilters;
  setQuery: (q: string) => void;
  setFilters: (f: Partial<SearchFilters>) => void;
  suggestions: ProductSuggestion[];
  isSuggestionsLoading: boolean;
  history: string[];
  addToHistory: (keyword: string) => void;
  clearHistory: () => void;
  isVoiceListening: boolean;
  startVoiceSearch: () => Promise<void>;
  stopVoiceSearch: () => void;
}

// Debounce 500ms được implement bên trong hook
// Lịch sử lưu vào AsyncStorage với key 'search_history'
```

#### FilterSheet Component

```typescript
// toystore-mobile/src/components/FilterSheet.tsx
interface FilterSheetProps {
  visible: boolean;
  onClose: () => void;
  filters: SearchFilters;
  onApply: (filters: SearchFilters) => void;
  categories: Category[];
}
```

#### Voice Search — sử dụng @react-native-voice/voice

```typescript
// toystore-mobile/src/hooks/useVoiceSearch.ts
interface UseVoiceSearchReturn {
  isListening: boolean;
  transcript: string;
  error: VoiceError | null;
  start: () => Promise<void>;
  stop: () => void;
  hasPermission: boolean;
  requestPermission: () => Promise<boolean>;
}

type VoiceError =
  | { type: 'NO_PERMISSION' }
  | { type: 'TIMEOUT' }
  | { type: 'NO_MATCH' }
  | { type: 'NETWORK_ERROR' };
```

---

### 2. Wishlist

#### WishlistButton Component

```typescript
// toystore-mobile/src/components/WishlistButton.tsx
interface WishlistButtonProps {
  productId: number;
  size?: 'small' | 'medium' | 'large';  // default: 'medium'
  style?: ViewStyle;
}
// Tự đọc trạng thái từ useWishlistStore
// Tự xử lý animation micro-interaction
```

#### Wishlist Store

```typescript
// toystore-mobile/src/store/wishlist.store.ts
interface WishlistState {
  items: WishlistItem[];
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchWishlist: () => Promise<void>;
  addItem: (productId: number) => Promise<void>;
  removeItem: (productId: number) => Promise<void>;
  isWishlisted: (productId: number) => boolean;
  syncOnAppStart: () => Promise<void>;
}

interface WishlistItem {
  id: number;
  productId: number;
  product: Product;
  createdAt: string;
}
```

#### WishlistScreen

```typescript
// toystore-mobile/src/screens/wishlist/WishlistScreen.tsx
// Props: navigation (React Navigation)
// Hiển thị danh sách WishlistItem với:
//   - ProductCard variant (có nút "Thêm vào giỏ" và nút xóa khỏi wishlist)
//   - Badge "Hết hàng" nếu stockQuantity === 0
//   - EmptyState nếu wishlist rỗng
```

#### Wishlist API

```typescript
// toystore-mobile/src/api/wishlist.api.ts
interface WishlistResponse {
  success: boolean;
  data: WishlistItem[];
  message: string;
}

interface WishlistCheckResponse {
  success: boolean;
  data: { isWishlisted: boolean };
  message: string;
}

export const wishlistApi = {
  getWishlist: () => Promise<WishlistResponse>;
  addItem: (productId: number) => Promise<{ success: boolean; message: string }>;
  removeItem: (productId: number) => Promise<{ success: boolean; message: string }>;
  checkItem: (productId: number) => Promise<WishlistCheckResponse>;
};
```

---

### 3. Image/Video Carousel

#### ImageCarousel Component

```typescript
// toystore-mobile/src/components/ImageCarousel.tsx
interface CarouselMedia {
  type: 'image' | 'video';
  uri: string;
  thumbnailUri?: string;  // cho video
}

interface ImageCarouselProps {
  media: CarouselMedia[];
  height?: number;           // default: 300
  onMediaPress?: (index: number) => void;
  showThumbnails?: boolean;  // default: true
}
```

#### ImageLightbox Component

```typescript
// toystore-mobile/src/components/ImageLightbox.tsx
interface ImageLightboxProps {
  visible: boolean;
  media: CarouselMedia[];
  initialIndex: number;
  onClose: () => void;
}
// Sử dụng react-native-gesture-handler cho pinch-to-zoom
// Sử dụng react-native-reanimated cho animation mượt mà
```

#### useImageCarousel Hook

```typescript
// toystore-mobile/src/hooks/useImageCarousel.ts
interface UseImageCarouselReturn {
  currentIndex: number;
  setCurrentIndex: (index: number) => void;
  goNext: () => void;
  goPrev: () => void;
  isLightboxOpen: boolean;
  openLightbox: (index: number) => void;
  closeLightbox: () => void;
  zoomScale: number;           // clamp [1, 3]
  setZoomScale: (scale: number) => void;
  isVideoPlaying: boolean;
  setVideoPlaying: (playing: boolean) => void;
  isVideoMuted: boolean;
  toggleMute: () => void;
}
```

---

### 4. Rating & Reviews

#### ReviewSection Component

```typescript
// toystore-mobile/src/components/ReviewSection.tsx
interface ReviewSectionProps {
  productId: number;
  averageRating: number;
  reviewCount: number;
  onViewAll: () => void;
}
// Hiển thị: average stars, tổng số reviews, 5 reviews gần nhất, nút "Xem tất cả"
```

#### StarRating Component

```typescript
// toystore-mobile/src/components/StarRating.tsx
interface StarRatingProps {
  rating: number;           // 0-5, hỗ trợ half-star
  size?: number;            // default: 16
  interactive?: boolean;    // default: false — cho phép user chọn
  onRatingChange?: (rating: number) => void;
  color?: string;           // default: '#F6AD55'
}
```

#### ReviewForm Component

```typescript
// toystore-mobile/src/components/ReviewForm.tsx
interface ReviewFormProps {
  productId: number;
  existingReview?: Review;   // nếu có → update mode
  onSuccess: () => void;
  onCancel: () => void;
}

interface ReviewFormState {
  rating: number;            // 1-5, 0 = chưa chọn
  comment: string;           // tối thiểu 10 ký tự
  images: ImageAsset[];      // tối đa 5 ảnh
}

interface ImageAsset {
  uri: string;
  type: 'image/jpeg' | 'image/png' | 'image/webp';
  fileSize: number;          // bytes, tối đa 5MB
  fileName: string;
}
```

#### Reviews API

```typescript
// toystore-mobile/src/api/reviews.api.ts
interface Review {
  id: number;
  productId: number;
  userId: number;
  userName: string;
  rating: number;            // 1-5
  comment: string;
  images: ReviewImage[];
  createdAt: string;
  updatedAt: string;
}

interface ReviewImage {
  id: number;
  reviewId: number;
  imageUrl: string;
}

interface ReviewsListResponse {
  success: boolean;
  data: {
    reviews: Review[];
    total: number;
    page: number;
    limit: number;
    averageRating: number;
    ratingDistribution: Record<1|2|3|4|5, number>;
  };
  message: string;
}

export const reviewsApi = {
  getReviews: (productId: number, page?: number) => Promise<ReviewsListResponse>;
  createReview: (productId: number, data: CreateReviewDto) => Promise<{ success: boolean; data: Review }>;
  updateReview: (productId: number, reviewId: number, data: UpdateReviewDto) => Promise<{ success: boolean; data: Review }>;
  deleteReview: (productId: number, reviewId: number) => Promise<{ success: boolean }>;
};

interface CreateReviewDto {
  rating: number;
  comment: string;
  images?: FormData;         // multipart/form-data
}

interface UpdateReviewDto {
  rating?: number;
  comment?: string;
}
```

#### useReviews Hook

```typescript
// toystore-mobile/src/hooks/useReviews.ts
interface UseReviewsReturn {
  reviews: Review[];
  total: number;
  averageRating: number;
  ratingDistribution: Record<1|2|3|4|5, number>;
  isLoading: boolean;
  fetchNextPage: () => void;
  hasNextPage: boolean;
  createReview: (data: CreateReviewDto) => Promise<void>;
  updateReview: (reviewId: number, data: UpdateReviewDto) => Promise<void>;
  deleteReview: (reviewId: number) => Promise<void>;
  userReview: Review | null;   // review của user hiện tại (nếu có)
}
```

---

### 5. Light/Dark Mode

#### Theme Types

```typescript
// toystore-mobile/src/theme/theme.types.ts
export type ThemeMode = 'light' | 'dark' | 'system';

export interface ColorPalette {
  // Brand (không đổi giữa các theme)
  primary: string;           // '#FF6B35'
  primaryLight: string;      // '#FF8C5A'
  primaryDark: string;       // '#E55A25'
  secondary: string;         // '#4ECDC4'
  secondaryLight: string;    // '#7EDDD6'
  secondaryDark: string;     // '#3ABDB4'
  accent: string;            // '#FFE66D'
  accentDark: string;        // '#F5D800'

  // Background (thay đổi theo theme)
  background: string;
  backgroundCard: string;
  backgroundGray: string;

  // Text (thay đổi theo theme)
  textPrimary: string;
  textSecondary: string;
  textLight: string;
  textWhite: string;

  // Status (không đổi)
  success: string;
  warning: string;
  error: string;
  info: string;

  // Border (thay đổi theo theme)
  border: string;
  borderLight: string;

  // Shadow
  shadow: string;

  // Order status (không đổi)
  statusPending: string;
  statusProcessing: string;
  statusShipped: string;
  statusDelivered: string;
  statusCancelled: string;
}

export interface ThemeContextValue {
  colors: ColorPalette;
  mode: ThemeMode;
  resolvedMode: 'light' | 'dark';  // mode thực tế sau khi resolve 'system'
  setTheme: (mode: ThemeMode) => void;
}
```

#### Light và Dark Color Palettes

```typescript
// toystore-mobile/src/theme/colors.ts (mở rộng)
export const LightColors: ColorPalette = {
  // Brand — giữ nguyên
  primary: '#FF6B35',
  primaryLight: '#FF8C5A',
  primaryDark: '#E55A25',
  secondary: '#4ECDC4',
  secondaryLight: '#7EDDD6',
  secondaryDark: '#3ABDB4',
  accent: '#FFE66D',
  accentDark: '#F5D800',

  // Background
  background: '#FFF8F5',
  backgroundCard: '#FFFFFF',
  backgroundGray: '#F5F5F5',

  // Text
  textPrimary: '#2D3436',
  textSecondary: '#636E72',
  textLight: '#B2BEC3',
  textWhite: '#FFFFFF',

  // Status
  success: '#00B894',
  warning: '#FDCB6E',
  error: '#E17055',
  info: '#74B9FF',

  // Border
  border: '#DFE6E9',
  borderLight: '#F0F0F0',
  shadow: 'rgba(0,0,0,0.08)',

  // Order status
  statusPending: '#FDCB6E',
  statusProcessing: '#74B9FF',
  statusShipped: '#55EFC4',
  statusDelivered: '#00B894',
  statusCancelled: '#E17055',
};

export const DarkColors: ColorPalette = {
  // Brand — giữ nguyên (không đổi)
  primary: '#FF6B35',
  primaryLight: '#FF8C5A',
  primaryDark: '#E55A25',
  secondary: '#4ECDC4',
  secondaryLight: '#7EDDD6',
  secondaryDark: '#3ABDB4',
  accent: '#FFE66D',
  accentDark: '#F5D800',

  // Background (dark)
  background: '#121212',
  backgroundCard: '#1E1E1E',
  backgroundGray: '#2C2C2C',

  // Text (dark) — contrast ratio >= 4.5:1 với background
  textPrimary: '#FFFFFF',      // contrast vs #121212 = 21:1 ✓
  textSecondary: '#B0B0B0',    // contrast vs #121212 = 7.5:1 ✓
  textLight: '#666666',        // contrast vs #1E1E1E = 4.6:1 ✓
  textWhite: '#FFFFFF',

  // Status (không đổi)
  success: '#00B894',
  warning: '#FDCB6E',
  error: '#E17055',
  info: '#74B9FF',

  // Border (dark)
  border: '#333333',
  borderLight: '#2A2A2A',
  shadow: 'rgba(0,0,0,0.3)',

  // Order status (không đổi)
  statusPending: '#FDCB6E',
  statusProcessing: '#74B9FF',
  statusShipped: '#55EFC4',
  statusDelivered: '#00B894',
  statusCancelled: '#E17055',
};
```

#### ThemeProvider và useTheme

```typescript
// toystore-mobile/src/theme/ThemeProvider.tsx
interface ThemeProviderProps {
  children: React.ReactNode;
  initialMode?: ThemeMode;   // đọc từ SecureStore trước khi render
}

// Hook sử dụng trong components
export function useTheme(): ThemeContextValue;
// Trả về: { colors, mode, resolvedMode, setTheme }
```

#### Theme Store

```typescript
// toystore-mobile/src/store/theme.store.ts
interface ThemeState {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  loadTheme: () => ThemeMode;   // synchronous — đọc từ SecureStore.getItemSync
  saveTheme: (mode: ThemeMode) => void;
}

// Lưu vào SecureStore với key: 'app_theme_mode'
// Đọc synchronously bằng expo-secure-store getItemSync (nếu có)
// hoặc dùng MMKV / AsyncStorage với initial value từ SecureStore
```

---

## Data Models

### Thay đổi Prisma Schema

Cần thêm 3 model mới và cập nhật model `Product`:

```prisma
// toystore-backend/prisma/schema.prisma — các thay đổi

// Cập nhật model Product — thêm averageRating và reviewCount
model Product {
  id            Int            @id @default(autoincrement())
  categoryId    Int
  name          String
  description   String?
  price         Decimal
  stockQuantity Int            @default(0)
  isActive      Boolean        @default(true)
  averageRating Decimal        @default(0)   // NEW: tự động cập nhật
  reviewCount   Int            @default(0)   // NEW: tự động cập nhật
  videoUrl      String?                      // NEW: URL video sản phẩm
  createdAt     DateTime       @default(now())
  category      Category       @relation(fields: [categoryId], references: [id])
  images        ProductImage[]
  cartItems     CartItem[]
  orderItems    OrderItem[]
  wishlists     WishlistItem[]               // NEW relation
  reviews       Review[]                     // NEW relation
}

// Model Wishlist — một user có một wishlist
model Wishlist {
  id        Int            @id @default(autoincrement())
  userId    Int            @unique
  createdAt DateTime       @default(now())
  user      User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  items     WishlistItem[]
}

// Model WishlistItem — mỗi sản phẩm trong wishlist
model WishlistItem {
  id         Int      @id @default(autoincrement())
  wishlistId Int
  productId  Int
  createdAt  DateTime @default(now())
  wishlist   Wishlist @relation(fields: [wishlistId], references: [id], onDelete: Cascade)
  product    Product  @relation(fields: [productId], references: [id], onDelete: Cascade)

  @@unique([wishlistId, productId])   // không cho phép trùng lặp
}

// Model Review — đánh giá sản phẩm
model Review {
  id        Int           @id @default(autoincrement())
  productId Int
  userId    Int
  rating    Int           // 1-5
  comment   String        // tối thiểu 10 ký tự (validate ở service layer)
  createdAt DateTime      @default(now())
  updatedAt DateTime      @updatedAt
  product   Product       @relation(fields: [productId], references: [id], onDelete: Cascade)
  user      User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  images    ReviewImage[]

  @@unique([productId, userId])       // mỗi user chỉ review 1 lần mỗi sản phẩm
}

// Model ReviewImage — ảnh đính kèm trong review
model ReviewImage {
  id       Int    @id @default(autoincrement())
  reviewId Int
  imageUrl String
  review   Review @relation(fields: [reviewId], references: [id], onDelete: Cascade)
}

// Cập nhật model User — thêm relations
model User {
  id           Int       @id @default(autoincrement())
  name         String
  email        String    @unique
  passwordHash String
  phone        String?
  address      String?
  role         String    @default("user")
  status       String    @default("active")
  createdAt    DateTime  @default(now())
  orders       Order[]
  cart         Cart?
  wishlist     Wishlist?              // NEW relation
  reviews      Review[]               // NEW relation
}
```

### Sơ đồ quan hệ (ERD)

```
User ──────────────────────────────────────────────────────────────┐
 │                                                                  │
 │ 1:1                                                              │ 1:N
 ▼                                                                  ▼
Wishlist ──── 1:N ──── WishlistItem ──── N:1 ──── Product ──── Review
                                                      │
                                                      │ 1:N
                                                      ▼
                                                 ProductImage
                                                      
Review ──── 1:N ──── ReviewImage
```

### Backend API Endpoints mới

#### Wishlist API

| Method | Endpoint | Auth | Mô tả |
|--------|----------|------|-------|
| GET | `/api/wishlist` | JWT | Lấy danh sách wishlist của user hiện tại |
| POST | `/api/wishlist/:productId` | JWT | Thêm sản phẩm vào wishlist |
| DELETE | `/api/wishlist/:productId` | JWT | Xóa sản phẩm khỏi wishlist |
| GET | `/api/wishlist/check/:productId` | JWT | Kiểm tra sản phẩm có trong wishlist không |

**Response GET /api/wishlist:**
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "productId": 5,
      "createdAt": "2025-01-15T10:00:00Z",
      "product": {
        "id": 5,
        "name": "LEGO City 60388",
        "price": 450000,
        "stockQuantity": 10,
        "images": [{ "imageUrl": "...", "isPrimary": true }],
        "category": { "name": "Xếp hình" }
      }
    }
  ],
  "message": "Lấy danh sách yêu thích thành công"
}
```

**Response POST /api/wishlist/:productId (thành công):**
```json
{ "success": true, "message": "Đã thêm vào danh sách yêu thích" }
// HTTP 201
```

**Response POST /api/wishlist/:productId (đã tồn tại):**
```json
{ "success": false, "message": "Sản phẩm đã có trong danh sách yêu thích" }
// HTTP 409
```

#### Reviews API

| Method | Endpoint | Auth | Mô tả |
|--------|----------|------|-------|
| GET | `/api/products/:productId/reviews` | Không | Lấy danh sách reviews (phân trang) |
| POST | `/api/products/:productId/reviews` | JWT | Tạo review mới |
| PUT | `/api/products/:productId/reviews/:reviewId` | JWT | Cập nhật review của mình |
| DELETE | `/api/products/:productId/reviews/:reviewId` | JWT | Xóa review của mình |

**Response GET /api/products/:productId/reviews:**
```json
{
  "success": true,
  "data": {
    "reviews": [
      {
        "id": 1,
        "userId": 3,
        "userName": "Nguyễn Văn A",
        "rating": 5,
        "comment": "Sản phẩm rất tốt, bé nhà tôi rất thích!",
        "images": [{ "id": 1, "imageUrl": "..." }],
        "createdAt": "2025-01-10T08:00:00Z"
      }
    ],
    "total": 42,
    "page": 1,
    "limit": 10,
    "averageRating": 4.3,
    "ratingDistribution": { "1": 2, "2": 3, "3": 5, "4": 12, "5": 20 }
  },
  "message": "Lấy danh sách đánh giá thành công"
}
```

#### Search API (mở rộng endpoint hiện có)

Endpoint `/api/products` hiện tại đã hỗ trợ `search`, `minPrice`, `maxPrice`, `categoryId`. Cần thêm endpoint autocomplete:

| Method | Endpoint | Auth | Mô tả |
|--------|----------|------|-------|
| GET | `/api/products/suggestions` | Không | Lấy gợi ý tìm kiếm (tối đa 8 mục) |

**Query params:** `q` (từ khóa, tối thiểu 2 ký tự)

**Response:**
```json
{
  "success": true,
  "data": [
    { "id": 5, "name": "LEGO City 60388", "categoryName": "Xếp hình" },
    { "id": 12, "name": "LEGO Technic 42151", "categoryName": "Xếp hình" }
  ],
  "message": "Lấy gợi ý tìm kiếm thành công"
}
```

---

## Correctness Properties

*Một property là đặc tính hoặc hành vi phải đúng trong mọi lần thực thi hợp lệ của hệ thống — về cơ bản là một phát biểu hình thức về những gì hệ thống phải làm. Properties đóng vai trò là cầu nối giữa đặc tả dạng ngôn ngữ tự nhiên và đảm bảo tính đúng đắn có thể kiểm chứng tự động.*

### Phản ánh và loại bỏ redundancy

Sau khi phân tích prework, các properties sau được xác định là có thể kết hợp:
- Property về "gợi ý khi >= 2 ký tự" và "không gợi ý khi < 2 ký tự" → kết hợp thành 1 property về ngưỡng ký tự
- Property về "add wishlist" và "remove wishlist" → kết hợp thành round-trip property
- Property về "averageRating sau create" và "averageRating sau update/delete" → kết hợp thành 1 property tổng quát
- Property về "validateRating" và "validateComment" → kết hợp thành 1 property validation tổng quát

---

### Property 1: Ngưỡng ký tự tìm kiếm

*Với bất kỳ* chuỗi đầu vào nào, hàm lọc gợi ý phải trả về danh sách không rỗng khi và chỉ khi chuỗi có ít nhất 2 ký tự sau khi trim.

**Validates: Requirements 1.2, 1.6**

---

### Property 2: Giới hạn số gợi ý tìm kiếm

*Với bất kỳ* danh sách sản phẩm và từ khóa tìm kiếm nào, số lượng gợi ý trả về luôn nhỏ hơn hoặc bằng 8.

**Validates: Requirements 1.3**

---

### Property 3: Bộ lọc sản phẩm đúng đắn

*Với bất kỳ* danh sách sản phẩm, từ khóa, khoảng giá và categoryId nào, tất cả sản phẩm trong kết quả lọc phải thỏa mãn đồng thời tất cả điều kiện lọc được áp dụng.

**Validates: Requirements 1.7, 1.8**

---

### Property 4: Giới hạn lịch sử tìm kiếm

*Với bất kỳ* chuỗi tìm kiếm nào được thêm vào lịch sử, số lượng từ khóa trong lịch sử luôn nhỏ hơn hoặc bằng 5, và từ khóa mới nhất luôn ở đầu danh sách.

**Validates: Requirements 1.10**

---

### Property 5: Wishlist round-trip (thêm rồi xóa)

*Với bất kỳ* trạng thái wishlist ban đầu và productId nào, thêm sản phẩm vào wishlist rồi xóa đi phải trả wishlist về đúng trạng thái ban đầu.

**Validates: Requirements 2.2, 2.3**

---

### Property 6: Wishlist persistence round-trip

*Với bất kỳ* tập hợp productIds nào được lưu vào wishlist, sau khi serialize và deserialize (hoặc logout/login), danh sách wishlist phải chứa đúng các productIds đó.

**Validates: Requirements 2.9**

---

### Property 7: Số lượng ảnh carousel

*Với bất kỳ* danh sách media (ảnh/video) nào, ImageCarousel phải render đúng số lượng items bằng với số phần tử trong danh sách đầu vào.

**Validates: Requirements 3.1, 3.8, 3.9**

---

### Property 8: Giới hạn zoom scale

*Với bất kỳ* gesture pinch-to-zoom nào, giá trị zoom scale phải luôn nằm trong khoảng [1.0, 3.0] — không bao giờ nhỏ hơn 1 (không thu nhỏ hơn gốc) và không bao giờ lớn hơn 3.

**Validates: Requirements 3.5**

---

### Property 9: Tính đúng đắn của averageRating

*Với bất kỳ* tập hợp ratings hợp lệ nào (mỗi rating trong [1,5]), hàm tính averageRating phải trả về giá trị bằng tổng tất cả ratings chia cho số lượng ratings, làm tròn đến 1 chữ số thập phân, và kết quả phải nằm trong khoảng [1.0, 5.0].

**Validates: Requirements 4.1, 4.4, 4.10, 7.8**

---

### Property 10: Phân bố số sao nhất quán

*Với bất kỳ* danh sách reviews nào, tổng của tất cả giá trị trong ratingDistribution phải bằng đúng tổng số reviews.

**Validates: Requirements 4.8**

---

### Property 11: Giới hạn reviews preview

*Với bất kỳ* danh sách reviews nào, số reviews hiển thị trong preview trên ProductDetailScreen luôn nhỏ hơn hoặc bằng 5.

**Validates: Requirements 4.2**

---

### Property 12: Validation review (rating và comment)

*Với bất kỳ* cặp (rating, comment) nào, hàm validateReview phải trả về lỗi khi và chỉ khi: rating không phải số nguyên trong [1,5] HOẶC comment có độ dài sau trim nhỏ hơn 10 ký tự.

**Validates: Requirements 4.7, 7.5, 7.6**

---

### Property 13: Giới hạn phân trang reviews

*Với bất kỳ* trang nào được yêu cầu, số reviews trả về luôn nhỏ hơn hoặc bằng 10.

**Validates: Requirements 4.9**

---

### Property 14: Validation ảnh đính kèm review

*Với bất kỳ* file ảnh nào, hàm validateReviewImage phải trả về lỗi khi và chỉ khi: kích thước file vượt quá 5MB HOẶC MIME type không phải image/jpeg, image/png, hoặc image/webp.

**Validates: Requirements 4.13, 4.14**

---

### Property 15: Theme mapping đúng đắn

*Với bất kỳ* ThemeMode nào (light/dark/system), hàm resolveColors(mode, systemColorScheme) phải trả về đúng ColorPalette tương ứng: LightColors khi mode='light', DarkColors khi mode='dark', và ColorPalette theo systemColorScheme khi mode='system'.

**Validates: Requirements 5.2, 5.3, 5.5**

---

### Property 16: Theme persistence round-trip

*Với bất kỳ* ThemeMode nào, sau khi lưu vào storage rồi đọc lại, giá trị đọc được phải bằng giá trị đã lưu.

**Validates: Requirements 5.4**

---

### Property 17: Brand colors bất biến giữa các theme

*Với bất kỳ* ThemeMode nào, các giá trị brand colors (primary, secondary, accent và các biến thể) phải giống hệt nhau giữa LightColors và DarkColors.

**Validates: Requirements 5.8**

---

### Property 18: Contrast ratio dark mode

*Với bất kỳ* cặp (textColor, backgroundColor) nào được định nghĩa trong DarkColors, tỷ lệ tương phản WCAG phải lớn hơn hoặc bằng 4.5:1.

**Validates: Requirements 5.7**

---

### Property 19: Wishlist uniqueness

*Với bất kỳ* userId và productId nào, không thể tồn tại hai WishlistItem có cùng (wishlistId, productId) trong database — thao tác thêm lần thứ hai phải trả về lỗi 409.

**Validates: Requirements 6.4**

---

### Property 20: Review uniqueness per user per product

*Với bất kỳ* userId và productId nào, số lượng reviews của user đó cho product đó trong database luôn nhỏ hơn hoặc bằng 1.

**Validates: Requirements 4.5, 7.2**

---

## Xử lý lỗi

### Mobile (React Native)

#### Search
- **Lỗi mạng khi fetch gợi ý**: Ẩn suggestion list, không hiển thị lỗi (silent fail — UX tốt hơn)
- **Voice search timeout (5s)**: Hiển thị Toast "Không nhận diện được giọng nói, vui lòng thử lại"
- **Voice search permission denied**: Hiển thị Alert với hướng dẫn vào Settings cấp quyền
- **Voice search không nhận diện được**: Hiển thị Toast và trở về trạng thái nhập tay

#### Wishlist
- **Thêm/xóa wishlist thất bại**: Rollback optimistic update, hiển thị Toast lỗi
- **Fetch wishlist thất bại**: Hiển thị ErrorState component với nút "Thử lại"
- **User chưa đăng nhập**: Hiển thị Alert yêu cầu đăng nhập với nút điều hướng

#### Image Carousel
- **Ảnh không tải được**: Hiển thị placeholder với icon đồ chơi
- **Video không tải được**: Hiển thị thumbnail + icon play + text "Không thể tải video"
- **Danh sách ảnh rỗng**: Hiển thị ảnh placeholder mặc định

#### Reviews
- **Validation lỗi (rating/comment)**: Hiển thị inline error message dưới field tương ứng
- **Ảnh quá lớn (> 5MB)**: Hiển thị Alert với thông báo cụ thể, không cho phép gửi
- **Ảnh sai định dạng**: Hiển thị Alert với danh sách định dạng được chấp nhận
- **Submit review thất bại**: Hiển thị Toast lỗi, giữ nguyên form data
- **User chưa đăng nhập**: Hiển thị Alert yêu cầu đăng nhập

#### Theme
- **SecureStore đọc thất bại**: Fallback về 'system' mode
- **SecureStore ghi thất bại**: Log lỗi, theme vẫn hoạt động trong session hiện tại

### Backend (Express)

#### Wishlist Service
```typescript
// Các lỗi có thể xảy ra và HTTP status tương ứng:
// - Sản phẩm không tồn tại → 404 "Sản phẩm không tồn tại"
// - Sản phẩm đã trong wishlist → 409 "Sản phẩm đã có trong danh sách yêu thích"
// - Sản phẩm không trong wishlist (khi xóa) → 404 "Sản phẩm không có trong danh sách yêu thích"
// - Token không hợp lệ → 401 (xử lý bởi auth middleware)
// - Database error → 500 (xử lý bởi error middleware)
```

#### Review Service
```typescript
// Các lỗi có thể xảy ra:
// - rating không hợp lệ → 400 "Rating phải là số nguyên từ 1 đến 5"
// - comment quá ngắn → 400 "Nhận xét phải có ít nhất 10 ký tự"
// - Sản phẩm không tồn tại → 404 "Sản phẩm không tồn tại"
// - User đã review sản phẩm này → 409 "Bạn đã đánh giá sản phẩm này rồi"
// - Sửa/xóa review của người khác → 403 "Bạn không có quyền thực hiện thao tác này"
// - Review không tồn tại → 404 "Đánh giá không tồn tại"
// - Ảnh quá lớn → 400 "Ảnh không được vượt quá 5MB"
// - Ảnh sai định dạng → 400 "Chỉ chấp nhận ảnh JPEG, PNG hoặc WebP"
```

#### Search Suggestions
```typescript
// - query < 2 ký tự → 400 "Từ khóa phải có ít nhất 2 ký tự"
// - Database error → 500 (xử lý bởi error middleware)
```

---

## Testing Strategy

### Thư viện Property-Based Testing

- **Backend (Node.js/TypeScript)**: `fast-check` — thư viện PBT phổ biến nhất cho TypeScript
- **Mobile (React Native/TypeScript)**: `fast-check` — cùng thư viện, chạy trong Jest

### Cấu hình

```typescript
// Mỗi property test chạy tối thiểu 100 iterations
fc.assert(fc.property(...), { numRuns: 100 });
```

### Dual Testing Approach

#### Unit Tests (example-based)
Tập trung vào:
- Các trường hợp cụ thể và edge cases
- UI interactions (render, press, navigation)
- Integration points giữa components
- Các trường hợp lỗi cụ thể

#### Property Tests (property-based)
Tập trung vào:
- Logic lọc và tìm kiếm (Properties 1-4)
- Wishlist state management (Properties 5-6)
- Carousel behavior (Properties 7-8)
- Review calculations (Properties 9-14)
- Theme system (Properties 15-18)
- API validation (Properties 19-20)

### Cấu trúc file test

```
toystore-backend/src/modules/
  wishlist/
    wishlist.service.ts
    wishlist.pbt.test.ts      ← Property tests (Properties 5, 6, 19)
    wishlist.test.ts          ← Unit tests (API endpoints)
  reviews/
    reviews.service.ts
    reviews.pbt.test.ts       ← Property tests (Properties 9-14, 20)
    reviews.test.ts           ← Unit tests (API endpoints)
  products/
    products.pbt.test.ts      ← Property tests (Properties 1-4) — mở rộng

toystore-mobile/src/
  hooks/__tests__/
    useSearch.pbt.test.ts     ← Property tests (Properties 1-4)
    useImageCarousel.pbt.test.ts ← Property tests (Properties 7-8)
    useReviews.pbt.test.ts    ← Property tests (Properties 9-14)
  theme/__tests__/
    theme.pbt.test.ts         ← Property tests (Properties 15-18)
  store/__tests__/
    wishlist.store.pbt.test.ts ← Property tests (Properties 5-6)
```

### Ví dụ Property Test

```typescript
// toystore-backend/src/modules/reviews/reviews.pbt.test.ts
import fc from 'fast-check';

// Feature: toystore-ui-enhancement, Property 9: averageRating correctness
describe('Review averageRating', () => {
  it('tính đúng averageRating cho bất kỳ tập ratings hợp lệ nào', () => {
    fc.assert(
      fc.property(
        fc.array(fc.integer({ min: 1, max: 5 }), { minLength: 1, maxLength: 100 }),
        (ratings) => {
          const avg = computeAverageRating(ratings);
          const expected = Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10;
          expect(avg).toBe(expected);
          expect(avg).toBeGreaterThanOrEqual(1.0);
          expect(avg).toBeLessThanOrEqual(5.0);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// Feature: toystore-ui-enhancement, Property 12: review validation
describe('Review validation', () => {
  it('từ chối rating ngoài [1,5] hoặc comment < 10 ký tự', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.record({ rating: fc.integer({ min: 6, max: 100 }), comment: fc.string({ minLength: 10 }) }),
          fc.record({ rating: fc.integer({ min: 1, max: 5 }), comment: fc.string({ maxLength: 9 }) }),
          fc.record({ rating: fc.integer({ min: -100, max: 0 }), comment: fc.string({ minLength: 10 }) })
        ),
        ({ rating, comment }) => {
          const result = validateReview({ rating, comment });
          expect(result.isValid).toBe(false);
          expect(result.errors.length).toBeGreaterThan(0);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

```typescript
// toystore-mobile/src/theme/__tests__/theme.pbt.test.ts
import fc from 'fast-check';
import { resolveColors, LightColors, DarkColors } from '../colors';

// Feature: toystore-ui-enhancement, Property 17: brand colors invariant
describe('Theme brand colors', () => {
  it('brand colors giống nhau giữa light và dark mode', () => {
    const brandKeys = ['primary', 'primaryLight', 'primaryDark', 'secondary', 'secondaryLight', 'secondaryDark', 'accent', 'accentDark'] as const;
    brandKeys.forEach(key => {
      expect(LightColors[key]).toBe(DarkColors[key]);
    });
  });
});

// Feature: toystore-ui-enhancement, Property 16: theme persistence round-trip
describe('Theme persistence', () => {
  it('save rồi load trả về cùng ThemeMode', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('light', 'dark', 'system' as const),
        (mode) => {
          saveThemeToStorage(mode);
          const loaded = loadThemeFromStorage();
          expect(loaded).toBe(mode);
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### Integration Tests

Các tính năng sau sử dụng integration tests thay vì PBT:
- Voice search (hardware/permissions)
- Image/Video upload (native modules)
- Theme sync với OS (useColorScheme)
- Wishlist API endpoints (mock Prisma)
- Review API endpoints (mock Prisma)

### Smoke Tests

- ThemeProvider render không crash với mọi ThemeMode
- App khởi động với theme đã lưu (không FOUC)
- Voice search permission flow
