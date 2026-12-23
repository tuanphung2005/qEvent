---
title: "TÀI LIỆU ĐẶC TẢ YÊU CẦU PHẦN MỀM (SRS)"
subtitle: "qEvent Mobile — Ứng dụng quản trị sự kiện, soát vé QR động và tương tác thời gian thực trên iOS / Android"
doc-kind: "Software Requirements Specification (SRS)"
course: "Môn học: Phát triển ứng dụng di động đa nền tảng"
institution: "HỌC VIỆN CÔNG NGHỆ BƯU CHÍNH VIỄN THÔNG (PTIT)"
author: "Nhóm thực hiện: Tuấn (nhóm trưởng), Thành, Vũ, Trọng"
date: "23/12/2026"
version: "1.0"
lang: "vi-VN"
cover-note: "Tài liệu đặc tả yêu cầu phần mềm (SRS) cho qEvent Mobile, xác định phạm vi, yêu cầu chức năng, quy tắc nghiệp vụ, yêu cầu dữ liệu, giao diện lập trình, yêu cầu phi chức năng và tiêu chí chấp nhận của sản phẩm."
cover-meta:
  - label: "Đề tài"
    value: "qEvent (QUICKEVENT) — Hệ thống quản trị sự kiện, soát vé động và tương tác thời gian thực"
  - label: "Sản phẩm"
    value: "Ứng dụng di động Expo SDK 56 (React Native 0.85, TypeScript strict) kết nối API Gateway thật tại https://qevent.io.vn"
  - label: "Loại tài liệu"
    value: "Software Requirements Specification (SRS) — Đặc tả yêu cầu phần mềm"
  - label: "Nhóm thực hiện"
    value: "Tuấn (nhóm trưởng), Thành, Vũ, Trọng"
  - label: "Phiên bản"
    value: "1.0 — 12/2026"
---

# 1. Giới thiệu

## 1.1. Mục đích tài liệu

Tài liệu này là bản đặc tả yêu cầu phần mềm (Software Requirements Specification — SRS) của qEvent Mobile, được viết để làm cơ sở thống nhất giữa phân tích nghiệp vụ, thiết kế giao diện, lập trình ứng dụng và kiểm thử nghiệm thu. Tài liệu mô tả hệ thống cần làm gì, giới hạn phạm vi của ứng dụng di động trong hệ sinh thái qEvent, các quy tắc nghiệp vụ bắt buộc, dữ liệu phải lưu giữ, hợp đồng giao tiếp với backend và các tiêu chí chấp nhận có thể kiểm chứng được. Những nội dung thuộc về quyết định kỹ thuật chi tiết hoặc hướng dẫn triển khai chỉ được nêu ở mức cần thiết để bảo đảm yêu cầu có thể được hiện thực đúng và kiểm tra đầy đủ.

## 1.2. Phạm vi sản phẩm

qEvent Mobile là ứng dụng đa nền tảng chạy trên Android và iOS, phục vụ bốn vai trò gồm khách tham dự (ATTENDEE), nhân viên soát vé (STAFF), ban tổ chức (ORGANIZER) và người dẫn phiên được phân công (HOST). Ứng dụng cho phép khám phá sự kiện, đặt vé và thanh toán, nhận vé điện tử có mã QR động, nhận vé mời, tham gia hỏi đáp và bình chọn trong phiên đang diễn ra, đồng thời cung cấp công cụ soát vé trực tuyến và ngoại tuyến cho nhân viên tại cổng. Với ban tổ chức, ứng dụng hỗ trợ theo dõi số liệu vận hành, quản lý sự kiện, phòng, phiên, loại vé, đội ngũ, lời mời, đơn hàng, vé và check-in; với host, ứng dụng hỗ trợ điều khiển nội dung tương tác theo thời gian thực.

Phạm vi backend liên quan gồm API Gateway và ba dịch vụ nghiệp vụ là event-service, admission-service và engagement-service, mỗi dịch vụ sở hữu một cơ sở dữ liệu PostgreSQL riêng. Ứng dụng di động chỉ giao tiếp qua một cổng công khai tại `https://qevent.io.vn` và kênh WebSocket `wss://qevent.io.vn`. Web console quản trị và màn trình chiếu dành cho máy chiếu đã tồn tại trên web nên nằm ngoài phạm vi hiện thực của ứng dụng di động, dù ứng dụng có mở liên kết trình chiếu từ màn hình của host. Push notification và email giao dịch cũng chưa thuộc phạm vi phiên bản này.

## 1.3. Định nghĩa và từ viết tắt

| Thuật ngữ | Diễn giải |
|---|---|
| ATTENDEE | Khách tham dự sự kiện, sử dụng ứng dụng để mua vé, xem vé và tham gia tương tác |
| STAFF | Nhân viên soát vé tại cổng, sử dụng máy quét QR trực tuyến hoặc ngoại tuyến |
| ORGANIZER | Ban tổ chức, quản lý sự kiện, đội ngũ, lời mời, đơn hàng, vé và check-in |
| HOST | Người dẫn phiên được phân công vào sự kiện, điều khiển hỏi đáp, bình chọn và quiz |
| QR động | Mã QR chứa token được ký RSA-SHA256 và đổi mã theo TOTP 30 giây |
| SRS | Software Requirements Specification — đặc tả yêu cầu phần mềm |
| Offline-first | Cách thiết kế ưu tiên khả năng hoạt động khi mất mạng và đồng bộ lại khi có kết nối |
| Check-in | Thao tác xác nhận vé hợp lệ tại cổng và chuyển vé sang trạng thái đã soát |

