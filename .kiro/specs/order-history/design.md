# Tài liệu Thiết kế Kỹ thuật: Order History

## Tổng quan

Tính năng này thực hiện hai thay đổi lớn trên ứng dụng mobile ToyStore:

1. **Xóa WishlistModule**: Loại bỏ hoàn toàn tab "Yêu thích", các file wishlist (screen, store, api, component, test), và tất cả references trong codebase.
2. **Nâng cấp Order History**: Thay thế tab Wishlist bằng tab "Đơn hàng" nổi bật hơn, cải thiện UI/UX của `OrderListScreen` và `OrderDetailScreen` với filter tabs, progress bar, cancel/reorder actions, và polling tự động.

**Xác nhận backend**: `PATCH /api/v1/orders/:id/cancel` **đã tồn tại** trong `orders.router.ts` và `orders.controller.ts`. Không cần thêm endpoint mới.

**Stack kỹ thuật**: React Native + Expo 54, React Navigation 7, Zustand 5, TanStack Query 5, Axios, `@expo/vector-icons` (Ionicons).

---

## Kiến trúc

### Sơ đồ tổng thể

```mermaid
graph TD
    subgraph Navigation
        AppNavigator --> MainTabs
        MainTabs --> HomeTab
        MainTabs --> CartTab
        MainTabs --> OrdersTab
        MainTabs --> ProfileTab
        OrdersTab --> OrdersStack
        OrdersStack --> OrderListScreen
        OrdersStack --> OrderDetailScreen
    end

    subgraph Data Layer
        OrderListScreen --> useQuery_list["useQuery(['orders', page])"]
        OrderDetailScreen --> useQuery_detail["useQuery(['order', orderId])"]
        useQuery_list --> ordersApi.getOrders
        useQuery_detail --> ordersApi.getOrderDetail
        OrderDetailScreen --> ordersApi.cancelOrder
        OrderDetailScreen --> cartApi.addItem
    end

    subgraph Deleted
        WishlistTab["WishlistTab ❌"]
        WishlistScreen["WishlistScreen.tsx ❌"]
        wishlist_store["wishlist.store.ts ❌"]
        wishlist_api["wishlist.api.ts ❌"]
        WishlistButton["WishlistButton.tsx ❌"]
        wishlist_pbt["wishlist.store.pbt.test.ts ❌"]
    end
```

### Luồng dữ liệu

```mermaid
sequenceDiagram
    participant User
    participant OrderListScreen
    participant TanStackQuery
    participant Backend

    User->>OrderListScreen: Mở tab Đơn hàng
    OrderListScreen->>TanStackQuery: useQuery(['orders', 1])
    TanStackQuery->>Backend: GET /api/v1/orders?page=1&limit=50
    Backend-->>TanStackQuery: { items, total, page, limit }
    TanStackQuery-->>OrderListScreen: data (cached 30s)
    OrderListScreen->>User: Hiển thị danh sách + FilterTabs

    User->>OrderListScreen: Nhấn OrderCard
    OrderListScreen->>OrderDetailScreen: navigate('OrderDetail', { orderId })
    OrderDetailScreen->>TanStackQuery: useQuery(['order', orderId], refetchInterval: 30s)
    TanStackQuery->>Backend: GET /api/v1/orders/:id
    Backend-->>TanStackQuery: Order detail
    TanStackQuery-->>OrderDetailScreen: data

    User->>OrderDetailScreen: Nhấn "Hủy đơn hàng"
    OrderDetailScreen->>Backend: PATCH /api/v1/orders/:id/cancel
    Backend-->>OrderDetailScreen: Updated order
    OrderDetailScreen->>TanStackQuery: invalidateQueries(['order', id])
    OrderDetailScreen->>TanStackQuery: invalidateQueries(['orders'])
```

---

## Components và Interfaces

### 1. Cấu trúc file sau khi thay đổi

