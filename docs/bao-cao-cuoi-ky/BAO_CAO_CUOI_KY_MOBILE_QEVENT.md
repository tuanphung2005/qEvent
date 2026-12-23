---
title: "BÁO CÁO CUỐI KỲ"
subtitle: "Ứng dụng di động đa nền tảng qEvent Mobile hỗ trợ đặt vé, soát vé QR động ngoại tuyến và tương tác trực tiếp trong sự kiện"
doc-kind: "Báo cáo tổng hợp"
course: "Môn học: Phát triển ứng dụng di động đa nền tảng"
institution: "HỌC VIỆN CÔNG NGHỆ BƯU CHÍNH VIỄN THÔNG"
author: "Nhóm thực hiện: Tuấn, Vũ, Thành"
date: "23/12/2026"
version: "2.0"
lang: "vi-VN"
cover-note: "Quyển báo cáo tập hợp đầy đủ nội dung theo 5 tiêu chí chấm điểm của môn học gồm tài liệu thiết kế giao diện trên Figma, tài liệu phân tích thiết kế chức năng theo chuẩn BRD, xây dựng giao diện, xây dựng chức năng trên nền tảng Expo và kế hoạch trình bày kết quả."
cover-meta:
  - label: "Đề tài"
    value: "qEvent Mobile: Ứng dụng di động đa nền tảng quản lý sự kiện, soát vé QR động và tương tác trực tiếp"
  - label: "Nền tảng"
    value: "Expo SDK 56, React Native 0.85, Expo Router, TypeScript strict cho Android và iOS"
  - label: "Nhóm thực hiện"
    value: "Tuấn, Vũ, Thành"
  - label: "Tệp thiết kế Figma"
    value: "qEvent Mobile · https://www.figma.com/design/9FLTpPKvI9MgvdW0BwnerZ?node-id=3-4"
  - label: "Máy chủ kết nối"
    value: "https://qevent.io.vn · WebSocket wss://qevent.io.vn"
  - label: "Ngày hoàn thành"
    value: "23/12/2026"
---

# 1. Tổng quan đề tài và phân công nhóm

## 1.1. Bối cảnh và mục tiêu ứng dụng

Tại các sự kiện trực tiếp có quy mô từ vài trăm đến vài nghìn người, khâu kiểm soát vé và tương tác với khán giả thường phát sinh bốn vấn đề rõ rệt. Việc đối chiếu danh sách thủ công hoặc quét mã QR tĩnh gây ùn ứ tại cổng vào giờ cao điểm. Mã QR cố định dễ bị chụp ảnh màn hình rồi gửi cho nhiều người dùng chung. Kết nối Wi-Fi và mạng di động ở hội trường đông người hay bị chập chờn khiến máy quét trực tuyến bị gián đoạn. Ngoài ra, hoạt động hỏi đáp, bình chọn và đố vui trong hội trường thường phải chuyển qua nhiều công cụ rời rạc, khó kiểm soát xem người tham gia có thực sự đã vào cổng hay chưa.

Nhóm xây dựng ứng dụng di động đa nền tảng **qEvent Mobile** bằng Expo và React Native để giải quyết trọn vẹn bốn nhu cầu này trên cả Android lẫn iOS từ một bộ mã nguồn duy nhất. Khách tham dự có thể tìm sự kiện, đặt vé, xem mã QR tự động đổi mới mỗi 30 giây kèm cơ chế chặn chụp màn hình, đồng thời tham gia hỏi đáp, bình chọn và đố vui ngay trong các phiên đang diễn ra. Nhân viên tại cổng dùng camera điện thoại để quét vé với phản hồi đèn màu, tiếng bíp và rung dưới một giây, vẫn tiếp tục soát vé khi mất mạng nhờ cơ sở dữ liệu SQLite lưu trên máy rồi tự đồng bộ lại sau. Ban tổ chức và người dẫn phiên theo dõi số liệu bán vé, quản lý lịch trình, đội ngũ và điều khiển tương tác trực tiếp ngay trên điện thoại.

Báo cáo này tập trung hoàn toàn vào phần ứng dụng di động đa nền tảng nằm trong thư mục `mobile/` của dự án. Máy chủ tại địa chỉ `https://qevent.io.vn` đóng vai trò nguồn cung cấp API và kết nối WebSocket để ứng dụng vận hành và kiểm chứng với dữ liệu thật.

## 1.2. Đối chiếu tiêu chí chấm điểm môn học

Toàn bộ yêu cầu của môn học Phát triển ứng dụng di động đa nền tảng được gộp trong quyển báo cáo này, đi kèm tệp thiết kế Figma, mã nguồn ứng dụng Expo và bộ slide trình bày.

| Tiêu chí đánh giá | Trọng số | Nội dung đáp ứng trong báo cáo | Vị trí |
|---|---:|---|---|
| Tài liệu thiết kế giao diện | 15% | Tệp Figma với 50 biến thiết kế, 5 kiểu chữ, 2 kiểu đổ bóng, 3 nhóm thành phần dùng chung và 15 màn hình A01 đến A15 cho đủ 4 vai trò, kèm bảng ánh xạ sang mã nguồn | Chương 3 |
| Phân tích thiết kế chức năng dạng BRD | 15% | Tài liệu BRD đầy đủ gồm mục tiêu nghiệp vụ, phạm vi, các bên liên quan, ma trận phân quyền, 14 nhóm yêu cầu chức năng, 6 luồng nghiệp vụ, 12 quy tắc nghiệp vụ, yêu cầu phi chức năng và rủi ro | Chương 2 |
| Xây dựng giao diện ứng dụng | 30% | Ứng dụng Expo gồm 49 tệp màn hình bám sát hệ thống thiết kế Figma, kèm ảnh chụp trực tiếp từ máy ảo Android cho cả 4 vai trò và kết quả kiểm chứng chặn chụp màn hình QR | Chương 4 |
| Xây dựng chức năng ứng dụng | 30% | Triển khai đủ các chức năng trong BRD, xử lý QR động, soát vé ngoại tuyến bằng SQLite, đồng bộ hàng đợi, tương tác WebSocket, 19 bộ kiểm thử với 106 bài đạt và đã kiểm chứng với dữ liệu thật | Chương 5 |
| Trình bày kết quả | 10% | Bộ slide báo cáo 12 trang, kịch bản chạy thử 7 bước theo 4 vai trò, danh sách tài khoản chạy thử và tổng hợp câu hỏi vấn đáp | Chương 6 |

## 1.3. Phân công công việc nhóm

Nhóm gồm ba thành viên Tuấn, Vũ và Thành. Công việc được chia theo ranh giới thư mục rõ ràng trong dự án Expo để các thành viên phát triển song song và ít xung đột mã nguồn.

| Thành viên | Phần phụ trách chính | Phạm vi thư mục và sản phẩm |
|---|---|---|
| **Tuấn** | Kiến trúc nền tảng Expo, điều hướng và phân quyền `RoleGate`, xác thực và lưu phiên an toàn bằng `expo-secure-store`, lớp gọi API theo OpenAPI, kết nối WebSocket thời gian thực, lõi hoạt động ngoại tuyến gồm SQLite, cache vé, hàng đợi quét, xác thực chữ ký RSA và đồng bộ | `app/_layout.tsx`, `app/index.tsx`, `app/(auth)/**`, `src/api/**`, `src/auth/**`, `src/theme/**`, `src/components/**`, `src/lib/**`, tổng hợp báo cáo |
| **Thành** | Phân hệ Khách tham dự gồm khám phá sự kiện, đặt vé và thanh toán, quản lý đơn hàng và hoàn tiền, vé điện tử kèm QR động 30 giây chống chụp màn hình, nhận vé mời, tương tác phiên trực tiếp gồm Hỏi đáp, Bình chọn và Quiz; thiết kế hệ thống giao diện trên Figma | `app/(attendee)/**`, `app/discover.tsx`, `app/join/**`, `src/features/attendee/**`, `src/features/tickets/**`, `src/features/engagement/**`, `src/features/invites/**`, tệp thiết kế Figma |
| **Vũ** | Phân hệ Nhân viên soát vé gồm chọn sự kiện và cổng, tải cache vé, máy quét camera kết hợp nhập tay và phản hồi đa giác quan, màn hình đồng bộ hàng đợi; phân hệ Ban tổ chức và Người dẫn phiên trên di động; viết và chạy kiểm thử ứng dụng | `app/(staff)/**`, `app/(organizer)/**`, `app/(host)/**`, `src/features/scanner/**`, `src/features/sync/**`, `src/features/organizer/**`, `src/features/host/**`, bộ kiểm thử và kịch bản Maestro |

# 2. Phân tích thiết kế chức năng theo chuẩn BRD

Chương này đóng vai trò là Tài liệu yêu cầu nghiệp vụ BRD cho ứng dụng di động qEvent Mobile. Nội dung trình bày từ mục tiêu nghiệp vụ, phạm vi sản phẩm, các nhóm người dùng đến danh mục yêu cầu chức năng, luồng xử lý, quy tắc nghiệp vụ, yêu cầu phi chức năng và quản lý rủi ro.

## 2.1. Tổng quan nghiệp vụ và mục tiêu kinh doanh

qEvent Mobile phục vụ quy trình tổ chức và tham dự sự kiện trực tiếp ngay trên điện thoại cá nhân của khán giả và thiết bị di động của nhân sự vận hành. Thay vì để khách tham dự mang theo vé giấy hoặc ảnh chụp mã QR dễ bị sao chép, ứng dụng hiển thị vé điện tử có mã QR thay đổi liên tục theo thời gian và khóa thao tác chụp màn hình. Thay vì yêu cầu ban tổ chức thuê đầu đọc mã vạch chuyên dụng hoặc đặt máy tính ở từng cửa vào, nhân viên chỉ cần cài ứng dụng trên điện thoại Android hoặc iOS để soát vé cả lúc có mạng lẫn lúc mất mạng.

Mục tiêu nghiệp vụ của phiên bản ứng dụng này được cụ thể hóa thành năm chỉ tiêu có thể kiểm chứng trực tiếp khi chạy sản phẩm. Thứ nhất, người dùng mới có thể đăng ký, chọn sự kiện và hoàn tất đặt vé trong vài bước ngắn ngay trên điện thoại. Thứ hai, vé hợp lệ phải sinh mã QR động tự làm mới mỗi 30 giây và chặn chụp màn hình trên thiết bị. Thứ ba, mỗi lượt quét vé tại cổng khi có mạng cần trả kết quả kèm đèn màu, tiếng bíp và rung trong thời gian ngắn, còn khi mất mạng phải tiếp tục lưu hàng đợi trên máy mà không làm dừng dòng người vào cửa. Thứ tư, chỉ người đã soát vé thành công mới được đặt câu hỏi, bình chọn và tham gia đố vui trong các phiên đang diễn ra. Thứ năm, ban tổ chức và người dẫn phiên có thể theo dõi số liệu soát vé và điều khiển nội dung tương tác ngay trên thiết bị di động.