## 1.4. Tài liệu tham khảo và quan hệ với tài liệu khác

Tài liệu này kế thừa nội dung phân tích nghiệp vụ và thiết kế chức năng của dự án qEvent, đồng thời đối chiếu trực tiếp với mã nguồn ứng dụng trong thư mục `mobile/`, mã nguồn gateway và các dịch vụ trong thư mục `services/`, bộ kiểm thử tự động và các bằng chứng kiểm chứng trên server thật. Tài liệu thiết kế giao diện và tệp Figma của dự án đóng vai trò nguồn tham chiếu cho các yêu cầu về màn hình, trạng thái giao diện và hệ thống thiết kế. Khi có khác biệt giữa SRS và tài liệu phân tích chi tiết hơn, SRS là căn cứ để xác định phạm vi yêu cầu bắt buộc; mọi thay đổi hành vi nghiệp vụ phải được phản ánh vào tài liệu này và vào bộ kiểm thử tương ứng.

# 2. Mô tả tổng quát

## 2.1. Bối cảnh sản phẩm

Các sự kiện có quy mô từ vài trăm đến vài nghìn người thường gặp tình trạng nghẽn tại cổng soát vé, gian lận bằng ảnh chụp màn hình mã QR tĩnh, mất kết nối mạng tại địa điểm tổ chức và tương tác trong phiên bị phân tán qua nhiều công cụ rời rạc. qEvent giải quyết các vấn đề này bằng một nền tảng thống nhất trong đó vé điện tử được ký và làm mới liên tục, công cụ soát vé chấp nhận cả trực tuyến lẫn ngoại tuyến, và các hoạt động hỏi đáp, bình chọn, quiz gắn với quyền tham gia của người đã check-in. Ứng dụng di động là phương tiện chính để khán giả xuất trình vé, để nhân viên quét mã tại cổng và để ban tổ chức hoặc host theo dõi, điều khiển hoạt động của sự kiện.

## 2.2. Tóm tắt chức năng

Ứng dụng cung cấp nhóm chức năng xác thực và quản lý phiên; khám phá sự kiện công khai và sau khi đăng nhập; đặt vé, thanh toán, theo dõi đơn hàng, huỷ đơn và yêu cầu hoàn tiền; quản lý vé điện tử và mã QR động; nhận lời mời; tham gia tương tác trong phiên live; chọn sự kiện và cổng soát vé; quét QR trực tuyến hoặc ngoại tuyến; đồng bộ hàng đợi quét; quản trị sự kiện và đội ngũ; quản lý vé, đơn hàng, check-in và điều khiển tương tác cho host. Mỗi nhóm chức năng đều phải có đầy đủ trạng thái đang tải, rỗng, lỗi, mất mạng phù hợp với ngữ cảnh và phải phản hồi rõ ràng bằng tiếng Việt cho người dùng cuối.

## 2.3. Người dùng và đặc điểm sử dụng

Khách tham dự thường sử dụng ứng dụng trong điều kiện di chuyển, ánh sáng thay đổi và mạng không ổn định, vì vậy các luồng xem vé, mở QR và tham gia phiên live phải thao tác nhanh bằng một tay và có phản hồi rõ ràng khi mất mạng. Nhân viên soát vé làm việc tại cổng đông người, cần nhìn thấy kết quả quét trong dưới một giây và không được để màn hình rơi vào trạng thái treo khi mạng chậm; màu sắc, âm thanh, rung và nhãn chữ phải kết hợp để bảo đảm nhân viên nhận biết kết quả ngay cả khi không nhìn kỹ màn hình. Ban tổ chức cần bảng số liệu dễ đọc, thao tác quản lý có cảnh báo an toàn và tránh xoá nhầm dữ liệu đang có giao dịch. Host cần mở nhanh phiên đang diễn ra, quan sát trạng thái phiên và điều khiển nội dung tương tác trong lúc sự kiện đang chạy.

## 2.4. Môi trường vận hành và ràng buộc

Ứng dụng được xây dựng bằng Expo SDK 56, React Native 0.85 và TypeScript ở chế độ strict, dùng chung mã nguồn cho Android và iOS. Thiết bị cần có camera để quét QR, kết nối mạng để đồng bộ và lưu trữ cục bộ SQLite để phục vụ cache vé, hàng đợi quét và khóa công khai xác thực ngoại tuyến. Ứng dụng chỉ gọi API Gateway công khai, không gọi trực tiếp từng microservice; gateway xác thực JWT, loại bỏ các header định danh do client tự gửi và tiêm lại thông tin người dùng từ token đã xác thực. Các bí mật như JWT, thông tin người dùng và khóa mã hoá hàng đợi phải được lưu trong `expo-secure-store`; mã QR trong hàng đợi ngoại tuyến phải được mã hoá trước khi ghi xuống SQLite.

