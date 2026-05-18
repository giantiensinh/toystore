# Tài liệu Yêu cầu

## Giới thiệu

Tính năng này nâng cấp trải nghiệm UI/UX của ứng dụng ToyStore Mobile (React Native/Expo) với năm cải tiến chính: thanh tìm kiếm thực sự có autocomplete, bộ lọc nâng cao và tìm kiếm bằng giọng nói; danh sách yêu thích (Wishlist) với micro-interaction animation; carousel ảnh/video sản phẩm; hệ thống đánh giá và nhận xét sản phẩm có đính kèm ảnh thực tế; và chế độ sáng/tối do người dùng tự chọn với khả năng tải đồng bộ trước khi render. Các tính năng này được xây dựng trên nền tảng hiện có gồm React Native + Expo + TypeScript + Zustand + React Query + Axios ở phía mobile và Node.js + Express + Prisma + PostgreSQL ở phía backend.

---

## Bảng thuật ngữ

- **App**: Ứng dụng ToyStore Mobile (React Native/Expo)
- **Search_Engine**: Module tìm kiếm sản phẩm phía mobile, bao gồm thanh tìm kiếm, autocomplete và bộ lọc
- **Wishlist_Store**: Zustand store quản lý danh sách sản phẩm yêu thích phía client
- **Wishlist_API**: Endpoint backend quản lý danh sách yêu thích của người dùng đã đăng nhập
- **Image_Carousel**: Component hiển thị nhiều ảnh sản phẩm với khả năng vuốt và zoom
- **Review_API**: Endpoint backend quản lý đánh giá và nhận xét sản phẩm
- **Review_Store**: Module React Query quản lý dữ liệu đánh giá phía mobile
- **Theme_Store**: Zustand store quản lý trạng thái chủ đề sáng/tối của App
- **Theme_Provider**: Context React cung cấp màu sắc theo chủ đề hiện tại cho toàn bộ App
- **Người_dùng**: Người dùng cuối sử dụng App, có thể đã đăng nhập hoặc chưa
- **Người_dùng_đã_đăng_nhập**: Người dùng đã xác thực thành công với hệ thống
- **Sản_phẩm**: Đồ chơi được bán trên ToyStore, có id, tên, giá, ảnh, danh mục, tồn kho
- **Đánh_giá**: Bản ghi gồm số sao (1–5), nội dung nhận xét, tên người đánh giá, thời gian và tùy chọn ảnh đính kèm thực tế
- **Voice_Search**: Tính năng nhận dạng giọng nói tích hợp trong Search_Engine, cho phép Người_dùng đọc tên sản phẩm thay vì gõ
- **Review_Media_API**: Endpoint backend quản lý ảnh đính kèm trong Đánh_giá sản phẩm

---

## Yêu cầu

### Yêu cầu 1: Thanh tìm kiếm với Autocomplete

**User Story:** Là một Người_dùng, tôi muốn tìm kiếm sản phẩm nhanh chóng với gợi ý tự động, để tôi có thể tìm thấy đồ chơi mong muốn mà không cần duyệt qua từng danh mục.

#### Tiêu chí chấp nhận