## 2.2. Phạm vi dự án

Phạm vi trong báo cáo giới hạn ở ứng dụng di động đa nền tảng **qEvent Mobile** viết bằng Expo SDK 56 và React Native 0.85, chạy trên cả Android và iOS. Ứng dụng bao phủ bốn nhóm người dùng chính là Khách tham dự, Nhân viên soát vé, Ban tổ chức và Người dẫn phiên. Các nghiệp vụ nằm trong phạm vi gồm đăng ký và đăng nhập, khám phá sự kiện và đặt vé, theo dõi đơn hàng và hoàn tiền, hiển thị vé và mã QR động, nhận vé qua mã mời, tương tác trực tiếp trong phiên gồm Hỏi đáp, Bình chọn và Quiz, chọn cổng soát vé và tải danh sách vé ngoại tuyến, quét mã QR trực tuyến lẫn ngoại tuyến, đồng bộ hàng đợi soát vé, quản trị sự kiện và đội ngũ, cũng như điều khiển phiên tương tác.

Một số hạng mục nằm ngoài phạm vi phát triển của ứng dụng di động trong học phần này. Phần cài đặt máy chủ backend, cổng API, cơ sở dữ liệu trung tâm và trang quản trị trên trình duyệt máy tính thuộc phần hạ tầng sẵn có của hệ thống qEvent và chỉ được ứng dụng di động gọi thông qua giao diện API. Màn hình trình chiếu lớn cho máy chiếu hội trường cũng nằm trên nền tảng web, ứng dụng di động chỉ cung cấp nút mở liên kết nhanh cho Người dẫn phiên và Ban tổ chức. Thông báo đẩy tới thiết bị và gửi thư điện tử xác nhận đơn hàng chưa thuộc phạm vi phiên bản hiện tại.

## 2.3. Các bên liên quan và phân quyền người dùng

Ứng dụng phục vụ bốn nhóm người dùng tương ứng với bốn vai trò nghiệp vụ trong hệ thống. Ngay sau khi đăng nhập thành công, ứng dụng kiểm tra vai trò trả về từ máy chủ và tự động đưa người dùng tới không gian làm việc phù hợp. Lớp bảo vệ `RoleGate` trong ứng dụng ngăn người dùng mở nhầm đường dẫn thuộc vai trò khác, còn quyền thực thi dữ liệu thật luôn được máy chủ kiểm tra lại trên từng yêu cầu.

| Vai trò | Đối tượng thực tế | Mục tiêu sử dụng trên di động | Màn hình mặc định |
|---|---|---|---|
| **ATTENDEE** | Khách tham dự sự kiện | Tìm sự kiện, mua vé, nhận vé mời, xuất trình mã QR động khi vào cổng, đặt câu hỏi, bình chọn và chơi quiz trong phiên đã vào cửa | Tab Vé |
| **STAFF** | Nhân viên soát vé tại cổng | Chọn sự kiện và cổng phụ trách, tải sẵn danh sách vé về máy, quét QR bằng camera hoặc nhập tay, đồng bộ lượt quét ngoại tuyến | Tab Quét |
| **ORGANIZER** | Ban tổ chức sự kiện | Theo dõi nhanh số lượng vé bán và đã soát, tạo và sửa sự kiện, phòng, phiên, loại vé, quản lý đội ngũ, mã mời, đơn hàng, hoàn tiền và vé | Tab Tổng quan |
| **HOST** | Người dẫn phiên hoặc diễn giả | Xem các sự kiện được phân công, duyệt câu hỏi, mở hoặc đóng bình chọn, điều khiển các câu hỏi quiz và mở bản trình chiếu web | Tab Sự kiện |

Bảng ma trận dưới đây tổng hợp quyền thao tác của từng vai trò trên ứng dụng di động. Ký hiệu **Có** thể hiện vai trò được sử dụng đầy đủ chức năng, **Giới hạn** thể hiện chỉ được thao tác trong phạm vi sự kiện hoặc dữ liệu của mình, còn **Không** nghĩa là vai trò không có quyền truy cập.

| Nhóm nghiệp vụ trên di động | ATTENDEE | STAFF | ORGANIZER | HOST |
|---|:---:|:---:|:---:|:---:|
| Đăng ký tài khoản mới | Có | Không | Không | Không |
| Đăng nhập, xem hồ sơ và đăng xuất | Có | Có | Có | Có |
| Xem sự kiện công khai và đặt mua vé | Có | Không | Không | Không |
| Quản lý đơn hàng cá nhân và yêu cầu hoàn tiền | Có | Không | Giới hạn | Không |
| Nhận vé mời qua đường dẫn hoặc mã mời | Có | Không | Không | Không |
| Xem danh sách vé cá nhân và mã QR động 30 giây | Có | Không | Giới hạn | Không |
| Tải cache vé, quét QR tại cổng và đồng bộ ngoại tuyến | Không | Có | Có | Không |
| Quản lý sự kiện, phòng, phiên, loại vé và lịch bán | Không | Không | Có | Không |
| Tạo tài khoản nhân sự, phân công và tạo mã mời | Không | Không | Có | Không |
| Xem danh sách đơn, vé, lượt check-in và duyệt hoàn tiền | Không | Giới hạn | Có | Không |
| Đặt câu hỏi, thích câu hỏi, bình chọn và trả lời quiz | Giới hạn | Có | Có | Có |
| Duyệt câu hỏi, mở hoặc đóng bình chọn, điều khiển quiz | Không | Giới hạn | Có | Giới hạn |
| Mở nhanh bản trình chiếu trên web cho máy chiếu | Không | Không | Có | Có |

## 2.4. Danh mục yêu cầu chức năng nghiệp vụ

Yêu cầu chức năng của ứng dụng di động được chia thành 14 nhóm nghiệp vụ gắn mã từ `FR-01` đến `FR-14`. Danh mục này là cơ sở để thiết kế giao diện ở Chương 3 và đối chiếu mức độ hoàn thiện mã nguồn ở Chương 5.

| Mã | Nhóm chức năng | Yêu cầu nghiệp vụ chi tiết trên ứng dụng di động | Vai trò | Mức ưu tiên |
|---|---|---|---|---|
| `FR-01` | Xác thực và quản lý phiên | Cho phép đăng ký tài khoản Khách tham dự mới, đăng nhập bằng email và mật khẩu, tự khôi phục phiên khi mở lại ứng dụng, đăng xuất an toàn và tự đưa về màn hình đăng nhập khi phiên hết hạn | Tất cả | Bắt buộc |
| `FR-02` | Khám phá sự kiện và mua vé | Hiển thị danh sách sự kiện đang mở bán cho cả khách chưa đăng nhập và người đã đăng nhập; xem chi tiết địa điểm, thời gian, hạng vé và số lượng còn lại; chọn số lượng, nhập thông tin người giữ vé, chọn cổng thanh toán PayOS hoặc MoMo và đặt vé có khóa chống gửi trùng | ATTENDEE | Bắt buộc |
| `FR-03` | Quản lý đơn hàng và hoàn tiền | Hiển thị danh sách đơn hàng của người dùng, chi tiết từng đơn kèm đồng hồ đếm ngược hạn thanh toán, cho phép hủy đơn chờ thanh toán, xem trước số tiền hoàn và gửi yêu cầu hoàn tiền | ATTENDEE | Bắt buộc |
| `FR-04` | Vé điện tử và mã QR động | Hiển thị danh sách vé theo trạng thái; ở chi tiết vé hợp lệ hiển thị mã QR động tự làm mới mỗi 30 giây theo giờ máy chủ, thanh đếm ngược, tự bật chặn chụp màn hình và giữ màn hình luôn sáng | ATTENDEE | Bắt buộc |
| `FR-05` | Nhận vé từ mã mời | Cho phép nhập mã mời hoặc mở liên kết sâu dạng `qevent://join/<code>`, xem trước thông tin sự kiện mời, chuyển qua đăng nhập hoặc đăng ký nếu chưa có phiên rồi xác nhận nhận vé miễn phí | ATTENDEE | Bắt buộc |
| `FR-06` | Tương tác trực tiếp trong phiên | Gom danh sách các phiên đang diễn ra của những sự kiện người dùng đã check-in; hỗ trợ đặt câu hỏi và bình chọn câu hỏi hay ở mục Hỏi đáp, bỏ phiếu hoặc rút phiếu ở mục Bình chọn, trả lời câu hỏi tính giờ và xem bảng xếp hạng ở mục Quiz theo thời gian thực | ATTENDEE | Bắt buộc |
| `FR-07` | Thiết lập cổng soát vé và tải dữ liệu ngoại tuyến | Cho phép nhân viên chọn sự kiện được giao và cổng làm việc từ Cổng 1 đến Cổng 4; tải toàn bộ danh sách vé theo phân trang cùng khóa công khai về SQLite trên thiết bị; hiển thị trạng thái mạng và mức lệch giờ với máy chủ | STAFF, ORGANIZER | Bắt buộc |
| `FR-08` | Quét mã QR trực tuyến và ngoại tuyến | Hỗ trợ quét QR bằng camera liên tục có chống quét lặp trong 3 giây hoặc dán mã thủ công; ưu tiên gửi trực tuyến trong giới hạn 4 giây; khi mất mạng hoặc lỗi kết nối tự chuyển xác thực ngoại tuyến bằng khóa công khai đã lưu và ghi hàng đợi SQLite có mã hóa; phản hồi tức thì bằng đèn màu, tiếng bíp, rung và lưu 10 lượt gần nhất | STAFF, ORGANIZER | Bắt buộc |
| `FR-09` | Đồng bộ hàng đợi soát vé | Hiển thị số lượt quét đang chờ trên máy và trạng thái mạng; tự động đồng bộ khi có mạng hoặc khi nhân viên bấm nút đồng bộ; tách rõ kết quả đã đồng bộ, xung đột, quét trùng, lỗi nghiệp vụ và lỗi mạng tạm thời | STAFF, ORGANIZER | Bắt buộc |
| `FR-10` | Quản trị sự kiện trên di động | Hiển thị trang Tổng quan với số vé đã bán, số vé đã soát, tỉ lệ vào cổng, số vé còn lại và thời điểm soát gần nhất; cho phép tạo, chỉnh sửa, đổi trạng thái mở bán hoặc đóng bán sự kiện và quản lý phòng, phiên, hạng vé | ORGANIZER | Bắt buộc |
| `FR-11` | Quản lý đội ngũ và mã mời | Cho phép Ban tổ chức tạo tài khoản Nhân viên hoặc Người dẫn phiên, phân công vào sự kiện cụ thể, tạo mã mời giới hạn số lượt và thời hạn, sao chép hoặc chia sẻ mã mời và thu hồi khi cần | ORGANIZER | Bắt buộc |
| `FR-12` | Tra cứu đơn hàng, vé và lượt soát | Cho phép Ban tổ chức lọc và tìm kiếm đơn hàng, hủy đơn hoặc duyệt hoàn tiền có mã tham chiếu, xem chi tiết từng vé kèm QR và theo dõi danh sách lượt check-in theo từng cổng | ORGANIZER | Bắt buộc |
| `FR-13` | Điều khiển tương tác phiên | Cho phép Người dẫn phiên và Ban tổ chức xem các sự kiện phụ trách, duyệt, chỉnh sửa, xóa hoặc khôi phục câu hỏi; tạo, mở và đóng bình chọn; tạo và điều khiển vòng chơi Quiz gồm bắt đầu, công bố đáp án, chuyển câu, kết thúc, chơi lại và mở bản trình chiếu web | HOST, ORGANIZER | Bắt buộc |
| `FR-14` | Hồ sơ cá nhân và trợ năng | Hiển thị thông tin tài khoản và vai trò hiện tại, nút đăng xuất, thanh cảnh báo mất mạng dùng chung toàn ứng dụng, trạng thái đang tải, trạng thái rỗng, trạng thái lỗi có nút thử lại và nhãn đọc màn hình tiếng Việt | Tất cả | Bắt buộc |