# 3. Yêu cầu chức năng

## 3.1. Xác thực và phiên làm việc

Hệ thống phải hỗ trợ đăng ký công khai, đăng nhập, khôi phục phiên khi mở lại ứng dụng và đăng xuất. Đăng ký công khai luôn tạo tài khoản ATTENDEE; người dùng không được tự chọn vai trò STAFF, ORGANIZER hoặc HOST khi đăng ký. Form đăng ký phải kiểm tra họ tên, định dạng email, mật khẩu tối thiểu tám ký tự và xác nhận mật khẩu; khi email đã tồn tại, ứng dụng hiển thị thông báo tiếng Việt tương ứng với mã lỗi `EMAIL_TAKEN`. Đăng nhập phải hiển thị lỗi riêng cho sai thông tin, quá giới hạn đăng nhập và lỗi kết nối mạng; sau khi đăng nhập thành công, ứng dụng lưu token và thông tin người dùng vào SecureStore rồi điều hướng đến màn hình mặc định của vai trò. Mọi phản hồi 401 từ API phải khiến ứng dụng xoá phiên, xoá cache truy vấn và đưa người dùng về màn hình đăng nhập.

## 3.2. Khám phá sự kiện, đặt vé và thanh toán

Người dùng chưa đăng nhập phải xem được danh sách sự kiện công khai đang mở bán và chi tiết sự kiện; khi chọn mua vé, ứng dụng chuyển sang luồng đăng nhập nhưng phải ghi nhớ sự kiện đích để quay lại đúng màn hình checkout sau khi xác thực. Người dùng đã đăng nhập xem được danh sách sự kiện, giá thấp nhất, trạng thái còn vé và chi tiết sự kiện. Trong luồng mua vé, người dùng chọn hạng vé, số lượng từ một đến mười và không vượt quá số lượng còn lại, nhập tên và email người nhận vé nếu khác người mua, rồi chọn phương thức thanh toán khả dụng. Ứng dụng phải tạo `Idempotency-Key` cho mỗi lần đặt vé và giữ nguyên khóa khi người dùng thử lại cùng nội dung; nếu payload thay đổi thì phải tạo khóa mới, còn lỗi 4xx thì phải xoá khóa để lần thử sau là một đơn mới. Khi tạo đơn thành công, ứng dụng mở cổng thanh toán nếu có và chuyển sang màn hình chi tiết đơn; đơn ở trạng thái chờ thanh toán phải hiển thị đếm ngược giữ chỗ và tự làm mới định kỳ cho đến khi được xác nhận hoặc hết hạn.

## 3.3. Quản lý đơn hàng, huỷ đơn và hoàn tiền

Người dùng phải xem được danh sách đơn hàng của mình, chi tiết từng đơn, trạng thái thanh toán, thời hạn giữ chỗ và danh sách vé gắn với đơn. Khi đơn còn ở trạng thái chờ thanh toán, ứng dụng cho phép huỷ đơn theo quy định của server và hiển thị rõ hệ quả. Với đơn đã thanh toán, ứng dụng cho phép yêu cầu hoàn tiền, hiển thị báo giá hoàn tiền nếu có và theo dõi trạng thái xử lý. Mọi lỗi nghiệp vụ như hết vé, sự kiện ngừng bán, đơn chưa xác nhận hoặc lỗi hạ tầng phải được dịch thành thông báo dễ hiểu; riêng trường hợp hệ thống chưa thể kết luận do lỗi hạ tầng, đơn phải chuyển sang trạng thái chờ đối soát thay vì báo thành công hoặc thất bại giả.

## 3.4. Vé điện tử và mã QR động

Ứng dụng phải hiển thị danh sách vé của người dùng theo trạng thái và sự kiện, cho phép mở chi tiết từng vé. Với vé đủ điều kiện soát, ứng dụng gọi API lấy token QR mới, vẽ mã QR ở kích thước đủ lớn để quét nhanh và hiển thị vòng đếm ngược dựa trên đồng hồ máy chủ. Mã QR phải được làm mới trước khi hết hạn; khi đang hiển thị QR, ứng dụng phải bật cơ chế chặn chụp màn hình và giữ màn hình sáng trên thiết bị hỗ trợ. Nếu vé đã check-in, đã huỷ hoặc đơn chưa được xác nhận, ứng dụng không được hiển thị mã QR hợp lệ mà phải hiển thị trạng thái và lý do tương ứng. Khi mất mạng trong lúc đang xem QR, ứng dụng được phép giữ mã cũ đến hết thời hạn, hiển thị cảnh báo cần mạng để lấy mã mới và cung cấp nút lấy mã mới khi hết hạn mà không tải được mã.

## 3.5. Lời mời tham dự

Ban tổ chức tạo lời mời gắn với sự kiện, hạng vé, số lượt sử dụng và thời hạn; server chỉ trả mã mời thô một lần và lưu dạng hash. Người nhận có thể mở liên kết sâu `qevent://join/<code>` hoặc nhập mã mời trong tab Vé để xem trước sự kiện, hạng vé và số lượt còn lại. Nếu người nhận chưa đăng nhập, ứng dụng phải cho phép đăng nhập hoặc đăng ký với tham số `returnTo` để sau khi xác thực quay lại đúng màn hình nhận lời mời. Khi nhận vé thành công, ứng dụng làm mới danh sách vé; các lỗi hết hạn, bị thu hồi, hết lượt hoặc email đã tồn tại phải được hiển thị bằng thông báo tiếng Việt rõ ràng.

