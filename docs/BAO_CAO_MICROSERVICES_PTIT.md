# BÁO CÁO BÀI TẬP LỚN

**HỌC VIỆN CÔNG NGHỆ BƯU CHÍNH VIỄN THÔNG (PTIT)**

**Môn học:** Kiến trúc Microservices

**Đề tài:** qEvent — Nền tảng quản trị sự kiện, soát vé động và tương tác thời gian thực theo kiến trúc microservices

| Thông tin | Nội dung |
|---|---|
| Nhóm | …… |
| Lớp | …… |
| Giảng viên hướng dẫn | …… |
| Thành viên | Tuấn (nhóm trưởng), Thành, Vũ, Trọng |
| Phiên bản | 1.0 |

> **Cách đọc báo cáo.** Báo cáo trình bày hệ thống ở mức nghiệp vụ và kiến trúc. Các biểu đồ mô tả
> luồng xử lý, trách nhiệm của từng dịch vụ và quyết định thiết kế; không phụ thuộc vào mã nguồn,
> danh sách API hay chi tiết cài đặt. Người đọc không cần đọc mã nguồn để hiểu hệ thống vận hành
> và lý do các thành phần được tổ chức như trong báo cáo.

---

## Mục lục

1. [Mở đầu](#mở-đầu)
2. [Chương 1 — Phân tích nghiệp vụ](#chương-1--phân-tích-nghiệp-vụ)
3. [Chương 2 — Thiết kế kiến trúc microservices](#chương-2--thiết-kế-kiến-trúc-microservices)
4. [Chương 3 — Kiểm chứng và đánh giá](#chương-3--kiểm-chứng-và-đánh-giá)
5. [Kết luận](#kết-luận)
6. [Phụ lục — Phân chia công việc](#phụ-lục--phân-chia-công-việc)
7. [Tài liệu tham khảo](#tài-liệu-tham-khảo)

---

# Mở đầu

## Lý do chọn đề tài

Các sự kiện có quy mô từ vài trăm đến vài nghìn người thường lặp lại bốn vấn đề vận hành:

1. **Nghẽn tại cổng soát vé.** Kiểm tra vé thủ công hoặc quét mã QR tĩnh khiến hàng đợi kéo dài vào giờ cao điểm.
2. **Gian lận vé chụp màn hình.** Vé QR tĩnh có thể bị chụp lại và gửi cho người khác sử dụng.
3. **Mất kết nối tại cổng.** Wi-Fi/4G tại sân vận động hoặc hội trường không ổn định; hệ thống soát vé không được dừng hoàn toàn khi mạng chập chờn.
4. **Tương tác trong phiên bị phân tán.** Câu hỏi, bình chọn và quiz đang được chạy bằng nhiều công cụ rời rạc, không gắn với quyền tham gia thực tế của người đã soát vé.

**qEvent** giải quyết các vấn đề trên bằng một nền tảng thống nhất:

- Ban tổ chức tạo sự kiện, phòng, phiên và loại vé với sức chứa xác định.
- Người tham dự đặt vé, nhận vé điện tử và xuất trình **mã QR động** được ký số, đổi mã theo chu kỳ 30 giây.
- Nhân viên soát vé quét mã, hệ thống chống quét trùng và hỗ trợ đồng bộ các lượt soát khi mất mạng.
- Trong phiên đang diễn ra, người đã soát vé có thể đặt câu hỏi, bình chọn và chơi quiz; ban tổ chức điều khiển nội dung theo thời gian thực.

Bài toán có đủ các đặc điểm để thiết kế theo microservices: nhiều miền nghiệp vụ độc lập, dữ liệu riêng,
luồng liên dịch vụ, yêu cầu chịu lỗi và các điểm truy cập thời gian thực.

## Mục tiêu của báo cáo

Báo cáo hướng tới bốn mục tiêu:

1. **Phân tích nghiệp vụ:** xác định vai trò, quy trình, quy tắc và yêu cầu của hệ thống.
2. **Thiết kế kiến trúc:** chia hệ thống thành các dịch vụ độc lập, xác định ranh giới dữ liệu và cách các dịch vụ phối hợp.
3. **Đảm bảo độ tin cậy và bảo mật:** chỉ rõ cách hệ thống chống mất đơn, chống oversell, chống soát vé trùng và chống giả mạo vé.
4. **Đánh giá:** trình bày kết quả đo, đánh đổi và hướng phát triển.

## Phạm vi và phương pháp

- **Phạm vi nghiệp vụ:** quản lý sự kiện và sức chứa; đặt vé và soát vé; tương tác trong phiên; phân quyền theo vai trò.
- **Phạm vi kỹ thuật:** ba dịch vụ nghiệp vụ, một cổng dịch vụ biên, ba cơ sở dữ liệu độc lập, web console và các client truy cập qua cổng.
- **Phương pháp:** phân tích miền theo nguyên tắc bounded context; mỗi dịch vụ sở hữu dữ liệu riêng; giao tiếp đồng bộ có kiểm soát; saga cho luồng đặt vé; đối soát định kỳ cho các đơn treo.

---

# Chương 1 — Phân tích nghiệp vụ

## 1.1. Bối cảnh và bài toán

Hệ thống phục vụ bốn nhóm người dùng với nhu cầu khác nhau: người tham dự cần đặt vé nhanh và có mã QR luôn mới;
nhân viên soát vé cần phản hồi nhanh, chống trùng và hoạt động khi mất mạng; ban tổ chức cần kiểm soát sức chứa
và theo dõi sự kiện; người dẫn phiên cần điều khiển nội dung tương tác ngay trước khán giả.

Ba miền nghiệp vụ chính được xác định:

| Miền | Câu hỏi nghiệp vụ cốt lõi | Dữ liệu chính |
|---|---|---|
| **Sự kiện và sức chứa** | Sự kiện có gì, còn bao nhiêu chỗ, ai được dẫn phiên? | Sự kiện, phòng, phiên, loại vé, lượt giữ chỗ, phân công người dẫn |
| **Vé và soát vé** | Ai có vé, vé còn hiệu lực không, ai đã vào cổng? | Tài khoản, đơn hàng, vé, lượt soát vé |
| **Tương tác trong phiên** | Người tham dự đang hỏi, bình chọn và chơi quiz như thế nào? | Câu hỏi, bình chọn, quiz, câu trả lời, kết quả |

Ba miền này có vòng đời, tốc độ thay đổi và yêu cầu nhất quán khác nhau. Đây là cơ sở để tách hệ thống
thành các dịch vụ độc lập thay vì một khối ứng dụng duy nhất.

## 1.2. Người dùng và vai trò

| Vai trò | Mô tả | Nhu cầu chính |
|---|---|---|
| **Attendee** (người tham dự) | Mua vé, nhận vé điện tử, tham gia hỏi đáp, bình chọn và quiz | Đặt vé nhanh, mã QR luôn mới, không bị từ chối oan khi mạng yếu |
| **Staff** (nhân viên soát vé) | Quét mã tại cổng, xem lịch sử soát vé, đồng bộ các lượt soát khi mất mạng | Phản hồi dưới một giây, chống quét trùng, hoạt động khi mất mạng |
| **Organizer** (ban tổ chức) | Tạo và sửa sự kiện, phòng, phiên, loại vé; phân công người dẫn; điều khiển nội dung tương tác | Kiểm soát sức chứa, theo dõi số liệu, thao tác an toàn |
| **Host** (người dẫn phiên) | Đăng nhập bằng tài khoản Host, chỉ thấy các sự kiện được phân công; mở màn trình chiếu, điều khiển hỏi đáp, bình chọn và quiz | Điều khiển trạng thái phiên theo thời gian thực, chữ đủ lớn để đọc trên máy chiếu |

Hệ thống phân quyền theo bốn vai trò toàn cục: `ATTENDEE`, `STAFF`, `HOST`, `ORGANIZER`.

- **Host** bị giới hạn theo từng sự kiện: chỉ đọc/sửa nội dung và mở màn trình chiếu của những sự kiện có bản ghi phân công. Host không quản lý sự kiện, đơn hàng, vé hay sức chứa.
- **Organizer** là vai trò duy nhất tạo/sửa sự kiện và phân công người dẫn. Organizer cũng giữ toàn bộ quyền vận hành của Staff.
- **Staff** thao tác trên mọi sự kiện nhưng không tạo được sự kiện.
- **Attendee** chỉ thao tác trên dữ liệu của chính mình và chỉ được tương tác trong phiên khi đã soát vé.

## 1.3. Biểu đồ use case

### 1.3.1. Use case của Attendee

```mermaid
flowchart LR
    A(("Attendee"))

    subgraph ATT["Use case của Attendee"]
        direction TB
        U01(["UC-01 Đăng ký tài khoản"])
        U02(["UC-02 Đăng nhập"])
        U03(["UC-03 Xem sự kiện và phiên"])
        U20(["UC-20 Đặt vé"])
        U21(["UC-21 Xem đơn và vé"])
        U22(["UC-22 Lấy mã QR động"])
        U30(["UC-30 Đặt câu hỏi"])
        U31(["UC-31 Bình chọn câu hỏi"])
        U34(["UC-34 Tham gia bình chọn"])
        U37(["UC-37 Trả lời quiz"])
        U38(["UC-38 Xem bảng xếp hạng"])
        U13(["UC-13 Giữ chỗ"])
        U42(["UC-42 Kiểm tra quyền tham gia"])
    end

    A --> U01
    A --> U02
    A --> U03
    A --> U20
    A --> U21
    A --> U22
    A --> U30
    A --> U31
    A --> U34
    A --> U37
    A --> U38

    U20 -.->|include| U13
    U30 -.->|include| U42
    U31 -.->|include| U42
    U34 -.->|include| U42
    U37 -.->|include| U42
```

### 1.3.2. Use case của Staff

```mermaid
flowchart LR
    S(("Staff"))

    subgraph STF["Use case của Staff"]
        direction TB
        S02(["UC-02 Đăng nhập"])
        S03(["UC-03 Xem sự kiện và phiên"])
        S21(["UC-21 Xem đơn và vé"])
        S23(["UC-23 Soát vé"])
        S24(["UC-24 Xem lịch sử và thống kê soát vé"])
        S25(["UC-25 Đồng bộ lượt soát khi mất mạng"])
        S32(["UC-32 Kiểm duyệt câu hỏi"])
        S33(["UC-33 Tạo và điều khiển bình chọn"])
        S35(["UC-35 Tạo và cấu hình quiz"])
        S36(["UC-36 Điều khiển quiz"])
        S39(["UC-39 Mở màn trình chiếu"])
        S41(["UC-41 Xem thống kê phiên"])
        S22(["UC-22 Lấy mã QR động"])
    end

    S --> S02
    S --> S03
    S --> S21
    S --> S23
    S --> S24
    S --> S25
    S --> S32
    S --> S33
    S --> S35
    S --> S36
    S --> S39
    S --> S41

    S23 -.->|tiền điều kiện| S22
    S25 -.->|include| S23
```

### 1.3.3. Use case của Host

```mermaid
flowchart LR
    H(("Host"))

    subgraph HST["Use case của Host"]
        direction TB
        H02(["UC-02 Đăng nhập"])
        H03(["UC-03 Xem sự kiện được phân công"])
        H32(["UC-32 Kiểm duyệt câu hỏi"])
        H33(["UC-33 Tạo và điều khiển bình chọn"])
        H35(["UC-35 Tạo và cấu hình quiz"])
        H36(["UC-36 Điều khiển quiz"])
        H38(["UC-38 Xem bảng xếp hạng"])
        H39(["UC-39 Mở màn trình chiếu"])
        H40(["UC-40 Đổi chế độ hiển thị quiz"])
        H41(["UC-41 Xem thống kê phiên"])
        H15(["UC-15 Kiểm tra phân công người dẫn"])
    end

    H --> H02
    H --> H03
    H --> H32
    H --> H33
    H --> H35
    H --> H36
    H --> H38
    H --> H39
    H --> H40
    H --> H41

    H32 -.->|include| H15
    H33 -.->|include| H15
    H35 -.->|include| H15
    H36 -.->|include| H15
    H39 -.->|include| H15
    H40 -.->|include| H15
    H41 -.->|include| H15
```

Host không có quyền quản lý sự kiện, phòng, phiên, loại vé, đơn hàng, vé hay sức chứa. Host vẫn có thể
tương tác như khán giả nếu đã soát vé; khi đó áp dụng quy tắc quyền tham gia, không áp dụng quy tắc phân công.

### 1.3.4. Use case của Organizer

```mermaid
flowchart LR
    O(("Organizer"))

    subgraph ORG["Use case của Organizer"]
        direction TB
        O02(["UC-02 Đăng nhập"])
        O03(["UC-03 Xem sự kiện và phiên"])
        O04(["UC-04 Quản lý tài khoản Host"])
        O10(["UC-10 Tạo và cập nhật sự kiện"])
        O11(["UC-11 Quản lý phòng, phiên, loại vé"])
        O12(["UC-12 Phân công và bỏ phân công người dẫn"])
        O21(["UC-21 Xem đơn và vé"])
        O23(["UC-23 Soát vé"])
        O24(["UC-24 Xem lịch sử và thống kê soát vé"])
        O25(["UC-25 Đồng bộ lượt soát khi mất mạng"])
        O32(["UC-32 Kiểm duyệt câu hỏi"])
        O33(["UC-33 Tạo và điều khiển bình chọn"])
        O35(["UC-35 Tạo và cấu hình quiz"])
        O36(["UC-36 Điều khiển quiz"])
        O39(["UC-39 Mở màn trình chiếu"])
        O40(["UC-40 Đổi chế độ hiển thị quiz"])
        O41(["UC-41 Xem thống kê phiên"])
        O15(["UC-15 Kiểm tra phân công người dẫn"])
    end

    O --> O02
    O --> O03
    O --> O04
    O --> O10
    O --> O11
    O --> O12
    O --> O21
    O --> O23
    O --> O24
    O --> O25
    O --> O32
    O --> O33
    O --> O35
    O --> O36
    O --> O39
    O --> O40
    O --> O41

    O32 -.->|include| O15
    O33 -.->|include| O15
    O35 -.->|include| O15
    O36 -.->|include| O15
    O39 -.->|include| O15
    O40 -.->|include| O15
    O41 -.->|include| O15
```

### 1.3.5. Quan hệ include và extend

| Use case | Quan hệ | Use case đích | Ý nghĩa |
|---|---|---|---|
| UC-20 Đặt vé | include | UC-13 Giữ chỗ | Đơn chỉ được xác nhận sau khi Dịch vụ Sự kiện giữ chỗ thành công |
| UC-20 Đặt vé | extend | UC-26 Đối soát | Chỉ xảy ra khi lỗi hạ tầng hoặc không rõ kết quả giữ chỗ |
| UC-23 Soát vé | tiền điều kiện | UC-22 Mã QR động | Mã QR phải được sinh và ký trước khi quét |
| UC-25 Đồng bộ khi mất mạng | include | UC-23 Soát vé | Dùng cùng luật chấp nhận vé hợp lệ, khác nguồn gốc lượt quét |
| UC-30, 31, 34, 37 | include | UC-42 Kiểm tra quyền tham gia | Chỉ người đã soát vé đúng sự kiện và phiên đang diễn ra mới được tương tác |
| UC-32, 33, 35, 36, 39, 40, 41 | include | UC-15 Kiểm tra phân công | Chỉ áp dụng với tài khoản Host; Staff và Organizer có phạm vi toàn cục |

### 1.3.6. Ma trận quyền theo vai trò

| Use case | Attendee | Staff | Host | Organizer |
|---|---|---|---|---|
| UC-01 Đăng ký | Có | — | — | — |
| UC-02 Đăng nhập | Có | Có | Có | Có |
| UC-03 Xem sự kiện | Có | Có | Chỉ sự kiện được phân công | Có |
| UC-04 Quản lý tài khoản Host | — | — | — | Có |
| UC-10 Tạo/cập nhật sự kiện | — | — | — | Có |
| UC-11 Phòng, phiên, loại vé | — | — | — | Có |
| UC-12 Phân công người dẫn | — | — | — | Có |
| UC-20 Đặt vé | Có | Có | Có | Có |
| UC-21 Xem đơn và vé | Chỉ của mình | Mọi đơn | Chỉ đơn của mình | Có |
| UC-22 Lấy mã QR động | Vé của mình | Có | Vé của mình | Có |
| UC-23 Soát vé | — | Có | — | Có |
| UC-24 Lịch sử và thống kê soát vé | — | Có | — | Có |
| UC-25 Đồng bộ khi mất mạng | — | Có | — | Có |
| UC-30, 31 Hỏi đáp và bình chọn câu hỏi | Đã soát vé | Đã soát vé | Đã soát vé | Đã soát vé |
| UC-32 Kiểm duyệt câu hỏi | — | Có | Sự kiện được phân công | Có |
| UC-33, 34 Bình chọn | Đã soát vé | Điều khiển; vote cần soát vé | Điều khiển; vote cần soát vé | Điều khiển; vote cần soát vé |
| UC-35, 36 Quiz | — | Có | Sự kiện được phân công | Có |
| UC-37 Trả lời quiz | Đã soát vé | Đã soát vé | Đã soát vé | Đã soát vé |
| UC-38 Bảng xếp hạng | Có | Có | Có | Có |
| UC-39 Màn trình chiếu | — | Có | Sự kiện được phân công | Có |
| UC-40 Chế độ hiển thị quiz | — | Có | Có | Có |
| UC-41 Thống kê phiên | — | Có | Có | Có |

### 1.3.7. Đặc tả các use case cốt lõi

| Use case | Tác nhân | Mục tiêu | Tiền điều kiện | Kết quả |
|---|---|---|---|---|
| **UC-20 Đặt vé** | Attendee | Nhận vé điện tử cho sự kiện còn chỗ | Đã đăng nhập; sự kiện đang mở bán | Đơn được xác nhận, vé được phát hành hoặc đơn thất bại rõ ràng |
| **UC-22 Lấy mã QR động** | Attendee, Staff, Organizer | Có mã QR còn hiệu lực để qua cổng | Vé tồn tại và đơn đã xác nhận | Mã QR được ký, có thời hạn ngắn |
| **UC-23 Soát vé** | Staff, Organizer | Xác nhận một vé vào cổng | Mã QR hợp lệ, vé chưa được soát | Vé chuyển sang trạng thái đã soát, có ghi nhận lượt quét |
| **UC-25 Đồng bộ khi mất mạng** | Staff, Organizer | Đưa các lượt quét ngoại tuyến lên hệ thống | Có hàng đợi cục bộ và kết nối trở lại | Các lượt quét được xử lý, chống trùng và báo xung đột |
| **UC-30, 31 Hỏi đáp** | Attendee, Staff, Host, Organizer | Gửi câu hỏi và bình chọn câu hỏi | Đã soát vé đúng sự kiện; phiên đang diễn ra | Câu hỏi xuất hiện theo thứ tự bình chọn |
| **UC-33, 34 Bình chọn** | Host, Organizer, Attendee | Tạo, điều khiển và tham gia bình chọn | Người tạo có quyền điều khiển; người vote đã soát vé | Kết quả bình chọn cập nhật theo thời gian thực |
| **UC-35, 36 Quiz** | Host, Organizer, Staff | Tạo câu hỏi, điều khiển ván và chấm điểm | Có quyền điều khiển phiên | Ván quiz chạy theo trạng thái, có bảng xếp hạng |
| **UC-39 Màn trình chiếu** | Host, Organizer, Staff | Trình bày nội dung phiên trước khán giả | Có quyền trên phiên | Màn hình toàn cửa sổ, điều khiển được nội dung tại chỗ |

## 1.4. Quy trình nghiệp vụ chính

### (1) Tổ chức sự kiện

Ban tổ chức tạo sự kiện với tên, địa điểm, thời gian bắt đầu/kết thúc và sức chứa tối đa; sau đó cấu hình
phòng, phiên, loại vé và phân công người dẫn. Hệ thống kiểm tra tính hợp lệ của thời gian, sức chứa và
ràng buộc giữa các loại vé trước khi ghi nhận.

```mermaid
flowchart TD
    S([Bắt đầu]) --> A["Ban tổ chức tạo sự kiện<br/>tên, địa điểm, thời gian, sức chứa"]
    A --> B{"Thời gian sự kiện hợp lệ?"}
    B -- Không --> B1["Từ chối và yêu cầu chỉnh sửa"] --> Z([Kết thúc])
    B -- Có --> C["Cấu hình phòng, phiên và loại vé"]
    C --> D{"Thời gian phiên hợp lệ?"}
    D -- Không --> D1["Từ chối phiên"] --> Z
    D -- Có --> E{"Loại vé còn đủ chỗ so với số đã bán?"}
    E -- Không --> E1["Từ chối thay đổi"] --> Z
    E -- Có --> F["Phân công người dẫn phiên"]
    F --> G["Mở bán vé"]
    G --> H["Theo dõi sức chứa, doanh thu và trạng thái phiên"]
    H --> I{"Còn thay đổi cấu hình?"}
    I -- Có --> C
    I -- Không --> Z
```

**Quy tắc khi thay đổi cấu hình:**

- Không thể giảm sức chứa sự kiện xuống dưới số chỗ đã giữ hoặc đã bán.
- Không thể giảm hạn mức loại vé xuống dưới số vé đã bán của loại vé đó.
- Thời gian bắt đầu phải trước thời gian kết thúc; sự kiện mới không được bắt đầu trong quá khứ.
- Chỉ Organizer được tạo/sửa sự kiện và phân công người dẫn.

### (2) Đặt vé

Luồng đặt vé là một **saga** trải qua hai dịch vụ: Dịch vụ Vé tạo đơn và điều phối; Dịch vụ Sự kiện giữ chỗ.
Đơn được tạo trước khi gọi giữ chỗ để không bị mất khi có sự cố. Mỗi yêu cầu mang một **khóa chống trùng**
do client sinh ra; cùng khóa và cùng nội dung thì hệ thống trả lại kết quả cũ, khác nội dung thì từ chối.

```mermaid
flowchart TD
    S([Người tham dự chọn loại vé và số lượng]) --> A["Gửi yêu cầu đặt vé kèm khóa chống trùng"]
    A --> B{"Khóa đã được dùng?"}
    B -- "Có, cùng nội dung" --> B1["Trả lại kết quả cũ"] --> Z([Kết thúc])
    B -- "Có, khác nội dung" --> B2["Từ chối vì khóa đã dùng cho yêu cầu khác"] --> Z
    B -- Chưa --> C["Tạo đơn ở trạng thái Chờ xử lý"]
    C --> D["Yêu cầu Dịch vụ Sự kiện giữ chỗ"]
    D --> E{"Kết quả giữ chỗ"}
    E -- "Thành công" --> F["Xác nhận đơn và phát hành vé"]
    F --> G["Trả vé điện tử cho người tham dự"] --> Z
    E -- "Hết chỗ hoặc không hợp lệ" --> H["Đánh dấu đơn thất bại<br/>không phát hành vé"] --> Z
    E -- "Không rõ kết quả do lỗi hạ tầng" --> I["Chuyển đơn sang Chờ đối soát"]
    I --> J["Worker đối soát thử lại<br/>với cùng mã thao tác"]
    J --> K{"Kết quả đối soát"}
    K -- "Giữ chỗ thành công" --> F
    K -- "Bị từ chối" --> H
    K -- "Vẫn lỗi hạ tầng" --> J
```

**Trạng thái đơn hàng:**

```mermaid
stateDiagram-v2
    state "Chờ xử lý" as PENDING
    state "Đã xác nhận" as CONFIRMED
    state "Thất bại" as FAILED
    state "Chờ đối soát" as PENDING_RECONCILIATION
    state "Đang bồi hoàn" as COMPENSATING

    [*] --> PENDING : tạo đơn
    PENDING --> CONFIRMED : giữ chỗ thành công và phát hành vé
    PENDING --> FAILED : bị từ chối nghiệp vụ
    PENDING --> PENDING_RECONCILIATION : không rõ kết quả do lỗi hạ tầng
    PENDING_RECONCILIATION --> CONFIRMED : đối soát thành công
    PENDING_RECONCILIATION --> FAILED : đối soát bị từ chối
    CONFIRMED --> COMPENSATING : phát hành vé thất bại
    COMPENSATING --> FAILED : giải phóng chỗ thành công
    COMPENSATING --> COMPENSATING : giải phóng chỗ lỗi, thử lại
    CONFIRMED --> [*]
    FAILED --> [*]
```

**Điểm quan trọng:**

- **Không oversell:** việc giữ chỗ kiểm tra đồng thời sức chứa sự kiện và hạn mức loại vé trong cùng một giao dịch; nếu một trong hai điều kiện không đạt, toàn bộ giao dịch bị huỷ.
- **Không mất đơn:** đơn được ghi nhận trước khi gọi dịch vụ khác. Nếu kết quả không rõ, đơn chuyển sang trạng thái chờ đối soát thay vì báo thất bại.
- **Không tạo vé trùng:** khóa chống trùng và mã thao tác duy nhất giúp retry an toàn.
- **Bồi hoàn:** nếu đã giữ chỗ nhưng không phát hành được vé, hệ thống giải phóng chỗ; nếu giải phóng lỗi, worker tiếp tục thử lại.

### (3) Soát vé tại cổng

Mỗi vé có một khóa bí mật riêng. Khi người tham dự mở vé, hệ thống sinh một mã ngắn hạn theo thời gian,
ký số toàn bộ nội dung rồi trả về mã QR. Mã cũ sau tối đa 30 giây không còn giá trị, nên ảnh chụp màn hình
không thể dùng lại.

```mermaid
flowchart TD
    S([Người tham dự mở vé]) --> A["Hệ thống kiểm tra chủ vé<br/>và trạng thái đơn, vé"]
    A --> B{"Vé còn hiệu lực?"}
    B -- Không --> B1["Từ chối hiển thị mã"] --> Z([Kết thúc])
    B -- Có --> C["Sinh mã ngắn hạn 30 giây<br/>và ký số bằng khóa riêng"]
    C --> D["Hiển thị QR động<br/>tự làm mới khi hết hạn"]
    D --> E["Nhân viên quét mã tại cổng"]
    E --> F{"Chữ ký, thời hạn, sự kiện<br/>và đơn hàng hợp lệ?"}
    F -- Không --> F1["Từ chối, báo mã không hợp lệ"] --> Z
    F -- Có --> G{"Mã ngắn hạn khớp?"}
    G -- Không --> F1
    G -- Có --> H{"Vé đã được soát?"}
    H -- Có --> H1["Từ chối quét trùng<br/>hiển thị lần soát trước"] --> Z
    H -- Chưa --> I["Chuyển vé sang Đã soát vé<br/>trong một giao dịch nguyên tử"]
    I --> J["Ghi nhận lượt quét<br/>người quét, thiết bị, thời điểm"]
    J --> K["Báo thành công cho nhân viên"] --> Z
```

**Trạng thái vé:**

```mermaid
stateDiagram-v2
    state "Chờ thanh toán" as PENDING_PAYMENT
    state "Đã phát hành" as PAID
    state "Đã soát vé" as CHECKED_IN
    state "Đã huỷ" as CANCELLED

    [*] --> PENDING_PAYMENT : tạo vé
    PENDING_PAYMENT --> PAID : thanh toán/xác nhận
    PAID --> CHECKED_IN : soát vé online thành công
    PAID --> CHECKED_IN : đồng bộ lượt quét thành công
    PAID --> CANCELLED : huỷ vé
    CHECKED_IN --> CHECKED_IN : quét lại bị từ chối
    CHECKED_IN --> [*]
    CANCELLED --> [*]
```

Trong luồng hiện tại, vé được phát hành thẳng ở trạng thái **Đã phát hành** sau khi đơn được xác nhận;
thanh toán được mô phỏng.

**Khi cổng mất mạng:**

1. Web console lưu các lượt quét vào hàng đợi cục bộ trên trình duyệt.
2. Khi có mạng trở lại, nhân viên bấm đồng bộ; hệ thống gửi danh sách lượt quét theo thứ tự thời gian.
3. Mỗi lượt quét được kiểm tra vé, sự kiện, thời điểm và chống trùng.
4. Nếu vé đã được soát, hệ thống giữ lượt quét sớm nhất và ghi nhận xung đột; nếu vé còn hiệu lực, vé chuyển sang đã soát.
5. Kết quả từng lượt được trả lại để nhân viên đối chiếu.

### (4) Tương tác trong phiên

Người tham dự chỉ được tương tác khi đã soát vé đúng sự kiện và phiên đang diễn ra. Điều kiện này được
kiểm tra tập trung trước mọi thao tác ghi dữ liệu tương tác. Nếu dịch vụ kiểm tra tạm thời không phản hồi,
hệ thống báo lỗi tạm thời chứ không coi người dùng là chưa soát vé.

```mermaid
flowchart TD
    S([Người dùng gửi tương tác]) --> A["Xác định phiên từ yêu cầu"]
    A --> B{"Phiên tồn tại và đang diễn ra?"}
    B -- Không --> B1["Từ chối: phiên chưa mở"] --> Z([Kết thúc])
    B -- Có --> C{"Người dùng đã soát vé<br/>đúng sự kiện?"}
    C -- Không --> C1["Từ chối: chưa soát vé"] --> Z
    C -- "Không kiểm tra được" --> C2["Báo lỗi tạm thời<br/>không coi là chưa soát vé"] --> Z
    C -- Có --> D["Ghi dữ liệu tương tác"]
    D --> E["Phát sự kiện thời gian thực<br/>tới phòng của phiên"]
    E --> F["Trả kết quả cho người dùng"] --> Z
```

**Hỏi đáp và bình chọn:**

- Người tham dự gửi câu hỏi; câu hỏi mới xuất hiện ngay trên màn hình của người dẫn.
- Mỗi người chỉ bình chọn một lần cho một câu hỏi; bình chọn lại sẽ bỏ bình chọn.
- Người dẫn có thể sửa, xoá mềm hoặc khôi phục câu hỏi; thao tác được phát lại theo thời gian thực.
- Bình chọn có 2–10 phương án, có thể mở/đóng, đổi bộ phương án hoặc xoá mềm. Mỗi người có một phiếu; đổi lựa chọn sẽ chuyển phiếu sang phương án mới.

**Quiz:**

```mermaid
stateDiagram-v2
    state "Chờ bắt đầu" as WAITING
    state "Đang hỏi" as QUESTION_ACTIVE
    state "Đã công bố đáp án" as ROUND_REVEALED
    state "Đã kết thúc" as FINISHED

    [*] --> WAITING : tạo ván quiz
    WAITING --> QUESTION_ACTIVE : người dẫn bắt đầu
    QUESTION_ACTIVE --> ROUND_REVEALED : công bố đáp án
    ROUND_REVEALED --> QUESTION_ACTIVE : chuyển câu tiếp theo
    ROUND_REVEALED --> FINISHED : kết thúc
    QUESTION_ACTIVE --> FINISHED : kết thúc
    WAITING --> FINISHED : kết thúc
    FINISHED --> WAITING : chơi lại
    ROUND_REVEALED --> WAITING : chơi lại
    FINISHED --> [*]
```

- Mỗi phiên có tối đa một ván quiz.
- Câu hỏi có 2–6 phương án, một đáp án đúng và thời gian trả lời.
- Điểm do máy chủ tính từ thời điểm câu hỏi bắt đầu; không tin thời gian do client gửi.
- Đáp án đúng chỉ được công bố khi người dẫn bấm công bố.
- Người dẫn có thể chọn chế độ hiển thị đầy đủ câu hỏi và đáp án, hoặc chỉ hiển thị A/B/C/D trên điện thoại của khán giả.

**Màn trình chiếu:**

Người dẫn mở một màn hình toàn cửa sổ gồm các slide: mở đầu, hỏi đáp, từng bình chọn, quiz và bảng xếp hạng.
Màn hình dùng chung dữ liệu với màn quản trị, nhận cập nhật thời gian thực và cho phép điều khiển bình chọn/quiz
tại chỗ. Đây là một màn hình của web console, **không phải một dịch vụ nghiệp vụ mới**.

## 1.5. Quy tắc nghiệp vụ

| Mã | Quy tắc | Mô tả | Khi vi phạm |
|---|---|---|---|
| **BR-1** | Thời gian sự kiện hợp lệ | Thời gian bắt đầu phải trước thời gian kết thúc và không nằm trong quá khứ | Từ chối tạo/cập nhật sự kiện |
| **BR-2** | Giới hạn sức chứa | Tổng vé đã bán/giữ chỗ không vượt sức chứa sự kiện và hạn mức từng loại vé | Từ chối giữ chỗ, báo hết chỗ |
| **BR-3** | Chống trùng khi đặt vé | Cùng khóa chống trùng và cùng nội dung thì trả kết quả cũ; khác nội dung thì từ chối | Từ chối yêu cầu, không tạo đơn mới |
| **BR-4** | Chống soát vé trùng | Mỗi vé chỉ được soát thành công một lần | Từ chối lượt quét sau, hiển thị lần soát trước |
| **BR-5** | Mã QR động hợp lệ | Mã phải có chữ ký hợp lệ và mã ngắn hạn còn trong cửa sổ 30 giây | Từ chối mã, báo không hợp lệ |
| **BR-6** | Quyền tham gia tương tác | Chỉ người đã soát vé đúng sự kiện và phiên đang diễn ra mới được hỏi đáp, bình chọn, quiz | Từ chối tương tác |
| **BR-7** | Phạm vi của Host | Host chỉ đọc/sửa nội dung và mở màn trình chiếu của sự kiện được phân công | Từ chối truy cập sự kiện khác |

**Các ràng buộc bổ sung:**

- Đăng ký công khai luôn tạo tài khoản Attendee; không tin vai trò do client gửi.
- Không cho giảm sức chứa sự kiện xuống dưới số chỗ đã giữ/bán.
- Không cho giảm hạn mức loại vé xuống dưới số vé đã bán.
- Không nhận đáp án quiz qua kênh thời gian thực; đáp án phải đi qua kênh nghiệp vụ để xác thực và tính điểm.
- Điểm quiz do máy chủ tính; không tin thời gian phản hồi do client khai báo.

## 1.6. Yêu cầu chức năng

| Miền nghiệp vụ | Chức năng bắt buộc |
|---|---|
| **Sự kiện và sức chứa** | Tạo/sửa/đọc sự kiện; quản lý phòng, phiên, loại vé; giữ chỗ và giải phóng chỗ nguyên tử; phân công người dẫn |
| **Định danh và đặt vé** | Đăng ký, đăng nhập; phân quyền theo vai trò; đặt vé chống trùng; xem đơn và vé; cấp mã QR động |
| **Soát vé** | Quét mã online; chống trùng; xem lịch sử và thống kê; đồng bộ lượt quét khi mất mạng |
| **Tương tác** | Hỏi đáp có bình chọn; bình chọn có mở/đóng; quiz có trạng thái, chấm điểm và bảng xếp hạng; cập nhật thời gian thực |
| **Trình chiếu phiên** | Màn hình toàn cửa sổ cho người dẫn: slide mở đầu, hỏi đáp, từng bình chọn, quiz và bảng xếp hạng; điều khiển tại chỗ; đổi nền, cỡ chữ, màu nhấn, logo |
| **Phân công người dẫn** | Organizer gán/bỏ gán tài khoản Host theo từng sự kiện; Host chỉ thấy và sửa nội dung sự kiện được gán |
| **Hiển thị quiz** | Người dẫn chọn khán giả thấy đầy đủ câu hỏi và đáp án, hoặc chỉ A/B/C/D |
| **Vận hành** | Kiểm tra sức khoẻ từng dịch vụ; cổng định tuyến, xác thực, giới hạn đăng nhập; chạy toàn hệ thống bằng Docker Compose |

## 1.7. Yêu cầu phi chức năng

| Nhóm | Yêu cầu | Cách đáp ứng trong kiến trúc |
|---|---|---|
| **Hiệu năng** | Soát vé phản hồi dưới một giây; luồng đặt vé không vượt ngân sách hai giây của cổng | Thời gian chờ nội bộ ngắn, cầu dao bảo vệ, cache kết quả kiểm tra quyền tham gia |
| **Độ tin cậy** | Một dịch vụ chết không làm sập toàn hệ thống; không mất đơn, không oversell, không cấp vé trùng | Cơ sở dữ liệu riêng, saga, trạng thái chờ đối soát, worker đối soát, khóa chống trùng |
| **Nhất quán** | Sức chứa và trạng thái vé phải nhất quán | Giao dịch cục bộ và cập nhật có điều kiện; không join chéo cơ sở dữ liệu |
| **Bảo mật** | Chống giả mạo danh tính, giả mạo vé, phát lại mã QR | Xác thực tập trung, phân quyền theo vai trò, chữ ký số và mã ngắn hạn, chống quét trùng |
| **Khả dụng khi mất mạng** | Cổng soát vé vẫn hoạt động khi mạng yếu | Hàng đợi cục bộ phía client và luồng đồng bộ có chống trùng |
| **Khả năng trình chiếu** | Đọc được trên máy chiếu; thao tác nhanh, không phải chuyển sang màn quản trị | Màn hình toàn cửa sổ, ba cỡ chữ, nền sáng/tối, màu nhấn tương phản, phím tắt |
| **Khả năng triển khai** | Chạy toàn hệ thống bằng một lệnh | Dockerfile cho từng dịch vụ và Docker Compose |
| **Khả năng kiểm chứng** | Có hợp đồng giao tiếp và kịch bản lỗi | Đặc tả hợp đồng, bộ kiểm thử theo dịch vụ, kịch bản đo cô lập lỗi |

## 1.8. Phạm vi

**Trong phạm vi:**

- Ba dịch vụ nghiệp vụ: Sự kiện, Vé, Tương tác; một cổng dịch vụ biên.
- Web console cho Staff/Organizer, tài khoản Host và luồng Attendee.
- Màn trình chiếu phiên cho Host/Organizer: slide mở đầu, hỏi đáp, bình chọn, quiz, xếp hạng; tuỳ chỉnh nền, cỡ chữ, màu nhấn và logo.
- Thanh toán mô phỏng: đơn chuyển thẳng sang trạng thái đã xác nhận; không tích hợp cổng thanh toán thật.
- Tương tác thời gian thực qua WebSocket, có cơ chế dự phòng bằng làm mới định kỳ ở phía client.

**Ngoài phạm vi:**

- Ứng dụng di động native hoàn chỉnh (giao diện di động chỉ ở mức đặc tả).
- Import file PowerPoint/PDF vào màn trình chiếu; mỗi phiên dùng bố cục cố định gồm năm loại slide.
- Đồng bộ tuỳ chỉnh trình chiếu giữa nhiều máy; lựa chọn được lưu trên trình duyệt của người dẫn.
- Phân quyền theo từng sự kiện cho Staff, đa tenant.
- Hàng đợi thông điệp (RabbitMQ/Kafka) và hàng đợi lỗi; hệ thống dùng gọi đồng bộ có kiểm soát và saga.
- Thanh toán thật, hóa đơn, hoàn tiền tự động.
- Triển khai Kubernetes hoặc hạ tầng cloud nhiều vùng.

---

# Chương 2 — Thiết kế kiến trúc microservices

## 2.1. Động lực kiến trúc

Kiến trúc được chọn dựa trên bốn động lực chính:

1. **Phân tách theo miền nghiệp vụ.** Sự kiện/sức chứa, vé/soát vé và tương tác phiên có vòng đời và tốc độ thay đổi khác nhau; mỗi miền cần dữ liệu và quy tắc riêng.
2. **Cô lập lỗi tại cổng soát vé.** Một sự cố ở miền tương tác không được làm chậm luồng soát vé; một sự cố ở miền sự kiện không được làm mất vé đã cấp.
3. **Ranh giới giao dịch rõ ràng.** Vé và lượt soát vé phải nằm cùng một dịch vụ để chống soát trùng bằng giao dịch cục bộ; giữ chỗ phải nằm ở dịch vụ sở hữu sức chứa.
4. **Chia việc cho nhóm bốn người.** Mỗi thành viên sở hữu trọn vẹn một dịch vụ/module, giảm xung đột và cho phép giải thích độc lập khi vấn đáp.

**Các mẫu microservices được áp dụng:**

| Mẫu | Áp dụng trong qEvent |
|---|---|
| Database per service | Ba cơ sở dữ liệu độc lập; không join, không khoá ngoại xuyên dịch vụ |
| API Gateway | Cổng dịch vụ là điểm vào duy nhất, xác thực và bảo vệ các dịch vụ phía sau |
| Saga | Luồng đặt vé phối hợp Dịch vụ Vé và Dịch vụ Sự kiện qua các giao dịch cục bộ |
| Compensating transaction | Giải phóng chỗ khi không phát hành được vé |
| Idempotency | Khóa chống trùng và mã thao tác giúp retry an toàn |
| Circuit breaker | Cổng ngắt nhanh khi dịch vụ đích lỗi liên tiếp |
| Eventual consistency | Đơn treo được đối soát định kỳ để đưa về trạng thái cuối |
| Broadcast thời gian thực | Dịch vụ Tương tác đẩy sự kiện tới các client trong cùng phiên |

## 2.2. Sơ đồ kiến trúc tổng thể

```mermaid
flowchart TB
    subgraph Clients["Lớp client"]
        WEB["Web console<br/>Staff · Organizer · Host · Attendee"]
    end

    subgraph Edge["Lớp biên"]
        GW["Cổng dịch vụ<br/>điểm vào duy nhất<br/>xác thực · định tuyến · bảo vệ"]
    end

    subgraph Services["Các dịch vụ nghiệp vụ"]
        ES["Dịch vụ Sự kiện<br/>sự kiện · phòng · phiên<br/>loại vé · giữ chỗ"]
        AS["Dịch vụ Vé<br/>tài khoản · đơn hàng<br/>vé · soát vé"]
        GS["Dịch vụ Tương tác<br/>hỏi đáp · bình chọn · quiz<br/>kênh thời gian thực"]
    end

    subgraph Data["Dữ liệu sở hữu riêng"]
        EDB[("CSDL Sự kiện")]
        ADB[("CSDL Vé")]
        GDB[("CSDL Tương tác")]
        KEYS[("Kho khóa ký QR")]
    end

    WEB -->|"HTTPS / WSS<br/>một cổng công khai"| GW

    GW -->|"quản lý sự kiện,<br/>phòng, phiên"| ES
    GW -->|"đăng nhập, đặt vé,<br/>soát vé"| AS
    GW -->|"hỏi đáp, bình chọn,<br/>quiz"| GS
    GW -->|"kênh thời gian thực"| GS

    ES --- EDB
    AS --- ADB
    GS --- GDB
    AS --- KEYS

    AS -->|"giữ / giải phóng chỗ"| ES
    GS -->|"thông tin phiên"| ES
    GS -->|"xác minh quyền tham gia"| AS
```

**Các nguyên tắc bắt buộc của sơ đồ:**

- Client chỉ biết một địa chỉ công khai là cổng dịch vụ; các dịch vụ nghiệp vụ không mở cổng ra ngoài.
- Mỗi dịch vụ chỉ đọc/ghi cơ sở dữ liệu của mình; không join, không khóa ngoại xuyên dịch vụ.
- Giao tiếp liên dịch vụ chỉ qua kênh nội bộ có xác thực; mã định danh xuyên dịch vụ chỉ là tham chiếu.
- Cổng dịch vụ không chứa luật nghiệp vụ; nó chỉ định tuyến, xác thực, áp chính sách và bảo vệ dịch vụ phía sau.
- Màn trình chiếu là một màn hình của web console, dùng chung dữ liệu và kênh thời gian thực với màn quản trị; nó **không** phải một dịch vụ nghiệp vụ mới.

## 2.3. Phân rã dịch vụ

| Dịch vụ | Miền nghiệp vụ | Trách nhiệm chính | Dữ liệu sở hữu | Vì sao tách |
|---|---|---|---|---|
| **Cổng dịch vụ** | Lớp biên | Điểm vào duy nhất; định tuyến theo nhóm chức năng; xác thực; loại bỏ thông tin danh tính giả mạo; cầu dao; giới hạn đăng nhập; chuyển tiếp kênh thời gian thực | Không sở hữu dữ liệu nghiệp vụ | Tập trung chính sách biên, che giấu cấu trúc nội bộ và bảo vệ dịch vụ phía sau |
| **Dịch vụ Sự kiện** | Sự kiện và sức chứa | Quản lý sự kiện, phòng, phiên, loại vé, phân công người dẫn; kiểm tra thời gian và sức chứa; giữ/giải phóng chỗ nguyên tử | Sự kiện, phòng, phiên, loại vé, lượt giữ chỗ, phân công người dẫn | Là nguồn sự thật duy nhất về sức chứa và cấu hình sự kiện; giữ chỗ cần giao dịch cục bộ |
| **Dịch vụ Vé** | Vé và soát vé | Đăng ký/đăng nhập; saga đặt vé; chống trùng; cấp mã QR động; soát vé chống trùng; đồng bộ lượt quét khi mất mạng | Tài khoản, đơn hàng, vé, lượt soát vé, bản ghi chống trùng | Vé và soát vé cần cùng một giao dịch để chống quét trùng; là nguồn sự thật về ai đã vào cổng |
| **Dịch vụ Tương tác** | Tương tác trong phiên | Hỏi đáp, bình chọn câu hỏi; bình chọn; quiz có trạng thái; bảng xếp hạng; phát sự kiện thời gian thực; kiểm tra quyền tham gia và phân công người dẫn | Câu hỏi, bình chọn, quiz, câu trả lời, kết quả | Có vòng đời và tải khác biệt; lỗi ở đây không được ảnh hưởng đến soát vé |

**Màn trình chiếu không phải dịch vụ riêng.** Nó là một màn hình toàn cửa sổ của web console, gọi đúng các
chức năng của Dịch vụ Tương tác như màn quản trị. Cách này giữ nguyên ba miền nghiệp vụ, không tạo thêm dữ liệu
hay điểm gọi liên dịch vụ, nhưng vẫn cho người dẫn điều khiển phiên ngay trước khán giả.

## 2.4. Vì sao chia như vậy?

### 2.4.1. Ranh giới theo miền

- **Sự kiện** là nguồn sự thật duy nhất về “sự kiện có gì, còn bao nhiêu chỗ và ai được dẫn phiên”. Mọi thay đổi sức chứa, hạn mức, phiên và phân công người dẫn đều nằm ở đây.
- **Vé** là nguồn sự thật duy nhất về “ai có vé và ai đã vào cổng”. Vé và lượt soát vé nằm cùng dịch vụ để thao tác soát vé vẫn là giao dịch cục bộ.
- **Tương tác** là nguồn sự thật duy nhất về “mọi người tương tác thế nào trong phiên”. Dịch vụ này không có quyền ghi vào dữ liệu vé hay sự kiện, nhưng hỏi Dịch vụ Sự kiện xem người dẫn có được phân công đúng sự kiện hay không.

### 2.4.2. Ranh giới giao dịch

- Giữ chỗ và kiểm tra sức chứa phải nguyên tử → đặt trong Dịch vụ Sự kiện, với các cập nhật có điều kiện trong cùng giao dịch.
- Xác nhận đơn và phát hành vé phải nguyên tử → đặt trong Dịch vụ Vé.
- Chống soát trùng cần chuyển trạng thái vé có điều kiện → đặt trong Dịch vụ Vé, nơi sở hữu vé.

Nếu gộp vé và sự kiện vào một cơ sở dữ liệu dùng chung, nhóm sẽ có giao dịch đơn giản hơn nhưng mất ranh giới dữ liệu
và không còn đáp ứng yêu cầu “mỗi dịch vụ có dữ liệu riêng”.

### 2.4.3. Vì sao không tách thêm dịch vụ?

- **Không tách dịch vụ định danh** vì chỉ phục vụ Dịch vụ Vé và không có dữ liệu nghiệp vụ độc lập; tách ra sẽ tạo thêm một điểm gọi trong mọi yêu cầu mà không tăng giá trị.
- **Không tách dịch vụ thông báo/truyền thông** vì chưa có nghiệp vụ tương ứng trong phạm vi bài tập.
- **Không tách dịch vụ trình chiếu** vì màn trình chiếu chỉ đọc/ghi cùng dữ liệu tương tác. Tách ra sẽ tạo thêm một kết nối thời gian thực và một điểm gọi, trong khi không có dữ liệu riêng để sở hữu.
- Ba dịch vụ nghiệp vụ là mức tối thiểu đáp ứng yêu cầu nhóm 3–4 người, đồng thời giữ số lượng điểm gọi liên dịch vụ trong tầm kiểm soát.

### 2.4.4. Vì sao có cổng dịch vụ?

- Che giấu cấu trúc nội bộ; client chỉ cần một địa chỉ.
- Tập trung xác thực và loại bỏ thông tin danh tính do client tự khai trước khi yêu cầu vào dịch vụ.
- Áp dụng cầu dao, thời gian chờ và giới hạn tần suất tại một chỗ.
- Chuyển tiếp kênh thời gian thực để realtime đi qua cùng điểm vào.

## 2.5. Mô hình miền nghiệp vụ

Các lược đồ dưới đây mô hình hóa **thực thể và quan hệ nghiệp vụ**, không đi vào thuộc tính kỹ thuật hay
phương thức cài đặt. Mỗi thực thể thuộc đúng một miền và chỉ được ghi bởi dịch vụ sở hữu miền đó.

### 2.5.1. Miền Sự kiện và sức chứa

```mermaid
classDiagram
    direction LR

    class Event
    class Room
    class Session
    class TicketType
    class Reservation
    class HostAssignment

    Event "1" *-- "0..*" Room : có
    Event "1" *-- "0..*" Session : có
    Event "1" *-- "0..*" TicketType : bán
    Event "1" *-- "0..*" HostAssignment : phân công
    TicketType "1" o-- "0..*" Reservation : giữ chỗ
```

| Thực thể | Ý nghĩa nghiệp vụ |
|---|---|
| **Event** | Sự kiện: tên, địa điểm, thời gian, sức chứa tối đa, số chỗ đã giữ |
| **Room** | Phòng/khu vực thuộc một sự kiện |
| **Session** | Phiên trong sự kiện: tiêu đề, người trình bày, thời gian, trạng thái đang diễn ra |
| **TicketType** | Loại vé: tên, giá, hạn mức, số vé đã bán |
| **Reservation** | Lượt giữ chỗ theo mã thao tác; có thể được giải phóng khi bồi hoàn |
| **HostAssignment** | Phân công một tài khoản Host vào một sự kiện |

**Bất biến nghiệp vụ:**

| Thực thể | Bất biến |
|---|---|
| Event | Thời gian bắt đầu trước thời gian kết thúc; sự kiện mới không bắt đầu trong quá khứ |
| Event | Số chỗ đã giữ không vượt sức chứa tối đa |
| Event | Không giảm sức chứa xuống dưới số chỗ đã giữ |
| TicketType | Số vé đã bán không vượt hạn mức |
| TicketType | Không giảm hạn mức xuống dưới số vé đã bán |
| Session | Thời gian bắt đầu trước thời gian kết thúc |
| Reservation | Mã thao tác là duy nhất; lượt đã giải phóng không được tái sử dụng |
| HostAssignment | Một cặp sự kiện–người dùng là duy nhất |

### 2.5.2. Miền Vé và soát vé

```mermaid
classDiagram
    direction LR

    class User
    class Order
    class Ticket
    class CheckinRecord
    class IdempotencyRecord

    User "1" --> "0..*" Order : đặt
    User "1" --> "0..*" Ticket : sở hữu
    Order "1" *-- "1..*" Ticket : cấp
    Order "1" -- "0..1" IdempotencyRecord : chống trùng
    Ticket "1" --> "0..*" CheckinRecord : ghi nhận
```

| Thực thể | Ý nghĩa nghiệp vụ |
|---|---|
| **User** | Tài khoản người dùng với một vai trò toàn cục |
| **Order** | Đơn đặt vé: người đặt, sự kiện, loại vé, số lượng, trạng thái, mã thao tác |
| **Ticket** | Vé điện tử thuộc một đơn; có khóa bí mật riêng để sinh mã QR |
| **CheckinRecord** | Lượt soát vé: vé, người quét, thời điểm, thiết bị, nguồn online/offline |
| **IdempotencyRecord** | Bản ghi chống trùng theo người dùng và khóa yêu cầu |

**Bất biến nghiệp vụ:**

| Thực thể | Bất biến |
|---|---|
| User | Email là duy nhất; vai trò do hệ thống gán, không do client tự khai |
| Order | Mã thao tác là duy nhất; trạng thái chỉ chuyển theo luồng hợp lệ |
| Order | Một khóa chống trùng chỉ gắn với một nội dung yêu cầu |
| Ticket | Mỗi vé chỉ được soát thành công một lần |
| Ticket | Vé phải thuộc đúng sự kiện và đơn đã xác nhận |
| CheckinRecord | Mỗi lượt quét có khóa chống trùng riêng; đồng bộ lại không tạo bản ghi mới |

### 2.5.3. Miền Tương tác trong phiên

```mermaid
classDiagram
    direction LR

    class Question
    class QuestionVote
    class Poll
    class PollOption
    class PollVote
    class QuizGame
    class QuizQuestion
    class QuizAnswer

    Question "1" *-- "0..*" QuestionVote : nhận
    Poll "1" *-- "2..10" PollOption : gồm
    PollOption "1" *-- "0..*" PollVote : nhận
    QuizGame "1" *-- "0..*" QuizQuestion : chứa
    QuizQuestion "1" *-- "0..*" QuizAnswer : nhận
```

| Thực thể | Ý nghĩa nghiệp vụ |
|---|---|
| **Question** | Câu hỏi trong phiên; có thể sửa, xoá mềm và khôi phục |
| **QuestionVote** | Lượt bình chọn câu hỏi của một người |
| **Poll** | Cuộc bình chọn trong phiên; có trạng thái mở/đóng |
| **PollOption** | Phương án của bình chọn; có bộ đếm phiếu |
| **PollVote** | Phiếu của một người cho một phương án |
| **QuizGame** | Ván quiz của một phiên; có trạng thái và câu hỏi hiện tại |
| **QuizQuestion** | Câu hỏi quiz: nội dung, phương án, đáp án đúng, thời gian, mốc bắt đầu |
| **QuizAnswer** | Câu trả lời của một người; điểm và thời gian phản hồi do máy chủ tính |

**Bất biến nghiệp vụ:**

| Thực thể | Bất biến |
|---|---|
| QuestionVote | Một người chỉ bình chọn một lần cho một câu hỏi |
| Poll | Có từ 2 đến 10 phương án; trạng thái mở/đóng do người dẫn điều khiển |
| PollVote | Một người có tối đa một phiếu trong một bình chọn |
| QuizGame | Mỗi phiên có tối đa một ván quiz |
| QuizQuestion | Thứ tự câu hỏi là duy nhất trong ván; đáp án đúng không lộ trước khi công bố |
| QuizAnswer | Một người chỉ trả lời một lần cho mỗi câu hỏi; điểm do máy chủ tính |

## 2.6. Giao tiếp liên dịch vụ

### 2.6.1. Nguyên tắc giao tiếp

Hệ thống dùng **gọi đồng bộ có kiểm soát** cho các luồng cần kết quả ngay, và **kênh thời gian thực** cho việc
phát sự kiện một chiều. Không có hàng đợi thông điệp trong phạm vi hiện tại.

| Luồng gọi | Mục đích | Thời gian chờ | Xử lý khi lỗi |
|---|---|---|---|
| Dịch vụ Vé → Dịch vụ Sự kiện | Giữ chỗ khi đặt vé | Ngắn, không thử lại mù quáng | Từ chối nghiệp vụ → đơn thất bại; lỗi hạ tầng → chờ đối soát |
| Dịch vụ Vé → Dịch vụ Sự kiện | Giải phóng chỗ khi bồi hoàn | Ngắn | Giữ trạng thái đang bồi hoàn và để worker thử lại |
| Dịch vụ Tương tác → Dịch vụ Sự kiện | Kiểm tra phiên có đang diễn ra | Ngắn | Báo lỗi tạm thời, không coi phiên là đã đóng |
| Dịch vụ Tương tác → Dịch vụ Vé | Kiểm tra người dùng đã soát vé | Ngắn | Báo lỗi tạm thời, không coi người dùng là chưa soát vé |

**Nguyên tắc chung:**

- Mọi lời gọi nội bộ đều được xác thực bằng một cơ chế riêng, không dùng danh tính của người dùng cuối.
- Thời gian chờ ngắn hơn ngân sách của cổng dịch vụ để tránh giữ kết nối quá lâu.
- Chỉ thử lại khi lỗi là tạm thời và thao tác an toàn; lỗi nghiệp vụ không được thử lại.
- Lỗi hạ tầng phải được phân biệt với từ chối nghiệp vụ. Ví dụ: không được biến “không kiểm tra được quyền tham gia” thành “người dùng chưa soát vé”.
- Kết quả kiểm tra quyền tham gia chỉ được cache khi dương tính, trong thời gian ngắn, để không khóa oan người vừa soát vé.

### 2.6.2. Saga đặt vé

Saga gồm hai giao dịch cục bộ: tạo/xác nhận đơn ở Dịch vụ Vé và giữ chỗ ở Dịch vụ Sự kiện. Không có giao dịch
phân tán; thay vào đó, hệ thống dùng **mã thao tác duy nhất**, **khóa chống trùng**, **bồi hoàn** và **đối soát**
để đưa hệ thống về trạng thái nhất quán.

#### Luồng thành công

```mermaid
sequenceDiagram
    autonumber
    participant A as Người tham dự
    participant G as Cổng dịch vụ
    participant V as Dịch vụ Vé
    participant S as Dịch vụ Sự kiện
    participant DV as CSDL Vé
    participant DS as CSDL Sự kiện

    A->>G: Gửi yêu cầu đặt vé kèm khóa chống trùng
    G->>G: Xác thực danh tính và làm sạch thông tin
    G->>V: Chuyển yêu cầu
    V->>DV: Kiểm tra khóa chống trùng
    DV-->>V: Chưa có bản ghi
    V->>DV: Tạo đơn Chờ xử lý và mã thao tác
    V->>S: Yêu cầu giữ chỗ kèm mã thao tác
    S->>DS: Kiểm tra sức chứa và hạn mức loại vé
    DS-->>S: Còn chỗ
    S->>DS: Giữ chỗ nguyên tử
    DS-->>S: Thành công
    S-->>V: Xác nhận giữ chỗ và đơn giá
    V->>DV: Xác nhận đơn và phát hành vé
    DV-->>V: Vé đã phát hành
    V-->>G: Đơn và danh sách vé
    G-->>A: Hiển thị vé điện tử
```

#### Các nhánh thất bại và bồi hoàn

```mermaid
sequenceDiagram
    autonumber
    participant A as Người tham dự
    participant V as Dịch vụ Vé
    participant S as Dịch vụ Sự kiện
    participant DV as CSDL Vé

    A->>V: Yêu cầu đặt vé
    V->>DV: Tạo đơn Chờ xử lý
    V->>S: Yêu cầu giữ chỗ

    alt Hết chỗ hoặc yêu cầu không hợp lệ
        S-->>V: Từ chối nghiệp vụ
        V->>DV: Đánh dấu đơn Thất bại
        V-->>A: Thông báo hết chỗ, không phát hành vé
    else Không rõ kết quả do lỗi hạ tầng
        S--xV: Không phản hồi hoặc lỗi hạ tầng
        V->>DV: Chuyển đơn sang Chờ đối soát
        V-->>A: Thông báo đơn đang được xử lý
        Note over V,S: Worker đối soát thử lại với cùng mã thao tác
    else Đã giữ chỗ nhưng phát hành vé lỗi
        V->>DV: Chuyển đơn sang Đang bồi hoàn
        V->>S: Yêu cầu giải phóng chỗ
        S-->>V: Đã giải phóng
        V->>DV: Đánh dấu đơn Thất bại
        V-->>A: Thông báo không thể hoàn tất đơn
    end
```

#### Worker đối soát

Worker chạy định kỳ, tìm các đơn ở trạng thái **Chờ đối soát** hoặc **Đang bồi hoàn**. Mỗi đơn được “thuê”
trong một khoảng thời gian ngắn để hai worker không xử lý cùng một đơn. Nếu xử lý lỗi, worker trả quyền xử lý
ngay để lượt sau nhặt lại sớm.

```mermaid
flowchart TD
    T([Định kỳ]) --> A["Tìm đơn Chờ đối soát<br/>hoặc Đang bồi hoàn"]
    A --> B{"Có đơn?"}
    B -- Không --> Z([Kết thúc lượt])
    B -- Có --> C["Giành quyền xử lý<br/>bằng thời hạn thuê ngắn"]
    C --> D{"Giành được?"}
    D -- Không --> A
    D -- Có --> E{"Đơn đang bồi hoàn?"}
    E -- Có --> F["Yêu cầu Dịch vụ Sự kiện<br/>giải phóng chỗ"]
    F --> G{"Giải phóng thành công?"}
    G -- Có --> H["Đánh dấu đơn Thất bại"] --> A
    G -- Không --> I["Giữ nguyên để thử lại"] --> A
    E -- Không --> J["Thử lại giữ chỗ<br/>với cùng mã thao tác"]
    J --> K{"Kết quả"}
    K -- "Thành công" --> L["Xác nhận đơn và phát hành vé"] --> A
    K -- "Bị từ chối" --> M["Đánh dấu đơn Thất bại"] --> A
    K -- "Lỗi hạ tầng" --> I
```

**Bảng trách nhiệm trong saga:**

| Bước | Dịch vụ | Hành động | Khi lỗi |
|---|---|---|---|
| 1 | Vé | Tạo đơn chờ xử lý, sinh mã thao tác, ghi bản ghi chống trùng | Không tạo đơn mới nếu khóa đã dùng |
| 2 | Vé | Gọi Dịch vụ Sự kiện giữ chỗ | Lỗi nghiệp vụ → đơn thất bại; lỗi hạ tầng → chờ đối soát |
| 3 | Sự kiện | Kiểm tra mã thao tác, loại vé, sự kiện; giữ chỗ nguyên tử | Từ chối nếu hết chỗ hoặc dữ liệu không khớp |
| 4 | Sự kiện | Trả xác nhận giữ chỗ và đơn giá | Không giữ chỗ lần hai nếu cùng mã thao tác |
| 5 | Vé | Xác nhận đơn, phát hành vé | Nếu phát hành lỗi → chuyển sang bồi hoàn |
| 6 | Vé → Sự kiện | Giải phóng chỗ khi bồi hoàn | Lỗi → giữ trạng thái và để worker thử lại |
| 7 | Worker | Đối soát đơn treo, thử lại hoặc bồi hoàn | Lỗi → trả quyền xử lý, thử lại lượt sau |

### 2.6.3. Xác minh quyền tham gia

Dịch vụ Tương tác không sở hữu dữ liệu vé, nên phải hỏi Dịch vụ Vé xem người dùng đã soát vé đúng sự kiện chưa.
Đồng thời, dịch vụ này hỏi Dịch vụ Sự kiện xem phiên có đang diễn ra không.

```mermaid
sequenceDiagram
    autonumber
    participant A as Người dùng
    participant T as Dịch vụ Tương tác
    participant S as Dịch vụ Sự kiện
    participant V as Dịch vụ Vé

    A->>T: Gửi thao tác tương tác
    T->>S: Hỏi thông tin phiên
    alt Phiên không tồn tại
        S-->>T: Không tìm thấy
        T-->>A: Từ chối: phiên không tồn tại
    else Dịch vụ Sự kiện lỗi hoặc quá thời gian
        S--xT: Lỗi hạ tầng
        T-->>A: Báo lỗi tạm thời
    else Phiên tồn tại
        S-->>T: Thông tin phiên và trạng thái đang diễn ra
        alt Phiên chưa diễn ra
            T-->>A: Từ chối: phiên chưa mở
        else Phiên đang diễn ra
            T->>V: Hỏi người dùng đã soát vé đúng sự kiện chưa
            alt Dịch vụ Vé lỗi hoặc quá thời gian
                V--xT: Lỗi hạ tầng
                T-->>A: Báo lỗi tạm thời, không coi là chưa soát vé
            else Chưa soát vé
                V-->>T: Chưa soát vé
                T-->>A: Từ chối: chưa soát vé
            else Đã soát vé
                V-->>T: Đã soát vé
                T->>T: Ghi dữ liệu và phát sự kiện thời gian thực
                T-->>A: Thành công
            end
        end
    end
```

**Quy ước quan trọng:**

- Kết quả kiểm tra dương tính được cache ngắn hạn (khoảng 60 giây) để giảm tải gọi chéo.
- Kết quả âm tính **không** được cache, để người vừa soát vé có thể tương tác ngay.
- Mã sự kiện dùng để kiểm tra quyền được lấy từ thông tin phiên do máy chủ xác định, không lấy từ dữ liệu client gửi.
- Lỗi hạ tầng được trả về là lỗi tạm thời; tuyệt đối không biến thành “chưa soát vé”.

### 2.6.4. Kênh thời gian thực

Hệ thống dùng WebSocket để đẩy sự kiện một chiều từ máy chủ tới client. Client gửi thao tác ghi qua kênh
nghiệp vụ thông thường; kênh thời gian thực chỉ dùng để nhận cập nhật.

```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant G as Cổng dịch vụ
    participant T as Dịch vụ Tương tác

    C->>G: Mở kênh thời gian thực kèm token
    G->>G: Xác thực token
    alt Token không hợp lệ
        G-->>C: Đóng kết nối
    end
    G->>T: Mở kênh tới dịch vụ
    C->>T: Tham gia phòng của phiên hoặc ván quiz
    T->>T: Nếu là Host, kiểm tra phân công sự kiện
    alt Host không được phân công
        T-->>C: Từ chối tham gia
    else Hợp lệ
        T-->>C: Xác nhận tham gia
        T-->>C: Đẩy câu hỏi mới, lượt bình chọn,<br/>trạng thái bình chọn, trạng thái quiz
    end
    C->>G: Đóng kết nối
    G->>T: Đóng kênh
    T->>T: Huỷ đăng ký phòng
```

**Ghi chú:**

- Đáp án quiz **không** đi qua kênh thời gian thực; client phải gửi qua kênh nghiệp vụ để máy chủ xác thực và tính điểm.
- Khi kênh thời gian thực không kết nối được hoặc rớt quá lâu, client chuyển sang làm mới dữ liệu định kỳ.
- Màn trình chiếu dùng cùng kênh và cùng dữ liệu với màn quản trị.

### 2.6.5. Cấp mã QR động và soát vé

Mã QR được tạo từ ba lớp bảo vệ: **chữ ký số** trên nội dung, **mã ngắn hạn theo thời gian** và **trạng thái vé**
được kiểm tra tại thời điểm quét. Mỗi vé có khóa bí mật riêng; khóa này không bao giờ rời khỏi dịch vụ.

#### Cấp mã QR

```mermaid
sequenceDiagram
    autonumber
    participant A as Người tham dự
    participant G as Cổng dịch vụ
    participant V as Dịch vụ Vé
    participant K as Kho khóa ký

    A->>G: Mở vé và yêu cầu mã QR
    G->>V: Chuyển yêu cầu sau khi xác thực
    V->>V: Kiểm tra chủ vé, trạng thái vé và đơn
    alt Vé không hợp lệ
        V-->>A: Từ chối hiển thị mã
    else Vé hợp lệ
        V->>V: Sinh mã ngắn hạn 30 giây từ khóa bí mật của vé
        V->>K: Ký nội dung bằng khóa riêng
        K-->>V: Chữ ký số
        V-->>A: Mã QR, thời hạn và trạng thái vé
        A->>A: Vẽ QR và tự làm mới trước khi hết hạn
    end
```

#### Soát vé

```mermaid
sequenceDiagram
    autonumber
    participant S as Nhân viên soát vé
    participant G as Cổng dịch vụ
    participant V as Dịch vụ Vé
    participant D as CSDL Vé

    S->>G: Gửi mã QR, cổng và mã thiết bị
    G->>V: Chuyển yêu cầu sau khi xác thực
    V->>V: Kiểm tra vai trò nhân viên
    V->>V: Xác minh chữ ký, thời hạn, sự kiện và đơn hàng
    alt Mã không hợp lệ
        V-->>S: Từ chối: mã không hợp lệ
    else Mã hợp lệ
        V->>V: Kiểm tra mã ngắn hạn hiện tại và bước trước
        alt Mã ngắn hạn sai
            V-->>S: Từ chối: mã không hợp lệ
        else Mã đúng
            V->>D: Chuyển vé sang Đã soát vé<br/>với điều kiện vé chưa được soát
            alt Vé đã được soát
                D-->>V: Không cập nhật được
                V->>D: Đọc lại vé
                V-->>S: Từ chối quét trùng, kèm lần soát trước
            else Cập nhật thành công
                V->>D: Ghi nhận lượt soát vé
                V-->>S: Thành công, hiển thị tên người tham dự
            end
        end
    end
```

**Vì sao chống được gian lận:**

- Ảnh chụp màn hình cũ không dùng được vì mã hết hạn sau tối đa 30 giây.
- Sửa nội dung mã sẽ làm chữ ký không còn hợp lệ.
- Dùng mã của vé khác hoặc sự kiện khác sẽ bị từ chối khi đối chiếu.
- Hai nhân viên quét cùng một vé gần như đồng thời: chỉ một giao dịch chuyển được vé sang trạng thái đã soát; giao dịch còn lại bị từ chối.

### 2.6.6. Đồng bộ lượt quét khi mất mạng

```mermaid
sequenceDiagram
    autonumber
    participant S as Nhân viên
    participant W as Web console
    participant G as Cổng dịch vụ
    participant V as Dịch vụ Vé
    participant D as CSDL Vé

    S->>W: Quét mã khi mất mạng
    W->>W: Lưu lượt quét vào hàng đợi cục bộ
    S->>W: Bấm đồng bộ khi có mạng
    W->>G: Gửi danh sách lượt quét kèm sự kiện
    G->>V: Chuyển yêu cầu sau khi xác thực
    V->>V: Sắp xếp theo thời điểm quét thật
    loop Từng lượt quét
        V->>D: Kiểm tra vé và khóa chống trùng
        alt Lượt quét bị trùng
            V->>V: Ghi nhận trùng, bỏ qua
        else Vé còn hiệu lực
            V->>D: Chuyển vé sang Đã soát vé
            V->>D: Ghi nhận lượt quét ngoại tuyến
        else Vé đã được soát
            V->>V: So sánh thời điểm, giữ lượt sớm nhất<br/>và ghi nhận xung đột
        else Vé không hợp lệ
            V->>V: Ghi nhận lỗi cho lượt quét
        end
    end
    V-->>W: Kết quả từng lượt
    W-->>S: Hiển thị đồng bộ, trùng, xung đột hoặc lỗi
```

**Nguyên tắc “lượt quét sớm nhất thắng”:** nếu hai lượt quét cùng một vé được đồng bộ, hệ thống giữ thời điểm
soát vé sớm hơn. Điều này phản ánh đúng thứ tự thực tế tại cổng và tránh việc đồng bộ muộn làm sai lệch dữ liệu.

## 2.7. Kiến trúc dữ liệu

### 2.7.1. Database-per-service

Hệ thống dùng ba cơ sở dữ liệu vật lý độc lập, mỗi dịch vụ sở hữu một cơ sở dữ liệu và không có khóa ngoại
xuyên cơ sở dữ liệu.

```mermaid
flowchart LR
    subgraph EventDB["CSDL Sự kiện"]
        E1[Event]
        E2[Room]
        E3[Session]
        E4[TicketType]
        E5[Reservation]
        E6[HostAssignment]
    end

    subgraph TicketDB["CSDL Vé"]
        T1[User]
        T2[Order]
        T3[Ticket]
        T4[CheckinRecord]
        T5[IdempotencyRecord]
    end

    subgraph EngagementDB["CSDL Tương tác"]
        G1[Question]
        G2[QuestionVote]
        G3[Poll]
        G4[PollOption]
        G5[PollVote]
        G6[QuizGame]
        G7[QuizQuestion]
        G8[QuizAnswer]
    end

    T2 -.->|"mã sự kiện, mã loại vé"| E1
    T3 -.->|"mã sự kiện, mã loại vé"| E1
    G1 -.->|mã phiên| E3
    G3 -.->|mã phiên| E3
    G6 -.->|mã phiên| E3
    E6 -.->|mã người dùng| T1
```

> Các đường nét đứt là **tham chiếu logic bằng mã định danh**, không phải khóa ngoại. Không dịch vụ nào join
> hai cơ sở dữ liệu; mọi nhu cầu dữ liệu chéo đều đi qua kênh nội bộ.

| Dịch vụ | Cơ sở dữ liệu | Thực thể sở hữu | Quyền truy cập |
|---|---|---|---|
| Sự kiện | CSDL Sự kiện | Event, Room, Session, TicketType, Reservation, HostAssignment | Chỉ Dịch vụ Sự kiện đọc/ghi |
| Vé | CSDL Vé | User, Order, Ticket, CheckinRecord, IdempotencyRecord | Chỉ Dịch vụ Vé đọc/ghi |
| Tương tác | CSDL Tương tác | Question, QuestionVote, Poll, PollOption, PollVote, QuizGame, QuizQuestion, QuizAnswer | Chỉ Dịch vụ Tương tác đọc/ghi |

### 2.7.2. Quy ước dữ liệu

- Không khóa ngoại xuyên dịch vụ; mã sự kiện, mã phiên, mã vé chỉ là tham chiếu.
- Không dịch vụ nào truy cập cơ sở dữ liệu của dịch vụ khác.
- Mỗi dịch vụ tự quản lý thay đổi cấu trúc dữ liệu và chạy cập nhật khi khởi động.
- Nhất quán trong một dịch vụ là giao dịch ACID; nhất quán xuyên dịch vụ là **nhất quán cuối** thông qua saga, chống trùng và đối soát.
- Các bộ đếm sức chứa và số vé đã bán được cập nhật bằng lệnh có điều kiện, không đọc rồi ghi.
- Dữ liệu bị xoá mềm vẫn giữ lại để khôi phục và không làm mất lượt bình chọn.

### 2.7.3. Đánh đổi dữ liệu

| Quyết định | Lợi ích | Đánh đổi |
|---|---|---|
| Cơ sở dữ liệu riêng từng dịch vụ | Ranh giới rõ, cô lập lỗi, triển khai độc lập | Không join/giao dịch xuyên dịch vụ; phải dùng saga và đối soát |
| Không dùng hàng đợi thông điệp | Ít hạ tầng, dễ demo, phù hợp phạm vi bài tập | Phụ thuộc độ sẵn sàng của dịch vụ gọi; cần worker bù trừ |
| Cache kết quả dương khi kiểm tra quyền tham gia | Giảm tải gọi chéo, không khóa oan người vừa soát vé | Có thể chấp nhận quyền tham gia trong tối đa 60 giây |
| Lưu bản ghi chống trùng trong cơ sở dữ liệu | Chống tạo đơn/vé trùng khi retry | Cần dọn bản ghi cũ và xử lý tranh chấp khi hai yêu cầu đến cùng lúc |

## 2.8. Công nghệ sử dụng

| Lớp | Công nghệ | Lý do chọn |
|---|---|---|
| Runtime | Bun + TypeScript | Khởi động nhanh, kiểm thử tích hợp sẵn, kiểu tĩnh giảm lỗi hợp đồng |
| Framework dịch vụ | ElysiaJS | Nhẹ, hỗ trợ kiểm tra dữ liệu và WebSocket; phù hợp dịch vụ nhỏ |
| Cổng dịch vụ | ElysiaJS + cầu dao | Định tuyến, xác thực, cầu dao và chuyển tiếp WebSocket trong cùng runtime |
| ORM / cơ sở dữ liệu | Prisma + PostgreSQL | Cập nhật cấu trúc rõ ràng, giao dịch và cập nhật có điều kiện; PostgreSQL khóa hàng tốt cho bài toán giữ chỗ |
| Xác thực | JWT | Cổng và từng dịch vụ đều xác thực; vai trò và danh tính lấy từ token |
| Vé động | RSA-SHA256 + TOTP | Chống chụp màn hình và phát lại; khóa riêng lưu ngoài mã nguồn |
| Thời gian thực | WebSocket | Đẩy câu hỏi, bình chọn và trạng thái quiz tức thời |
| Web console | React + Vite + TanStack Query | Tách tính năng, cache và làm mới rõ ràng; quét QR trên trình duyệt |
| Trình chiếu | React toàn màn hình + CSS scale + Fullscreen API | Dùng chung dữ liệu tương tác, không thêm dịch vụ; chữ co giãn theo cỡ |
| Giao diện | shadcn/Radix + Tailwind | Thành phần truy cập tốt, kiểm soát style và lint |
| Hợp đồng giao tiếp | OpenAPI | Đặc tả hợp đồng, sinh client và kiểm tra lệch hợp đồng |
| Đóng gói | Docker + Docker Compose | Một lệnh chạy ba cơ sở dữ liệu, ba dịch vụ, cổng và web |
| Kiểm thử | Kiểm thử đơn vị, tích hợp, giao diện và đầu cuối | Kiểm chứng luồng nghiệp vụ, hợp đồng và kịch bản lỗi |

## 2.9. Triển khai và vận hành

```mermaid
flowchart TB
    U["Người dùng"]

    subgraph Host["Môi trường Docker Compose"]
        subgraph Public["Lớp công khai"]
            WEB["Web console"]
            GW["Cổng dịch vụ"]
        end

        subgraph Private["Mạng nội bộ"]
            ES["Dịch vụ Sự kiện"]
            AS["Dịch vụ Vé"]
            GS["Dịch vụ Tương tác"]
            EDB[("CSDL Sự kiện")]
            ADB[("CSDL Vé")]
            GDB[("CSDL Tương tác")]
            KEYS[("Kho khóa ký QR")]
        end

        WEB --> GW
        GW --> ES
        GW --> AS
        GW --> GS
        ES --- EDB
        AS --- ADB
        GS --- GDB
        AS --- KEYS
    end

    U --> WEB
    U --> GW
```

- Chỉ web console và cổng dịch vụ được công khai; các dịch vụ và cơ sở dữ liệu chỉ nằm trong mạng nội bộ.
- Màn trình chiếu chạy trong chính web console, không thêm container hay cổng mới.
- Mỗi dịch vụ có kiểm tra sức khoẻ riêng; cổng có kiểm tra tổng hợp trạng thái các dịch vụ phía sau và trạng thái cầu dao.
- Mỗi dịch vụ có Dockerfile riêng và chạy cập nhật cấu trúc dữ liệu khi khởi động.
- Dữ liệu và khóa ký QR được giữ trong volume riêng.
- Biến môi trường tách khỏi mã nguồn; không commit bí mật thật.
- Trong phạm vi Docker Compose, địa chỉ các dịch vụ được cấu hình qua biến môi trường; hệ thống chưa có cơ chế khám phá dịch vụ động.

## 2.10. Độ tin cậy và bảo mật

### 2.10.1. Cơ chế bảo vệ chính

| Cơ chế | Vị trí | Tác dụng |
|---|---|---|
| Khóa chống trùng + dấu vân tay nội dung | Dịch vụ Vé | Retry an toàn, không tạo đơn trùng |
| Mã thao tác duy nhất | Dịch vụ Sự kiện | Giữ chỗ replay được, không trừ sức chứa hai lần |
| Saga + trạng thái chờ đối soát | Dịch vụ Vé ↔ Sự kiện | Không mất đơn khi không rõ kết quả |
| Worker đối soát + thời hạn thuê | Dịch vụ Vé | Tự chữa đơn kẹt, tránh hai worker xử lý cùng đơn |
| Thời gian chờ ngắn + thử lại có chọn lọc | Các client nội bộ | Phân biệt lỗi nghiệp vụ với lỗi hạ tầng |
| Cầu dao theo dịch vụ | Cổng dịch vụ | Ngăn lỗi dây chuyền; trả lỗi nhanh khi dịch vụ phía sau chết |
| Xác thực tập trung + loại bỏ danh tính giả mạo | Cổng và dịch vụ | Không tin thông tin danh tính do client tự khai |
| Vai trò Host tách khỏi Staff/Organizer | Dịch vụ Vé + Tương tác | Host điều khiển phiên nhưng không đọc/ghi đơn hàng, vé, sức chứa hay cấu hình sự kiện |
| Phân công người dẫn theo sự kiện | Dịch vụ Sự kiện + Tương tác | Host chỉ mở/sửa được sự kiện được phân công |
| Xác thực nội bộ giữa dịch vụ | Các kênh nội bộ | Chặn gọi trực tiếp trái phép |
| Chữ ký số + mã ngắn hạn 30 giây | Dịch vụ Vé | Chống vé giả, vé chụp màn hình, phát lại |
| Chuyển trạng thái vé có điều kiện | Dịch vụ Vé | Chống soát trùng tuyệt đối |
| Đồng bộ lượt quét ngoại tuyến | Web console + Dịch vụ Vé | Cổng vẫn hoạt động khi mạng yếu |

### 2.10.2. Luồng biên tại cổng dịch vụ

```mermaid
flowchart TD
    S([Client gửi yêu cầu]) --> A["Gán mã yêu cầu và xác định địa chỉ client"]
    A --> B{"Là đăng nhập hoặc đăng ký?"}
    B -- Có --> C{"Vượt giới hạn tần suất?"}
    C -- Có --> C1["Từ chối: quá nhiều lần thử"] --> Z([Kết thúc])
    C -- Không --> D["Xác định dịch vụ đích"]
    B -- Không --> D
    D --> E["Loại bỏ thông tin danh tính giả mạo"]
    E --> F["Xác thực token nếu có"]
    F --> G{"Token hợp lệ?"}
    G -- Không --> G1["Từ chối: chưa xác thực"] --> Z
    G -- Có --> H["Gọi dịch vụ đích qua cầu dao<br/>với thời gian chờ ngắn"]
    H --> I{"Kết quả"}
    I -- "Thành công" --> J["Trả kết quả và ghi log"] --> Z
    I -- "Cầu dao mở" --> K["Báo dịch vụ tạm thời không sẵn sàng"] --> Z
    I -- "Quá thời gian" --> L["Báo hết thời gian chờ"] --> Z
```

- Cổng giới hạn số lần đăng nhập sai và số lần đăng ký trong một khoảng thời gian.
- Cổng gắn mã yêu cầu để đối chiếu log giữa các dịch vụ.
- Cổng loại bỏ các thông tin danh tính do client gửi lên rồi mới gắn lại thông tin đã xác thực từ token.
- Cầu dao chuyển sang trạng thái mở khi dịch vụ đích lỗi liên tiếp; các yêu cầu sau bị từ chối nhanh thay vì chờ.
- Log JSON ghi mã yêu cầu, dịch vụ đích, thời gian xử lý và kết quả để hỗ trợ điều tra.

### 2.10.3. Bảo mật theo lớp

| Lớp | Biện pháp |
|---|---|
| Danh tính | Xác thực tập trung; vai trò lấy từ token; không tin vai trò do client khai |
| Phân quyền | Kiểm tra vai trò tại cổng và tại dịch vụ; Host bị giới hạn theo sự kiện |
| Giao tiếp nội bộ | Xác thực riêng giữa các dịch vụ; không công khai cổng nội bộ |
| Vé | Chữ ký số, mã ngắn hạn, khóa bí mật riêng cho từng vé |
| Soát vé | Kiểm tra chủ thể, sự kiện, trạng thái đơn, thời hạn mã và chống trùng |
| Dữ liệu | Mỗi dịch vụ sở hữu dữ liệu; bí mật tách khỏi mã nguồn; khóa ký lưu trong volume |
| Vận hành | Giới hạn tần suất, cầu dao, log tập trung theo mã yêu cầu, kiểm tra sức khoẻ |

---

# Chương 3 — Kiểm chứng và đánh giá

## 3.1. Kịch bản kiểm chứng

Chiến lược kiểm thử gồm bốn tầng: kiểm thử đơn vị cho quy tắc nghiệp vụ; kiểm thử tích hợp cho từng dịch vụ
với cơ sở dữ liệu riêng; kiểm thử hợp đồng giữa dịch vụ gọi và dịch vụ nhận; kiểm thử đầu cuối qua cổng cho
các luồng chính. Ngoài ra, nhóm chạy kịch bản tiêm lỗi để đo khả năng cô lập và phục hồi.

Hệ thống được kiểm chứng theo các nhóm: luồng nghiệp vụ bình thường, luồng bị từ chối, lỗi hạ tầng,
tranh chấp đồng thời và quyền truy cập.

| Nhóm | Kịch bản | Cách kiểm chứng | Kết quả mong đợi |
|---|---|---|---|
| Đặt vé | Đặt vé khi còn chỗ | Chạy luồng đặt vé qua cổng | Đơn được xác nhận, vé được phát hành |
| Đặt vé | Đặt vé khi hết chỗ | Đặt vượt sức chứa | Đơn thất bại, không phát hành vé, sức chứa không đổi |
| Đặt vé | Gửi lại cùng yêu cầu | Lặp lại yêu cầu với cùng khóa chống trùng | Trả lại kết quả cũ, không tạo đơn mới |
| Đặt vé | Dùng khóa cũ với nội dung khác | Đổi số lượng nhưng giữ khóa | Từ chối, không tạo đơn mới |
| Đặt vé | Dịch vụ Sự kiện chết | Tắt dịch vụ rồi đặt vé | Đơn được giữ ở trạng thái chờ đối soát, không mất |
| Đặt vé | Giữ chỗ thành công nhưng mất phản hồi | Chặn phản hồi từ dịch vụ Sự kiện | Đơn chờ đối soát; replay không giữ chỗ lần hai |
| Soát vé | Quét mã hợp lệ | Quét mã còn hạn | Vé chuyển sang đã soát, có ghi nhận lượt quét |
| Soát vé | Quét lại cùng vé | Quét hai lần | Lần sau bị từ chối, hiển thị lần soát trước |
| Soát vé | Quét mã hết hạn hoặc bị sửa | Dùng mã cũ/đã chỉnh nội dung | Bị từ chối, không thay đổi trạng thái vé |
| Soát vé | Mất mạng tại cổng | Ngắt mạng, quét nhiều lượt rồi đồng bộ | Các lượt hợp lệ được ghi nhận; lượt trùng/xung đột được báo rõ |
| Tương tác | Người chưa soát vé gửi câu hỏi | Gọi chức năng hỏi đáp | Bị từ chối |
| Tương tác | Dịch vụ Vé không phản hồi | Tắt dịch vụ Vé rồi tương tác | Báo lỗi tạm thời, không coi là chưa soát vé |
| Tương tác | Host truy cập sự kiện khác | Đăng nhập Host A, mở sự kiện B | Bị từ chối |
| Quiz | Trả lời hai lần | Gửi hai câu trả lời cho cùng câu hỏi | Lần sau bị từ chối |
| Quiz | Trả lời sau khi hết giờ | Gửi sau thời gian cho phép | Bị từ chối, không cộng điểm |
| Cô lập lỗi | Tắt dịch vụ Tương tác | Đặt vé và soát vé | Luồng vé/soát vé vẫn hoạt động bình thường |
| Cô lập lỗi | Tắt dịch vụ Vé | Gọi qua cổng | Cổng báo lỗi nhanh, cầu dao mở, không treo vô hạn |

## 3.2. Kết quả đo

Các kịch bản lỗi được đo trên môi trường Docker Compose với ba dịch vụ, ba cơ sở dữ liệu và cổng dịch vụ.

| Kịch bản | Kết quả chính |
|---|---|
| Dịch vụ Sự kiện chết khi đặt 5 đơn | 5/5 đơn được ghi nhận ở trạng thái chờ đối soát; sau khi dịch vụ trở lại, 5/5 đơn được xác nhận; số chỗ đã giữ và số vé đã bán tăng đúng 5; không có vé trùng |
| Dịch vụ Sự kiện giữ chỗ nhưng phản hồi bị mất (8 đơn) | 8/8 đơn được ghi nhận và sau đó xác nhận; replay theo cùng mã thao tác không giữ chỗ lần hai |
| Tắt dịch vụ Tương tác | Luồng vé và soát vé vẫn hoạt động bình thường; không bị ảnh hưởng |
| Tắt dịch vụ Vé | Cổng trả lỗi hết thời gian chờ hoặc dịch vụ không sẵn sàng; cầu dao mở và các yêu cầu sau bị từ chối nhanh, không treo vô hạn |

**Đọc kết quả:**

- **Cô lập lỗi:** tắt dịch vụ Tương tác không làm chậm hay hỏng luồng soát vé.
- **Phân biệt lỗi:** khi dịch vụ Vé chết, cổng trả lỗi hạ tầng rõ ràng thay vì treo hoặc biến thành lỗi nghiệp vụ.
- **Không mất đơn:** các đơn gặp lỗi hạ tầng được giữ lại và xử lý tiếp, không bị báo thất bại sai.
- **Không oversell:** sau khi đối soát, bộ đếm sức chứa và số vé khớp với số đơn thành công.

## 3.3. Đánh giá theo yêu cầu phi chức năng

| Yêu cầu | Kết quả | Ghi chú |
|---|---|---|
| Hiệu năng soát vé dưới một giây | Đạt trong điều kiện bình thường | Luồng soát vé chỉ gồm một giao dịch cục bộ và kiểm tra chữ ký/mã ngắn hạn |
| Ngân sách hai giây cho luồng đặt vé | Đạt khi dịch vụ phía sau phản hồi bình thường | Khi dịch vụ phía sau chậm, hệ thống chuyển sang chờ đối soát thay vì giữ kết nối |
| Một dịch vụ chết không làm sập hệ thống | Đạt | Đã đo với dịch vụ Tương tác và dịch vụ Vé |
| Không mất đơn, không oversell, không cấp vé trùng | Đạt trong các kịch bản kiểm thử | Nhờ saga, chống trùng, cập nhật có điều kiện và đối soát |
| Chống giả mạo danh tính và vé | Đạt | Xác thực tập trung, phân quyền, chữ ký số, mã ngắn hạn, chống quét trùng |
| Hoạt động khi mạng yếu | Đạt ở mức đồng bộ hàng đợi | Web console vẫn quét được khi mất mạng; dữ liệu được đồng bộ khi có mạng |
| Triển khai bằng một lệnh | Đạt | Docker Compose chạy toàn bộ hệ thống |
| Kiểm chứng hợp đồng và kịch bản lỗi | Đạt | Có kiểm thử theo dịch vụ, kiểm thử giao diện và kịch bản đo cô lập lỗi |

## 3.4. Đánh đổi của kiến trúc

- **Giao tiếp đồng bộ làm tăng phụ thuộc thời gian.** Khi Dịch vụ Sự kiện chậm, luồng đặt vé phải chuyển sang chờ đối soát thay vì trả kết quả ngay. Hướng cải tiến: thêm hàng đợi thông điệp và hàng đợi lỗi cho các luồng phụ.
- **Chưa có theo vết phân tán.** Việc gỡ lỗi liên dịch vụ dựa vào mã yêu cầu và log từng dịch vụ; chưa có OpenTelemetry/Jaeger.
- **Giới hạn tần suất lưu trong bộ nhớ.** Cổng phải chạy một instance; muốn mở rộng ngang cần Redis hoặc bộ đếm chia sẻ.
- **Phòng WebSocket lưu trong bộ nhớ.** Dịch vụ Tương tác phải chạy một instance; muốn mở rộng ngang cần cơ chế phát sự kiện giữa các instance.
- **Phân quyền toàn cục cho Staff/Organizer.** Staff và Organizer vẫn thao tác trên mọi sự kiện; chỉ Host được giới hạn theo sự kiện. Phân quyền theo sự kiện cho Staff là hướng mở rộng.
- **Màn hình khán giả cho quiz chưa có giao diện riêng.** Chế độ hiển thị đầy đủ hoặc A/B/C/D đã có ở phía dịch vụ, nhưng cần client attendee để hiển thị.
- **Màn trình chiếu chưa import slide bên ngoài.** Nội dung lấy trực tiếp từ phiên; bố cục cố định gồm năm loại slide.
- **Tuỳ chỉnh trình chiếu lưu cục bộ.** Nền, cỡ chữ, màu nhấn và logo nằm trong trình duyệt của người dẫn; đổi máy phải chỉnh lại.
- **Thanh toán mô phỏng.** Chưa có cổng thanh toán, hoàn tiền hay đối soát tài chính.
- **Không có hàng đợi lỗi.** Lỗi khi gọi nội bộ được xử lý bằng thử lại có chọn lọc và đối soát, không có hàng đợi lỗi riêng.

## 3.5. Hạn chế và hướng phát triển

| Hạn chế | Hướng phát triển |
|---|---|
| Phụ thuộc thời gian khi gọi đồng bộ | Thêm hàng đợi thông điệp cho các luồng không cần kết quả ngay; bổ sung hàng đợi lỗi |
| Chưa có theo vết phân tán | Chuẩn hóa mã yêu cầu, tích hợp OpenTelemetry và Jaeger |
| Giới hạn tần suất và phòng realtime trong bộ nhớ | Dùng Redis cho bộ đếm chia sẻ và phát sự kiện giữa các instance |
| Chưa có khám phá dịch vụ động | Bổ sung service discovery khi triển khai nhiều môi trường |
| Chưa có pipeline CI/CD hoàn chỉnh | Tự động hóa kiểm thử hợp đồng, kiểm thử tích hợp và triển khai |
| Staff/Organizer có phạm vi toàn cục | Bổ sung phân quyền theo sự kiện cho Staff |
| Chưa có giao diện riêng cho khán giả trong phiên | Hoàn thiện màn hình attendee cho hỏi đáp, bình chọn và quiz |
| Màn trình chiếu cố định | Hỗ trợ import slide và nhiều bố cục hơn |
| Thanh toán mô phỏng | Tích hợp cổng thanh toán, hóa đơn và hoàn tiền |
| Triển khai một máy | Đóng gói Kubernetes, bổ sung giám sát và sao lưu nhiều vùng |

---

# Kết luận

Báo cáo đã phân tích nghiệp vụ và thiết kế kiến trúc cho qEvent — một nền tảng quản trị sự kiện, soát vé động
và tương tác thời gian thực. Hệ thống được chia thành ba dịch vụ nghiệp vụ độc lập:

- **Dịch vụ Sự kiện** quản lý sự kiện, sức chứa, phiên, loại vé và phân công người dẫn.
- **Dịch vụ Vé** quản lý tài khoản, đơn hàng, vé, mã QR động và soát vé.
- **Dịch vụ Tương tác** quản lý hỏi đáp, bình chọn, quiz và kênh thời gian thực.

Ba dịch vụ sở hữu cơ sở dữ liệu riêng, giao tiếp qua kênh nội bộ có xác thực và phối hợp bằng saga cho luồng
đặt vé. Các cơ chế chống trùng, bồi hoàn, đối soát, chữ ký số, mã ngắn hạn và chuyển trạng thái có điều kiện
giúp hệ thống giữ được các bất biến quan trọng: không mất đơn, không oversell, không cấp vé trùng và không
chấp nhận vé giả.

Kết quả kiểm chứng cho thấy kiến trúc cô lập được lỗi: khi một dịch vụ phụ chết, luồng chính vẫn hoạt động
hoặc được chuyển sang trạng thái chờ đối soát thay vì mất dữ liệu. Các đánh đổi chính nằm ở phụ thuộc thời gian
khi gọi đồng bộ, giới hạn mở rộng ngang của các thành phần lưu trạng thái trong bộ nhớ và phạm vi phân quyền
theo sự kiện. Đây là các hướng phát triển tiếp theo của hệ thống.

---

# Phụ lục — Phân chia công việc

| Thành viên | Vai trò | Dịch vụ / module phụ trách | Nhiệm vụ cụ thể | Sản phẩm bàn giao | Phần báo cáo và vấn đáp |
|---|---|---|---|---|---|
| **Tuấn** | Nhóm trưởng | Cổng dịch vụ, tích hợp hệ thống | Thiết kế kiến trúc tổng thể; định tuyến; xác thực; loại bỏ danh tính giả mạo; cầu dao; giới hạn tần suất; chuyển tiếp kênh thời gian thực; Docker Compose; duyệt thay đổi | Cấu hình cổng, cấu hình triển khai, kịch bản demo lỗi | Mục 2.1–2.4, 2.9, 2.10; giải thích kiến trúc, cổng dịch vụ, cầu dao và demo tắt dịch vụ |
| **Thành** | Thành viên | Dịch vụ Sự kiện | Nghiệp vụ sự kiện, phòng, phiên, loại vé; phân công người dẫn; kiểm tra thời gian và sức chứa; giữ chỗ nguyên tử; kênh nội bộ cho Dịch vụ Vé và Tương tác; hợp đồng giao tiếp; kiểm thử | Mã nguồn dịch vụ, cấu trúc dữ liệu, đặc tả hợp đồng, kiểm thử | Mục 1.4(1), 1.5 (BR-1, BR-2, BR-7), 2.3–2.5, 2.7; giải thích chống oversell, cập nhật có điều kiện và phân quyền người dẫn |
| **Vũ** | Thành viên | Dịch vụ Vé | Đăng ký/đăng nhập; vai trò Host; danh sách tài khoản cho Organizer; saga đặt vé; chống trùng; mã QR động; soát vé chống trùng; đồng bộ khi mất mạng; kênh nội bộ cho Dịch vụ Tương tác; hợp đồng giao tiếp; kiểm thử | Mã nguồn dịch vụ, cấu trúc dữ liệu, khóa ký QR, đặc tả hợp đồng, kiểm thử | Mục 1.2, 1.4(2)(3), 1.5 (BR-3, BR-4, BR-5), 2.6.2, 2.6.5, 2.6.6, 2.10; giải thích saga, QR động và chống soát trùng |
| **Trọng** | Thành viên | Dịch vụ Tương tác, màn trình chiếu | Hỏi đáp và bình chọn câu hỏi; bình chọn; quiz có trạng thái; bảng xếp hạng; kênh thời gian thực; xác minh quyền tham gia và phân công người dẫn; chế độ hiển thị quiz; màn trình chiếu toàn màn hình; hợp đồng giao tiếp; bộ kiểm thử lỗi; slide | Mã nguồn dịch vụ, cấu trúc dữ liệu, đặc tả hợp đồng, bộ kiểm thử, slide | Mục 1.4(4), 1.5 (BR-6, BR-7), 2.6.3, 2.6.4, 2.8, 2.10; giải thích quyền tham gia, realtime, chống gian lận quiz và màn trình chiếu |

**Quy ước làm việc nhóm:**

- Mỗi thành viên sở hữu trọn vẹn dịch vụ của mình: cấu trúc dữ liệu, xử lý nghiệp vụ, kiểm thử, hợp đồng giao tiếp và phần báo cáo tương ứng.
- Thay đổi xuyên dịch vụ phải được nhóm trưởng duyệt và cập nhật đặc tả hợp đồng.
- Không sửa cơ sở dữ liệu hoặc mã nguồn của dịch vụ khác; nhu cầu dữ liệu chéo phải đi qua kênh nội bộ.
- Mỗi thành viên phải chạy được dịch vụ của mình, giải thích được luồng xử lý và các đánh đổi khi vấn đáp.

---

# Tài liệu tham khảo

1. Sam Newman. *Building Microservices: Designing Fine-Grained Systems*. O'Reilly Media, 2021.
2. Chris Richardson. *Microservices Patterns: With Examples in Java*. Manning Publications, 2018.
3. Martin Fowler. *Microservices* và *Bounded Context*. martinfowler.com.
4. Michael Nygard. *Release It! Design and Deploy Production-Ready Software*. Pragmatic Bookshelf, 2018.
5. IETF. *RFC 6238 — TOTP: Time-Based One-Time Password Algorithm*.
6. OWASP Foundation. *OWASP Application Security Verification Standard* và hướng dẫn bảo mật JWT.
7. PostgreSQL Global Development Group. *PostgreSQL Documentation*.
8. Docker Inc. *Docker Compose Documentation*.