## 2.5. Mô tả các luồng nghiệp vụ trọng tâm

Để nhóm thiết kế giao diện và nhóm lập trình thống nhất cách xử lý từ màn hình đến dữ liệu, BRD mô tả chi tiết sáu luồng nghiệp vụ quan trọng nhất của ứng dụng.

### Luồng 1: Đăng nhập, khôi phục phiên và phân luồng vai trò

Khi mở ứng dụng, hệ thống đọc token và thông tin tài khoản lưu trong vùng nhớ bảo mật `expo-secure-store`. Nếu có phiên hợp lệ, ứng dụng gọi kiểm tra lại thông tin tài khoản rồi điều hướng thẳng vào nhóm màn hình của vai trò tương ứng. Nếu chưa có phiên hoặc phiên hết hạn, ứng dụng hiển thị màn hình Đăng nhập với lựa chọn chuyển sang Đăng ký hoặc Khám phá sự kiện không cần tài khoản. Khi người dùng nhập email và mật khẩu, biểu mẫu kiểm tra định dạng trước khi gửi yêu cầu đăng nhập. Thành công thì ứng dụng lưu token vào `expo-secure-store`, xóa cache cũ của phiên trước để tránh lẫn dữ liệu giữa các tài khoản và chuyển hướng đúng màn hình mặc định. Nếu sai thông tin hoặc quá số lần thử cho phép, ứng dụng hiển thị thông báo tiếng Việt cụ thể ngay phía trên biểu mẫu.

### Luồng 2: Khám phá sự kiện, đặt vé và theo dõi đơn hàng

Người dùng mở danh sách sự kiện đang mở bán từ màn hình Khám phá hoặc tab Sự kiện. Khi chọn một sự kiện, ứng dụng tải chi tiết sự kiện cùng các hạng vé đang còn chỗ và danh sách cổng thanh toán khả dụng. Người dùng chọn một hạng vé, điều chỉnh số lượng trong giới hạn tối đa 10 vé và không vượt số vé còn lại, sau đó nhập họ tên và email người nhận nếu mua nhiều vé hoặc mua hộ. Khi bấm Đặt vé, ứng dụng sinh một mã `Idempotency-Key` duy nhất và giữ nguyên mã này nếu người dùng thử lại cùng một đơn để tránh tạo trùng đơn khi mạng chập chờn. Nếu đơn cần thanh toán trực tuyến, ứng dụng mở trang thanh toán của cổng PayOS hoặc MoMo rồi đưa người dùng về màn hình Chi tiết đơn hàng để theo dõi trạng thái cập nhật và đếm ngược hạn thanh toán. Nếu đơn có giá 0 đồng, vé được cấp ngay và hiển thị trong tab Vé.

### Luồng 3: Xem vé điện tử và hiển thị mã QR động 30 giây

Khách tham dự mở tab Vé để xem toàn bộ vé đã sở hữu kèm nhãn trạng thái như Hợp lệ, Chờ thanh toán, Đã check-in hoặc Đã hủy. Khi chạm vào một vé hợp lệ, ứng dụng không lấy mã QR từ bộ nhớ đệm cũ mà gọi trực tiếp máy chủ để nhận mã QR vừa được ký cho khung thời gian 30 giây hiện tại. Ứng dụng ghi nhận độ lệch thời gian giữa điện thoại và đồng hồ máy chủ dựa trên trường `Date` của phản hồi mạng để vẽ thanh đếm ngược chính xác. Ngay khi mã QR xuất hiện, thành phần bảo vệ màn hình tự động chặn thao tác chụp hoặc quay màn hình trên thiết bị và giữ đèn màn hình sáng. Khi thời gian còn từ 5 giây trở xuống, thanh đếm ngược đổi sang màu đỏ và ứng dụng tự động lấy mã mới trước khi hết hạn. Nếu điện thoại mất mạng giữa chừng, mã cũ vẫn hiện cho tới khi hết hạn kèm thông báo màu vàng nhắc cần có mạng để làm mới mã.

### Luồng 4: Soát vé tại cổng ở hai chế độ trực tuyến và ngoại tuyến

Trước giờ đón khách, nhân viên mở tab Quét, chọn sự kiện được phân công, chọn cổng làm việc từ Cổng 1 đến Cổng 4 và bấm tải cache vé về SQLite trên máy. Khi mở máy quét, nhân viên đưa mã QR của khách vào khung ngắm camera hoặc dán mã vào ô nhập thủ công. Ứng dụng chặn quét lặp cùng một chuỗi mã trong 3 giây để tránh gửi trùng do tay giữ camera.

Ở chế độ có mạng, ứng dụng gửi mã QR lên máy chủ với thời gian chờ tối đa 4 giây. Nếu hợp lệ, màn hình nháy đèn xanh lá, phát một tiếng bíp ngắn và rung nhẹ kèm tên khách và hạng vé. Nếu vé đã được soát trước đó, màn hình hiện màu vàng kèm thời điểm đã soát. Nếu mã sai, hết hạn hoặc đơn chưa xác nhận, màn hình báo đỏ từ chối.

Khi thiết bị mất mạng hoặc yêu cầu quá thời gian 4 giây, ứng dụng tự động chuyển sang nhánh ngoại tuyến. Ứng dụng dùng khóa công khai đã tải sẵn để kiểm tra chữ ký RSA của mã QR, kiểm tra hạn 30 giây và đối chiếu vé trong bảng `cached_tickets` trên SQLite. Mọi lượt quét ở chế độ ngoại tuyến đều được mã hóa mã QR rồi ghi vào bảng `scan_queue` và hiển thị màu vàng với nhãn Đã xếp hàng để nhân viên nắm rõ là chưa đối soát với máy chủ. Ứng dụng tuân thủ nguyên tắc không bao giờ báo xanh giả khi chưa có đủ bằng chứng xác thực.

### Luồng 5: Đồng bộ hàng đợi soát vé ngoại tuyến

Mỗi khi thiết bị có lại kết nối mạng hoặc khi nhân viên mở tab Đồng bộ và bấm nút Đồng bộ ngay, ứng dụng gom các bản ghi trong `scan_queue` thành từng lô tối đa 500 lượt rồi gửi lên máy chủ. Máy chủ kiểm tra lại toàn bộ chữ ký, quyền sở hữu và giải quyết xung đột theo nguyên tắc lượt có thời điểm quét `scannedAt` sớm nhất sẽ thắng. Phản hồi trả về phân loại rõ từng lượt thành đã đồng bộ, xung đột, quét trùng, lỗi nghiệp vụ hoặc lỗi mạng tạm thời. Ứng dụng chỉ xóa khỏi hàng đợi các bản ghi đã được máy chủ chốt kết quả, cập nhật lại trạng thái vé trong cache cục bộ, tăng bộ đếm thử lại cho lỗi nghiệp vụ đến tối đa 3 lần và giữ nguyên lượt thử nếu chỉ gặp lỗi mạng tạm thời.

### Luồng 6: Tương tác trực tiếp trong phiên và điều khiển từ phía Người dẫn phiên

Khách tham dự mở tab Live để thấy các phiên đang diễn ra của những sự kiện mình đã check-in thành công. Khi vào mục Hỏi đáp, Bình chọn hoặc Quiz, ứng dụng tải dữ liệu ban đầu qua REST API đồng thời mở kết nối WebSocket tới máy chủ để nhận cập nhật tức thì. Trên giao diện luôn hiện dải trạng thái cho biết đang cập nhật trực tiếp hay đã chuyển sang làm mới định kỳ mỗi 5 giây khi đường truyền WebSocket gián đoạn. Khách tham dự có thể gửi câu hỏi tối đa 500 ký tự, bấm thích hoặc bỏ thích câu hỏi, chọn phương án bình chọn và trả lời câu hỏi Quiz theo đồng hồ đếm ngược. Ở phía điều khiển, Người dẫn phiên và Ban tổ chức thấy ngay danh sách câu hỏi mới gửi để duyệt, sửa, xóa hoặc khôi phục, chủ động mở hoặc đóng bình chọn, điều khiển từng câu hỏi Quiz và mở trang trình chiếu web khi cần chiếu lên màn hình lớn.

## 2.6. Quy tắc nghiệp vụ bắt buộc

Các quy tắc nghiệp vụ dưới đây là ràng buộc cố định trong suốt quá trình thiết kế và cài đặt ứng dụng di động.

| Mã | Tên quy tắc | Nội dung quy tắc áp dụng trên ứng dụng di động |
|---|---|---|
| `BR-01` | Đăng ký mặc định vai trò Khách tham dự | Màn hình đăng ký công khai chỉ tạo tài khoản ATTENDEE; nhân sự STAFF và HOST do Ban tổ chức tạo trong mục quản lý đội ngũ |
| `BR-02` | Phân quyền hai lớp | Lớp `RoleGate` trên ứng dụng ngăn truy cập nhầm màn hình, còn quyền dữ liệu thật luôn dựa vào token xác thực do máy chủ kiểm tra |
| `BR-03` | Chống đặt trùng đơn hàng | Mọi thao tác đặt vé đều gửi kèm khóa `Idempotency-Key` và giữ nguyên khóa đó khi người dùng bấm thử lại cùng một giỏ hàng |
| `BR-04` | Không bán vượt số lượng còn lại | Giao diện đặt vé khóa hạng vé đã hết chỗ và giới hạn số lượng chọn không vượt số vé còn lại hoặc mức trần 10 vé mỗi đơn |
| `BR-05` | Chỉ hiển thị QR cho vé hợp lệ | Vé ở trạng thái chờ thanh toán, đã hủy hoặc đã check-in không gọi lấy mã QR động mà hiển thị thẻ giải thích trạng thái rõ ràng |
| `BR-06` | Bảo vệ mã QR chống chụp màn hình | Mã QR tự làm mới theo chu kỳ 30 giây dựa theo giờ máy chủ, không lưu cache lâu dài và luôn bật khóa chụp màn hình khi hiển thị |
| `BR-07` | Ngoại tuyến không báo xanh giả | Khi soát vé không có mạng, ứng dụng chỉ xếp hàng chờ và hiện cảnh báo màu vàng nếu chưa đủ điều kiện chứng minh hợp lệ |
| `BR-08` | Bảo mật dữ liệu nhạy cảm trên máy | Token đăng nhập và khóa mã hóa nằm trong `expo-secure-store`; mã QR trong hàng đợi SQLite được mã hóa AES-CBC trước khi ghi đĩa |
| `BR-09` | Giải quyết xung đột soát vé công bằng | Khi nhiều thiết bị quét cùng một vé lúc mất mạng, lượt có thời điểm quét sớm nhất thắng sau khi đồng bộ; lỗi nghiệp vụ thử lại tối đa 3 lần |
| `BR-10` | Điều kiện tham gia tương tác phiên | Chỉ tài khoản đã check-in vào sự kiện mới được gửi câu hỏi, bình chọn và trả lời Quiz; lỗi mất kết nối hiển thị thông báo thử lại thay vì báo nhầm không có quyền |
| `BR-11` | Một lượt chọn cho mỗi người | Mỗi khán giả chỉ giữ một phiếu ở mỗi câu bình chọn và một đáp án cho mỗi câu hỏi Quiz; khi bình chọn đóng thì khóa toàn bộ thao tác chọn |
| `BR-12` | Luôn có cơ chế dự phòng khi mất WebSocket | Nếu WebSocket ngắt kết nối, ứng dụng tự nối lại theo chu kỳ tăng dần từ 1 đến 30 giây và tự chuyển sang hỏi dữ liệu định kỳ 5 giây một lần |