## 3.6. Tương tác trong phiên live

Khán giả chỉ được tham gia tương tác trong các phiên đang diễn ra của sự kiện mà mình đã check-in. Tab Live gom các phiên đang live theo quyền tham gia, cho phép mở ba loại tương tác gồm Hỏi đáp, Bình chọn và Quiz. Trong Hỏi đáp, người dùng xem danh sách câu hỏi, gửi câu hỏi mới tối đa 500 ký tự và upvote hoặc bỏ upvote với cập nhật lạc quan có rollback khi lỗi. Trong Bình chọn, người dùng xem phương án và tỉ lệ phiếu, bỏ phiếu hoặc chọn lại để huỷ phiếu; bình chọn đã đóng không nhận thêm phiếu. Trong Quiz, người dùng xem câu hỏi và các đáp án theo thời gian máy chủ, gửi đáp án qua REST để server kiểm tra thời hạn và chống trả lời trùng, sau đó xem kết quả đúng sai và bảng xếp hạng khi được công bố. Ứng dụng kết nối WebSocket để nhận cập nhật realtime; khi kết nối không mở được trong 30 giây, ứng dụng chuyển sang polling mỗi 5 giây và hiển thị banner mất kết nối trực tiếp; khi kết nối lại phải refetch dữ liệu một lần để bù các sự kiện đã bỏ lỡ.

## 3.7. Cổng soát vé, máy quét và xử lý ngoại tuyến

Nhân viên soát vé phải chọn được sự kiện được phân công và cổng vào, sau đó tải cache toàn bộ vé của sự kiện theo phân trang trước khi mở máy quét. Máy quét hỗ trợ quét QR bằng camera và nhập mã thủ công, hiển thị trạng thái trực tuyến hoặc ngoại tuyến, số lượt chờ đồng bộ và lịch sử mười lượt quét gần nhất. Khi quét trực tuyến, ứng dụng gọi API check-in với thời gian chờ tối đa bốn giây; nếu thành công, vé chuyển sang trạng thái đã check-in và ứng dụng phát phản hồi xanh kèm tiếng bíp, rung và thông báo trợ năng. Nếu xảy ra lỗi mạng, timeout hoặc lỗi máy chủ, ứng dụng chuyển sang xác thực ngoại tuyến bằng khóa công khai đã cache và dữ liệu vé trong SQLite; chỉ những trường hợp chứng minh được chữ ký hợp lệ, mã còn hạn, vé có trong cache, đúng sự kiện, đơn đã xác nhận và vé chưa bị soát mới được xếp hàng chờ đồng bộ với trạng thái vàng. Mọi trường hợp chưa đủ căn cứ đều phải xếp hàng chờ để server quyết định, tuyệt đối không báo xanh giả. Ứng dụng cũng phải chống quét lặp cùng một mã trong thời gian ngắn và không cho phép một vé đã được check-in thành công tiếp tục được báo hợp lệ.

## 3.8. Đồng bộ hàng đợi quét ngoại tuyến

Hàng đợi quét ngoại tuyến được lưu trong bảng `scan_queue` của SQLite, mỗi vé chỉ có một dòng và được sắp xếp theo thời điểm quét tăng dần. Ứng dụng phải tự động thử đồng bộ một lần khi hàng đợi thay đổi trong lúc có mạng, đồng thời cho phép nhân viên bấm đồng bộ thủ công ở tab Đồng bộ. Mỗi lần đồng bộ gửi tối đa 500 bản ghi tới `POST /api/checkins/sync-offline`; server xác thực lại và xử lý theo quy tắc thời điểm quét sớm nhất thắng, trả về các kết quả `SYNCED`, `CONFLICT`, `DUPLICATE` hoặc `ERROR`. Ứng dụng xoá khỏi hàng đợi các bản ghi đã đồng bộ, xung đột hoặc trùng lặp, cập nhật cache vé sang trạng thái đã check-in, tăng số lần thử cho lỗi nghiệp vụ tối đa ba lần và không trừ số lần thử với lỗi mạng hoặc lỗi 5xx. Trường hợp mất mạng hoặc timeout mười lăm giây, hàng đợi phải được giữ nguyên và ứng dụng đọc lại trạng thái hàng đợi để hiển thị cho nhân viên.

## 3.9. Quản trị sự kiện, đội ngũ và bán vé cho ban tổ chức

