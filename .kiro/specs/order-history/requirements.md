# Tài liệu Yêu cầu

## Giới thiệu

Tính năng này bao gồm hai phần chính:

1. **Xóa Wishlist**: Loại bỏ hoàn toàn tính năng Yêu thích (Wishlist) khỏi ứng dụng mobile ToyStore, bao gồm tab điều hướng, màn hình, store Zustand, API client và component WishlistButton.

2. **Nâng cấp Lịch sử Đơn hàng**: Thay thế tab "Yêu thích" bằng tab "Đơn hàng" nổi bật hơn trên bottom navigation, đồng thời cải thiện UI/UX của màn hình danh sách đơn hàng (`OrderListScreen`) và màn hình chi tiết đơn hàng (`OrderDetailScreen`) để người dùng dễ dàng theo dõi tất cả đơn hàng đã đặt.

Ứng dụng sử dụng React Native + Expo 54, React Navigation (bottom tabs + native stack), Zustand và TanStack Query. Backend đã cung cấp sẵn các API `GET /api/v1/orders` và `GET /api/v1/orders/:id`.

## Bảng thuật ngữ

- **App**: Ứng dụng mobile ToyStore (React Native + Expo).
- **Bottom_Navigation**: Thanh điều hướng dưới cùng với các tab chính của App.
- **OrderListScreen**: Màn hình hiển thị danh sách tất cả đơn hàng của người dùng.
- **OrderDetailScreen**: Màn hình hiển thị chi tiết một đơn hàng cụ thể.
- **OrdersTab**: Tab "Đơn hàng" trên Bottom_Navigation, thay thế tab "Yêu thích".
- **OrdersStack**: Stack navigator chứa OrderListScreen và OrderDetailScreen.
- **Order**: Đơn hàng của người dùng, bao gồm id, trạng thái, danh sách sản phẩm, địa chỉ giao hàng và tổng tiền.
- **OrderStatus**: Trạng thái của Order, gồm: `pending`, `paid`, `processing`, `shipped`, `delivered`, `cancelled`.
- **WishlistModule**: Tập hợp các file liên quan đến tính năng Wishlist cần xóa, gồm: `WishlistScreen.tsx`, `wishlist.store.ts`, `wishlist.api.ts`, `WishlistButton.tsx`, `wishlist.store.pbt.test.ts`.
- **Orders_API**: Backend API tại `GET /api/v1/orders` (danh sách) và `GET /api/v1/orders/:id` (chi tiết).
- **TanStack_Query**: Thư viện quản lý server state, dùng để fetch và cache dữ liệu đơn hàng.
- **FilterTab**: Thanh lọc đơn hàng theo trạng thái trên OrderListScreen.
- **OrderCard**: Component hiển thị thông tin tóm tắt một đơn hàng trong danh sách.

---

## Yêu cầu

### Yêu cầu 1: Xóa hoàn toàn WishlistModule khỏi App

**User Story:** Là một developer, tôi muốn xóa toàn bộ code liên quan đến Wishlist, để codebase gọn gàng và không còn dead code hay dependency thừa.

#### Tiêu chí chấp nhận

1. THE App SHALL không còn import hoặc tham chiếu đến `WishlistScreen`, `useWishlistStore`, `wishlistApi`, hay `WishlistButton` ở bất kỳ file nào sau khi xóa.
2. THE App SHALL xóa các file sau khỏi codebase: `src/screens/wishlist/WishlistScreen.tsx`, `src/store/wishlist.store.ts`, `src/api/wishlist.api.ts`, `src/components/WishlistButton.tsx`, `src/store/__tests__/wishlist.store.pbt.test.ts`.
3. WHEN Bottom_Navigation được render, THE App SHALL không hiển thị tab "Yêu thích" (WishlistTab).
4. THE Bottom_Navigation SHALL chỉ còn 4 tab sau khi xóa: Trang chủ, Giỏ hàng, Đơn hàng, Hồ sơ.
5. IF người dùng đang ở màn hình có `WishlistButton`, THEN THE App SHALL không hiển thị nút yêu thích trên bất kỳ màn hình nào (bao gồm `ProductDetailScreen`).

---

### Yêu cầu 2: Thêm tab Đơn hàng nổi bật vào Bottom Navigation

**User Story:** Là một người dùng, tôi muốn có tab "Đơn hàng" dễ thấy trên thanh điều hướng chính, để tôi có thể truy cập lịch sử đơn hàng nhanh chóng từ bất kỳ màn hình nào.

#### Tiêu chí chấp nhận

1. THE Bottom_Navigation SHALL hiển thị tab "Đơn hàng" với icon `receipt-outline` (khi không active) và `receipt` (khi active).
2. WHEN người dùng nhấn vào tab "Đơn hàng", THE App SHALL điều hướng đến OrderListScreen.
3. THE Bottom_Navigation SHALL hiển thị 4 tab theo thứ tự: Trang chủ, Giỏ hàng, Đơn hàng, Hồ sơ.
4. WHILE người dùng đang ở OrdersTab, THE Bottom_Navigation SHALL hiển thị tab "Đơn hàng" ở trạng thái active với màu primary.
5. THE OrdersStack SHALL chứa OrderListScreen (màn hình gốc) và OrderDetailScreen (màn hình con) trong cùng một stack navigator.