## 2.7. Yêu cầu phi chức năng

Về hiệu năng và tốc độ thao tác, ứng dụng cần khởi động mượt và hiển thị khung xương chờ tải ngay khi mở màn hình danh sách. Thao tác quét mã QR tại cổng có giới hạn chờ mạng 4 giây để tránh làm nhân viên chờ lâu khi đường truyền yếu, đồng thời tự chuyển sang chế độ ngoại tuyến ngay sau đó. Mọi thao tác bấm thích câu hỏi hoặc bình chọn áp dụng cập nhật giao diện ngay lập tức rồi hoàn tác nếu máy chủ báo lỗi.

Về độ tin cậy và khả năng hoạt động ngoại tuyến, cơ sở dữ liệu cục bộ `qevent.db` chạy SQLite ở chế độ WAL để hỗ trợ đọc ghi ổn định, lưu danh sách vé theo từng trang 100 bản ghi và giữ hàng đợi quét ngay cả khi nhân viên đóng ứng dụng giữa chừng. Toàn bộ mã nguồn tuân thủ TypeScript strict và dùng kiểu dữ liệu sinh tự động từ đặc tả OpenAPI để tránh lệch định dạng giữa ứng dụng và máy chủ.

Về bảo mật, ứng dụng lưu token đăng nhập, thông tin người dùng, mã định danh thiết bị và khóa mã hóa 32 byte trong vùng lưu trữ bảo mật của hệ điều hành thông qua `expo-secure-store`. Mã QR chờ đồng bộ không bao giờ lưu dạng văn bản thô trong SQLite hay ghi ra nhật ký hệ thống. Khi bất kỳ yêu cầu API nào trả về mã 401 hết phiên, ứng dụng tự động xóa phiên và đưa người dùng về màn hình Đăng nhập.

Về khả năng tương thích và trợ năng, ứng dụng dùng chung một mã nguồn cho Android và iOS, xử lý vùng tai thỏ bằng `SafeAreaView` và tránh bàn phím che ô nhập bằng `react-native-keyboard-controller`. Toàn bộ văn bản đảm bảo độ tương phản tối thiểu mức WCAG AA từ 4.5:1 trở lên, kích thước vùng chạm các nút và ô nhập tối thiểu 48dp, mọi màu trạng thái đều đi kèm nhãn chữ tiếng Việt và thông báo cho trình đọc màn hình.

## 2.8. Giả định, ràng buộc và quản lý rủi ro

Ứng dụng giả định thiết bị của nhân viên soát vé có camera hoạt động bình thường, được cấp quyền camera và có kết nối mạng ít nhất một lần trước giờ mở cổng để tải sẵn danh sách vé và khóa công khai. Thiết bị của khách tham dự cần có kết nối mạng ổn định khi lấy mã QR mới và khi tham gia tương tác trong hội trường.

| Rủi ro thực tế | Mức ảnh hưởng | Phương án xử lý đã áp dụng trong ứng dụng |
|---|---|---|
| Đồng hồ trên điện thoại của khách bị sai lệch so với giờ thật khiến QR hết hạn sớm | Cao | Đọc trường `Date` từ phản hồi máy chủ để tính độ lệch giờ và đếm ngược theo giờ máy chủ |
| Mất mạng hoàn toàn tại cổng soát vé vào giờ cao điểm | Cao | Tải trước cache vé và khóa công khai vào SQLite; cho phép quét ngoại tuyến, lưu hàng đợi mã hóa và tự đồng bộ khi có mạng |
| Khách chụp ảnh màn hình mã QR gửi cho người khác vào cổng | Cao | Dùng QR động đổi mới mỗi 30 giây kết hợp bật `expo-screen-capture` chặn chụp và quay màn hình |
| Đường truyền WebSocket ở hội trường đông người hay bị rớt | Trung bình | Cài đặt cơ chế tự nối lại tăng dần thời gian chờ kết hợp chuyển sang polling 5 giây sau 30 giây mất socket |
| Nhân viên giữ camera quá lâu làm quét lặp cùng một vé nhiều lần | Trung bình | Chặn xử lý lại cùng một mã QR trong khoảng thời gian 3 giây liên tiếp trên máy quét |
| Người dùng bấm nút Đặt vé nhiều lần khi mạng chậm | Cao | Khóa nút khi đang gửi yêu cầu và gắn `Idempotency-Key` cố định cho mỗi lần thử lại cùng đơn hàng |

# 3. Tài liệu thiết kế giao diện trên Figma và hệ thống thiết kế

Chương này trình bày toàn bộ tài liệu thiết kế giao diện cho hạng mục 15% của môn học, bao gồm liên kết tệp Figma, các nguyên tắc thị giác, bộ hệ thống thiết kế Design System, thư viện thành phần, đặc tả 15 màn hình cho đủ bốn vai trò và bảng ánh xạ sang mã nguồn.

## 3.1. Tệp thiết kế Figma và tổ chức trang

Nhóm xây dựng bản thiết kế giao diện trực tiếp trên Figma tại tệp **qEvent Mobile — Thiết kế giao diện & Design System** theo liên kết sau:

`https://www.figma.com/design/9FLTpPKvI9MgvdW0BwnerZ/qEvent-Mobile-%E2%80%94-Thi%E1%BA%BFt-k%E1%BA%BF-giao-di%E1%BB%87n---Design-System?node-id=3-4&p=f&t=bjYFVqquufXRx4om-0`

Tệp Figma được tổ chức thành ba trang làm việc rõ ràng nhằm tách biệt nền tảng thiết kế, màn hình ứng dụng và thư viện thành phần tái sử dụng. Trang `00 · Bìa & Design System` lưu phần giới thiệu nền tảng và định hướng hệ thống thiết kế. Trang `01 · Màn hình Ứng dụng` chứa đầy đủ 15 khung màn hình kích thước chuẩn di động 390×844 pixel đánh mã từ A01 đến A15, bao phủ cả bốn vai trò Khách tham dự, Nhân viên soát vé, Ban tổ chức và Người dẫn phiên. Trang `02 · Thành phần & Handoff` tập trung các thành phần gốc và biến thiết kế dùng chung, giúp việc chỉnh sửa màu sắc hoặc kiểu nút cập nhật đồng bộ sang toàn bộ 15 màn hình.

## 3.2. Nguyên tắc thiết kế và hệ thống Design System

Ứng dụng được sử dụng trong ba môi trường khác nhau gồm cổng soát vé đông người, hội trường ánh sáng thay đổi và không gian làm việc của ban tổ chức. Vì vậy nhóm chọn phong cách giao diện sáng, sạch, ưu tiên tốc độ đọc thông tin và hạn chế tối đa chi tiết trang trí không cần thiết. Toàn bộ ứng dụng dùng duy nhất nền sáng với nền trang `#F8FAFC` và bề mặt thẻ trắng `#FFFFFF`. Các thẻ, nút và ô nhập liệu không vẽ đường viền xung quanh mà tách lớp bằng màu nền và bóng đổ nhẹ hướng xuống dưới. Mọi vùng chạm như nút bấm, ô nhập và nút quay lại đều có chiều cao tối thiểu 48dp để người dùng thao tác thuận tiện bằng một tay. Màu sắc trạng thái luôn tuân thủ quy ước nhất quán và đi kèm nhãn chữ: màu xanh dương chỉ dành cho hành động chính, xanh lá biểu thị hợp lệ, vàng biểu thị cảnh báo hoặc chờ đồng bộ và đỏ biểu thị từ chối hoặc lỗi.

Bộ sưu tập biến `qEvent Mobile Tokens` trong Figma gồm 50 biến thiết kế được gán phạm vi sử dụng rõ ràng, bao gồm 17 biến màu gốc, 19 biến màu ngữ nghĩa và 14 biến kích thước cho khoảng cách, bo góc và kích thước màn hình.

| Nhóm token | Tên biến chính | Giá trị | Mục đích sử dụng |
|---|---|---|---|
| Bề mặt | `color/background`, `color/card`, `color/secondary` | `#F8FAFC`, `#FFFFFF`, `#F1F5F9` | Nền màn hình, nền thẻ và thanh tab, nền ô nhập liệu và nút phụ |
| Chữ và biểu tượng | `color/foreground`, `color/muted-foreground` | `#0F172A`, `#475569` | Tiêu đề và nội dung chính đạt tương phản 17.9:1; chữ phụ đạt 7.0:1 trên nền trắng |
| Hành động chính | `color/primary`, `color/primary-foreground` | `#2563EB`, `#FFFFFF` | Nút hành động chính, tab đang chọn, liên kết và thanh tiến trình QR |
| Trạng thái hợp lệ | `color/success`, `color/success-strong`, `color/success-tint` | `#10B981`, `#047857`, `#E7F8F1` | Nhãn vé hợp lệ, đã check-in, kết quả quét thành công và trạng thái WebSocket trực tiếp |
| Trạng thái cảnh báo | `color/warning`, `color/warning-strong`, `color/warning-tint` | `#F59E0B`, `#B45309`, `#FEF5E7` | Cảnh báo mất mạng, vé chờ thanh toán, quét trùng và hàng đợi ngoại tuyến |
| Trạng thái lỗi | `color/destructive`, `color/destructive-strong`, `color/destructive-tint` | `#EF4444`, `#B91C1C`, `#FDECEC` | Thông báo lỗi biểu mẫu, hủy đơn, nút xóa và kết quả từ chối vé |
| Thông tin nổi bật | `color/info-tint` | `#E9F0FD` | Nền thẻ lựa chọn đang được chọn và thẻ hiển thị mức giá khởi điểm |