Ban tổ chức phải xem được bảng tổng quan của sự kiện đang chọn với các chỉ tiêu vé đã bán, vé đã soát, vé còn lại, tỉ lệ soát, lượt soát gần nhất và số liệu theo cổng. Ứng dụng cho phép quản lý sự kiện, phòng, phiên và loại vé; thay đổi trạng thái sự kiện giữa nháp, đang mở bán và ngừng bán; cấu hình khung thời gian bán vé hợp lệ. Ban tổ chức tạo được tài khoản HOST hoặc STAFF với mật khẩu ban đầu, gán tài khoản vào sự kiện, tạo và thu hồi lời mời, xem danh sách lời mời và chia sẻ mã mời. Ứng dụng cũng cung cấp danh sách đơn hàng có lọc trạng thái, chi tiết đơn và thao tác duyệt hoàn tiền kèm mã tham chiếu; danh sách vé có lọc, tìm kiếm và xem QR; danh sách check-in có lọc theo cổng và thống kê. Các thao tác xoá sự kiện đã phát sinh bán vé hoặc xoá tài khoản đã có hoạt động phải bị chặn với thông báo nguyên nhân rõ ràng.

## 3.10. Điều khiển tương tác cho host

Host chỉ được xem và điều khiển các sự kiện được phân công qua quan hệ `EventHost`. Ứng dụng hiển thị danh sách sự kiện được phân công, các phiên của sự kiện và trạng thái live của từng phiên. Trong màn hình tương tác, host có thể duyệt, ẩn, sửa, xoá hoặc khôi phục câu hỏi; tạo, sửa, mở, đóng, xoá hoặc khôi phục bình chọn; tạo quiz, thêm hoặc sửa câu hỏi, bắt đầu, công bố đáp án, chuyển câu, kết thúc hoặc khởi động lại quiz và xem bảng xếp hạng. Dữ liệu tương tác phải tự làm mới định kỳ và qua WebSocket; host cũng có nút mở bản trình chiếu trên web cho máy chiếu. Khi host mở một sự kiện không được phân công, server phải từ chối bằng lỗi 403; khi chưa có quiz, ứng dụng hiển thị trạng thái rỗng thân thiện thay vì coi đó là lỗi hệ thống.

## 3.11. Hồ sơ, điều hướng và trạng thái giao diện

Ứng dụng có màn hình hồ sơ theo vai trò hiển thị họ tên, email, vai trò và nút đăng xuất có xác nhận. Điều hướng theo vai trò được thực hiện bằng Expo Router kết hợp RoleGate; RoleGate chỉ là lớp điều hướng trải nghiệm và không thay thế việc kiểm tra quyền ở server. Mỗi màn hình dữ liệu phải có trạng thái đang tải bằng skeleton giữ chỗ, trạng thái rỗng có thông điệp và hành động gợi ý, trạng thái lỗi API có nút thử lại, trạng thái mất mạng có banner toàn cục và trạng thái thành công có cập nhật giao diện phù hợp. Mọi nút, biểu mẫu và thông báo quan trọng phải có nhãn trợ năng; vùng chạm tối thiểu 48 dp; văn bản trên nền phải đạt tương phản WCAG AA; màu sắc không được là tín hiệu duy nhất để truyền đạt kết quả.

# 4. Quy tắc nghiệp vụ bắt buộc

Các quy tắc nghiệp vụ dưới đây là ràng buộc bắt buộc đối với cả ứng dụng di động và backend, được đánh số từ BR-01 đến BR-18 để phục vụ truy vết kiểm thử. Quy tắc BR-01 khẳng định đăng ký công khai luôn tạo ATTENDEE; quyền STAFF, HOST hoặc ORGANIZER chỉ được cấp qua seed hoặc do ORGANIZER tạo. Quy tắc BR-02 yêu cầu JWT là nguồn tin cậy duy nhất ở biên: gateway phải xoá các header định danh do client gửi, xác thực chữ ký token rồi tiêm lại `x-user-id` và `x-user-role` từ token. Quy tắc BR-03 bắt buộc mọi yêu cầu tạo đơn hàng phải có `Idempotency-Key`; cùng khóa và cùng payload thì phát lại kết quả cũ, cùng khóa nhưng khác payload thì trả lỗi xung đột. Quy tắc BR-04 cấm bán vượt sức chứa bằng cách giữ chỗ nguyên tử trong một transaction với điều kiện sức chứa và hạn mức; hết chỗ trả lỗi `SOLD_OUT`. Quy tắc BR-05 chỉ cho phép soát vé thuộc đơn đã xác nhận và vé ở trạng thái đã thanh toán, đồng thời chuyển trạng thái có điều kiện từ `PAID` sang `CHECKED_IN`.

Quy tắc BR-06 yêu cầu khi event-service không phản hồi trong lúc đặt vé thì đơn phải chuyển sang trạng thái chờ đối soát thay vì báo thành công hoặc thất bại giả; tiến trình đối soát sẽ tự hoàn tất hoặc bù trừ giao dịch. Quy tắc BR-07 quy định mã QR động được ký bằng RSA-SHA256 với mã TOTP sáu chữ số theo bước 30 giây, chấp nhận bước hiện tại và bước trước, cho phép lệch tương lai tối đa năm giây, không làm lộ `qrSecret` hoặc khóa riêng tư; ứng dụng phải chặn chụp màn hình khi đang hiển thị QR. Quy tắc BR-08 chống soát trùng bằng cập nhật điều kiện trong transaction để hai cổng quét đồng thời chỉ có một lượt thắng, lượt còn lại nhận `ALREADY_CHECKED_IN`. Quy tắc BR-09 cấm báo xanh giả khi ngoại tuyến: nếu không xác thực được chữ ký, TOTP hoặc dữ liệu cache thì phải xếp hàng vàng để server quyết định. Quy tắc BR-10 yêu cầu lưu JWT và thông tin người dùng trong SecureStore, mã hoá token QR trong hàng đợi bằng AES với khóa lưu trong SecureStore và không ghi log bí mật. Quy tắc BR-11 quy định khi có nhiều lượt quét cùng vé thì thời điểm quét sớm nhất thắng, kể cả khác thiết bị hoặc khác lô; bản ghi lỗi nghiệp vụ dừng tự động sau ba lần thử còn lỗi mạng hoặc 5xx không tính vào số lần thử.

