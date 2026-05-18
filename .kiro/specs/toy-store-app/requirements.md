# Tài liệu Yêu cầu (Requirements Document)

## Giới thiệu

Ứng dụng **ToyStore** là hệ thống thương mại điện tử bán đồ chơi được xây dựng theo kiến trúc 3-tier, bao gồm:

- **Mobile App (React Native)**: Ứng dụng dành cho khách hàng — duyệt sản phẩm, quản lý giỏ hàng, đặt hàng và thanh toán.
- **Admin App (React Web)**: Giao diện quản trị — quản lý sản phẩm, đơn hàng, người dùng và xem báo cáo doanh thu.
- **Backend (REST API)**: Cung cấp toàn bộ API cho cả hai client, xử lý xác thực, phân quyền, nghiệp vụ và tích hợp thanh toán.
- **Database**: Lưu trữ dữ liệu sản phẩm, người dùng, đơn hàng và giao dịch.

Dự án thuộc môn học React Native (25321IT303601) — Project 1: Hệ thống Giỏ hàng & Quản lý sản phẩm.

---

## Bảng thuật ngữ (Glossary)

- **Mobile_App**: Ứng dụng React Native chạy trên thiết bị di động, dành cho khách hàng.
- **Admin_App**: Ứng dụng React Web dành cho quản trị viên.
- **API_Server**: Backend REST API xử lý toàn bộ nghiệp vụ và truy cập cơ sở dữ liệu.
- **Database**: Hệ quản trị cơ sở dữ liệu lưu trữ dữ liệu ứng dụng.
- **Auth_Service**: Module xác thực và phân quyền trong API_Server.
- **Product_Service**: Module quản lý sản phẩm trong API_Server.
- **Cart_Service**: Module quản lý giỏ hàng trong API_Server.
- **Order_Service**: Module quản lý đơn hàng trong API_Server.
- **Payment_Service**: Module xử lý thanh toán trong API_Server.
- **Report_Service**: Module thống kê và báo cáo trong API_Server.
- **User**: Khách hàng đã đăng ký tài khoản, sử dụng Mobile_App.
- **Admin**: Quản trị viên có quyền truy cập Admin_App.
- **JWT_Token**: JSON Web Token dùng để xác thực phiên đăng nhập.
- **Product**: Mặt hàng đồ chơi được bán trên hệ thống, bao gồm tên, mô tả, giá, hình ảnh và số lượng tồn kho.
- **Category**: Danh mục phân loại sản phẩm (ví dụ: xe mô hình, búp bê, xếp hình).
- **Cart**: Giỏ hàng tạm thời chứa các sản phẩm User muốn mua.
- **Order**: Đơn hàng được tạo sau khi User xác nhận thanh toán.
- **Order_Status**: Trạng thái đơn hàng — một trong các giá trị: `pending`, `paid`, `processing`, `shipped`, `delivered`, `cancelled`.
- **Payment_Gateway**: Cổng thanh toán trực tuyến (mock hoặc tích hợp thật) xử lý giao dịch.
- **Mock_Payment**: Cơ chế giả lập thanh toán — tự động trả về kết quả thành công sau độ trễ ngắn, dùng cho mục đích demo và phát triển.

---

## Yêu cầu

### Yêu cầu 1: Đăng ký tài khoản khách hàng

**User Story:** Là một khách hàng mới, tôi muốn đăng ký tài khoản, để có thể mua hàng và theo dõi đơn hàng của mình.

#### Tiêu chí chấp nhận

1. THE Mobile_App SHALL hiển thị màn hình đăng ký với các trường: họ tên, email, mật khẩu và số điện thoại.
2. WHEN User gửi form đăng ký với đầy đủ thông tin hợp lệ, THE Auth_Service SHALL tạo tài khoản mới và trả về JWT_Token.
3. WHEN User gửi form đăng ký với email đã tồn tại trong Database, THE Auth_Service SHALL trả về lỗi với mã HTTP 409 và thông báo "Email đã được sử dụng".
4. WHEN User gửi form đăng ký với email không đúng định dạng, THE Mobile_App SHALL hiển thị thông báo lỗi xác thực ngay trên trường nhập liệu trước khi gửi lên server.
5. WHEN User gửi form đăng ký với mật khẩu ít hơn 8 ký tự, THE Mobile_App SHALL hiển thị thông báo lỗi "Mật khẩu phải có ít nhất 8 ký tự".
6. IF Auth_Service gặp lỗi hệ thống trong quá trình đăng ký, THEN THE Mobile_App SHALL hiển thị thông báo lỗi chung và cho phép User thử lại.