Tất cả các cặp màu chữ trên nền trong bảng màu đều vượt chuẩn tương phản WCAG 2.1 mức AA từ 4.5:1 trở lên, trong đó chữ trắng trên nền xanh dương `#2563EB` đạt khoảng 5.1:1, chữ xanh lá đậm `#047857` trên nền `#E7F8F1` đạt 4.7:1, chữ vàng đậm `#B45309` trên nền `#FEF5E7` đạt 4.8:1 và chữ đỏ đậm `#B91C1C` trên nền `#FDECEC` đạt 5.9:1.

Hệ thống chữ trong Figma chuẩn hóa gọn trong năm cấp kiểu chữ dùng họ chữ Inter đại diện cho font hệ thống không chân của Android và iOS. Khoảng cách lưới bám theo bội số của 4 pixel từ 4 đến 32 pixel, bán kính bo góc chia bốn mức gồm 4px cho nhãn trạng thái, 10px cho nút và ô nhập, 12px cho thẻ nội dung và 999px cho thanh tiến trình tròn. Đổ bóng gồm hai kiểu là `Elevation/Card` dùng cho thẻ thông thường và `Elevation/Float` dùng cho hộp thoại nổi.

| Cấp kiểu chữ | Cỡ chữ và chiều cao dòng | Độ đậm | Vị trí áp dụng |
|---|---|---|---|
| `Typography/Display` | 28px / 34px | Bold | Tiêu đề trang lớn và chỉ số tổng quan nổi bật |
| `Typography/Title` | 22px / 28px | Semi Bold | Tiêu đề màn hình chi tiết và con số thống kê |
| `Typography/Section` | 17px / 24px | Semi Bold | Tiêu đề thẻ, tên sự kiện trong danh sách |
| `Typography/Body` | 16px / 24px | Regular | Nội dung văn bản, câu hỏi Q&A và chữ trong ô nhập |
| `Typography/Label` | 13px / 18px | Medium | Nhãn trường nhập liệu, nhãn trạng thái, siêu dữ liệu và tên tab |

## 3.3. Thư viện thành phần giao diện dùng chung

Trên trang `02 · Thành phần & Handoff`, nhóm xây dựng ba họ thành phần chuẩn có biến thể và thuộc tính chỉnh sửa được gồm `Button`, `StatusPill` và `Input`, kết hợp cùng các mẫu thẻ và vùng hiển thị chuẩn hóa xuyên suốt 15 màn hình. Toàn bộ biểu tượng sử dụng bộ nét vector đồng nhất Lucide độ dày 2px để khớp trực tiếp với thư viện `lucide-react-native` trong mã nguồn.

| Thành phần | Biến thể và đặc tả | Cách dùng thực tế trong ứng dụng |
|---|---|---|
| `Button` | Ba biến thể Primary, Secondary và Danger; cao tối thiểu 48px, bo 10px, đệm ngang 16px, mờ 50% khi vô hiệu hóa | Nút đăng nhập, đặt vé, tải cache, mở máy quét, đồng bộ và thao tác xóa |
| `StatusPill` | Năm sắc thái Success, Warning, Danger, Neutral và Info; cao 24px, bo 4px, gồm chấm màu 6px và nhãn chữ 13px | Trạng thái vé, trạng thái đơn hàng, tình trạng phiên live và trạng thái kết nối |
| `Input` | Cao tối thiểu 48px, bo 10px, nền `#F1F5F9`, không viền, chữ phụ `#475569`; khi lỗi hiện viền và chữ báo lỗi màu đỏ | Ô đăng nhập, đăng ký, nhập mã mời, dán mã QR thủ công và biểu mẫu tạo sự kiện |
| Thẻ nội dung `Card` | Nền trắng, bo 12px, đệm trong 16px, bóng đổ hướng xuống nhẹ | Thẻ sự kiện, thẻ vé, thẻ câu hỏi, thẻ số liệu tổng quan và thẻ hàng đợi |
| Hàng lựa chọn `OptionRow` | Nền `#F1F5F9` mặc định và `#E9F0FD` khi chọn, bo 10px, đệm 12px | Chọn hạng vé, chọn phương thức thanh toán và chọn cổng soát vé |
| Khung QR và vùng Camera | Khung QR vuông 232px kèm thanh đếm ngược 6px; vùng camera nền tối `#0F172A` chiếm nửa trên màn hình | Màn hình chi tiết vé QR động của Khách tham dự và máy quét của Nhân viên |

## 3.4. Bản đồ điều hướng và danh mục 15 màn hình trên Figma

Hình 3.1 minh họa cấu trúc điều hướng toàn ứng dụng theo bốn nhóm vai trò được bảo vệ bởi `RoleGate`. Mỗi vai trò có thanh điều hướng đáy riêng từ 3 đến 5 tab giúp người dùng tiếp cận ngay tác vụ thường dùng nhất mà không bị rối bởi chức năng của vai trò khác.

![Hình 3.1 — Bản đồ màn hình và điều hướng theo bốn vai trò trong ứng dụng qEvent Mobile.](assets/screen-map.png){width=100%}

Trên trang `01 · Màn hình Ứng dụng` của tệp Figma, 15 khung màn hình tiêu biểu A01 đến A15 được dựng đầy đủ bằng Auto Layout và gắn trực tiếp biến màu, kiểu chữ và thành phần dùng chung.

| Mã | Tên màn hình trên Figma | Vai trò | Mục đích chính trên giao diện |
|---|---|---|---|
| `A01` | Đăng nhập | Chung | Biểu mẫu email, mật khẩu, nút đăng nhập và lối tắt sang đăng ký hoặc khám phá sự kiện |
| `A02` | Khám phá sự kiện | Khách tham dự | Danh sách sự kiện mở bán gồm địa điểm, thời gian, mức giá khởi điểm và nút Mua vé |
| `A03` | Vé của tôi | Khách tham dự | Danh sách vé đã sở hữu kèm nhãn trạng thái, nút mở khung nhập mã mời và thanh 5 tab |
| `A04` | Chi tiết vé QR động | Khách tham dự | Thông tin sự kiện, khung QR 232px, thanh đếm ngược 30 giây và lưu ý không chụp màn hình |
| `A05` | Live Hỏi đáp | Khách tham dự | Dải trạng thái cập nhật trực tiếp, danh sách câu hỏi kèm nút bình chọn và thanh gửi câu hỏi |
| `A06` | Mua vé Checkout | Khách tham dự | Chọn hạng vé, bộ tăng giảm số lượng, chọn phương thức thanh toán và tổng tiền thanh toán |
| `A07` | Tài khoản Khán giả | Khách tham dự | Hiển thị tên, email, vai trò tài khoản và nút đăng xuất an toàn |
| `A08` | Cổng soát vé Chọn sự kiện | Nhân viên | Chọn sự kiện phụ trách, chọn Cổng 1 đến Cổng 4, kiểm tra cache ngoại tuyến và mở máy quét |
| `A09` | Cổng soát vé Quét QR | Nhân viên | Vùng camera xin quyền hoặc quét QR, ô dán mã thủ công và danh sách 10 lượt quét gần nhất |
| `A10` | Cổng soát vé Đồng bộ offline | Nhân viên | Trạng thái mạng, số lượt đang chờ trong hàng đợi, nút đồng bộ ngay và tóm tắt kết quả |
| `A11` | Ban tổ chức Tổng quan | Ban tổ chức | Bộ chọn sự kiện, thẻ thông tin sức chứa và 4 ô chỉ số vé bán, đã soát, còn lại, lượt cuối |
| `A12` | Ban tổ chức Sự kiện | Ban tổ chức | Danh sách toàn bộ sự kiện do ban tổ chức quản lý kèm trạng thái và lối vào chỉnh sửa |
| `A13` | Ban tổ chức Vé | Ban tổ chức | Danh sách vé phát hành theo sự kiện, thông tin người giữ vé và thời điểm check-in |
| `A14` | Diễn giả Sự kiện | Người dẫn phiên | Danh sách các sự kiện được phân công cùng các phiên đang diễn ra hoặc sắp diễn ra |
| `A15` | Diễn giả Tương tác | Người dẫn phiên | Chọn phiên, nút mở bản trình chiếu web và 3 tab điều khiển Hỏi & Đáp, Bình chọn, Quiz |

Hai hình dưới đây trích xuất trực tiếp từ tệp Figma `9FLTpPKvI9MgvdW0BwnerZ`, minh họa sáu khung thiết kế đại diện cho đầy đủ cả bốn vai trò của ứng dụng.

![Hình 3.2 — Ba khung thiết kế mẫu trên Figma cho nhóm Khách tham dự gồm A01 Đăng nhập, A02 Khám phá sự kiện và A04 Chi tiết vé QR động.](assets/figma-screens-attendee.png){width=74%}

![Hình 3.3 — Ba khung thiết kế mẫu trên Figma cho nhóm Vận hành và Điều khiển gồm A09 Máy quét Nhân viên, A11 Tổng quan Ban tổ chức và A15 Tương tác Người dẫn phiên.](assets/figma-screens-ops.png){width=74%}

## 3.5. Ánh xạ hệ thống thiết kế sang mã nguồn ứng dụng

Để đảm bảo giao diện cài đặt không bị sai lệch màu sắc hay kích thước so với bản vẽ trên Figma, toàn bộ 50 biến thiết kế được ánh xạ một đổi một vào ba tệp cấu hình giao diện trong dự án Expo là `mobile/src/global.css`, `mobile/tailwind.config.js` và `mobile/src/theme/tokens.ts`.

| Token trên Figma | Lớp NativeWind hoặc hằng số trong mã nguồn | Tệp khai báo |
|---|---|---|
| `color/background`, `color/card`, `color/secondary` | `bg-background`, `bg-card`, `bg-secondary` | `src/global.css`, `tailwind.config.js` |
| `color/primary`, `color/foreground`, `color/muted-foreground` | `bg-primary`, `text-foreground`, `text-muted-foreground`, `colors.primary` | `src/global.css`, `src/theme/tokens.ts` |
| `color/success`, `color/warning`, `color/destructive` và các màu `-strong`, `-tint` | `bg-success`, `text-success-strong`, `bg-warning-tint`, `bg-destructive-tint` | `src/global.css`, `tailwind.config.js` |
| `Typography/Display` đến `Typography/Label` | `text-display`, `text-title`, `text-section`, `text-body`, `text-label` | `tailwind.config.js` |
| `radius/badge`, `radius/control`, `radius/card` | `rounded-badge`, `rounded-control`, `rounded-card` | `tailwind.config.js` |
| `size/touch-target` và `Elevation/Card` | `min-h-12`, `shadow-sm shadow-black/5` | `src/components/ui/**` |
| Thành phần `Button`, `StatusPill`, `Input` | `Button`, `StatusPill`, `Input` | `src/components/ui/button.tsx`, `src/features/tickets/components/status-pill.tsx`, `src/components/ui/input.tsx` |

