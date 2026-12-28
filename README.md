SrimpViet 3D · 3.3.0

Bạn nhận một hồ trống và 2.500.000 đồng trong game. Chỉ có một chế độ gây đàn. Bản 3.3 đọc ô lưu 3.2 trên cùng thiết bị và cùng địa chỉ game. Đừng gỡ APK cũ nếu muốn giữ dữ liệu. Game chưa đồng bộ giữa thiết bị.

Dựng hồ
• Vật tư có sáu nhóm, mỗi nhóm tám món. Đọc cả ưu điểm và rủi ro. Giá nền tính theo bao cho cả hồ. Đá, lũa, cây và thiết bị tính theo từng món.
• Chọn nền, kéo nhiều đường qua đáy. Rải chồng để làm dốc. Bố trí → Xẻng để gạt, hoặc Hoàn tác nếu đặt sai.
• Chọn vật trang trí rồi chạm kéo trên đáy để đặt. Xoay hoặc đổi cỡ, nhấn Xong. Thử đặt rêu gần tâm đá hoặc gốc lũa. Vào Bố trí để chọn lại từng món và trả vật tư. Vật liệu lọc được thêm vào lọc đang lắp. Chọn lọc mới sẽ hoàn tiền lọc cũ.
• Khi không cầm dụng cụ, kéo để xoay, trượt hai ngón hoặc kéo chuột phải để di chuyển. Chụm hai ngón hoặc lăn chuột để thu phóng.
• Rót nước → chọn nguồn → Cầm bình rót. Giữ nút để rót, nhả để dừng. Đĩa giúp hạn chế xới nền. Nếu muốn làm lại, vào Bố trí → Dỡ hồ. Chỉ hồ chưa thả tép mới dỡ được.
• Cycle bắt đầu khi đã có lọc và đủ nước. Chạm giờ để tạm dừng, chạm tốc độ để chuyển 1×, 10× và 30×. +1 ngày áp dụng cho toàn trại. Thay đổi vật tư chính có thể làm chu kỳ bắt đầu lại.
• Mở Thả tép để đọc dải nước từng hệ trước khi mua. Sau khi hết thời gian cycle, mở Cycle → Đo nước. Nhúng bút và ghi kết quả. Lấy mẫu từng ống NH₃, NO₂, NO₃, nhỏ đủ giọt, lắc rồi chọn màu tương ứng. Đóng bảng đo bằng nút ×.
• Chọn số lượng và dòng tép. Trại có 16 dòng lạnh, 12 Sulawesi, 10 Neo. Sau khi thả, chạm vào tép để theo dõi. Mở tên hồ để mua thêm hồ. Trong chế độ dựng hồ khác, hồ cũ vẫn chạy.
• Chỉ số, giá tiền, chu kỳ vi sinh và định lượng được đơn giản hóa cho game. Bản này chưa mô phỏng hóa học thực, va chạm từng cành lũa hoặc di truyền riêng cho từng dòng.

Nuôi và chọn giống
• Tép đủ 35 ngày có thể ghép khi khỏe và nước sạch. Chọn cá thể, xem phả hệ rồi ghép một cặp khác giới. Tép lạnh và Neo lai trong cùng hệ, Sulawesi ghép cùng dòng. Tránh cận huyết bằng cách kiểm tra bố mẹ.
• Lứa đầy đủ có hai đực, một cái. Mỗi con thừa hưởng gen từ cả hai bố mẹ. Ghép hai F1 để xem F2 phân ly màu. Gen, bệnh và thời gian trong game đều là mô phỏng.
• Mở Chăm hồ → Vợt. Đưa vợt chậm đến con muốn bắt, giữ khoảng nửa giây rồi nhấc lên. Chọn chuyển sang hồ cùng hệ, cách ly hoặc bán nếu đủ điều kiện.
• Dùng Hút cặn rà qua chấm nâu. Dùng Nhíp gắp vật thừa. Kiểm tra GH, TDS và bù nước từ từ để tránh kẹt vỏ. Khi có cảnh báo, vào Chăm hồ → Sức khỏe đàn, cách ly, xử lý rồi trả tép về đàn.
• Chạm tên hồ để mua tầng kệ, sau đó dựng hồ mới. Mỗi bước tốn 300.000 đ chưa gồm vật tư. Kệ tối đa 4 hồ. Nhấn Đổi vị trí rồi chọn ô đích.
• Khi đóng game ở 1×, một ngày trong hồ trôi qua sau 24 phút thực. Thời gian ngoại tuyến dừng khi phát hiện bệnh. Muốn giữ nguyên toàn trại, chọn Dừng trong mục Khi đóng game.