1. THE Search_Engine SHALL hiển thị thanh tìm kiếm cố định ở đầu màn hình HomeScreen và ProductListScreen.
2. WHEN Người_dùng nhập ít nhất 2 ký tự vào thanh tìm kiếm, THE Search_Engine SHALL hiển thị danh sách gợi ý tên sản phẩm trong vòng 500ms kể từ khi người dùng ngừng gõ.
3. THE Search_Engine SHALL giới hạn danh sách gợi ý tối đa 8 mục, mỗi mục hiển thị tên sản phẩm và tên danh mục.
4. WHEN Người_dùng chọn một gợi ý, THE Search_Engine SHALL điều hướng đến màn hình ProductDetail của sản phẩm được chọn.
5. WHEN Người_dùng nhấn nút tìm kiếm hoặc phím Enter, THE Search_Engine SHALL điều hướng đến màn hình ProductListScreen với kết quả lọc theo từ khóa đã nhập.
6. WHEN Người_dùng xóa toàn bộ nội dung trong thanh tìm kiếm, THE Search_Engine SHALL ẩn danh sách gợi ý và hiển thị lại nội dung mặc định.
7. THE Search_Engine SHALL hỗ trợ bộ lọc theo khoảng giá (giá tối thiểu, giá tối đa) và theo danh mục, áp dụng đồng thời với từ khóa tìm kiếm.
8. WHEN Người_dùng áp dụng bộ lọc, THE Search_Engine SHALL hiển thị số lượng kết quả phù hợp ngay lập tức sau khi bộ lọc được áp dụng.
9. IF không có sản phẩm nào khớp với từ khóa và bộ lọc, THEN THE Search_Engine SHALL hiển thị thông báo "Không tìm thấy sản phẩm phù hợp" cùng nút xóa bộ lọc.
10. THE Search_Engine SHALL lưu tối đa 5 từ khóa tìm kiếm gần nhất vào bộ nhớ cục bộ của thiết bị và hiển thị chúng khi thanh tìm kiếm được focus mà chưa có nội dung.
11. THE Search_Engine SHALL hiển thị nút micro (biểu tượng microphone) bên trong thanh tìm kiếm để Người_dùng có thể kích hoạt tìm kiếm bằng giọng nói.
12. WHEN Người_dùng nhấn nút micro, THE Voice_Search SHALL yêu cầu quyền truy cập microphone của thiết bị và bắt đầu lắng nghe giọng nói.
13. WHEN Voice_Search nhận diện được giọng nói thành công, THE Search_Engine SHALL điền kết quả nhận dạng vào thanh tìm kiếm và tự động thực hiện tìm kiếm.
14. IF Voice_Search không nhận diện được giọng nói sau 5 giây hoặc xảy ra lỗi, THEN THE Search_Engine SHALL hiển thị thông báo "Không nhận diện được giọng nói, vui lòng thử lại" và trở về trạng thái nhập tay.
15. IF Người_dùng từ chối cấp quyền microphone, THEN THE Search_Engine SHALL hiển thị thông báo hướng dẫn cấp quyền trong cài đặt thiết bị.

---

### Yêu cầu 2: Wishlist / Danh sách yêu thích

**User Story:** Là một Người_dùng, tôi muốn lưu các sản phẩm yêu thích để xem lại sau, để tôi không bỏ lỡ sản phẩm muốn mua khi chưa sẵn sàng thanh toán.

#### Tiêu chí chấp nhận