# 4. Xây dựng giao diện ứng dụng di động

Chương này trình bày quá trình hiện thực hóa thiết kế Figma thành ứng dụng Expo hoàn chỉnh cho tiêu chí Xây dựng giao diện ứng dụng chiếm 30% tổng điểm, đồng thời đối chiếu trực tiếp bằng ảnh chụp từ máy ảo Android chạy dữ liệu thật.

## 4.1. Công nghệ giao diện và cấu trúc màn hình

Ứng dụng được phát triển trên **Expo SDK 56**, **React Native 0.85.3** và **React 19.2.3** với chế độ kiểm tra kiểu **TypeScript strict**. Hệ thống điều hướng sử dụng **Expo Router** theo cấu trúc thư mục kèm tính năng `typedRoutes` và hỗ trợ liên kết sâu `qevent://`. Lớp giao diện sử dụng **NativeWind 4** kết hợp **Tailwind CSS 3** và các thành phần nền từ **React Native Reusables** đặt trong thư mục `mobile/src/components/ui/`. Bộ biểu tượng dùng **Lucide React Native**, biểu mẫu dùng **React Hook Form** kết hợp **Zod**, còn xử lý bàn phím dùng `react-native-keyboard-controller`.

Tổng cộng ứng dụng có **49 tệp màn hình và bố cục** nằm trong `mobile/app/`, được tổ chức thành năm nhóm tuyến rõ ràng. Nhóm `(auth)` gồm màn hình Đăng nhập và Đăng ký. Nhóm `(attendee)` có 5 tab chính là Sự kiện, Vé, Đơn hàng, Live và Tài khoản cùng các màn hình chi tiết sự kiện, chi tiết vé, chi tiết đơn hàng, Hỏi đáp, Bình chọn và Quiz. Nhóm `(staff)` có 3 tab Quét, Đồng bộ và Tài khoản cùng màn hình máy quét camera và màn hình hỗ trợ tương tác. Nhóm `(organizer)` có 5 tab Tổng quan, Sự kiện, Vé, Check-in và Tài khoản cùng đầy đủ màn hình tạo sửa sự kiện, quản lý phòng, phiên, loại vé, đội ngũ, lời mời và đơn hàng. Nhóm `(host)` gồm 3 tab Sự kiện, Tương tác và Tài khoản. Bên cạnh đó còn có hai tuyến công khai là `discover.tsx` cho khách chưa đăng nhập và `join/[code].tsx` để nhận vé mời.

Mọi màn hình đều cài đặt đầy đủ bốn trạng thái giao diện gồm khung xương đang tải, trạng thái danh sách trống kèm hướng dẫn rõ ràng, trạng thái lỗi kèm nút thử lại và thanh cảnh báo mất mạng toàn cục. Các hành động chính như Đặt vé, Tải cache vé, Mở máy quét và Đồng bộ ngay luôn đặt ở vùng thuận ngón cái ở nửa dưới màn hình.

## 4.2. Kết quả giao diện thực tế trên thiết bị Android

Toàn bộ ảnh chụp dưới đây được ghi nhận trực tiếp từ máy ảo Android chạy ứng dụng Expo kết nối tới máy chủ `https://qevent.io.vn` với dữ liệu thật, không dùng dữ liệu giả lập.

Ở nhóm Khách tham dự, màn hình Đăng nhập hiển thị logo qEvent, hai trường email và mật khẩu có nút ẩn hiện ký tự, cùng lối tắt sang Đăng ký và Khám phá sự kiện. Màn hình Sự kiện hiển thị các sự kiện đang mở bán kèm địa điểm, khung giờ, chip giá màu xanh nhạt và nút Mua vé. Màn hình Vé của tôi liệt kê 5 vé thật gắn nhãn trạng thái Đã hủy màu đỏ và Đã check-in màu xanh lá, phía trên có nút mở khung nhập mã mời.

![Hình 4.1 — Giao diện thực tế của Khách tham dự trên Android gồm màn hình Đăng nhập, danh sách Sự kiện và Vé của tôi.](assets/app-attendee-1.png){width=72%}

Khi bấm vào một sự kiện, màn hình Mua vé hiển thị thông tin sự kiện, danh sách hạng vé với số lượng còn lại, bộ chọn số lượng, phương thức thanh toán PayOS và tổng tiền. Màn hình Live gom các phiên đang diễn ra của sự kiện đã check-in. Khi mở Hỏi đáp của phiên Opening Keynote, màn hình hiển thị dải trạng thái màu xanh Đang cập nhật trực tiếp cùng danh sách câu hỏi thật và ô nhập ở đáy màn hình. Khi mở phiên Giới thiệu chưa có câu hỏi nào, màn hình hiển thị trạng thái trống rõ ràng để mời khán giả gửi câu hỏi đầu tiên.

![Hình 4.2 — Giao diện Mua vé Checkout, danh sách phiên Live, Hỏi đáp có câu hỏi thật và Hỏi đáp trạng thái rỗng.](assets/app-attendee-2.png){width=80%}

Ở nhóm Nhân viên soát vé, màn hình Cổng soát vé cho phép chọn sự kiện, chọn nhanh Cổng 1 đến Cổng 4, xem số vé đang lưu trong cache cục bộ, trạng thái khóa công khai và độ lệch đồng hồ máy chủ trước khi bấm Tải cache vé hoặc Mở máy quét. Màn hình Máy quét QR hiển thị khung ngắm camera ở nửa trên, phía dưới là khu vực dán mã thủ công và danh sách 10 lượt quét gần nhất. Màn hình Đồng bộ cho biết tình trạng kết nối mạng, số lượt đang chờ trong hàng đợi SQLite và nút kích hoạt đồng bộ thủ công.

![Hình 4.3 — Giao diện thực tế của Nhân viên soát vé gồm chọn sự kiện và cổng, máy quét camera và màn hình đồng bộ ngoại tuyến.](assets/app-staff.png){width=72%}

Ở nhóm Ban tổ chức, màn hình Tổng quan trình bày bộ chọn sự kiện, thông tin sức chứa và lưới hai cột gồm bốn thẻ thống kê rõ ràng là 9 vé đã bán, 7 vé đã soát đạt 78%, 2 vé còn lại và thời điểm soát gần nhất 08:27 ngày 22/12/2026. Màn hình Sự kiện liệt kê đủ 8 sự kiện của ban tổ chức, còn màn hình Vé cho phép lọc trạng thái và xem thông tin người giữ vé cùng thời gian check-in.

![Hình 4.4 — Giao diện thực tế của Ban tổ chức gồm Tổng quan số liệu, danh sách Sự kiện và danh sách Vé.](assets/app-organizer.png){width=72%}

Ở nhóm Người dẫn phiên, màn hình Sự kiện hiển thị danh sách 3 sự kiện được phân công kèm tình trạng phiên đang diễn ra. Khi chọn phiên cần điều khiển, màn hình Tương tác trực tiếp cung cấp nút mở nhanh bản trình chiếu trên web, ba tab chuyển đổi Hỏi & Đáp, Bình chọn, Quiz cùng các nút sửa và xóa trực tiếp trên từng câu hỏi.

![Hình 4.5 — Giao diện thực tế của Người dẫn phiên gồm danh sách sự kiện được phân công và bảng điều khiển Tương tác trực tiếp.](assets/app-host.png){width=58%}

## 4.3. Đối chiếu với thiết kế Figma và kiểm chứng bảo vệ màn hình QR

Khi đặt các ảnh chụp ứng dụng thật cạnh 15 khung thiết kế Figma ở Chương 3, bố cục tổng thể, bảng màu nền sáng `#F8FAFC`, thẻ trắng bo góc 12px không viền, hệ thống chữ 5 cấp, thanh tab đáy và hệ biểu tượng Lucide đều khớp trực tiếp với bản thiết kế. Một vài tinh chỉnh nhỏ được áp dụng hợp lý khi lập trình thực tế như dùng tệp logo PNG thật và bổ sung nút mắt hiện mật khẩu ở màn Đăng nhập, hay thu gọn khoảng cách tiêu đề ở màn hình hẹp để tránh xuống dòng thừa.

Riêng với màn hình Chi tiết vé hiển thị mã QR động của tài khoản có vé hợp lệ, ứng dụng hiển thị mã QR kích thước 232px kèm dòng đếm ngược thời gian hiệu lực và tự kích hoạt cơ chế bảo vệ `QrGuard` dùng `expo-screen-capture`. Khi nhóm thực hiện lệnh chụp màn hình hệ thống qua `adb exec-out screencap -p` lúc mã QR đang mở trên máy ảo Android, ảnh thu về đen hoàn toàn do cờ bảo vệ `FLAG_SECURE` đã có hiệu lực, trong khi cây giao diện vẫn hiển thị bình thường trên màn hình người dùng. Kết quả này xác nhận cơ chế chống chụp màn hình mã QR hoạt động đúng như thiết kế.

# 5. Xây dựng chức năng ứng dụng di động

Chương này trình bày kiến trúc bên trong ứng dụng Expo, bảng đối chiếu đầy đủ giữa danh mục chức năng BRD với mã nguồn thực tế, các xử lý kỹ thuật trọng tâm và kết quả kiểm thử cho tiêu chí Xây dựng chức năng ứng dụng chiếm 30% tổng điểm.

## 5.1. Kiến trúc nội bộ ứng dụng Expo

Ứng dụng di động được tổ chức theo mô hình phân lớp rõ ràng trong thư mục `mobile/src/` nhằm tách biệt phần giao diện, phần quản lý trạng thái, phần lưu trữ ngoại tuyến và lớp gọi mạng. Cách chia này giúp nhóm ba thành viên dễ kiểm thử từng phần logic độc lập bằng Jest mà không cần khởi động toàn bộ giao diện.

![Hình 5.1 — Kiến trúc phân lớp bên trong ứng dụng di động qEvent Mobile.](assets/mobile-architecture.png){width=100%}

Lớp trên cùng là `mobile/app/` chứa các màn hình Expo Router theo từng vai trò và lớp bảo vệ `RoleGate`. Lớp tiếp theo là `mobile/src/features/` tổ chức mã theo từng phân hệ nghiệp vụ gồm `attendee`, `tickets`, `invites`, `engagement`, `scanner`, `sync`, `organizer` và `host`, kết hợp cùng `TanStack Query` để quản lý dữ liệu tải từ máy chủ và `React Hook Form` cùng `Zod` để kiểm tra biểu mẫu. Lớp lõi `mobile/src/lib/` đảm nhiệm lưu trữ ngoại tuyến trên SQLite, mã hóa khóa bí mật trên `expo-secure-store`, xác thực chữ ký RSA bằng `jsrsasign` và quản lý kết nối WebSocket qua hook `useRealtime`. Lớp dưới cùng là `mobile/src/api/` sử dụng `openapi-fetch` cùng các kiểu dữ liệu sinh tự động trong `src/api/generated/` để giao tiếp với máy chủ `https://qevent.io.vn`, tự động gắn token đăng nhập, theo dõi thời gian máy chủ qua header `Date` và chuyển đổi mã lỗi kỹ thuật sang câu thông báo tiếng Việt thân thiện.

