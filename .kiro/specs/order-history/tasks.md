# Kế hoạch Triển khai: Order History

## Tổng quan

Triển khai tính năng Order History theo hai giai đoạn chính:
1. **Xóa WishlistModule** — loại bỏ hoàn toàn tab Yêu thích, các file wishlist và tất cả references.
2. **Nâng cấp Order History** — cải thiện `OrderListScreen` và `OrderDetailScreen` với theme support, error/login states, và đảm bảo tính nhất quán với design spec.

Stack: React Native + Expo 54, React Navigation 7, Zustand 5, TanStack Query 5, TypeScript.

## Tasks

- [x] 1. Xóa WishlistModule khỏi codebase
  - [x] 1.1 Xóa các file wishlist
    - Xóa `toystore-mobile/src/screens/wishlist/WishlistScreen.tsx`
    - Xóa `toystore-mobile/src/store/wishlist.store.ts`
    - Xóa `toystore-mobile/src/api/wishlist.api.ts`
    - Xóa `toystore-mobile/src/components/WishlistButton.tsx`
    - Xóa `toystore-mobile/src/store/__tests__/wishlist.store.pbt.test.ts` (nếu tồn tại)
    - _Requirements: 1.2_

  - [x] 1.2 Cập nhật `AppNavigator.tsx` — xóa wishlist references
    - Xóa `import { useWishlistStore }` từ `AppNavigator.tsx`
    - Xóa `const { syncOnAppStart } = useWishlistStore()`
    - Xóa `useEffect` gọi `syncOnAppStart(!!token)`
    - _Requirements: 1.1_

  - [x] 1.3 Cập nhật `MainTabs.tsx` — xóa WishlistTab, thêm OrdersTab với icon receipt
    - Xóa `import { WishlistScreen }` khỏi `MainTabs.tsx`
    - Xóa `Tab.Screen` với `name="WishlistTab"` và `component={WishlistScreen}`
    - Đổi icon của `OrdersTab` từ `list`/`list-outline` thành `receipt`/`receipt-outline`
    - Đảm bảo thứ tự 4 tab: Trang chủ → Giỏ hàng → Đơn hàng → Hồ sơ
    - Xóa case `WishlistTab` trong `tabBarIcon` switch
    - _Requirements: 1.3, 1.4, 2.1, 2.3_

  - [x] 1.4 Cập nhật `ProductDetailScreen.tsx` — xóa WishlistButton
    - Xóa `import { WishlistButton }` khỏi `ProductDetailScreen.tsx`
    - Xóa `<WishlistButton productId={productId} ... />` khỏi JSX
    - Xóa style `wishlistBtn` nếu không còn dùng ở nơi khác
    - _Requirements: 1.5_

- [x] 2. Checkpoint — Kiểm tra TypeScript build sau khi xóa Wishlist
  - Chạy `npx tsc --noEmit` trong `toystore-mobile/` để đảm bảo không còn broken imports
  - Đảm bảo tất cả tests pass, hỏi người dùng nếu có vấn đề phát sinh.

- [x] 3. Cải thiện `OrderListScreen` — thêm error state và login prompt
  - [x] 3.1 Thêm error state khi API lỗi
    - Lấy `isError` và `error` từ `useQuery`
    - Hiển thị `ErrorState` view với icon `alert-circle-outline`, text "Không thể tải đơn hàng", nút "Thử lại" gọi `refetch()`
    - Đặt error check trước empty check trong render logic
    - _Requirements: 3.8_

  - [x] 3.2 Thêm login prompt khi chưa đăng nhập
    - Import `useAuthStore` từ `../../store/auth.store`
    - Lấy `token` từ `useAuthStore()`
    - Khi `!token`, hiển thị view với icon `person-outline`, text "Chưa đăng nhập", nút điều hướng đến AuthStack
    - Đặt login check trước loading check
    - _Requirements: 3.7_

  - [ ]* 3.3 Viết property test cho filter logic — Property 3 và Property 4
    - Tạo file `toystore-mobile/src/screens/orders/__tests__/orderList.pbt.test.ts`
    - Cài `fast-check` nếu chưa có: `npm install --save-dev fast-check` trong `toystore-mobile/`
    - **Property 3: Filter theo status trả về đúng kết quả**
      - `// Feature: order-history, Property 3: filter returns only matching status orders`
      - Dùng `fc.array` với `fc.record({ status: fc.constantFrom(...statuses) })`
      - Assert: mọi order trong filtered list đều có `status === filterStatus`
      - **Validates: Requirements 4.2**
    - **Property 4: Badge count của FilterTab khớp với số đơn hàng thực tế**
      - `// Feature: order-history, Property 4: filter badge counts match actual order counts`
      - Assert: `counts[status] === orders.filter(o => o.status === status).length` với mọi status
      - Assert: `counts['all'] === orders.length`
      - **Validates: Requirements 4.4**
    - Mỗi property chạy tối thiểu 100 iterations (`numRuns: 100`)