```
toystore-mobile/src/
├── api/
│   ├── orders.api.ts          ✅ Giữ nguyên (cancelOrder đã có)
│   └── wishlist.api.ts        ❌ XÓA
├── components/
│   └── WishlistButton.tsx     ❌ XÓA
├── navigation/
│   ├── AppNavigator.tsx       ✏️ Xóa useWishlistStore, syncOnAppStart
│   └── MainTabs.tsx           ✏️ Xóa WishlistTab, thêm OrdersTab với icon receipt
├── screens/
│   ├── orders/
│   │   ├── OrderListScreen.tsx   ✏️ Cải thiện (đã có sẵn, refine)
│   │   └── OrderDetailScreen.tsx ✏️ Cải thiện (đã có sẵn, refine)
│   ├── products/
│   │   └── ProductDetailScreen.tsx ✏️ Xóa WishlistButton import và usage
│   └── wishlist/
│       └── WishlistScreen.tsx  ❌ XÓA (cả thư mục)
├── store/
│   ├── wishlist.store.ts       ❌ XÓA
│   └── __tests__/
│       └── wishlist.store.pbt.test.ts ❌ XÓA
```

### 2. Props Interfaces

#### `OrderCard` (component nội bộ trong OrderListScreen)

```typescript
interface OrderCardProps {
  order: Order;
  onPress: (orderId: number) => void;
}
```

#### `FilterTab` (component nội bộ trong OrderListScreen)

```typescript
interface FilterTabProps {
  tabs: Array<{ key: string; label: string }>;
  activeKey: string;
  counts: Record<string, number>;
  onSelect: (key: string) => void;
}
```

#### `OrderProgress` (component nội bộ trong OrderDetailScreen)

```typescript
interface OrderProgressProps {
  status: OrderStatus;
}
```

#### `StatusConfig` (type dùng chung)

```typescript
interface StatusConfig {
  label: string;
  color: string;   // màu chữ
  bg: string;      // màu nền badge
  icon: keyof typeof Ionicons.glyphMap;
  step: number;    // -1 = cancelled, 0 = pending, 1-4 = progress steps
}
```

### 3. TanStack Query Keys

| Query Key | Mô tả | staleTime | refetchInterval |
|-----------|-------|-----------|-----------------|
| `['orders', page]` | Danh sách đơn hàng | 30s | — |
| `['order', orderId]` | Chi tiết đơn hàng | 0 | 30s (khi screen active) |

**Cache invalidation sau cancel**:
```typescript
queryClient.invalidateQueries({ queryKey: ['order', orderId] });
queryClient.invalidateQueries({ queryKey: ['orders'] });
```

---

## Data Models

### Order (từ `orders.api.ts` — giữ nguyên)

```typescript
export interface Order {
  id: number;
  userId: number;
  totalAmount: number;
  status: OrderStatus;
  shippingAddress: string;
  createdAt: string;
  updatedAt: string;
  items?: OrderItem[];
}

export type OrderStatus =
  | 'pending'
  | 'paid'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  quantity: number;
  unitPrice: number;
  product?: Product;
}
```

### STATUS_CONFIG (bảng màu nhất quán — dùng chung cho cả hai màn hình)

```typescript
const STATUS_CONFIG: Record<string, StatusConfig> = {
  pending:    { label: 'Chờ xử lý',    color: '#92400E', bg: '#FEF3C7', icon: 'time-outline',             step: 0 },
  paid:       { label: 'Đã thanh toán', color: '#1E40AF', bg: '#DBEAFE', icon: 'card-outline',             step: 1 },
  processing: { label: 'Đang xử lý',   color: '#1E40AF', bg: '#DBEAFE', icon: 'reload-circle-outline',    step: 2 },
  shipped:    { label: 'Đang giao',    color: '#065F46', bg: '#D1FAE5', icon: 'bicycle-outline',           step: 3 },
  delivered:  { label: 'Đã giao',      color: '#065F46', bg: '#D1FAE5', icon: 'checkmark-circle-outline', step: 4 },
  cancelled:  { label: 'Đã hủy',       color: '#991B1B', bg: '#FEE2E2', icon: 'close-circle-outline',     step: -1 },
};

// Fallback cho status không xác định
const DEFAULT_STATUS_CONFIG: StatusConfig = {
  label: status, color: '#6B7280', bg: '#F3F4F6',
  icon: 'document-outline', step: 0,
};
```