Quy tắc BR-12 giới hạn quyền tương tác cho người đã check-in thông qua kiểm tra của admission-service; lỗi hạ tầng khi kiểm tra phải trả 503 thay vì biến thành lỗi không có quyền, và chỉ được cache kết quả dương trong 60 giây. Quy tắc BR-13 bảo đảm mỗi người chỉ có một phiếu cho mỗi bình chọn và một đáp án cho mỗi câu quiz; bình chọn đã đóng không nhận phiếu mới. Quy tắc BR-14 phân quyền theo vai trò và theo sự kiện: ORGANIZER quản lý toàn bộ, HOST chỉ điều khiển sự kiện được phân công, STAFF chỉ soát vé và hỗ trợ tương tác theo phân công. Quy tắc BR-15 yêu cầu mã lời mời được lưu dạng hash, chỉ trả mã thô một lần, có thời hạn, giới hạn số lượt, có thể thu hồi và có rate limit; mỗi tài khoản chỉ nhận một vé từ lời mời. Quy tắc BR-16 quy định sự kiện nháp không hiển thị công khai, chỉ sự kiện đang mở bán mới được bán, sự kiện ngừng bán không nhận đơn mới và khung bán vé phải nằm trước thời điểm bắt đầu sự kiện. Quy tắc BR-17 cấm xoá sự kiện đã có bán hoặc giữ chỗ, cấm xoá tài khoản đã có hoạt động, đồng thời yêu cầu hoàn tiền thủ công phải có mã tham chiếu và bằng chứng kiểm toán. Quy tắc BR-18 yêu cầu realtime có cơ chế dự phòng: nếu WebSocket không mở được sau 30 giây thì chuyển sang polling mỗi 5 giây, reconnect theo backoff 1–30 giây kèm jitter và dừng hẳn khi nhận mã đóng phiên 4401.

# 5. Yêu cầu dữ liệu và giao diện lập trình

## 5.1. Dữ liệu trên máy chủ

event-service sở hữu cơ sở dữ liệu `qevent_event` với các thực thể chính gồm Event, Room, Session, TicketType, Reservation, EventHost và EventStaff; sức chứa và hạn mức được lưu trên từng bản ghi, Reservation có `operationId` duy nhất để bảo đảm idempotent, còn EventHost và EventStaff lưu phân công theo sự kiện. admission-service sở hữu `qevent_admission` với User, Order, IdempotencyLog, Ticket, CheckinLog, PaymentTransaction, EventInvite và các bản ghi hoàn tiền; Order và IdempotencyLog được ghi trong cùng transaction, Ticket lưu `qrSecret` bí mật, CheckinLog lưu thời điểm quét, cờ ngoại tuyến, trạng thái đồng bộ, thiết bị và cổng, còn khóa RSA được lưu trong volume riêng. engagement-service sở hữu `qevent_engagement` với QAQuestion, QAVote, Poll, PollOption, PollVote, QuizGame, QuizQuestion và QuizAnswer; các ràng buộc duy nhất trên cặp mã câu hỏi hoặc bình chọn với người dùng bảo đảm mỗi người chỉ bỏ một phiếu hoặc trả lời một lần, còn trạng thái game gồm DRAFT, QUESTION_ACTIVE, ROUND_REVEALED và FINISHED.

## 5.2. Dữ liệu SQLite ngoại tuyến trên thiết bị

Ứng dụng sử dụng cơ sở dữ liệu SQLite `qevent.db` ở chế độ WAL với ba bảng và có migration tự động cho bản cài cũ. Bảng `cached_tickets` lưu toàn bộ vé của sự kiện theo phân trang 100 vé mỗi trang, gồm mã vé, mã sự kiện, tên sự kiện, tên hạng vé, trạng thái vé, trạng thái đơn, tên người nhận, thời điểm check-in và thời điểm cập nhật. Bảng `scan_queue` lưu hàng đợi quét chưa đồng bộ với khóa chính là `ticket_id` để mỗi vé chỉ có một dòng, gồm mã sự kiện, mã người dùng, thời điểm quét, mã thiết bị, cổng, token QR đã mã hoá, số lần thử và lỗi gần nhất. Bảng `app_meta` lưu khóa công khai QR, mã khóa, thời điểm tải khóa hoặc cache và sự kiện được cache gần nhất. Cache vé được upsert; sau khi đồng bộ thành công, trạng thái vé trong cache phải được cập nhật thành `CHECKED_IN` kèm thời điểm check-in để các lần quét ngoại tuyến tiếp theo nhận biết vé đã sử dụng.

## 5.3. Lưu trữ bí mật trên thiết bị