- [x] 4. Cải thiện `OrderDetailScreen` — đảm bảo đầy đủ theo design spec
  - [x] 4.1 Xác nhận `useTheme` đã được import và dùng đúng
    - Kiểm tra `OrderDetailScreen.tsx` đã import `useTheme` từ `../../theme/ThemeProvider`
    - Nếu chưa, thêm import và thay thế hardcoded colors bằng `colors.*` ở các vị trí phù hợp
    - _Requirements: 5.3_

  - [x] 4.2 Xác nhận polling `refetchInterval: 30_000` và `refetchIntervalInBackground: false`
    - Kiểm tra `useQuery` trong `OrderDetailScreen` đã có `refetchInterval: 30_000`
    - Kiểm tra `refetchIntervalInBackground: false` đã được set
    - _Requirements: 5.6_

  - [ ]* 4.3 Viết property test cho OrderProgress — Property 6
    - Thêm vào file `orderList.pbt.test.ts` hoặc tạo `orderDetail.pbt.test.ts`
    - **Property 6: Progress bar highlight đúng bước theo status**
      - `// Feature: order-history, Property 6: progress bar highlights correct step by status`
      - Test với mọi status không phải `cancelled`: `paid`→step 1, `processing`→step 2, `shipped`→step 3, `delivered`→step 4
      - Assert: các bước trước current step ở trạng thái "done", các bước sau ở "idle"
      - **Validates: Requirements 5.4**

  - [ ]* 4.4 Viết property test cho action button visibility — Property 7
    - **Property 7: Visibility của action buttons dựa trên status**
      - `// Feature: order-history, Property 7: action button visibility based on status`
      - Dùng `fc.constantFrom(...allStatuses)`
      - Assert: `canCancel === (status === 'pending' || status === 'paid')`
      - Assert: `canReorder === (status === 'delivered' || status === 'cancelled')`
      - Assert: `!(canCancel && canReorder)` — không bao giờ cả hai cùng true
      - **Validates: Requirements 6.1, 7.1**

- [x] 5. Viết property tests cho STATUS_CONFIG và OrderCard
  - [ ]* 5.1 Viết property test cho STATUS_CONFIG — Property 10
    - Tạo hoặc thêm vào file test đã có
    - **Property 10: STATUS_CONFIG đầy đủ và nhất quán cho mọi status hợp lệ**
      - `// Feature: order-history, Property 10: STATUS_CONFIG complete for all valid statuses`
      - Dùng `fc.constantFrom('pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled')`
      - Assert: `STATUS_CONFIG[status]` defined, `color` match hex regex `/^#[0-9A-F]{6}$/i`, `bg` match hex regex, `icon` truthy
      - Test fallback: status không xác định → màu xám `#6B7280`, icon `document-outline`
      - **Validates: Requirements 8.1, 8.2, 8.3**

  - [ ]* 5.2 Viết property test cho thứ tự hiển thị đơn hàng — Property 1
    - **Property 1: Thứ tự hiển thị đơn hàng — mới nhất trước**
      - `// Feature: order-history, Property 1: order list sorted newest first`
      - Tạo hàm `sortByNewest(orders)` thuần túy để test
      - Dùng `fc.array(fc.record({ id: fc.integer(), createdAt: fc.date().map(d => d.toISOString()), ... }), { minLength: 2 })`
      - Assert: với mọi `i`, `new Date(sorted[i].createdAt) >= new Date(sorted[i+1].createdAt)`
      - **Validates: Requirements 3.3**

- [x] 6. Checkpoint — Đảm bảo tất cả tests pass
  - Chạy `npx jest --testPathPattern="order" --passWithNoTests` trong `toystore-backend/` để kiểm tra không có regression
  - Đảm bảo tất cả tests pass, hỏi người dùng nếu có vấn đề phát sinh.

## Ghi chú

- Tasks đánh dấu `*` là optional — có thể bỏ qua để triển khai MVP nhanh hơn
- Mỗi task tham chiếu requirements cụ thể để đảm bảo traceability
- Backend endpoint `PATCH /api/v1/orders/:id/cancel` đã tồn tại — không cần thêm
- `fast-check` cần được cài trong `toystore-mobile/` (không phải `toystore-backend/`)
- Property tests kiểm tra pure logic (filter, sort, status config) — không cần mock React Native
