---
name: srimpviet-3d
description: Kiểm tra chuyển động 3D, hình học và giao diện cảm ứng của các hồ SrimpViet.
---

Dựng lại mã WebAssembly bằng sh Preview/wasm.sh, sau đó chạy node Preview/check.cjs. Kiểm tra cả bốn bố cục trên hai mức chi tiết. Không để chỉ số tam giác vượt giới hạn hoặc xuất hiện tọa độ không hữu hạn. Chạy python layout.py khi đã phục vụ web. Xem lại ảnh chụp các góc cận cảnh, mặt nước và hồ kính khi thay đổi camera.

Đo riêng thời gian trên CPU và thời gian GPU khi có máy thử thật. Ghi rõ loại thiết bị và kích thước khung hình. Số đo tạo hình học của Node không cho biết FPS trên điện thoại.