### FILTER_TABS (danh sách filter)

```typescript
const FILTER_TABS = [
  { key: 'all',        label: 'Tất cả' },
  { key: 'pending',    label: 'Chờ xử lý' },
  { key: 'paid',       label: 'Đã thanh toán' },
  { key: 'processing', label: 'Đang xử lý' },
  { key: 'shipped',    label: 'Đang giao' },
  { key: 'delivered',  label: 'Đã giao' },
  { key: 'cancelled',  label: 'Đã hủy' },
];
```

### PROGRESS_STEPS (các bước tiến trình)

```typescript
const PROGRESS_STEPS = [
  { key: 'paid',       label: 'Đã thanh toán', icon: 'card-outline' },
  { key: 'processing', label: 'Đang xử lý',    icon: 'cube-outline' },
  { key: 'shipped',    label: 'Đang giao',      icon: 'bicycle-outline' },
  { key: 'delivered',  label: 'Đã giao',        icon: 'home-outline' },
];
```

---

## Thay đổi chi tiết theo từng file

### A. Xóa WishlistModule

**Files cần xóa**:
1. `toystore-mobile/src/screens/wishlist/WishlistScreen.tsx`
2. `toystore-mobile/src/store/wishlist.store.ts`
3. `toystore-mobile/src/api/wishlist.api.ts`
4. `toystore-mobile/src/components/WishlistButton.tsx`
5. `toystore-mobile/src/store/__tests__/wishlist.store.pbt.test.ts`

**References cần cập nhật**:

| File | Thay đổi |
|------|----------|
| `AppNavigator.tsx` | Xóa `import { useWishlistStore }`, xóa `const { syncOnAppStart } = useWishlistStore()`, xóa `useEffect` gọi `syncOnAppStart` |
| `MainTabs.tsx` | Xóa `import { WishlistScreen }`, xóa `WishlistTab` screen, đổi icon `OrdersTab` thành `receipt`/`receipt-outline` |
| `ProductDetailScreen.tsx` | Xóa `import { WishlistButton }`, xóa `<WishlistButton ... />` trong JSX |

### B. Cập nhật MainTabs.tsx

**Thứ tự 4 tab mới**:
1. `HomeTab` — icon: `home` / `home-outline` — label: "Trang chủ"
2. `CartTab` — icon: `cart` / `cart-outline` — label: "Giỏ hàng" (giữ badge)
3. `OrdersTab` — icon: `receipt` / `receipt-outline` — label: "Đơn hàng" *(thay Wishlist)*
4. `ProfileTab` — icon: `person` / `person-outline` — label: "Hồ sơ"

**Lý do chọn icon `receipt`**: Phù hợp hơn với ngữ nghĩa "đơn hàng/hóa đơn" so với `list` hiện tại.

### C. OrderListScreen — Cải thiện

**Các thay đổi**:
- Sử dụng `useTheme()` để hỗ trợ dark mode (thay hardcoded colors)
- Hiển thị error state khi API lỗi (hiện tại chưa có)
- Hiển thị login prompt khi chưa đăng nhập (hiện tại chưa có)
- FilterTab đã có sẵn — giữ nguyên logic, cải thiện styling với theme colors
- OrderCard đã có sẵn — giữ nguyên, thêm `useTheme` support

**Logic filter (client-side)**:
```typescript
const filteredOrders = activeFilter === 'all'
  ? allOrders
  : allOrders.filter((o) => o.status === activeFilter);

const badgeCounts = FILTER_TABS.reduce((acc, tab) => {
  acc[tab.key] = tab.key === 'all'
    ? allOrders.length
    : allOrders.filter((o) => o.status === tab.key).length;
  return acc;
}, {} as Record<string, number>);
```

### D. OrderDetailScreen — Cải thiện

**Các thay đổi**:
- `OrderProgress` component đã có sẵn — giữ nguyên
- Cancel button đã có sẵn — giữ nguyên
- Reorder button đã có sẵn — giữ nguyên
- Polling `refetchInterval: 30_000` đã có sẵn — giữ nguyên
- Sử dụng `useTheme()` để hỗ trợ dark mode