---

### Yêu cầu 2: Đăng nhập và quản lý phiên làm việc

**User Story:** Là một khách hàng đã có tài khoản, tôi muốn đăng nhập, để truy cập các tính năng cá nhân hóa và lịch sử mua hàng.

#### Tiêu chí chấp nhận

1. WHEN User nhập đúng email và mật khẩu, THE Auth_Service SHALL trả về JWT_Token có thời hạn 7 ngày.
2. WHEN User nhập sai email hoặc mật khẩu, THE Auth_Service SHALL trả về lỗi HTTP 401 và thông báo "Email hoặc mật khẩu không đúng".
3. WHILE User đã đăng nhập, THE Mobile_App SHALL tự động đính kèm JWT_Token vào mọi request đến API_Server.
4. WHEN JWT_Token hết hạn, THE Mobile_App SHALL tự động chuyển User về màn hình đăng nhập và xóa token khỏi bộ nhớ cục bộ.
5. WHEN User chọn đăng xuất, THE Mobile_App SHALL xóa JWT_Token khỏi bộ nhớ cục bộ và chuyển về màn hình đăng nhập.
6. THE Mobile_App SHALL lưu JWT_Token vào secure storage của thiết bị để duy trì phiên đăng nhập sau khi đóng ứng dụng.

---

### Yêu cầu 3: Duyệt danh mục và danh sách sản phẩm

**User Story:** Là một khách hàng, tôi muốn duyệt sản phẩm theo danh mục và tìm kiếm theo tên hoặc giá, để nhanh chóng tìm thấy đồ chơi phù hợp.

#### Tiêu chí chấp nhận

1. THE Mobile_App SHALL hiển thị danh sách Category được tải từ API_Server trên màn hình chính.
2. WHEN User chọn một Category, THE Product_Service SHALL trả về danh sách Product thuộc Category đó với phân trang 20 sản phẩm mỗi trang.
3. WHEN User nhập từ khóa vào ô tìm kiếm, THE Product_Service SHALL trả về danh sách Product có tên chứa từ khóa đó (không phân biệt hoa thường) trong vòng 500ms.
4. WHEN User áp dụng bộ lọc giá với khoảng [min, max], THE Product_Service SHALL chỉ trả về các Product có giá nằm trong khoảng [min, max].
5. WHEN User cuộn đến cuối danh sách sản phẩm, THE Mobile_App SHALL tự động tải thêm trang tiếp theo (infinite scroll).
6. WHILE danh sách sản phẩm đang được tải, THE Mobile_App SHALL hiển thị skeleton loading placeholder.
7. IF danh sách sản phẩm trả về rỗng, THEN THE Mobile_App SHALL hiển thị màn hình empty state với thông báo "Không tìm thấy sản phẩm".
8. WHEN User thực hiện thao tác kéo xuống (pull-to-refresh) trên danh sách, THE Mobile_App SHALL tải lại danh sách sản phẩm từ API_Server.

---

### Yêu cầu 4: Xem chi tiết sản phẩm

**User Story:** Là một khách hàng, tôi muốn xem thông tin chi tiết của một sản phẩm, để đưa ra quyết định mua hàng.

#### Tiêu chí chấp nhận