1. THE App SHALL hiển thị nút yêu thích (biểu tượng trái tim) trên mỗi ProductCard trong danh sách sản phẩm và trên màn hình ProductDetailScreen.
2. WHEN Người_dùng_đã_đăng_nhập nhấn nút yêu thích trên một Sản_phẩm chưa được yêu thích, THE Wishlist_API SHALL thêm Sản_phẩm đó vào danh sách yêu thích của người dùng và THE App SHALL cập nhật biểu tượng trái tim thành trạng thái đã yêu thích ngay lập tức.
3. WHEN Người_dùng_đã_đăng_nhập nhấn nút yêu thích trên một Sản_phẩm đã được yêu thích, THE Wishlist_API SHALL xóa Sản_phẩm đó khỏi danh sách yêu thích và THE App SHALL cập nhật biểu tượng trái tim về trạng thái chưa yêu thích ngay lập tức.
4. WHEN Người_dùng chưa đăng nhập nhấn nút yêu thích, THE App SHALL hiển thị thông báo yêu cầu đăng nhập kèm nút điều hướng đến màn hình đăng nhập.
5. THE App SHALL hiển thị màn hình Wishlist riêng biệt liệt kê tất cả Sản_phẩm yêu thích của Người_dùng_đã_đăng_nhập, có thể truy cập từ tab hoặc menu hồ sơ.
6. WHEN Người_dùng_đã_đăng_nhập mở màn hình Wishlist, THE Wishlist_API SHALL trả về danh sách sản phẩm yêu thích đầy đủ bao gồm tên, ảnh, giá và trạng thái tồn kho.
7. WHILE Người_dùng_đã_đăng_nhập đang xem màn hình Wishlist, THE App SHALL cho phép thêm trực tiếp từng sản phẩm vào giỏ hàng mà không cần rời khỏi màn hình Wishlist.
8. IF Sản_phẩm trong Wishlist hết hàng, THEN THE App SHALL hiển thị nhãn "Hết hàng" trên sản phẩm đó trong danh sách Wishlist.
9. WHEN Người_dùng_đã_đăng_nhập đăng xuất và đăng nhập lại, THE Wishlist_API SHALL khôi phục đúng danh sách yêu thích đã lưu trước đó.
10. THE Wishlist_Store SHALL đồng bộ trạng thái yêu thích với Wishlist_API mỗi khi App khởi động trong trạng thái đã đăng nhập.
11. WHEN Người_dùng_đã_đăng_nhập nhấn nút yêu thích để thêm Sản_phẩm, THE App SHALL phát animation micro-interaction (hiệu ứng trái tim bắn tung tóe hoặc rung nhẹ) trong vòng 600ms để xác nhận hành động thay vì chỉ đổi màu icon.
12. WHEN Người_dùng_đã_đăng_nhập nhấn nút yêu thích để xóa Sản_phẩm, THE App SHALL phát animation thu nhỏ trái tim trong vòng 300ms để phản hồi hành động xóa.

---

### Yêu cầu 3: Carousel ảnh sản phẩm

**User Story:** Là một Người_dùng, tôi muốn xem nhiều ảnh của một sản phẩm từ các góc độ khác nhau, để tôi có thể đưa ra quyết định mua hàng tốt hơn.

#### Tiêu chí chấp nhận

1. THE Image_Carousel SHALL hiển thị tất cả ảnh của Sản_phẩm trên màn hình ProductDetailScreen theo dạng carousel có thể vuốt ngang.
2. WHEN Người_dùng vuốt ngang trên Image_Carousel, THE Image_Carousel SHALL chuyển sang ảnh tiếp theo hoặc ảnh trước đó với hiệu ứng trượt mượt mà.
3. THE Image_Carousel SHALL hiển thị chỉ báo vị trí (dots hoặc số thứ tự) cho biết đang xem ảnh thứ mấy trong tổng số ảnh.
4. THE Image_Carousel SHALL hiển thị hàng thumbnail bên dưới ảnh chính, cho phép Người_dùng nhấn vào thumbnail để nhảy trực tiếp đến ảnh tương ứng.
5. WHEN Người_dùng nhấn đúp hoặc thực hiện thao tác pinch-to-zoom trên ảnh chính, THE Image_Carousel SHALL phóng to ảnh lên tối đa 3 lần kích thước gốc.
6. WHEN Người_dùng nhấn vào ảnh chính, THE Image_Carousel SHALL mở chế độ xem toàn màn hình (lightbox) với nền tối.
7. WHEN Người_dùng đang ở chế độ xem toàn màn hình, THE Image_Carousel SHALL cho phép vuốt để chuyển ảnh và nhấn nút đóng hoặc vuốt xuống để thoát.
8. IF Sản_phẩm không có ảnh nào, THEN THE Image_Carousel SHALL hiển thị ảnh placeholder mặc định với biểu tượng đồ chơi.
9. IF Sản_phẩm chỉ có một ảnh, THEN THE Image_Carousel SHALL hiển thị ảnh đó mà không hiển thị chỉ báo vị trí hay hàng thumbnail.
10. THE Image_Carousel SHALL tải trước (prefetch) ảnh kế tiếp và ảnh trước đó để đảm bảo chuyển ảnh không bị giật.
11. WHERE Sản_phẩm có video ngắn, THE Image_Carousel SHALL hiển thị video đó ở vị trí đầu tiên của carousel trước tất cả các ảnh.
12. WHEN Người_dùng vuốt đến vị trí video trong Image_Carousel, THE Image_Carousel SHALL tự động phát video ở chế độ tắt tiếng (muted autoplay) với nút bật/tắt âm thanh.
13. WHEN Người_dùng vuốt rời khỏi vị trí video, THE Image_Carousel SHALL tự động dừng phát video để tiết kiệm tài nguyên.
14. IF video không tải được, THEN THE Image_Carousel SHALL hiển thị ảnh thumbnail của video kèm biểu tượng play và thông báo "Không thể tải video".