**Điều kiện hiển thị action buttons**:
```typescript
const canCancel  = order.status === 'pending' || order.status === 'paid';
const canReorder = order.status === 'cancelled' || order.status === 'delivered';
```

**Reorder logic** (sequential, với partial failure handling):
```typescript
let successCount = 0, failCount = 0;
for (const item of items) {
  try {
    await cartApi.addItem(item.productId, item.quantity);
    incrementItemCount(item.quantity);
    successCount++;
  } catch {
    failCount++;
  }
}
// Báo cáo kết quả với cả hai counts
```

---

## Correctness Properties

*A property là một đặc tính hoặc hành vi phải đúng trong mọi lần thực thi hợp lệ của hệ thống — về cơ bản là một phát biểu hình thức về những gì hệ thống phải làm. Properties là cầu nối giữa đặc tả dạng ngôn ngữ tự nhiên và đảm bảo tính đúng đắn có thể kiểm chứng tự động.*

### Property 1: Thứ tự hiển thị đơn hàng — mới nhất trước

*Với bất kỳ* danh sách đơn hàng nào có `createdAt` khác nhau, khi hiển thị trên `OrderListScreen`, thứ tự các `OrderCard` phải là mới nhất trước (giảm dần theo `createdAt`).

**Validates: Requirements 3.3**

### Property 2: OrderCard hiển thị đầy đủ thông tin bắt buộc

*Với bất kỳ* đối tượng `Order` hợp lệ nào (id, createdAt, status, items, totalAmount), khi render `OrderCard`, output phải chứa: mã đơn hàng (`#id`), ngày đặt (định dạng `dd/MM/yyyy`), nhãn trạng thái, số lượng sản phẩm, và tổng tiền đã format.

**Validates: Requirements 3.4**

### Property 3: Filter theo status trả về đúng kết quả

*Với bất kỳ* danh sách đơn hàng nào có mixed statuses và bất kỳ filter status nào (không phải 'all'), tất cả `OrderCard` được hiển thị sau khi filter phải có `status` bằng đúng filter đã chọn — không có đơn hàng nào với status khác lọt qua.

**Validates: Requirements 4.2**

### Property 4: Badge count của FilterTab khớp với số đơn hàng thực tế

*Với bất kỳ* danh sách đơn hàng nào, badge count hiển thị trên mỗi `FilterTab` phải bằng đúng số lượng đơn hàng có `status` tương ứng trong danh sách (tab "Tất cả" = tổng số đơn).

**Validates: Requirements 4.4**

### Property 5: OrderDetailScreen hiển thị đầy đủ thông tin bắt buộc

*Với bất kỳ* đối tượng `Order` hợp lệ nào (bao gồm items, shippingAddress, totalAmount), khi render `OrderDetailScreen`, output phải chứa: mã đơn hàng, ngày đặt, nhãn trạng thái, tên từng sản phẩm, địa chỉ giao hàng, tạm tính, và tổng cộng.

**Validates: Requirements 5.3**

### Property 6: Progress bar highlight đúng bước theo status

*Với bất kỳ* `OrderStatus` không phải `cancelled` nào, `OrderProgress` component phải highlight đúng bước tương ứng: `paid` → step 1, `processing` → step 2, `shipped` → step 3, `delivered` → step 4. Các bước trước bước hiện tại phải ở trạng thái "done", các bước sau phải ở trạng thái "idle".

**Validates: Requirements 5.4**

### Property 7: Visibility của action buttons dựa trên status

*Với bất kỳ* `OrderStatus` nào, nút "Hủy đơn hàng" phải visible khi và chỉ khi status là `pending` hoặc `paid`; nút "Đặt lại đơn hàng" phải visible khi và chỉ khi status là `delivered` hoặc `cancelled`. Không có status nào được hiển thị cả hai nút cùng lúc.

**Validates: Requirements 6.1, 7.1**