1. WHEN User chọn một Product từ danh sách, THE Mobile_App SHALL hiển thị màn hình chi tiết với: tên, mô tả đầy đủ, giá, hình ảnh (gallery), số lượng tồn kho và Category.
2. WHILE số lượng tồn kho của Product bằng 0, THE Mobile_App SHALL hiển thị nhãn "Hết hàng" và vô hiệu hóa nút "Thêm vào giỏ hàng".
3. THE Mobile_App SHALL hỗ trợ vuốt ngang (swipe) để xem nhiều hình ảnh trong gallery của Product.
4. IF Product_Service trả về lỗi khi tải chi tiết sản phẩm, THEN THE Mobile_App SHALL hiển thị màn hình error state với nút "Thử lại".

---

### Yêu cầu 5: Quản lý giỏ hàng

**User Story:** Là một khách hàng, tôi muốn thêm, xóa và cập nhật số lượng sản phẩm trong giỏ hàng, để kiểm soát đơn hàng trước khi thanh toán.

#### Tiêu chí chấp nhận

1. WHEN User nhấn "Thêm vào giỏ hàng" trên màn hình chi tiết Product, THE Cart_Service SHALL thêm Product đó vào Cart của User với số lượng 1.
2. WHEN User thêm một Product đã có trong Cart, THE Cart_Service SHALL tăng số lượng của Product đó lên 1 thay vì tạo mục mới.
3. WHEN User cập nhật số lượng của một mục trong Cart thành 0, THE Cart_Service SHALL xóa mục đó khỏi Cart.
4. WHEN User nhấn nút xóa trên một mục trong Cart, THE Cart_Service SHALL xóa mục đó khỏi Cart.
5. THE Mobile_App SHALL hiển thị tổng giá trị Cart được tính bằng tổng (giá × số lượng) của tất cả các mục trong Cart.
6. WHILE User chưa đăng nhập và cố gắng thêm sản phẩm vào Cart, THE Mobile_App SHALL chuyển hướng User đến màn hình đăng nhập.
7. IF số lượng User yêu cầu thêm vào Cart vượt quá tồn kho của Product, THEN THE Cart_Service SHALL trả về lỗi HTTP 400 và thông báo "Số lượng vượt quá tồn kho".
8. THE Mobile_App SHALL hiển thị badge số lượng mục trên icon giỏ hàng, cập nhật theo thời gian thực khi Cart thay đổi.

---

### Yêu cầu 6: Thanh toán đơn hàng

**User Story:** Là một khách hàng, tôi muốn thanh toán giỏ hàng của mình, để hoàn tất việc mua hàng.

#### Tiêu chí chấp nhận

1. WHEN User nhấn "Tiến hành thanh toán", THE Mobile_App SHALL hiển thị màn hình xác nhận đơn hàng với danh sách sản phẩm, tổng tiền và địa chỉ giao hàng.
2. WHEN User xác nhận thanh toán, THE Payment_Service SHALL xử lý giao dịch qua Payment_Gateway và trả về kết quả trong vòng 10 giây.
3. WHEN Payment_Gateway xác nhận giao dịch thành công, THE Order_Service SHALL tạo Order mới với Order_Status là `paid` và giảm tồn kho của từng Product tương ứng.
4. WHEN Payment_Gateway xác nhận giao dịch thành công, THE Cart_Service SHALL xóa toàn bộ mục trong Cart của User.
5. WHEN Payment_Gateway trả về kết quả thất bại, THE Mobile_App SHALL hiển thị thông báo lỗi thanh toán và giữ nguyên Cart.
6. IF Payment_Service không nhận được phản hồi từ Payment_Gateway sau 10 giây, THEN THE Payment_Service SHALL trả về lỗi timeout và THE Mobile_App SHALL hướng dẫn User kiểm tra lịch sử đơn hàng.
7. THE Mobile_App SHALL sử dụng cổng thanh toán giả lập (Mock_Payment) — khi User xác nhận thanh toán, hệ thống tự động giả lập giao dịch thành công mà không kết nối cổng thanh toán thật.
8. THE Mock_Payment SHALL trả về kết quả thành công sau 1-2 giây để mô phỏng độ trễ thực tế.

---

### Yêu cầu 7: Lịch sử đơn hàng