---

### Yêu cầu 3: Hiển thị danh sách đơn hàng rõ ràng trên OrderListScreen

**User Story:** Là một người dùng đã đặt nhiều đơn hàng, tôi muốn xem danh sách tất cả đơn hàng của mình một cách rõ ràng, để tôi biết trạng thái từng đơn và dễ dàng tìm đơn cần xem.

#### Tiêu chí chấp nhận

1. WHEN người dùng mở OrderListScreen và đã đăng nhập, THE OrderListScreen SHALL gọi `GET /api/v1/orders` thông qua TanStack_Query để lấy danh sách đơn hàng.
2. WHEN dữ liệu đang được tải, THE OrderListScreen SHALL hiển thị ActivityIndicator ở giữa màn hình.
3. WHEN dữ liệu tải thành công và có đơn hàng, THE OrderListScreen SHALL hiển thị danh sách OrderCard theo thứ tự mới nhất trước.
4. THE OrderCard SHALL hiển thị các thông tin: mã đơn hàng (`#id`), ngày đặt (định dạng `dd/MM/yyyy`), trạng thái (badge màu tương ứng với OrderStatus), tên sản phẩm (tóm tắt), số lượng sản phẩm và tổng tiền.
5. WHEN người dùng kéo xuống (pull-to-refresh) trên danh sách, THE OrderListScreen SHALL gọi lại API để làm mới dữ liệu.
6. WHEN không có đơn hàng nào, THE OrderListScreen SHALL hiển thị màn hình trống với icon, thông báo "Chưa có đơn hàng" và nút "Mua sắm ngay" điều hướng về HomeTab.
7. WHEN người dùng chưa đăng nhập, THE OrderListScreen SHALL hiển thị thông báo yêu cầu đăng nhập và nút điều hướng đến màn hình đăng nhập.
8. IF Orders_API trả về lỗi, THEN THE OrderListScreen SHALL hiển thị thông báo lỗi và nút "Thử lại".

---

### Yêu cầu 4: Lọc đơn hàng theo trạng thái

**User Story:** Là một người dùng có nhiều đơn hàng, tôi muốn lọc đơn hàng theo trạng thái, để tôi nhanh chóng tìm thấy các đơn đang giao hoặc cần xử lý.

#### Tiêu chí chấp nhận

1. THE OrderListScreen SHALL hiển thị FilterTab với các tùy chọn: Tất cả, Chờ xử lý, Đã thanh toán, Đang xử lý, Đang giao, Đã giao, Đã hủy.
2. WHEN người dùng chọn một FilterTab, THE OrderListScreen SHALL chỉ hiển thị các OrderCard có OrderStatus tương ứng.
3. THE FilterTab "Tất cả" SHALL được chọn mặc định khi mở OrderListScreen.
4. WHEN một FilterTab được chọn, THE FilterTab SHALL hiển thị số lượng đơn hàng tương ứng dưới dạng badge.
5. WHEN FilterTab được chọn nhưng không có đơn hàng nào khớp, THE OrderListScreen SHALL hiển thị thông báo "Không có đơn hàng nào" cho bộ lọc đó.
6. THE FilterTab SHALL có thể cuộn ngang (horizontal scroll) để hiển thị tất cả tùy chọn mà không bị cắt.

---

### Yêu cầu 5: Xem chi tiết đơn hàng trên OrderDetailScreen

**User Story:** Là một người dùng, tôi muốn xem đầy đủ thông tin chi tiết của một đơn hàng, để tôi biết chính xác những gì đã đặt, địa chỉ giao hàng và tổng chi phí.

#### Tiêu chí chấp nhận

1. WHEN người dùng nhấn vào một OrderCard, THE App SHALL điều hướng đến OrderDetailScreen với `orderId` tương ứng.
2. WHEN OrderDetailScreen được mở, THE OrderDetailScreen SHALL gọi `GET /api/v1/orders/:id` để lấy chi tiết đơn hàng.
3. THE OrderDetailScreen SHALL hiển thị: mã đơn hàng, ngày đặt, trạng thái hiện tại, danh sách sản phẩm (ảnh, tên, số lượng, đơn giá, thành tiền), địa chỉ giao hàng, tóm tắt thanh toán (tạm tính, phí vận chuyển, tổng cộng).
4. THE OrderDetailScreen SHALL hiển thị thanh tiến trình (progress bar) theo các bước: Đã thanh toán → Đang xử lý → Đang giao → Đã giao, với bước hiện tại được highlight.
5. WHEN OrderStatus là `cancelled`, THE OrderDetailScreen SHALL hiển thị banner "Đơn hàng đã bị hủy" thay cho thanh tiến trình.
6. THE OrderDetailScreen SHALL tự động làm mới trạng thái đơn hàng mỗi 30 giây (polling) khi màn hình đang hiển thị.
7. IF Orders_API trả về lỗi khi tải chi tiết, THEN THE OrderDetailScreen SHALL hiển thị thông báo lỗi và nút "Thử lại".