## 5.2. Đối chiếu chức năng BRD với mã nguồn thực tế

Bảng dưới đây đối chiếu toàn bộ 14 nhóm yêu cầu chức năng trong Chương 2 với các tệp mã nguồn thực tế trong thư mục `mobile/`.

| Mã BRD | Nhóm chức năng | Mã nguồn chính trong thư mục `mobile/` | Trạng thái |
|---|---|---|---|
| `FR-01` | Xác thực, khôi phục phiên và phân quyền | `app/(auth)/*`, `src/auth/auth-provider.tsx`, `src/auth/token-store.ts`, `src/auth/role-gate.tsx`, `src/auth/home.ts` | Hoàn thành |
| `FR-02` | Khám phá sự kiện và đặt vé PayOS hoặc MoMo | `app/discover.tsx`, `app/(attendee)/(tabs)/events/index.tsx`, `app/(attendee)/events/[eventId].tsx`, `src/features/attendee/api.ts` | Hoàn thành |
| `FR-03` | Đơn hàng cá nhân, hủy đơn và hoàn tiền | `app/(attendee)/(tabs)/orders/index.tsx`, `app/(attendee)/orders/[orderId].tsx`, `src/features/attendee/lib.ts` | Hoàn thành |
| `FR-04` | Vé điện tử, QR động 30 giây và chặn chụp màn hình | `app/(attendee)/(tabs)/tickets/index.tsx`, `app/(attendee)/tickets/[ticketId].tsx`, `src/features/tickets/**` | Hoàn thành |
| `FR-05` | Nhận vé từ mã mời và liên kết sâu | `app/join/[code].tsx`, `src/features/invites/data.ts` | Hoàn thành |
| `FR-06` | Tương tác phiên trực tiếp Hỏi đáp, Bình chọn, Quiz | `app/(attendee)/(tabs)/live/index.tsx`, `app/(attendee)/live/[sessionId]/*`, `src/features/engagement/**`, `src/lib/realtime/use-realtime.ts` | Hoàn thành |
| `FR-07` | Chọn sự kiện, cổng soát vé và tải cache SQLite | `app/(staff)/events.tsx`, `src/lib/offline/db.ts`, `src/lib/offline/cache.ts`, `src/lib/offline/staff-cache.ts`, `src/lib/offline/public-key.ts` | Hoàn thành |
| `FR-08` | Máy quét camera, xác thực RSA ngoại tuyến và phản hồi | `app/(staff)/scanner.tsx`, `src/features/scanner/scan-service.ts`, `src/features/scanner/use-scan-feedback.ts`, `src/lib/offline/verify.ts`, `src/lib/offline/queue.ts`, `src/lib/offline/token-cipher.ts` | Hoàn thành |
| `FR-09` | Đồng bộ hàng đợi ngoại tuyến và phân loại xung đột | `app/(staff)/sync.tsx`, `src/lib/offline/sync.ts`, `src/features/sync/**` | Hoàn thành |
| `FR-10` | Tổng quan và quản trị sự kiện, phòng, phiên, loại vé | `app/(organizer)/dashboard.tsx`, `app/(organizer)/events/**`, `src/features/organizer/**` | Hoàn thành |
| `FR-11` | Quản lý đội ngũ nhân sự và lời mời | `app/(organizer)/events/[eventId]/team.tsx`, `app/(organizer)/events/[eventId]/invites.tsx` | Hoàn thành |
| `FR-12` | Quản lý đơn hàng, duyệt hoàn tiền, vé và check-in | `app/(organizer)/orders/**`, `app/(organizer)/tickets/**`, `app/(organizer)/checkins/index.tsx` | Hoàn thành |
| `FR-13` | Điều khiển Hỏi đáp, Bình chọn, Quiz và mở trình chiếu | `app/(host)/events.tsx`, `app/(host)/engagement.tsx`, `app/(organizer)/engagement.tsx`, `app/(staff)/engagement.tsx`, `src/features/host/**` | Hoàn thành |
| `FR-14` | Hồ sơ cá nhân, trạng thái mạng và trợ năng | Các tệp `profile.tsx` theo vai trò, `src/components/offline-banner.tsx`, `src/components/ui/**`, `src/api/errors.ts` | Hoàn thành |

## 5.3. Các xử lý kỹ thuật trọng tâm của ứng dụng

### Mã QR động 30 giây và đồng bộ đồng hồ máy chủ

Ở màn hình chi tiết vé, hook `useQrToken` gọi trực tiếp `GET /api/tickets/{id}/qr-token` để lấy chuỗi mã QR có chữ ký số RSA-SHA256 cùng thời hạn còn lại. Ứng dụng không lưu cache mã QR này sang phiên sau để tránh hiển thị mã hết hạn. Mỗi phản hồi mạng đều đi qua hàm `recordServerDate` đọc header `Date` nhằm tính độ lệch giữa đồng hồ trên điện thoại và giờ chuẩn máy chủ. Thành phần `QrCountdown` dùng độ lệch này để chạy thanh đếm ngược 30 giây mượt mà, đổi thanh sang màu đỏ khi còn từ 5 giây trở xuống và tự gọi làm mới mã trước khi hết giờ. Cùng lúc đó, thành phần `QrGuard` chỉ bật `usePreventScreenCapture` và `useKeepAwake` trong thời gian QR hiển thị rồi tự tắt ngay khi người dùng rời màn hình để tiết kiệm pin.

### Soát vé ngoại tuyến với SQLite và đồng bộ hàng đợi

Hình 5.2 mô tả luồng xử lý soát vé ưu tiên trực tuyến và tự chuyển sang dự phòng ngoại tuyến trong `scan-service.ts` cùng các mô-đun trong `src/lib/offline/`.

![Hình 5.2 — Luồng xử lý soát vé trực tuyến, dự phòng ngoại tuyến trên SQLite và đồng bộ hàng đợi theo lô.](assets/offline-sync.png){width=100%}

Cơ sở dữ liệu cục bộ `qevent.db` vận hành bằng `expo-sqlite` ở chế độ WAL với ba bảng chính. Bảng `cached_tickets` lưu toàn bộ vé của sự kiện đã tải về theo từng trang 100 bản ghi gồm mã vé, trạng thái đơn, trạng thái vé, tên người giữ vé và thời điểm check-in. Bảng `scan_queue` lấy `ticket_id` làm khóa chính để mỗi vé chỉ chiếm một dòng trong hàng đợi, lưu mã sự kiện, mã cổng, mã thiết bị, thời điểm quét, số lần thử và chuỗi `qr_token` đã mã hóa dạng `v1:iv:cipher` bằng AES-CBC với khóa 32 byte cất trong `expo-secure-store`. Bảng `app_meta` lưu khóa công khai RSA, thời điểm cập nhật cache gần nhất và mã sự kiện đang làm việc.

Khi quét mã QR trong điều kiện mất mạng hoặc quá 4 giây chờ phản hồi từ `POST /api/checkins`, hàm `verifyOfflineQr` dùng thư viện `jsrsasign` để kiểm tra chữ ký RSA bằng khóa công khai đã lưu, kiểm tra thời hạn 30 giây của mã và tra cứu vé trong `cached_tickets`. Mọi lượt quét ngoại tuyến được ghi vào `scan_queue` và hiển thị màu vàng Đã xếp hàng để nhân viên biết cần chờ đồng bộ. Khi có mạng trở lại, mô-đun `sync.ts` gửi tối đa 500 bản ghi mỗi lô lên `POST /api/checkins/sync-offline` với giới hạn chờ 15 giây, cập nhật lại bảng `cached_tickets` và hiển thị bảng tổng hợp số lượt đã đồng bộ, xung đột, quét trùng, lỗi và chưa gửi.

### Phản hồi đa giác quan và tương tác thời gian thực

Tại cổng soát vé thường rất ồn hoặc ánh sáng chói, nên hook `useScanFeedback` kết hợp đồng thời bốn kênh phản hồi cho mỗi lượt quét. Màn hình phủ màu toàn khung trong 320 mili giây theo đúng màu kết quả, loa phát tiếng bíp bằng `expo-audio`, động cơ rung tạo nhịp phân biệt rõ giữa thành công, cảnh báo và lỗi bằng `expo-haptics`, đồng thời gọi `AccessibilityInfo.announceForAccessibility` để hỗ trợ đọc màn hình.

Trong các màn hình Hỏi đáp, Bình chọn và Quiz, hook `useRealtime` mở kết nối WebSocket tới `wss://qevent.io.vn/ws/qa` hoặc `/ws/game` có gắn token xác thực, gửi thông điệp tham gia phiên và duy trì nhịp tim 25 giây một lần. Nếu đường truyền bị ngắt, hook tự nối lại theo chu kỳ tăng dần 1, 2, 4, 8, 16 đến 30 giây kèm độ trễ ngẫu nhiên để tránh nghẽn mạng. Nếu quá 30 giây vẫn chưa mở lại được socket, ứng dụng tự động bật cơ chế hỏi dữ liệu định kỳ 5 giây một lần và hiển thị thanh thông báo màu vàng trên đầu màn hình. Riêng các thao tác bấm thích câu hỏi và bỏ phiếu bình chọn đều cập nhật ngay trên giao diện rồi tự hoàn tác nếu yêu cầu gửi lên máy chủ gặp lỗi.

## 5.4. Kết quả kiểm thử, kiểm chứng dữ liệu thật và sửa lỗi thực tế

Nhóm thực hiện kiểm tra chất lượng mã nguồn bằng ba công cụ kiểm thử tự động trong thư mục `mobile/`. Cả ba lệnh đều đạt kết quả sạch lỗi trước khi đóng gói báo cáo.

| Hạng mục kiểm tra | Lệnh thực thi trong thư mục `mobile/` | Kết quả thực tế |
|---|---|---|
| Kiểm tra kiểu TypeScript | `bun run typecheck` | Đạt, không có lỗi kiểu trên toàn bộ 95 tệp mã nguồn |
| Kiểm tra quy tắc mã nguồn ESLint | `bun run lint` | Đạt, không có lỗi cú pháp hay cảnh báo vi phạm |
| Kiểm thử đơn vị và tích hợp Jest | `bun run test -- --runInBand` | Đạt 19 trên 19 bộ kiểm thử với 106 trên 106 bài kiểm thử thành công |
| Kịch bản kiểm thử luồng người dùng | `mobile/e2e/*.yaml` | Đã xây dựng 5 kịch bản Maestro cho vé, hỏi đáp, tương tác, quét vé và đồng bộ |

Bộ 19 tệp kiểm thử Jest bao phủ trực tiếp các phần logic dễ phát sinh lỗi nhất của ứng dụng di động gồm đăng ký và khôi phục phiên, định tuyến theo vai trò, gắn token và xử lý lỗi 401 hoặc quá thời gian chờ trên API client, mã hóa và giải mã token trong hàng đợi, xác thực chữ ký RSA ngoại tuyến, thao tác bảng SQLite cho cache và hàng đợi, đồng bộ hàng đợi và xử lý quá thời gian chờ, dịch vụ quét vé, đồng hồ đếm ngược QR và các hàm xử lý dữ liệu của Khách tham dự và tương tác phiên.