Cài đặt
Android 8 trở lên cài APK bằng tùy chọn Cập nhật. Windows x64 giải nén cả thư mục rồi mở SrimpViet.exe. Trên máy tính cũng có thể mở HTML bằng trình duyệt. iPhone và iPad dùng Safari mở bản HTTPS, chọn Chia sẻ → Thêm vào Màn hình chính, mở lần đầu khi có mạng. Dự án Xcode chưa ký.
Hồ 3D dùng WebGL 2 và WebAssembly. Nếu thiếu WebGL 2, lúc dựng hồ có sơ đồ 2D và khi nuôi dùng cảnh 2,5D có sẵn. Nên bật tăng tốc đồ họa để xem đúng bố cục đã dựng.

## Mã nguồn và dựng lại

- web/life.js, seasons.js và journey.js tính sinh thái hồ, di truyền, dòng tiền, nhiệm vụ. web/scene.js xử lý camera, cảm ứng, trạng thái ứng dụng và nối dữ liệu với mô hình 3D. Mã còn lại của phiên bản 1.0 hỗ trợ thẻ giống, giao diện và dự phòng.
- Source/SrimpViet chứa phần hình học C++ và bộ xương động. Preview/Bridge.cpp là giao diện WebAssembly. Preview/engine.js dùng Three.js, đọc hành vi của từng con từ bản lưu và truyền vào khung hình. Preview/Shaders.js điều khiển ánh sáng, khúc xạ mô phỏng và độ sâu trường ảnh. Đây là bản WebGL 2, không phải gói Unreal Engine.
- Chạy python3 -m http.server 3712 --directory web rồi chạy python3 manual_test.py và node phase_test.cjs. Tệp web/nursery.js lưu bố cục và mô phỏng cycle.
- Để dựng lại đồ họa, dùng Zig 0.13, Node và Python 3.11 trở lên. Chạy npm ci --prefix Preview rồi sh Preview/rebuild.sh. Đặt ZIG nếu zig chưa có trong PATH. Khi chỉ sửa luật chơi, chạy python3 export.py out để tạo lại bộ đệm ngoại tuyến, trang độc lập và bản web ZIP. Bản Apple dùng Game.html sao chép từ trang độc lập. Không lưu khóa ký trong mã nguồn.
- desktop/ dùng Electron 45.8.2. Đặt desktop/main.js và desktop/package.json vào resources/app/ cùng thư mục web/ trong bản phân phối Electron. Xem Apple/HUONG-DAN.txt nếu cần tự dựng trên máy Mac. Thư mục .agents/skills/ có ba kỹ năng kiểm tra của dự án.
- Âm thanh nước và hiệu ứng được tạo cho dự án. Thông tin giấy phép Three.js và phông chữ đi kèm trong web/art/LICENSE.txt.

## Kiểm thử 3.3.0

Chạy node Preview/optics.cjs và node Preview/check.cjs để kiểm tra hình học. Chạy python3 studio_test.py và python3 water_test.py với GAME_URL trỏ đến địa chỉ HTTP của thư mục web, có dấu / ở cuối. Có thể đặt SHOTS làm tiền tố đường dẫn cho ảnh kiểm thử.

## Dựng lại APK

Cần JDK 17 trở lên, Android SDK Platform 35, Build Tools 35.0.0 và Bash. Trỏ ANDROID_HOME tới SDK và chạy bash make-apk.sh. Có thể chỉ định BUILD_TOOLS, ANDROID_JAR và ECJ_JAR bằng đường dẫn tuyệt đối. Bản phát hành hiện tại dùng trình biên dịch Eclipse ECJ 3.39.0. Kịch bản tự tạo khóa cho bản thử trong build/. Giữ kín thư mục này. APK tự dựng có chữ ký khác với bản thử đã cung cấp nên Android không thể cập nhật chồng bản cũ. Không đưa khóa vào mã nguồn.

### Kiểm tra hình ảnh cận cảnh

Chạy node Preview/macro.cjs sau khi dựng WebAssembly để kiểm tra độ dốc lưng, tỷ lệ đốm, mũi Sula và chuyển đổi lưới. Khi render, nền và tép dùng hai bộ đệm riêng. Bộ lọc làm mờ chỉ lấy mẫu từ nền. Bộ đệm độ sâu vẫn kiểm soát vật thể che phía trước tép.
