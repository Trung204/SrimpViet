---
name: srimpviet-release
description: Đóng gói và đối chiếu bản phát hành web, Android, Windows và iOS của SrimpViet.
---

Tạo lại web/reef.js và chạy python export.py out. Chạy bash make-apk.sh với biến môi trường SDK, thư mục ký tách khỏi mã nguồn. Xác minh APK có đúng tên gói, versionCode tăng và chữ ký phù hợp nếu nâng cấp. Chép bản HTML mới nhất vào Apple/Game.html rồi đối chiếu nội dung và các giấy phép.

Chạy python verify_release.py out để kiểm tra các gói. Chỉ phát hành bản thử đã kiểm tra và ghi rõ nền tảng nào đã chạy thật. Xcode cần máy Mac, thiết bị thật cần ký ứng dụng. Loại tệp chứng chỉ, thông tin đăng nhập và dữ liệu thử khỏi bản ZIP.