Bên cạnh kiểm thử tự động, ứng dụng được chạy trực tiếp trên máy ảo Android cấu hình `EXPO_PUBLIC_API_BASE_URL=https://qevent.io.vn` và `EXPO_PUBLIC_WS_BASE_URL=wss://qevent.io.vn`. Cả bốn vai trò Khách tham dự, Nhân viên, Ban tổ chức và Người dẫn phiên đều đăng nhập thành công, tải dữ liệu thật khớp với máy chủ, mở được kết nối WebSocket hiển thị nhãn Đang cập nhật trực tiếp và vượt qua bước kiểm chứng chặn chụp màn hình mã QR.

Trong quá trình chạy thử trên dữ liệu thật, nhóm phát hiện một lỗi thực tế ở màn hình Hỏi đáp `mobile/app/(attendee)/live/[sessionId]/qa.tsx`. Khi mở phiên Giới thiệu đang có 0 câu hỏi, ứng dụng gặp lỗi treo màn hình đỏ báo thiếu `NavigationContainer` do `FlatList` thay đổi phần tử `ListEmptyComponent` từ khung xương đang tải sang thẻ trạng thái trống. Nhóm khắc phục bằng cách tách phần đầu dùng chung `listHeader` và rẽ nhánh hiển thị riêng biệt cho trạng thái lỗi, trạng thái đang tải và trạng thái rỗng, chỉ dựng `FlatList` khi danh sách có ít nhất một câu hỏi, đồng thời giữ thanh nhập câu hỏi cố định ở đáy màn hình. Sau khi sửa, cả phiên chưa có câu hỏi lẫn phiên có câu hỏi đều hoạt động ổn định và toàn bộ 106 bài kiểm thử tiếp tục vượt qua.

![Hình 5.3 — Lỗi màn hình Hỏi đáp lúc chưa có câu hỏi bên trái, giao diện trạng thái trống sau khi sửa ở giữa và phiên có câu hỏi thật bên phải.](assets/app-qa-fix.png){width=72%}

# 6. Kế hoạch trình bày kết quả, đánh giá và hướng phát triển

Chương cuối đáp ứng tiêu chí Trình bày kết quả chiếm 10% tổng điểm, tổng hợp nội dung bộ slide bảo vệ, kịch bản chạy thử trực tiếp ứng dụng và phần đánh giá trung thực kết quả đạt được cùng các điểm cần cải thiện.

## 6.1. Cấu trúc slide báo cáo và kịch bản chạy thử

Bộ slide bảo vệ được lưu tại `docs/bao-cao-cuoi-ky/SLIDES_BAO_CAO_QEVENT.pptx` kèm bản xuất `SLIDES_BAO_CAO_QEVENT.pdf` gồm 12 trang. Nội dung đi theo mạch trình bày ngắn gọn gồm trang bìa giới thiệu nhóm ba thành viên, bài toán thực tế và mục tiêu ứng dụng, tóm tắt BRD với 4 vai trò và 14 nhóm chức năng, kiến trúc ứng dụng di động Expo, tài liệu thiết kế Figma với 50 biến và 15 màn hình, trình diễn giao diện Khách tham dự và QR động, luồng tương tác WebSocket trực tiếp, luồng soát vé ngoại tuyến và đồng bộ của Nhân viên, màn hình quản trị của Ban tổ chức và Người dẫn phiên, kết quả kiểm chứng trên máy chủ thật, kết quả 106 bài kiểm thử cùng lỗi thực tế đã sửa và trang tổng kết hạn chế cùng hướng phát triển.

Khi trình bày trước giảng viên trong khoảng 6 đến 7 phút, nhóm chia kịch bản chạy thử trực tiếp thành bảy bước ngắn gọn. Bước đầu giới thiệu nhanh bài toán, cấu trúc BRD và mở trực tiếp tệp Figma để đối chiếu 15 màn hình cùng Design System. Bước hai mở ứng dụng trên máy ảo Android đang nối máy chủ `https://qevent.io.vn` và đăng nhập tài khoản Khách tham dự để xem danh sách vé thật, danh sách sự kiện đang mở bán và mở thử màn hình Mua vé. Bước ba mở tab Live, vào mục Hỏi đáp và Bình chọn để minh chứng nhãn xanh Đang cập nhật trực tiếp qua WebSocket. Bước bốn đăng nhập tài khoản có vé hợp lệ để mở mã QR động 30 giây và minh họa tính năng chặn chụp màn hình. Bước năm chuyển sang tài khoản Nhân viên soát vé để chọn sự kiện, chọn cổng, tải cache, mở camera quét QR và xem màn hình Đồng bộ. Bước sáu đăng nhập tài khoản Ban tổ chức xem bốn chỉ số tổng quan, danh sách sự kiện và danh sách vé. Bước cuối đăng nhập tài khoản Người dẫn phiên xem sự kiện được phân công, bảng điều khiển Hỏi & Đáp và kết thúc bằng phần tổng hợp kiểm thử 106 bài đạt cùng giải đáp câu hỏi.

## 6.2. Tài khoản chạy thử và câu hỏi vấn đáp thường gặp

Nhóm chuẩn bị sẵn năm tài khoản mẫu trên máy chủ chạy thử với mật khẩu dùng chung là `password123` để giảng viên có thể kiểm tra nhanh từng vai trò.

| Vai trò | Tài khoản email | Mục đích minh họa chính |
|---|---|---|
| Khách tham dự | `attendee@qevent.com` | Xem 5 vé thật, khám phá sự kiện, đặt vé, vào 2 phiên Live có câu hỏi và bình chọn thật |
| Khách tham dự có vé hợp lệ | `attendee3@qevent.com` | Mở vé chưa check-in để xem mã QR động 30 giây và kiểm tra chặn chụp màn hình |
| Nhân viên soát vé | `staff1@qevent.com` | Chọn sự kiện và cổng, tải cache vé ngoại tuyến, mở máy quét QR và xem hàng đợi đồng bộ |
| Ban tổ chức | `organizer@qevent.com` | Xem bảng tổng quan số liệu bán và soát vé, danh sách 8 sự kiện và danh sách vé |
| Người dẫn phiên | `host@qevent.com` | Xem 3 sự kiện được giao và điều khiển Hỏi & Đáp, Bình chọn, Quiz trực tiếp |

Trong phần vấn đáp, một số câu hỏi kỹ thuật thường gặp được nhóm chuẩn bị lời giải thích ngắn gọn. Nếu được hỏi vì sao ứng dụng lấy mã QR cần mạng nhưng vẫn gọi là ngoại tuyến, câu trả lời là khâu lấy mã QR của khán giả cần mạng để máy chủ ký mã mới mỗi 30 giây nhằm chống gian lận, còn cơ chế ngoại tuyến tập trung vào máy quét của nhân viên tại cổng để không làm kẹt lối vào khi đường truyền chập chờn. Nếu được hỏi vì sao khi mất mạng ứng dụng báo màu vàng Đã xếp hàng thay vì báo xanh hay đỏ, câu trả lời là báo xanh khi chưa đối soát có thể lọt vé đã soát ở cổng khác, còn báo đỏ có thể từ chối oan khách hợp lệ, nên cảnh báo vàng rồi đồng bộ lại sau là phương án an toàn nhất. Nếu được hỏi vì sao tách lưu trữ giữa `expo-sqlite` và `expo-secure-store`, câu trả lời là SQLite phù hợp để lưu và truy vấn hàng trăm vé cùng hàng đợi có cấu trúc, còn SecureStore dùng vùng bảo mật của hệ điều hành để giữ token đăng nhập và khóa mã hóa tách biệt khỏi dữ liệu thường.

## 6.3. Đánh giá kết quả, hạn chế và hướng phát triển

Nhóm đã hoàn thiện ứng dụng di động đa nền tảng qEvent Mobile đáp ứng đầy đủ năm tiêu chí của môn học. Phần tài liệu có đủ thiết kế giao diện Figma 15 màn hình kèm Design System đồng bộ với mã nguồn và tài liệu phân tích chức năng theo chuẩn BRD đặt gọn trong cùng một quyển báo cáo. Phần triển khai đạt 49 tệp màn hình cho đủ bốn vai trò, xử lý trọn vẹn các nghiệp vụ khó như mã QR động chống chụp màn hình, soát vé ngoại tuyến có xác thực RSA và đồng bộ hàng đợi, tương tác WebSocket có dự phòng polling. Toàn bộ 19 bộ kiểm thử với 106 bài đạt yêu cầu, kiểm tra kiểu và lint sạch lỗi, đồng thời đã chạy kiểm chứng trực tiếp trên máy ảo Android với dữ liệu thật và sửa dứt điểm lỗi thực tế ở màn hình Hỏi đáp trạng thái rỗng.

Bên cạnh kết quả đạt được, sản phẩm vẫn còn một số hạn chế khách quan. Quá trình chạy kiểm chứng hiện mới thực hiện trên máy ảo Android qua Expo Go, chưa đóng gói thành bản cài đặt APK hoặc IPA độc lập và chưa kiểm thử camera, rung hay vùng nhớ bảo mật trên thiết bị iOS thật. Tệp thiết kế Figma đã có đủ 15 màn hình tĩnh cho bốn vai trò nhưng chưa nối liên kết bấm thử dạng prototype giữa các màn hình. Một số màn hình danh sách khác như Bình chọn cũng cần rà soát bổ sung kiểm thử giao diện tự động để phòng tránh lặp lại dạng lỗi danh sách rỗng từng gặp ở mục Hỏi đáp. Ngoài ra ứng dụng chưa tích hợp thông báo đẩy để nhắc khách khi phiên trực tiếp bắt đầu hoặc khi đơn hàng thay đổi trạng thái.

Trong giai đoạn tiếp theo, nhóm định hướng đóng gói bản cài đặt thử nghiệm qua dịch vụ EAS Build để kiểm thử thực tế trên cả điện thoại Android và iOS, nối luồng bấm thử prototype trên tệp Figma, bổ sung kịch bản kiểm thử giao diện tự động chạy trên quy trình tích hợp liên tục và tích hợp Expo Notifications để gửi thông báo nhắc lịch sự kiện cho người dùng.

::: {.end-note}
**Kết luận.** Ứng dụng di động đa nền tảng qEvent Mobile cùng quyển báo cáo tổng hợp này đã hoàn thành trọn vẹn năm hạng mục đánh giá của môn học gồm thiết kế giao diện trên Figma, phân tích thiết kế chức năng dạng BRD, xây dựng giao diện sát thiết kế cho bốn vai trò, xây dựng đầy đủ chức năng ứng dụng Expo có kiểm thử tự động và kiểm chứng dữ liệu thật, cùng bộ slide và kịch bản trình bày kết quả.
:::