---

### Yêu cầu 4: Đánh giá và nhận xét sản phẩm

**User Story:** Là một Người_dùng, tôi muốn đọc đánh giá từ người mua khác và chia sẻ trải nghiệm của mình, để tôi có thể mua hàng tự tin hơn và giúp cộng đồng mua sắm.

#### Tiêu chí chấp nhận

1. THE App SHALL hiển thị điểm đánh giá trung bình (số sao từ 1.0 đến 5.0, làm tròn 1 chữ số thập phân) và tổng số lượt đánh giá trên màn hình ProductDetailScreen.
2. THE App SHALL hiển thị danh sách tối đa 5 Đánh_giá gần nhất trên màn hình ProductDetailScreen, kèm nút "Xem tất cả đánh giá" để điều hướng đến màn hình đánh giá đầy đủ.
3. WHEN Người_dùng_đã_đăng_nhập nhấn nút "Viết đánh giá", THE App SHALL hiển thị form cho phép chọn số sao (1–5) và nhập nội dung nhận xét tối thiểu 10 ký tự.
4. WHEN Người_dùng_đã_đăng_nhập gửi Đánh_giá hợp lệ, THE Review_API SHALL lưu Đánh_giá và THE App SHALL cập nhật điểm trung bình và danh sách đánh giá ngay lập tức mà không cần tải lại trang.
5. IF Người_dùng_đã_đăng_nhập đã đánh giá một Sản_phẩm trước đó, THEN THE Review_API SHALL cho phép cập nhật Đánh_giá hiện có thay vì tạo mới.
6. WHEN Người_dùng chưa đăng nhập nhấn nút "Viết đánh giá", THE App SHALL hiển thị thông báo yêu cầu đăng nhập.
7. IF nội dung nhận xét ít hơn 10 ký tự hoặc chưa chọn số sao, THEN THE App SHALL hiển thị thông báo lỗi cụ thể và ngăn gửi form.
8. THE App SHALL hiển thị phân bố số sao (biểu đồ thanh cho 5 sao, 4 sao, 3 sao, 2 sao, 1 sao) trên màn hình đánh giá đầy đủ.
9. THE Review_API SHALL hỗ trợ phân trang danh sách đánh giá với 10 mục mỗi trang.
10. THE Review_API SHALL tính toán và lưu điểm đánh giá trung bình của Sản_phẩm mỗi khi có Đánh_giá mới được thêm hoặc cập nhật.
11. WHEN Người_dùng_đã_đăng_nhập viết Đánh_giá, THE App SHALL cho phép đính kèm tối đa 5 ảnh thực tế của sản phẩm từ thư viện ảnh hoặc camera.
12. WHEN Người_dùng_đã_đăng_nhập chọn ảnh để đính kèm, THE App SHALL hiển thị preview thumbnail của các ảnh đã chọn với nút xóa từng ảnh trước khi gửi.
13. THE Review_Media_API SHALL chấp nhận ảnh định dạng JPEG, PNG hoặc WebP với kích thước tối đa 5MB mỗi ảnh.
14. IF ảnh vượt quá 5MB hoặc không đúng định dạng, THEN THE App SHALL hiển thị thông báo lỗi cụ thể và không cho phép gửi Đánh_giá.
15. THE App SHALL hiển thị ảnh đính kèm trong danh sách Đánh_giá dưới dạng hàng thumbnail có thể nhấn để xem toàn màn hình.
16. WHEN Người_dùng nhấn vào thumbnail ảnh trong Đánh_giá, THE App SHALL mở chế độ xem toàn màn hình (lightbox) cho phép vuốt qua các ảnh đính kèm của đánh giá đó.