---

### Yêu cầu 6: Hủy đơn hàng từ OrderDetailScreen

**User Story:** Là một người dùng, tôi muốn có thể hủy đơn hàng khi đơn còn ở trạng thái cho phép, để tôi không bị tính tiền cho đơn hàng không mong muốn.

#### Tiêu chí chấp nhận

1. WHEN OrderStatus là `pending` hoặc `paid`, THE OrderDetailScreen SHALL hiển thị nút "Hủy đơn hàng".
2. WHEN người dùng nhấn nút "Hủy đơn hàng", THE OrderDetailScreen SHALL hiển thị hộp thoại xác nhận trước khi thực hiện.
3. WHEN người dùng xác nhận hủy, THE OrderDetailScreen SHALL gọi `PATCH /api/v1/orders/:id/cancel` và cập nhật trạng thái hiển thị.
4. WHEN hủy thành công, THE OrderDetailScreen SHALL làm mới dữ liệu đơn hàng và cập nhật cache TanStack_Query cho cả danh sách lẫn chi tiết.
5. IF Orders_API trả về lỗi khi hủy, THEN THE OrderDetailScreen SHALL hiển thị thông báo lỗi cụ thể từ server.
6. WHILE đang xử lý hủy đơn, THE OrderDetailScreen SHALL hiển thị trạng thái loading trên nút "Hủy đơn hàng" và vô hiệu hóa nút đó.

---

### Yêu cầu 7: Đặt lại đơn hàng (Reorder)

**User Story:** Là một người dùng, tôi muốn đặt lại một đơn hàng đã giao hoặc đã hủy, để tôi không phải tìm lại từng sản phẩm trong giỏ hàng.

#### Tiêu chí chấp nhận

1. WHEN OrderStatus là `delivered` hoặc `cancelled`, THE OrderDetailScreen SHALL hiển thị nút "Đặt lại đơn hàng".
2. WHEN người dùng nhấn nút "Đặt lại đơn hàng", THE OrderDetailScreen SHALL hiển thị hộp thoại xác nhận với số lượng sản phẩm sẽ được thêm vào giỏ.
3. WHEN người dùng xác nhận đặt lại, THE OrderDetailScreen SHALL thêm tất cả sản phẩm trong đơn hàng vào giỏ hàng với số lượng tương ứng.
4. WHEN thêm vào giỏ thành công, THE OrderDetailScreen SHALL hiển thị thông báo thành công với tùy chọn "Xem giỏ hàng" hoặc "Tiếp tục".
5. IF một số sản phẩm không thể thêm vào giỏ (hết hàng), THEN THE OrderDetailScreen SHALL thông báo số sản phẩm thêm thành công và số sản phẩm thất bại.
6. WHILE đang xử lý đặt lại, THE OrderDetailScreen SHALL hiển thị trạng thái loading trên nút "Đặt lại đơn hàng" và vô hiệu hóa nút đó.

---

### Yêu cầu 8: Hiển thị trạng thái đơn hàng với màu sắc nhất quán

**User Story:** Là một người dùng, tôi muốn nhận biết trạng thái đơn hàng ngay lập tức qua màu sắc, để tôi không cần đọc kỹ từng chữ.

#### Tiêu chí chấp nhận

1. THE App SHALL sử dụng bảng màu nhất quán cho từng OrderStatus trên cả OrderListScreen và OrderDetailScreen:
   - `pending` (Chờ xử lý): nền vàng nhạt `#FEF3C7`, chữ nâu `#92400E`
   - `paid` (Đã thanh toán): nền xanh dương nhạt `#DBEAFE`, chữ xanh đậm `#1E40AF`
   - `processing` (Đang xử lý): nền xanh dương nhạt `#DBEAFE`, chữ xanh đậm `#1E40AF`
   - `shipped` (Đang giao): nền xanh lá nhạt `#D1FAE5`, chữ xanh lá đậm `#065F46`
   - `delivered` (Đã giao): nền xanh lá nhạt `#D1FAE5`, chữ xanh lá đậm `#065F46`
   - `cancelled` (Đã hủy): nền đỏ nhạt `#FEE2E2`, chữ đỏ đậm `#991B1B`
2. THE OrderCard SHALL hiển thị icon Ionicons tương ứng với từng OrderStatus bên cạnh badge trạng thái.
3. IF OrderStatus không nằm trong danh sách đã định nghĩa, THEN THE App SHALL hiển thị trạng thái với màu mặc định (xám) và icon `document-outline`.