JWT phiên được lưu trong SecureStore dưới khóa `qevent.auth.token`, thông tin người dùng được lưu dưới khóa `qevent.auth.user` để có thể khôi phục phiên khi mạng lỗi tạm thời. Khóa mã hoá token QR của hàng đợi được sinh ngẫu nhiên 32 byte lần đầu và lưu trong SecureStore dưới khóa `qevent.offline.tokenKey`; mã thiết bị ổn định theo bản cài được lưu dưới khóa `qevent.device.id`. Khóa công khai RSA phục vụ xác thực ngoại tuyến được cache trong bảng `app_meta` và làm mới từ endpoint `/api/qr/public-key`. Ứng dụng không được lưu JWT, token QR hoặc khóa bí mật trong AsyncStorage, log, analytics hay ảnh chụp màn hình; khi đăng xuất phải xoá token, thông tin người dùng và cache truy vấn.

## 5.4. Hợp đồng API và WebSocket

Mỗi dịch vụ backend công bố đặc tả OpenAPI riêng; ứng dụng sinh tự động kiểu dữ liệu vào `mobile/src/api/generated/` bằng `openapi-typescript` và dùng một client `openapi-fetch` gọi qua gateway. Client API phải gắn token Bearer cho mọi request cần xác thực, xử lý 401 tập trung bằng cách đăng xuất, đặt timeout 30 giây và ghi nhận độ lệch đồng hồ máy chủ từ header `Date` để tính hạn QR và đếm ngược. Các endpoint chính bao gồm nhóm xác thực `/api/auth/*`, nhóm sự kiện `/api/events*` và `/api/public/events`, nhóm đơn hàng `/api/orders*`, nhóm vé và QR `/api/tickets*` và `/api/qr/public-key`, nhóm lời mời `/api/invites*`, nhóm thanh toán `/api/payments/providers`, nhóm check-in `/api/checkins*`, nhóm tương tác `/api/sessions/*`, `/api/questions/*`, `/api/polls/*`, `/api/game/*` và các kênh WebSocket `/ws/qa`, `/ws/game`. Kết nối WebSocket phải gắn token, gửi thông điệp tham gia phiên hoặc game sau khi mở, duy trì heartbeat 25 giây, bỏ qua an toàn các thông điệp lạ và refetch dữ liệu khi kết nối lại.

## 5.5. Điều hướng và màn hình

Ứng dụng dùng Expo Router với các nhóm route theo vai trò. Attendee có năm tab gồm Sự kiện, Vé, Đơn hàng, Live và Tài khoản, cùng các màn hình chi tiết sự kiện, chi tiết đơn, chi tiết vé và ba màn hình tương tác Hỏi đáp, Bình chọn, Quiz. Staff có ba tab gồm Quét, Đồng bộ, Tài khoản cùng màn hình máy quét và các màn hình hỗ trợ. Organizer có năm tab gồm Tổng quan, Sự kiện, Vé, Check-in, Tài khoản cùng các màn hình quản lý sự kiện, phòng, phiên, loại vé, đội ngũ, lời mời, đơn hàng và hoàn tiền. Host có ba tab gồm Sự kiện, Tương tác, Tài khoản cùng màn hình điều khiển tương tác. Deep link dùng scheme `qevent://` để mở trực tiếp lời mời hoặc vé; RoleGate điều hướng người dùng về đúng nhóm màn hình và phải xử lý trường hợp mở sai vai trò một cách an toàn.

# 6. Yêu cầu phi chức năng

Yêu cầu về hiệu năng cổng yêu cầu thời gian phản hồi khi quét trực tuyến đạt mục tiêu dưới một giây, timeout cứng bốn giây trước khi chuyển sang nhánh ngoại tuyến và phản hồi đèn, âm thanh, rung ngay khi có kết quả. Yêu cầu về khả năng ngoại tuyến yêu cầu việc quét, xác thực chữ ký, xếp hàng và xem hàng đợi hoạt động không cần mạng, đồng thời tự đồng bộ khi có kết nối trở lại. Yêu cầu chống gian lận yêu cầu mã QR hết hạn sau 30 giây và việc chặn chụp màn hình phải được kiểm chứng trên thiết bị Android thật. Yêu cầu về tính nhất quán dữ liệu yêu cầu không bán vượt sức chứa, không check-in trùng, đặt vé idempotent và phân loại rõ ràng xung đột khi đồng bộ ngoại tuyến.

Yêu cầu về khả dụng và trợ năng yêu cầu giao diện dùng chủ đề sáng, độ tương phản đạt WCAG AA với văn bản thường tối thiểu 4.5:1, vùng chạm tối thiểu 48 dp, nhãn trợ năng cho nút và biểu mẫu, vùng thông báo trực tiếp cho đồng hồ đếm ngược QR và thông báo trạng thái quét cho trình đọc màn hình. Yêu cầu đa nền tảng yêu cầu một mã nguồn TypeScript strict chạy trên Android và iOS, cấu hình quyền camera và thông tin bảo mật cho iOS, đồng thời xử lý an toàn vùng tai thỏ và thanh điều hướng. Yêu cầu khả bảo trì yêu cầu tổ chức mã nguồn theo mô-đun tính năng, không import chéo tầng và có unit test cho các helper thuần. Yêu cầu khả kiểm thử yêu cầu bộ kiểm thử tự động hiện có 19 bộ kiểm thử với 106 ca kiểm thử, kiểm tra kiểu strict và ESLint đều sạch, kèm kịch bản kiểm thử E2E và kiểm chứng API thật. Yêu cầu về thời gian yêu cầu mọi tính toán hạn QR và đếm ngược dùng `serverNow()` bù lệch giờ từ header `Date` của server. Yêu cầu bảo mật thiết bị yêu cầu bí mật nằm trong SecureStore, token QR trong hàng đợi được mã hoá AES và không ghi log token.