---

### Yêu cầu 5: Chế độ sáng/tối do người dùng tự chọn (Light/Dark Mode)

**User Story:** Là một Người_dùng, tôi muốn tự chọn giữa chế độ sáng và chế độ tối theo sở thích cá nhân, để tôi có thể sử dụng App thoải mái trong mọi điều kiện ánh sáng và tiết kiệm pin — không phụ thuộc vào cài đặt hệ thống.

#### Tiêu chí chấp nhận

1. THE App SHALL cung cấp nút chuyển đổi ba trạng thái (Sáng / Tối / Theo hệ thống) trong màn hình Hồ sơ (ProfileScreen), cho phép Người_dùng tự chọn chủ đề độc lập với cài đặt hệ điều hành.
2. WHEN Người_dùng chọn chế độ Tối, THE Theme_Provider SHALL áp dụng bảng màu tối cho toàn bộ App trong vòng 300ms, bao gồm tất cả màn hình, component và thanh điều hướng.
3. WHEN Người_dùng chọn chế độ Sáng, THE Theme_Provider SHALL áp dụng bảng màu sáng cho toàn bộ App trong vòng 300ms, bao gồm tất cả màn hình, component và thanh điều hướng.
4. THE Theme_Store SHALL lưu lựa chọn chủ đề của Người_dùng (Sáng / Tối / Theo hệ thống) vào bộ nhớ cục bộ của thiết bị và đọc đồng bộ (synchronously) trước khi render màn hình đầu tiên, để tránh hiện tượng nhấp nháy giao diện (Flash of Unstyled Content — FOUC) — đây là điểm yếu phổ biến trên React Native cần được xử lý đặc biệt.
5. WHERE Người_dùng chọn tùy chọn "Theo hệ thống", THE App SHALL tự động đồng bộ chủ đề với cài đặt chủ đề của hệ điều hành và cập nhật ngay khi hệ điều hành thay đổi chủ đề.
6. THE Theme_Provider SHALL định nghĩa bảng màu tối với các giá trị: nền chính `#121212`, nền card `#1E1E1E`, nền xám `#2C2C2C`, văn bản chính `#FFFFFF`, văn bản phụ `#B0B0B0`, đường viền `#333333`.
7. WHILE chế độ tối đang bật, THE App SHALL đảm bảo tỷ lệ tương phản giữa văn bản và nền đạt tối thiểu 4.5:1 trên tất cả các màn hình.
8. WHILE chế độ tối đang bật, THE App SHALL giữ nguyên màu sắc thương hiệu (primary `#FF6B35`, secondary `#4ECDC4`, accent `#FFE66D`) không thay đổi để duy trì nhận diện thương hiệu.
9. THE Theme_Provider SHALL cung cấp hook `useTheme()` trả về object chứa bảng màu hiện tại, trạng thái chủ đề đang chọn (Sáng/Tối/Theo hệ thống) và hàm chuyển đổi chủ đề, để tất cả component có thể sử dụng nhất quán.
10. WHEN Người_dùng thay đổi chủ đề, THE App SHALL áp dụng chủ đề mới cho tất cả màn hình đang mở trong navigation stack mà không cần điều hướng lại.

---

### Yêu cầu 6: Backend API cho Wishlist