### Property 8: Reorder thêm đúng tất cả sản phẩm vào giỏ

*Với bất kỳ* đơn hàng nào có danh sách items, khi người dùng xác nhận reorder và tất cả API calls thành công, `cartApi.addItem` phải được gọi đúng một lần cho mỗi item với đúng `productId` và `quantity` tương ứng.

**Validates: Requirements 7.3**

### Property 9: Báo cáo partial failure counts chính xác

*Với bất kỳ* danh sách items nào trong đó một số thành công và một số thất bại khi thêm vào giỏ, số `successCount` và `failCount` được báo cáo trong Alert phải bằng đúng số lần `cartApi.addItem` thành công và thất bại tương ứng.

**Validates: Requirements 7.5**

### Property 10: STATUS_CONFIG đầy đủ và nhất quán cho mọi status hợp lệ

*Với bất kỳ* `OrderStatus` hợp lệ nào (`pending`, `paid`, `processing`, `shipped`, `delivered`, `cancelled`), `STATUS_CONFIG[status]` phải trả về đúng `color`, `bg`, và `icon` theo bảng màu đã định nghĩa trong requirements. Với bất kỳ status không xác định nào, phải trả về fallback config với màu xám và icon `document-outline`.

**Validates: Requirements 8.1, 8.2, 8.3**

---

## Xử lý lỗi

### OrderListScreen

| Tình huống | Xử lý |
|-----------|-------|
| Chưa đăng nhập | Hiển thị prompt đăng nhập với nút điều hướng đến AuthStack |
| API lỗi | Hiển thị `ErrorState` component với nút "Thử lại" gọi `refetch()` |
| Danh sách rỗng | Hiển thị `EmptyState` với icon `bag-outline`, text "Chưa có đơn hàng", nút "Mua sắm ngay" |
| Filter không có kết quả | Hiển thị inline empty message "Không có đơn hàng nào" |
| Đang tải | `ActivityIndicator` ở giữa màn hình |

### OrderDetailScreen

| Tình huống | Xử lý |
|-----------|-------|
| API lỗi khi tải | Hiển thị error view với nút "Thử lại" |
| Cancel thất bại | `Alert.alert('Lỗi', err.response?.data?.message \|\| 'Không thể hủy đơn hàng')` |
| Reorder toàn bộ thất bại | Alert thông báo "Sản phẩm có thể đã hết hàng" |
| Reorder partial failure | Alert với `${successCount} thành công, ${failCount} thất bại` |
| Đang cancel | Button disabled + `ActivityIndicator` |
| Đang reorder | Button disabled + `ActivityIndicator` |

### Chiến lược chung

- **Optimistic updates**: Không dùng cho cancel/reorder (cần xác nhận từ server)
- **Cache invalidation**: Sau cancel, invalidate cả `['orders']` và `['order', id]` để đảm bảo consistency
- **Polling**: `refetchIntervalInBackground: false` — chỉ poll khi màn hình đang active, tránh lãng phí battery

---

## Testing Strategy

### Dual Testing Approach

Tính năng này sử dụng kết hợp unit tests và property-based tests:

- **Unit tests**: Kiểm tra các trường hợp cụ thể, edge cases, và UI states
- **Property-based tests**: Kiểm tra các invariants phổ quát với dữ liệu ngẫu nhiên

### Thư viện PBT

