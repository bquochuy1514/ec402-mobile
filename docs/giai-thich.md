# Giải thích app Fleazo Mobile

Ghi chú để chuẩn bị trình bày đồ án EC402. Cập nhật dần theo từng bước code.

## 1. App này là gì, nằm ở đâu trong hệ thống

App mobile là **phần frontend** của Fleazo, chạy trên điện thoại. Nó vẽ giao diện, nhận thao tác của người dùng và gọi API tới backend Fleazo có sẵn. App **không tự lưu cơ sở dữ liệu**: mọi dữ liệu (người dùng, tin đăng, tin nhắn, đánh giá, giao dịch) nằm trong PostgreSQL phía backend.

```
iPhone (app React Native) ──HTTP (REST API)──▶ fleazo-backend (NestJS + Prisma) ──▶ PostgreSQL
                          ◀──Socket.IO──────  (chat realtime: tin nhắn, đang nhập, online)
                          ──mở trang thanh toán──▶ PayOS ──webhook──▶ fleazo-backend
```

- **REST API:** lấy và gửi dữ liệu (đăng nhập, xem tin, đăng tin, lưu tin…).
- **Socket.IO:** kết nối giữ mở liên tục để tin nhắn tới ngay, không phải tải lại.
- **PayOS:** app mở trang thanh toán của PayOS; PayOS báo kết quả thẳng cho backend (webhook), backend nâng gói cho người dùng.

## 2. Code mobile khác code web thế nào

Phần lớn giống React/Next.js: vẫn là component, props, `useState`, `useEffect`, vẫn gọi API bằng axios. Khác ở chỗ code chạy ở đâu:

|                     | Web (Next.js)                       | Mobile (React Native)                                                                               |
| ------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------- |
| Chạy ở đâu          | Trong trình duyệt                   | Trực tiếp trên điện thoại                                                                           |
| Thẻ giao diện       | `<div>`, `<p>`, `<img>`, `<button>` | `<View>`, `<Text>`, `<Image>`, `<Pressable>`                                                        |
| Kết quả hiển thị    | HTML + CSS                          | Thành phần giao diện thật của iOS/Android                                                           |
| Định tuyến          | Đổi URL                             | Chồng màn: màn mới trượt đè lên, vuốt để quay lại                                                   |
| Lưu token đăng nhập | Cookie, `localStorage`              | Kho bảo mật của máy (`expo-secure-store`)                                                           |
| Phần cứng           | Hạn chế                             | Camera, thư viện ảnh, mở link thẳng vào app                                                         |
| Vòng đời            | Tab luôn mở                         | App có thể bị tạm dừng khi thoát ra màn hình chính → phải kết nối lại và tải lại dữ liệu khi mở lại |

Chữ trong React Native **bắt buộc** nằm trong `<Text>`; viết chữ trần trong `<View>` sẽ báo lỗi.

## 3. Công nghệ dùng

- **React Native:** viết app mobile bằng React và TypeScript.
- **Expo (SDK 58):** bộ công cụ bọc ngoài React Native, có sẵn nhiều thư viện (camera, ảnh, kho bảo mật…) và cho chạy thử bằng app Expo Go, không cần Mac hay Xcode.
- **Expo Router:** định tuyến theo thư mục, giống thư mục `app/` của Next.js.
- **TypeScript:** như bên web.

## 4. Cấu trúc thư mục

| File / thư mục        | Vai trò                                                            | Tương đương bên Next.js |
| --------------------- | ------------------------------------------------------------------ | ----------------------- |
| `src/app/`            | Mỗi file là một màn hình; đường dẫn thư mục = đường dẫn màn        | `app/`                  |
| `src/app/_layout.tsx` | Khung bao ngoài các màn. `<Stack />` = điều hướng kiểu chồng màn   | `layout.tsx`            |
| `src/app/index.tsx`   | Màn mở đầu tiên                                                    | `page.tsx`              |
| `app.json`            | Cấu hình app: tên, icon, màn chờ, `scheme` (link mở thẳng vào app) | `next.config`           |
| `assets/`             | Icon app, ảnh màn chờ                                              | `public/`               |
| `package.json`        | Thư viện và lệnh chạy                                              | như Next.js             |

Code không phải màn hình (component dùng lại, hook, hàm gọi API) sẽ để ngoài `src/app/`.

## 5. Chạy app trên iPhone

1. Trên laptop chạy `npx expo start`. Lệnh này bật **Metro**: gom toàn bộ code TypeScript thành một file JavaScript (giống phần build của `next dev`) và in ra mã QR.
2. Mã QR chứa địa chỉ dạng `exp://<IP laptop>:8081`. iPhone quét bằng Camera → mở trong **Expo Go** → Expo Go tải file JavaScript từ laptop qua Wi-Fi rồi chạy.
3. Sửa code và lưu → iPhone cập nhật ngay (hot reload), không cần quét lại.

Điều kiện:

- iPhone và laptop chung một mạng Wi-Fi. Nếu Wi-Fi chặn kết nối giữa các máy thì chạy `npx expo start --tunnel`.
- Expo Go bản mới yêu cầu **đăng nhập cùng một tài khoản Expo** trên laptop (`npx expo login`) và trong app Expo Go.
- Phiên bản Expo SDK của project phải khớp bản Expo Go trên App Store, vì Expo Go chỉ chạy được bản SDK mới nhất.