**User Story:** Là một khách hàng, tôi muốn xem lịch sử đơn hàng của mình, để theo dõi trạng thái giao hàng và kiểm tra các giao dịch đã thực hiện.

#### Tiêu chí chấp nhận

1. WHEN User truy cập màn hình lịch sử đơn hàng, THE Order_Service SHALL trả về danh sách Order của User đó, sắp xếp theo thời gian tạo mới nhất trước.
2. THE Mobile_App SHALL hiển thị cho mỗi Order: mã đơn hàng, ngày đặt, tổng tiền và Order_Status hiện tại.
3. WHEN User chọn một Order, THE Mobile_App SHALL hiển thị chi tiết đơn hàng bao gồm danh sách sản phẩm, số lượng, giá và địa chỉ giao hàng.
4. THE Mobile_App SHALL hiển thị Order_Status bằng màu sắc phân biệt: `pending`/`processing` — màu vàng; `shipped`/`delivered` — màu xanh lá; `cancelled` — màu đỏ.
5. WHEN User thực hiện pull-to-refresh trên màn hình lịch sử đơn hàng, THE Mobile_App SHALL tải lại danh sách Order từ API_Server.

---

### Yêu cầu 8: Quản lý thông tin cá nhân

**User Story:** Là một khách hàng, tôi muốn xem và cập nhật thông tin cá nhân của mình, để đảm bảo thông tin giao hàng luôn chính xác.

#### Tiêu chí chấp nhận

1. WHEN User truy cập màn hình hồ sơ, THE Mobile_App SHALL hiển thị thông tin hiện tại: họ tên, email, số điện thoại và địa chỉ mặc định.
2. WHEN User cập nhật thông tin cá nhân và lưu, THE Auth_Service SHALL cập nhật dữ liệu trong Database và trả về thông tin mới.
3. WHEN User đổi mật khẩu với mật khẩu cũ đúng và mật khẩu mới hợp lệ, THE Auth_Service SHALL cập nhật mật khẩu và yêu cầu User đăng nhập lại.
4. IF User nhập mật khẩu cũ sai khi đổi mật khẩu, THEN THE Auth_Service SHALL trả về lỗi HTTP 401 và thông báo "Mật khẩu hiện tại không đúng".

---

### Yêu cầu 9: Đăng nhập quản trị viên

**User Story:** Là một quản trị viên, tôi muốn đăng nhập vào Admin_App, để quản lý hệ thống bán hàng.

#### Tiêu chí chấp nhận

1. WHEN Admin nhập đúng thông tin đăng nhập với role `admin`, THE Auth_Service SHALL trả về JWT_Token có quyền admin.
2. WHEN User thông thường (role `user`) cố gắng truy cập các endpoint admin, THE Auth_Service SHALL trả về lỗi HTTP 403.
3. WHILE Admin đã đăng nhập vào Admin_App, THE Admin_App SHALL hiển thị menu điều hướng với các mục: Sản phẩm, Đơn hàng, Người dùng và Báo cáo.

---

### Yêu cầu 10: Quản lý sản phẩm (Admin)

**User Story:** Là một quản trị viên, tôi muốn thêm, sửa và xóa sản phẩm, để duy trì danh mục hàng hóa chính xác và cập nhật.

#### Tiêu chí chấp nhận

1. THE Admin_App SHALL hiển thị danh sách tất cả Product với phân trang 20 sản phẩm mỗi trang, hỗ trợ tìm kiếm theo tên.
2. WHEN Admin tạo Product mới với đầy đủ thông tin hợp lệ (tên, mô tả, giá > 0, số lượng ≥ 0, ít nhất 1 hình ảnh, Category), THE Product_Service SHALL lưu Product vào Database và trả về Product vừa tạo.
3. WHEN Admin cập nhật thông tin của một Product, THE Product_Service SHALL cập nhật dữ liệu trong Database và trả về Product đã cập nhật.
4. WHEN Admin xóa một Product, THE Product_Service SHALL đánh dấu Product là không hoạt động (soft delete) trong Database thay vì xóa vĩnh viễn.
5. WHEN Admin tải lên hình ảnh cho Product, THE Product_Service SHALL chấp nhận file ảnh định dạng JPEG hoặc PNG có kích thước tối đa 5MB.
6. IF Admin gửi thông tin tạo/cập nhật Product với giá âm hoặc bằng 0, THEN THE Product_Service SHALL trả về lỗi HTTP 400 và thông báo "Giá sản phẩm phải lớn hơn 0".
7. THE Admin_App SHALL hỗ trợ quản lý Category: thêm, sửa và xóa danh mục sản phẩm.