**User Story:** Là một Người_dùng_đã_đăng_nhập, tôi muốn danh sách yêu thích được lưu trên server, để tôi có thể truy cập từ nhiều thiết bị khác nhau.

#### Tiêu chí chấp nhận

1. THE Wishlist_API SHALL cung cấp endpoint `GET /api/wishlist` trả về danh sách sản phẩm yêu thích của Người_dùng_đã_đăng_nhập hiện tại, bao gồm thông tin đầy đủ của từng Sản_phẩm.
2. THE Wishlist_API SHALL cung cấp endpoint `POST /api/wishlist/:productId` để thêm Sản_phẩm vào danh sách yêu thích, trả về HTTP 201 khi thành công.
3. THE Wishlist_API SHALL cung cấp endpoint `DELETE /api/wishlist/:productId` để xóa Sản_phẩm khỏi danh sách yêu thích, trả về HTTP 200 khi thành công.
4. IF Người_dùng thêm một Sản_phẩm đã có trong Wishlist, THEN THE Wishlist_API SHALL trả về HTTP 409 với thông báo lỗi rõ ràng thay vì tạo bản ghi trùng lặp.
5. IF Người_dùng xóa một Sản_phẩm không có trong Wishlist, THEN THE Wishlist_API SHALL trả về HTTP 404 với thông báo lỗi rõ ràng.
6. THE Wishlist_API SHALL yêu cầu xác thực JWT hợp lệ cho tất cả các endpoint, trả về HTTP 401 nếu token không hợp lệ hoặc hết hạn.
7. THE Wishlist_API SHALL cung cấp endpoint `GET /api/wishlist/check/:productId` trả về `{ isWishlisted: boolean }` để kiểm tra nhanh trạng thái yêu thích của một sản phẩm.

---

### Yêu cầu 7: Backend API cho Đánh giá sản phẩm

**User Story:** Là một Người_dùng_đã_đăng_nhập, tôi muốn gửi và quản lý đánh giá sản phẩm thông qua API an toàn, để dữ liệu đánh giá được lưu trữ và hiển thị chính xác.

#### Tiêu chí chấp nhận

1. THE Review_API SHALL cung cấp endpoint `GET /api/products/:productId/reviews` trả về danh sách đánh giá phân trang (10 mục/trang) kèm điểm trung bình và phân bố số sao.
2. THE Review_API SHALL cung cấp endpoint `POST /api/products/:productId/reviews` để Người_dùng_đã_đăng_nhập tạo Đánh_giá mới với `rating` (số nguyên 1–5) và `comment` (chuỗi tối thiểu 10 ký tự).
3. THE Review_API SHALL cung cấp endpoint `PUT /api/products/:productId/reviews/:reviewId` để Người_dùng_đã_đăng_nhập cập nhật Đánh_giá của chính mình.
4. THE Review_API SHALL cung cấp endpoint `DELETE /api/products/:productId/reviews/:reviewId` để Người_dùng_đã_đăng_nhập xóa Đánh_giá của chính mình.
5. IF `rating` không phải số nguyên trong khoảng 1–5, THEN THE Review_API SHALL trả về HTTP 400 với thông báo lỗi validation cụ thể.
6. IF `comment` ít hơn 10 ký tự, THEN THE Review_API SHALL trả về HTTP 400 với thông báo lỗi validation cụ thể.
7. IF Người_dùng_đã_đăng_nhập cố gắng sửa hoặc xóa Đánh_giá của người dùng khác, THEN THE Review_API SHALL trả về HTTP 403.
8. THE Review_API SHALL tự động cập nhật trường `averageRating` và `reviewCount` trên bản ghi Sản_phẩm sau mỗi thao tác tạo, cập nhật hoặc xóa Đánh_giá.
9. THE Review_API SHALL yêu cầu xác thực JWT hợp lệ cho các endpoint tạo, cập nhật và xóa đánh giá; endpoint đọc danh sách đánh giá không yêu cầu xác thực.