Sử dụng **[fast-check](https://github.com/dubzzz/fast-check)** — thư viện PBT phổ biến nhất cho TypeScript/JavaScript.

```bash
npm install --save-dev fast-check
```

### Unit Tests (Jest + React Native Testing Library)

**Các test cases ưu tiên**:

1. `MainTabs` — render 4 tabs đúng thứ tự, không có WishlistTab
2. `OrderListScreen` — loading state, empty state, error state, login prompt
3. `OrderListScreen` — filter "Tất cả" active mặc định
4. `OrderListScreen` — filter empty state message
5. `OrderDetailScreen` — cancelled order hiển thị banner thay progress bar
6. `OrderDetailScreen` — cancel button triggers Alert
7. `OrderDetailScreen` — reorder button triggers Alert với item count
8. `OrderDetailScreen` — cache invalidation sau cancel thành công

### Property-Based Tests (fast-check, tối thiểu 100 iterations mỗi property)

Mỗi property test phải có comment tag theo format:
`// Feature: order-history, Property {N}: {property_text}`

**Property 1** — Thứ tự hiển thị:
```typescript
// Feature: order-history, Property 1: order list sorted newest first
fc.assert(fc.property(
  fc.array(fc.record({ id: fc.integer(), createdAt: fc.date(), status: fc.constantFrom(...statuses), ... }), { minLength: 2 }),
  (orders) => {
    const sorted = sortByNewest(orders);
    for (let i = 0; i < sorted.length - 1; i++) {
      expect(new Date(sorted[i].createdAt) >= new Date(sorted[i+1].createdAt)).toBe(true);
    }
  }
), { numRuns: 100 });
```

**Property 2** — OrderCard fields:
```typescript
// Feature: order-history, Property 2: OrderCard displays all required fields
fc.assert(fc.property(
  fc.record({ id: fc.integer({ min: 1 }), createdAt: fc.date().map(d => d.toISOString()), status: fc.constantFrom(...statuses), totalAmount: fc.float({ min: 0 }), items: fc.array(...) }),
  (order) => {
    const { getByText } = render(<OrderCard order={order} onPress={jest.fn()} />);
    expect(getByText(`#${order.id}`)).toBeTruthy();
    // ... kiểm tra các fields khác
  }
), { numRuns: 100 });
```

**Property 3** — Filter correctness:
```typescript
// Feature: order-history, Property 3: filter returns only matching status orders
fc.assert(fc.property(
  fc.array(fc.record({ status: fc.constantFrom(...statuses), ... })),
  fc.constantFrom('pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled'),
  (orders, filterStatus) => {
    const filtered = filterOrders(orders, filterStatus);
    filtered.forEach(o => expect(o.status).toBe(filterStatus));
  }
), { numRuns: 100 });
```

**Property 4** — Badge counts:
```typescript
// Feature: order-history, Property 4: filter badge counts match actual order counts
fc.assert(fc.property(
  fc.array(fc.record({ status: fc.constantFrom(...statuses) })),
  (orders) => {
    const counts = computeBadgeCounts(orders);
    statuses.forEach(status => {
      expect(counts[status]).toBe(orders.filter(o => o.status === status).length);
    });
    expect(counts['all']).toBe(orders.length);
  }
), { numRuns: 100 });
```

**Property 7** — Action button visibility:
```typescript
// Feature: order-history, Property 7: action button visibility based on status
fc.assert(fc.property(
  fc.constantFrom('pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled'),
  (status) => {
    const canCancel  = status === 'pending' || status === 'paid';
    const canReorder = status === 'delivered' || status === 'cancelled';
    expect(canCancel && canReorder).toBe(false); // không bao giờ cả hai cùng lúc
    // render và kiểm tra button visibility
  }
), { numRuns: 100 });
```

**Property 10** — STATUS_CONFIG completeness:
```typescript
// Feature: order-history, Property 10: STATUS_CONFIG complete for all valid statuses
fc.assert(fc.property(
  fc.constantFrom('pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled'),
  (status) => {
    const cfg = STATUS_CONFIG[status];
    expect(cfg).toBeDefined();
    expect(cfg.color).toMatch(/^#[0-9A-F]{6}$/i);
    expect(cfg.bg).toMatch(/^#[0-9A-F]{6}$/i);
    expect(cfg.icon).toBeTruthy();
  }
), { numRuns: 100 });
```

### Integration Tests

- Kiểm tra `ordersApi.cancelOrder` gọi đúng endpoint `PATCH /api/v1/orders/:id/cancel`
- Kiểm tra `ordersApi.getOrders` và `getOrderDetail` với mock Axios

### Smoke Tests

- Kiểm tra `refetchInterval: 30_000` được set trong `useQuery` config của `OrderDetailScreen`
- Kiểm tra không còn import nào đến wishlist files sau khi xóa (TypeScript build check)