---

### Yêu cầu 11: Quản lý đơn hàng (Admin)

**User Story:** Là một quản trị viên, tôi muốn xem và cập nhật trạng thái đơn hàng, để điều phối quy trình xử lý và giao hàng.

#### Tiêu chí chấp nhận

1. THE Admin_App SHALL hiển thị danh sách tất cả Order với phân trang, hỗ trợ lọc theo Order_Status và khoảng thời gian.
2. WHEN Admin thay đổi Order_Status của một Order, THE Order_Service SHALL cập nhật trạng thái trong Database và ghi lại thời gian thay đổi.
3. THE Order_Service SHALL chỉ cho phép chuyển Order_Status theo luồng hợp lệ: `pending` → `paid` → `processing` → `shipped` → `delivered`; hoặc bất kỳ trạng thái nào → `cancelled`.
4. IF Admin cố gắng chuyển Order_Status theo luồng không hợp lệ, THEN THE Order_Service SHALL trả về lỗi HTTP 400 và thông báo mô tả luồng trạng thái hợp lệ.
5. WHEN Admin xem chi tiết một Order, THE Admin_App SHALL hiển thị: thông tin khách hàng, danh sách sản phẩm, tổng tiền, địa chỉ giao hàng và lịch sử thay đổi trạng thái.

---

### Yêu cầu 12: Quản lý người dùng (Admin)

**User Story:** Là một quản trị viên, tôi muốn xem danh sách khách hàng và khóa/mở tài khoản, để kiểm soát quyền truy cập hệ thống.

#### Tiêu chí chấp nhận

1. THE Admin_App SHALL hiển thị danh sách tất cả User với phân trang, bao gồm: họ tên, email, số điện thoại, trạng thái tài khoản và ngày đăng ký.
2. WHEN Admin khóa tài khoản của một User, THE Auth_Service SHALL cập nhật trạng thái tài khoản thành `locked` trong Database.
3. WHEN User có tài khoản bị khóa cố gắng đăng nhập, THE Auth_Service SHALL trả về lỗi HTTP 403 và thông báo "Tài khoản của bạn đã bị khóa".
4. WHEN Admin mở khóa tài khoản của một User, THE Auth_Service SHALL cập nhật trạng thái tài khoản thành `active` và User có thể đăng nhập bình thường.
5. THE Admin_App SHALL hỗ trợ tìm kiếm User theo tên hoặc email.

---

### Yêu cầu 13: Báo cáo và thống kê (Admin)

**User Story:** Là một quản trị viên, tôi muốn xem báo cáo doanh thu và sản phẩm bán chạy, để đưa ra quyết định kinh doanh.

#### Tiêu chí chấp nhận

1. WHEN Admin truy cập trang Báo cáo, THE Report_Service SHALL trả về doanh thu tổng hợp theo ngày trong 30 ngày gần nhất.
2. THE Admin_App SHALL hiển thị dữ liệu doanh thu dưới dạng biểu đồ đường (line chart) theo ngày và biểu đồ cột (bar chart) theo tháng.
3. WHEN Admin chọn khoảng thời gian tùy chỉnh, THE Report_Service SHALL trả về doanh thu theo ngày trong khoảng thời gian đó.
4. THE Report_Service SHALL trả về danh sách top 10 Product bán chạy nhất (theo số lượng đã bán) trong khoảng thời gian được chọn.
5. THE Admin_App SHALL hiển thị tổng số đơn hàng, tổng doanh thu và số khách hàng mới trong khoảng thời gian được chọn dưới dạng các thẻ thống kê (summary cards).