# 7. Tiêu chí chấp nhận và truy vết kiểm thử

Sản phẩm được coi là đạt yêu cầu khi tất cả nhóm chức năng ở Mục 3 được hiện thực, các quy tắc nghiệp vụ ở Mục 4 được thực thi ở server và được phản ánh đúng trong ứng dụng, các yêu cầu phi chức năng ở Mục 6 có bằng chứng kiểm chứng, và các luồng chính hoạt động ổn định với dữ liệu thật trên server `https://qevent.io.vn`. Nhóm kiểm thử đã xây dựng ma trận 20 kịch bản chức năng bao quát đăng nhập bốn vai trò, đăng ký trùng email, đặt vé idempotent, hết vé, QR hợp lệ và QR bị chặn bởi đơn chưa xác nhận, chặn chụp màn hình, soát vé trực tuyến và trùng đồng thời, xác thực và đồng bộ ngoại tuyến, hỏi đáp có dữ liệu và rỗng, bình chọn, quiz, phân quyền host, điều khiển tương tác và tổng quan organizer.

Bằng chứng kiểm thử tự động ghi nhận TypeScript strict không lỗi, ESLint không lỗi, 19/19 bộ kiểm thử và 106/106 ca kiểm thử đều đạt trong khoảng 11,2 giây. Kiểm chứng trên server thật ghi nhận endpoint `/health` trả 200 với ba dịch vụ downstream đều `ok` và ba circuit breaker đều `CLOSED`; ứng dụng Android chạy trên emulator với Expo Go đăng nhập và thao tác được cho cả bốn vai trò bằng dữ liệu thật, bao gồm kết nối WebSocket thật hiển thị trạng thái đang cập nhật trực tiếp. Một lỗi thật đã được phát hiện khi mở Hỏi đáp của phiên không có câu hỏi gây lỗi điều hướng; nguyên nhân được xác định là cách thay đổi `ListEmptyComponent` động trong `FlatList`, đã được sửa bằng cách tách nhánh render riêng cho trạng thái lỗi, đang tải và rỗng, sau đó kiểm chứng lại thành công trên emulator và giữ nguyên kết quả kiểm thử tự động.

# 8. Ràng buộc, giả định, hạn chế và hướng phát triển

Hệ thống giả định thiết bị của nhân viên soát vé có camera hoạt động, có dung lượng lưu trữ đủ cho cache vé và hàng đợi quét, đồng thời người dùng cấp quyền camera khi được yêu cầu. Hệ thống giả định đồng hồ thiết bị có thể lệch so với máy chủ nhưng ứng dụng bù lệch bằng header `Date`; nếu không có kết nối mạng, ứng dụng vẫn phải cho phép xem mã QR cũ đến hết hạn và xếp hàng các lượt quét chưa xác minh được. Backend được giả định tuân thủ các hợp đồng OpenAPI đã công bố và các quy tắc phân quyền ở gateway và từng service. Ứng dụng không giả định có push notification hoặc email giao dịch vì các kênh này chưa thuộc phạm vi phiên bản hiện tại.

Các hạn chế đã biết gồm việc chưa có push notification hoặc email giao vé và nhắc phiên live, một số màn hình chưa có kiểm thử hồi quy giao diện tự động đầy đủ, mẫu danh sách rỗng động còn xuất hiện ở một số màn hình tương tác khác và cần được rà soát theo cùng cách sửa của màn Hỏi đáp, việc chụp ảnh màn hình QR trên Android bị đen là hành vi đúng thiết kế nên cần dùng log UI dump hoặc ảnh thiết kế khi làm hồ sơ nghiệm thu, và việc kiểm chứng trên iOS thật chưa được thực hiện do môi trường hiện có chỉ có emulator Android. Tệp Figma đã được mở rộng lên 15 màn hình cho bốn vai trò với bộ biểu tượng vector thống nhất, thay thế các ký hiệu tạm thời trước đây; các màn hình còn lại của web console và màn trình chiếu vẫn nằm ngoài phạm vi ứng dụng di động.

Hướng phát triển tiếp theo gồm bổ sung push notification và email giao dịch, hoàn thiện kiểm thử hồi quy giao diện cho các màn hình chính, chạy kiểm thử E2E đầy đủ bốn vai trò trên CI, kiểm chứng trên thiết bị iOS thật, bổ sung tùy chọn chế độ tối nếu yêu cầu thiết kế thay đổi, và mở rộng các tính năng như ví điện tử, bản đồ ghế hoặc phân tích hành vi ẩn danh khi có yêu cầu mới được phê duyệt.