---

### Yêu cầu 14: Kiến trúc API và phân quyền

**User Story:** Là một nhà phát triển, tôi muốn API_Server có kiến trúc rõ ràng với phân quyền chặt chẽ, để đảm bảo bảo mật và khả năng mở rộng.

#### Tiêu chí chấp nhận

1. THE API_Server SHALL triển khai xác thực dựa trên JWT_Token cho tất cả các endpoint yêu cầu đăng nhập.
2. THE API_Server SHALL phân quyền tối thiểu 2 roles: `user` (truy cập Mobile_App) và `admin` (truy cập Admin_App).
3. THE API_Server SHALL trả về response theo định dạng JSON chuẩn với cấu trúc: `{ "success": boolean, "data": any, "message": string }`.
4. THE API_Server SHALL hỗ trợ phân trang cho tất cả các endpoint trả về danh sách, với tham số `page` và `limit`.
5. IF một request đến API_Server không có JWT_Token hợp lệ cho endpoint yêu cầu xác thực, THEN THE Auth_Service SHALL trả về lỗi HTTP 401.
6. THE API_Server SHALL ghi log tất cả các request lỗi (HTTP 4xx và 5xx) bao gồm: timestamp, endpoint, HTTP method, mã lỗi và message.

---

### Yêu cầu 15: Trải nghiệm người dùng và hiệu năng

**User Story:** Là một khách hàng, tôi muốn ứng dụng phản hồi nhanh và mượt mà, để có trải nghiệm mua sắm tốt.

#### Tiêu chí chấp nhận

1. THE Mobile_App SHALL hiển thị loading indicator trong khi chờ phản hồi từ API_Server cho mọi thao tác mạng.
2. THE Mobile_App SHALL sử dụng animation chuyển màn hình (screen transition) mượt mà với thời gian không vượt quá 300ms.
3. WHEN Mobile_App mất kết nối mạng, THE Mobile_App SHALL hiển thị thông báo "Không có kết nối mạng" và vô hiệu hóa các thao tác yêu cầu kết nối.
4. THE Mobile_App SHALL cache danh sách Category và danh sách Product trang đầu tiên để hiển thị ngay lập tức khi mở ứng dụng, trước khi dữ liệu mới được tải về.
5. THE API_Server SHALL trả về response cho các endpoint đọc dữ liệu (GET) trong vòng 1000ms trong điều kiện tải bình thường.

---

## Mô hình dữ liệu (ERD)

```mermaid
erDiagram
    User {
        int id PK
        string name
        string email
        string password_hash
        string phone
        string address
        string role
        string status
        datetime created_at
    }

    Category {
        int id PK
        string name
        string description
        string image_url
        datetime created_at
    }

    Product {
        int id PK
        int category_id FK
        string name
        string description
        decimal price
        int stock_quantity
        boolean is_active
        datetime created_at
    }

    ProductImage {
        int id PK
        int product_id FK
        string image_url
        boolean is_primary
    }

    Cart {
        int id PK
        int user_id FK
        datetime created_at
        datetime updated_at
    }

    CartItem {
        int id PK
        int cart_id FK
        int product_id FK
        int quantity
    }

    Order {
        int id PK
        int user_id FK
        decimal total_amount
        string status
        string shipping_address
        datetime created_at
        datetime updated_at
    }

    OrderItem {
        int id PK
        int order_id FK
        int product_id FK
        int quantity
        decimal unit_price
    }

    Payment {
        int id PK
        int order_id FK
        decimal amount
        string method
        string status
        string transaction_id
        datetime created_at
    }

    User ||--o{ Order : "đặt"
    User ||--|| Cart : "sở hữu"
    Cart ||--o{ CartItem : "chứa"
    CartItem }o--|| Product : "tham chiếu"
    Order ||--o{ OrderItem : "bao gồm"
    OrderItem }o--|| Product : "tham chiếu"
    Order ||--|| Payment : "thanh toán qua"
    Category ||--o{ Product : "phân loại"
    Product ||--o{ ProductImage : "có"
```
