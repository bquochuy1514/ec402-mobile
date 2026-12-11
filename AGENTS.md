# ec402-mobile

App mobile **Fleazo – chợ đồ cũ cho sinh viên**, đồ án thực hành môn EC402 (UIT). React Native + Expo, code theo thiết kế Figma của nhóm.

## Cách làm việc (bắt buộc)

- **Bàn từng việc một.** Mỗi quyết định: đưa các lựa chọn kèm lợi/hại và đề xuất, người dùng chốt rồi mới làm.
- **Hỏi rõ trước khi sửa file.** Làm từng bước nhỏ, không tự thêm thư viện, thư mục hay tính năng chưa bàn.
- **Giải thích khi code.** Người dùng mới học React Native và phải giải thích code khi demo cho thầy. Mỗi bước nói rõ: làm gì, vì sao, file nào chạy lúc nào, giống/khác gì với React/Next.js (người dùng đã làm web Fleazo bằng Next.js + Tailwind).
- **Ghi `docs/giai-thich.md`.** Cập nhật cộng dồn cùng lúc với code: kiến trúc, điều hướng, đăng nhập, gọi API, chat realtime, thanh toán PayOS… để người dùng đọc lại khi chuẩn bị demo.
- Ưu tiên bản ổn định, phổ biến hơn bản mới nhất.
- Sau mỗi phần việc có ý nghĩa, gợi ý một commit message.

## Quy ước

- Giao diện app: **tiếng Việt**.
- Comment trong code: **tiếng Việt**, chỉ ở chỗ cần giải thích.
- Commit: **Conventional Commits bằng tiếng Anh**, ví dụ `feat(auth): add login screen`.
- File AGENTS.md viết bằng tiếng Việt.

## Thiết bị và giới hạn

- Máy dev Windows, Node 24 LTS (quản lý bằng nvm-windows). Không có Mac, không có tài khoản Apple Developer.
- Demo trên iPhone qua **Expo Go** → chỉ dùng thư viện có sẵn trong Expo Go, Expo SDK phải khớp bản Expo Go trên App Store (hiện SDK 58). Không build iOS, không push notification.
- iPhone không gọi được `localhost` của laptop và iOS hay chặn http → gọi backend qua đường hầm https (VS Code Ports để Public).
- Socket.IO chỉ chạy khi app đang mở → khi app quay lại thì kết nối lại và tải lại dữ liệu.

## Backend

- Dùng backend có sẵn **fleazo-backend** (`D:\My Projects\fleazo\fleazo-backend`, NestJS + Prisma + PostgreSQL). Không có backend riêng cho môn này.
- Dev: gọi backend chạy trên máy (DB local). Demo: gọi bản trên Render. Đổi bằng biến `EXPO_PUBLIC_API_URL`.
- Thêm API cho mobile thẳng trên nhánh `main` của fleazo-backend, chỉ mở rộng, không phá web đang chạy; theo quy ước của repo đó (comment tiếng Anh, không nhắc AGENTS.md). Đã thêm: Google login cho mobile (deep link qua `state` OAuth, 2026-12-11). Bàn trước khi sửa.
- **Sắp xếp tin** (đã thêm 2026-11-24): `GET /products` nhận `sort` tùy chọn = `relevance` | `newest` | `price_asc` | `price_desc`. Không gửi thì giữ thứ tự cũ (khớp từ khóa trước, rồi mới nhất). Màn 03b có mục "Sắp xếp" (Phù hợp · Mới nhất · Giá thấp · Giá cao). Bản Render đã có (kiểm 2026-12-09).
- **Gọi API** (chốt 2026-11-23): luôn qua `api` trong `src/lib/api.ts` (axios, chuyển từ `lib/api.ts` của web): tự gắn Bearer token, gặp 401 thì tự làm mới token một lần, lỗi đổi bằng `parseApiError`. Token cất qua `src/lib/token-storage.ts` (`expo-secure-store`; bản web dùng `localStorage`). Địa chỉ backend đặt trong `.env.local` (không lên git, mẫu ở `.env.example`).
- Backend chỉ mở CORS cho `FRONTEND_URL` → bản web của app (localhost:8081) bị chặn khi gọi API; app trên iPhone không bị.
- **Tải dữ liệu** (chốt 2026-12-09): `useEffect` + `useState`, gom trong hook `useApi` (`src/hooks/use-api.ts`): `data`, `loading`, `error`, `refreshing`, `reload`. Không dùng TanStack Query. Hàm gọi API đặt ở `src/lib/<tên>.ts` kèm kiểu dữ liệu; hàm truyền vào `useApi` phải cố định (khai báo ngoài component). Màn danh sách có kéo xuống để tải lại (`RefreshControl`).
- **Trang chủ** (chốt 2026-12-09): "Tin mới đăng" lấy 10 tin `sort=newest`, xem thêm qua "Xem tất cả" (màn 03). Icon và nhãn ngắn danh mục ghép theo `slug` ở `src/constants/categories.ts`. Dòng "Đang xem quanh…" chưa làm (đang hiện tin cả nước). Giá trên nhãn dạng ngắn "350k", "1,2tr" (`formatShortPrice` trong `src/lib/format.ts`).
- **Chi tiết tin** (chốt 2026-12-09): `src/app/san-pham/[id].tsx` (màn 02) và `src/app/san-pham/[id]/anh.tsx` (màn 06, `fullScreenModal`, chưa có phóng to hai ngón). Backend: `GET /products/:id` trả thêm `seller._count.reviewsReceived` (thêm 2026-12-09, push 2026-12-11); app coi là tùy chọn. Bấm thẻ người bán mở màn 05. Màn bọc `key={user?.id}` để tải lại khi đăng nhập/đăng xuất. Chia sẻ bằng `Share` với link `WEB_URL/san-pham/:id` (`src/constants/links.ts`).
- **Đăng nhập** (chốt 2026-12-09): `AuthProvider` (`src/providers/auth-provider.tsx`, React Context như web) + `useAuth()`. Cụm `src/app/(auth)/` (`dang-nhap`, `dang-ky`, `xac-thuc-tai-khoan`; sau thêm `quen-mat-khau`) mở dạng `modal`; đăng nhập xong đóng cả cụm bằng `useCloseAuth()`. Form dùng `useState`, lỗi lấy từ backend qua `parseApiError` (theo từng ô hoặc `message`). Quên mật khẩu: 3 màn riêng, email qua tham số. Màn 28 Mời đăng nhập: route riêng nền trong suốt, tự vẽ khung trượt. Nút Google hiện từ 2026-12-11 (xem mục Đăng nhập Google). Đợt 1 (đăng nhập, đăng ký, OTP, tab Tài khoản tạm) và đợt 2 (quên mật khẩu `quen-mat-khau`, `quen-mat-khau/nhap-ma`, `quen-mat-khau/mat-khau-moi`; màn 28 `src/app/moi-dang-nhap.tsx` dạng `transparentModal`, tham số `reason` = `chat` | `save` | `post` | `review`) xong 2026-12-09. Phần thân nhập mã dùng chung: `OtpStep`. Thao tác cần tài khoản bọc bằng `useRequireAuth()` (khách thì mở màn 28). Nút ♥ ở chi tiết tin lưu/bỏ lưu thật (cập nhật lạc quan); "Nhắn người bán" khi đã đăng nhập mở màn chat (từ 2026-12-11).
- **Tìm kiếm, danh mục** (chốt 2026-12-10): tab Khám phá có Stack riêng `src/app/(tabs)/(kham-pha)/` (`index`, `tim-kiem` màn 03, `danh-muc` màn 04) để giữ thanh tab. Bộ lọc nằm trên tham số đường dẫn (`keyword`, `categoryId`, `condition`, `minPrice`, `maxPrice`, `sort`, `provinceCode`, `wardCode`, `universityId`), đổi bằng `router.setParams`, chuyển đổi qua `src/lib/search-filters.ts`. Bảng lọc `src/app/bo-loc.tsx` (`transparentModal`, `BottomSheet`), bộ lọc đang chỉnh cũng nằm trên tham số; Chọn danh mục `src/app/chon-danh-muc.tsx` (`modal`) trả kết quả bằng `router.dismissTo`. Kết quả dùng `FlatList` + `useProductSearch` (20 tin/trang, tải thêm khi cuộn). Tìm khi bấm "Tìm" trên bàn phím, không tìm theo từng chữ gõ. Đợt 1 xong 2026-12-10 (Sắp xếp, Danh mục, Khoảng giá, Tình trạng); đợt 2 xong 2026-12-11: Khu vực (tham số `provinceCode`, `wardCode`) và Trường người bán (`universityId` → API `sellerUniversityId`), chọn bằng `ListPickerSheet` có dòng "Tất cả…", không tự điền theo hồ sơ; chip khu vực gộp tỉnh + phường. `getProvinces`/`getUniversities` nhớ tạm Promise sau lần tải đầu.
- **Đã lưu** (chốt 2026-12-10): tab `src/app/(tabs)/da-luu.tsx`, `GET /products/saved` tải một lần 100 tin, không chia trang. Khách thấy màn trống mời đăng nhập (không tự mở màn 28). Quay lại tab thì tải lại lặng lẽ (`useFocusEffect` + `reload({ silent: true })`). Bỏ lưu bằng nút ♥ trên thẻ (`ListingCard` prop `onUnsave`), ẩn ngay, không hỏi xác nhận. Màn trống dùng `EmptyState` (`src/components/layout/`).
- **Đăng tin** (chốt 2026-12-10): `src/app/dang-tin.tsx` (11b), nút + chỉ mở khi đã đăng nhập. Đợt 1: ảnh (`expo-image-picker`, chụp hoặc chọn thư viện; bấm ảnh để đặt ảnh bìa, không kéo thả), thông tin, chỗ hẹn gặp, Gửi duyệt (`POST /products` multipart), hộp hồ sơ thiếu (13) hiện khi mở màn và khi gửi; "Hoàn thiện hồ sơ" mở màn Sửa hồ sơ (trước 2026-12-11 tạm mở web). Khung chọn danh mục/tỉnh/phường là `<Modal pageSheet>` trong màn (`src/components/listing-form/`), không phải route. Tỉnh lấy sẵn từ hồ sơ. Đợt 2 (xong 2026-12-10): trợ lý AI (12a/b; cần ảnh, gửi 3 ảnh đầu, xem trước rồi "Dùng gợi ý" điền đè tiêu đề/mô tả/danh mục con; Hủy chỉ bỏ qua kết quả), hộp 29c khi form có nội dung ("Lưu nháp" / "Bỏ tin", từ 2026-12-11). Hộp thoại dùng chung `Dialog` (`src/components/layout/dialog.tsx`). Thử AI trên máy phải bật `fleazo-ai`.
- Thanh toán: chỉ **gói thành viên qua PayOS**. Không làm đẩy tin, gia hạn tin. Webhook PayOS chỉ test được trên Render.
- **Gói thành viên** (chốt 2026-12-11): `src/app/goi-thanh-vien.tsx` (24) và `goi-thanh-vien/ket-qua.tsx` (25a–c), tham số `from` = `dang-tin` | `tai-khoan`. Backend: `POST /membership/purchase` nhận thêm `returnUrl` tùy chọn (chỉ `exp://`, `exps://`, `ec402mobile://`) và trả thêm `orderCode` (thêm 2026-12-11). App mở PayOS bằng `WebBrowser.openAuthSessionAsync` với `returnUrl = Linking.createURL("goi-thanh-vien/ket-qua")`; PayOS chuyển về thì trình duyệt tự đóng. Gói chỉ đổi qua webhook, nên màn kết quả hỏi `GET /membership/me` mỗi 2 giây (tối đa 30 giây). Cho gia hạn gói đang dùng. Mở từ sticker gói ở tab Tài khoản, dòng gói ở form Đăng tin, nút "Nâng cấp gói" khi `LISTING_LIMIT_REACHED`.
- **Tài khoản, Tin của tôi** (chốt 2026-12-11): đợt 1 xong 2026-12-11. Màn 17 `src/app/(tabs)/tai-khoan.tsx`: có "Xem trang của tôi", "Đánh giá tôi đã viết" (từ 2026-12-11); nhãn thiếu hồ sơ tính như hộp 13. Màn 20 `src/app/tin-cua-toi.tsx` (thẻ `src/components/my-listings/`): `GET /products/me` tải một lần 100 tin, đếm/lọc theo trạng thái trên máy; nút theo đường đổi trạng thái backend cho phép (tin bị từ chối chỉ có "Đăng tin mới", không hủy được); hộp 29a/29b; chỉ thẻ Đang bán bấm được. Đăng tin xong hỏi "Xem ở Tin của tôi". Tải lại khi quay về màn: hook `useReloadOnFocus`. Đợt 2: Sửa hồ sơ (18, xong 2026-12-11), Đổi/đặt mật khẩu (19, xong 2026-12-11), Sửa tin (26) và Lưu nháp (xong 2026-12-11).
- **Sửa hồ sơ** (chốt 2026-12-11): `src/app/sua-ho-so.tsx`, dùng API có sẵn `PUT /users/me`, `PUT /users/me/avatar`, `GET /universities`. Ảnh đại diện tải lên ngay khi chọn (cắt vuông). SĐT kiểm tra trên máy: 10 số, bắt đầu bằng 0. Lưu xong gọi `refreshUser()` của `AuthProvider`. Còn thay đổi chưa lưu thì ← hỏi "Bỏ thay đổi?" và tắt vuốt lùi. Mọi chỗ mở sửa hồ sơ đi qua `openProfileEditor(user)`; hồ sơ chỉ thiếu mật khẩu thì mở màn Đặt mật khẩu.
- **Sửa tin, Lưu nháp** (chốt 2026-12-11): dùng chung form `src/app/dang-tin.tsx`, có tham số `id` là chế độ sửa (`EditLoader` tải tin qua `getMyProduct` = `GET /products/me` rồi tìm theo id). Sửa được tin Đang bán (nút "Gửi duyệt thay đổi", backend cất bản sửa chờ duyệt), Chờ duyệt ("Lưu thay đổi"), Nháp ("Gửi duyệt" + "Lưu nháp"). Ẩn trợ lý AI khi sửa. Ảnh cũ mang `id` trong `LocalImage`; `PATCH /products/:id` gửi `deleteImageIds` và `imagesOrder`. Lưu nháp `POST /products/draft` cần đủ ô trừ ảnh. Không sửa backend.
- **Đổi/đặt mật khẩu** (chốt 2026-12-11): một màn `src/app/doi-mat-khau.tsx`, 19 hay 19b theo `user.hasPassword` (`PUT /users/me/change-password` / `POST /auth/set-initial-password`, có sẵn ở backend). Xong vẫn giữ đăng nhập. "Quên mật khẩu?" mở luồng quên mật khẩu có sẵn, email điền sẵn; bước cuối khi đang đăng nhập thì gỡ cụm `(auth)` và màn Đổi mật khẩu (POP 2 ở Stack gốc) thay vì về màn Đăng nhập. Dòng ở tab Tài khoản ghi "Đổi mật khẩu" hoặc "Đặt mật khẩu".
- **Nhắn tin** (chốt 2026-12-11): đợt 1 xong 2026-12-11. `socket.io-client`; `SocketProvider` (`src/providers/socket-provider.tsx`, hook `useSocket`) trong `AuthProvider`: đăng nhập thì nối, xuống nền thì ngắt, mở lại thì nối lại (`connectionKey` tăng → màn chat tải lại); token đọc mới mỗi lần nối, bị server ngắt thì `refreshSession()` rồi nối lại. Giữ online và số chưa đọc (số cam trên tab). Màn 14 `src/app/(tabs)/tin-nhan.tsx` (+30a), màn 15 `src/app/tin-nhan/[id].tsx` (FlatList `inverted`, 30 tin/trang, gửi qua socket có tin tạm, quá 10 giây báo gửi lại; Đã xem, đang nhập, online, thẻ món đồ, tin thu hồi). Thông tin món đồ qua `useProductPreviews` (cache `GET /products/:id`, 404 = "Tin không còn hiển thị"). "Nhắn người bán" gọi `POST /chat/conversations` rồi mở chat kèm `productId` (gắn vào tin đầu tiên). Component ở `src/components/chat/`. Đợt 2: nhấn giữ tin (15b–c, xong 2026-12-11): menu tự vẽ `MessageMenu` (đo vị trí bằng `measureInWindow`) gồm Trả lời (thanh trích dẫn trên ô nhập, gửi `replyToId`), Sao chép (`expo-clipboard`), Thu hồi (chỉ tin mình, hỏi xác nhận, `emit("recallMessage")`); không có vuốt để trả lời, bấm trích dẫn không cuộn tới tin gốc. Chatbot AI (16, xong 2026-12-11): `src/app/tro-ly-ai.tsx`, `POST /chatbot/message` (công khai, backend chỉ chuyển tiếp sang fleazo-ai) gửi kèm tối đa 20 tin lịch sử, cuộc trò chuyện chỉ nằm trong state; mở từ thẻ vàng "Hỏi Fleazo AI" ở màn 14 (khách cũng thấy); markdown tự xử lý `**đậm**` và gạch đầu dòng (`BotText`), không cài thư viện; "Làm mới" không hỏi lại. Vạch ngăn dòng hội thoại nét đứt. Nút "Đánh giá" ở header chat mở màn 22. Không sửa backend.
- **Đánh giá** (chốt 2026-12-11): xong 2026-12-11, không sửa backend. Trang người bán `src/app/nguoi-dung/[id].tsx` (05/05b) nằm ngoài `(tabs)` nên không có thanh tab (lệch Figma, chốt vậy để ← về đúng chỗ); một `FlatList` hai tab Đang bán (`GET /products?sellerId=`) / Đánh giá (`GET /reviews/seller/:id`), trang của mình thay hai nút bằng "Sửa hồ sơ". Viết đánh giá `src/app/viet-danh-gia.tsx` (22, `modal`, tham số `sellerId`, `name`, `avatar`): tải trước hội thoại + `GET /reviews/me/given`; chưa nhắn tin thì mời nhắn trước, đã đánh giá thì điền sẵn để sửa (`POST /reviews` ghi đè). Đánh giá tôi đã viết `src/app/danh-gia-cua-toi.tsx` (23). Lối vào: thẻ người bán ở chi tiết tin, nút "Đánh giá" ở header chat, hai dòng ở tab Tài khoản. Màn 28 thêm `reason=review`. Component ở `src/components/reviews/`. Mở chat dùng chung `startChat()` trong `src/lib/chat.ts`.
- **Đăng nhập Google** (chốt 2026-12-11): xong 2026-12-11. Backend (push lên `main` 2026-12-11): `GET /auth/google/login?returnUrl=` (chỉ `exp://`, `exps://`, `ec402mobile://`) gửi địa chỉ app qua `state` của OAuth (`GoogleAuthGuard.getAuthenticateOptions`, kèm `prompt=select_account` để luôn hiện màn chọn tài khoản); callback thấy `state` hợp lệ thì chuyển về app kèm `access_token`, `refresh_token`, lỗi thì kèm `error` (`GoogleCallbackExceptionFilter`); web không đổi. App: nút "Tiếp tục với Google" ở màn 07, `WebBrowser.openAuthSessionAsync` với `returnUrl = Linking.createURL("dang-nhap")`, rồi `signInWithTokens` của `AuthProvider`. Nếu ứng dụng OAuth trên Google Cloud còn ở chế độ Testing thì chỉ email trong danh sách test user đăng nhập được.

## Thiết kế

- Code đúng theo file Figma **"Fleazo Mobile"** (fileKey `HMDmhE5taMYXkWXSYddri6`), đọc bằng Figma MCP. Toàn bộ màn đã duyệt (01–30c, trang "Screens"); hệ màu, chữ, component ở trang "Design System".
- Phong cách "chợ phiên, giấy kraft": nền kem giấy, cam đất, xanh rêu, viền mực đậm, bóng đổ cứng, nhãn giá và sticker dán xéo. Không dùng lại phong cách web Fleazo.
- **Nghiêng** (chốt 2026-11-23): chỉ nghiêng thứ "dán lên", không nghiêng thứ để bấm hay để đọc. Giữ: nhãn giá −4°, sticker trang trí không bấm được (icon màn trống, icon hộp thoại, sticker kết quả thanh toán, phong bì OTP, logo màn đăng nhập), góc 3–6°. Mọi nút, ô, thẻ có nút, dòng chữ cần đọc: 0°.
- Font: Bricolage Grotesque (tiêu đề), Be Vietnam Pro (nội dung), Patrick Hand (chữ viết tay). Icon: Phosphor, nét Bold.
- Khung thiết kế 393×852; máy demo iPhone 15 Pro Max (430×932); kiểm tra thêm cỡ 375.
- **Tên gọi** (chốt 2026-11-23): ẩn dụ "chợ" chỉ nằm ở lời (câu chào, màn trống, lời chúc mừng), không nằm ở nhãn (tab, nút, tiêu đề, nhãn ô nhập). "chợ" chỉ có một nghĩa là app Fleazo. Từ thống nhất: **Danh mục** (không "sạp"), **Đăng tin**, **Tin mới đăng**, **Trang người bán**, **Đã lưu**, **hiển thị** (không "bày", "lên kệ"), nút **Đánh dấu đã bán**, **Hủy tin**, **Gửi duyệt**. Tên gói giữ "Basic", "Premium". Nút ghi đúng hành động, hộp xác nhận lặp lại đúng tên nút.
- **Độ tương phản** (chốt 2026-11-23): chữ phải đạt 4.5:1 (WCAG AA). Đã đậm hóa `ink400` → #7A6854, `clay500` → #B04A1A, `clay600` → #8E3A16. Chữ trên nền trũng (`bg-sunken`) luôn dùng `text-primary`; không đặt `text-muted` trên nền trũng hay nền tối.
- **Vùng chạm** (chốt 2026-11-23): mọi thứ bấm được có vùng chạm tối thiểu 44×44. Hình vẽ nhỏ hơn (chip, nút ✕, nút tròn) giữ đúng cỡ Figma, nới vùng chạm bằng `hitSlop` của `Pressable`. Hai thứ bấm được cạnh nhau cách nhau ít nhất 8px.
- **Hộp xác nhận** (chốt 2026-11-23): chỉ hỏi trước việc không hoàn tác được hoặc làm mất dữ liệu (Hủy tin, Đánh dấu đã bán, Bỏ tin đang viết). Không hỏi khi đăng xuất. Nút của việc nguy hiểm dùng màu `danger`; lựa chọn an toàn (Lưu nháp, Giữ lại) dùng màu thường.
- **Ô mật khẩu** (chốt 2026-11-23): placeholder là chữ gợi ý ("Nhập mật khẩu", "Nhập lại mật khẩu"), không dùng dấu chấm. Chữ đã gõ dùng `text-primary`, chỉ placeholder dùng `text-muted`.

## Phạm vi màn hình

Tab dưới: Khám phá · Tin nhắn · (+) Đăng tin · Đã lưu · Tài khoản. Khách xem tin tự do, chỉ bị mời đăng nhập khi thao tác cần tài khoản.

- **Xác thực:** đăng nhập (email + Google), đăng ký, OTP, quên mật khẩu 3 bước.
- **Khám phá:** trang chủ, danh mục 2 cấp, tìm kiếm + bộ lọc, chi tiết tin, xem ảnh, hồ sơ người bán + đánh giá.
- **Đăng tin:** đăng/sửa tin (nháp, gửi duyệt), trợ lý AI gợi ý từ ảnh, hoàn thiện hồ sơ người bán.
- **Tin nhắn:** danh sách hội thoại, chat (thẻ tin, trả lời, thu hồi, đã xem, đang nhập, online), chatbot AI.
- **Tài khoản:** hồ sơ, đổi/đặt mật khẩu, tin của tôi, đã lưu, viết/sửa đánh giá, đánh giá đã viết, gói thành viên + kết quả PayOS.

Không làm: trang admin (duyệt tin trên web khi demo), thông báo, báo cáo vi phạm, chặn người dùng, ảnh trong chat, trang tĩnh.

## Expo: lưu ý kỹ thuật

- **Expo đổi API mỗi bản SDK, đừng tin trí nhớ.** Trước khi viết code đụng tới API của Expo/React Native: xem bản `expo` trong `package.json`, đọc tài liệu đúng bản tại `https://docs.expo.dev/versions/v<bản>.0.0/`, hoặc mục lục `https://docs.expo.dev/llms.txt`.
- Cài thư viện bằng `npx expo install <tên>` (tự chọn bản hợp với SDK), không dùng `npm install <tên>`.
- Lệnh hay dùng:

  ```bash
  npx expo start          # chạy server dev, quét QR bằng Expo Go
  npx expo lint           # kiểm tra code
  npx tsc --noEmit        # kiểm tra kiểu TypeScript
  npx expo-doctor         # chẩn đoán lỗi thư viện, cấu hình
  npx expo install --fix  # sửa bản thư viện không khớp SDK
  ```

  Chạy lint và typecheck trước khi báo xong việc.
- Điều hướng bằng **Expo Router**: mỗi file trong `src/app/` là một màn, `_layout.tsx` định nghĩa khung điều hướng. Code không phải màn (component, hook, hàm tiện ích) để ngoài `src/app/`. Import `Link`, `router`, `useLocalSearchParams` từ `expo-router`.
- **Thư mục component** (chốt 2026-12-09): chia theo vai trò như web Fleazo: `src/components/ui/` (mảnh giao diện dùng khắp app: `AppText`, `Chip`, `PriceTag`), `layout/` (thanh tab, khung màn), `listings/` (thẻ tin, hàng lưới), `categories/` (duyệt danh mục), `listing-form/` (form Đăng tin), `my-listings/` (Tin của tôi), `chat/` (Nhắn tin), `reviews/` (Đánh giá). Nhóm mới (`auth/`, `chat/`, `form/`…) tạo khi làm tới phần đó. Không để file lẻ ở gốc `src/components/`. Phần riêng của màn chi tiết tin ở `listing-detail/` (giống web).
- Không tạo hay sửa tay thư mục `ios/`, `android/`; cấu hình native qua `app.json`.

## Style

- **NativeWind 4.2.x + Tailwind CSS 3** (chốt 2026-11-22; bản 5 còn RC). Viết style bằng `className`; theme Fleazo (màu, font, bo góc…) khai báo trong `tailwind.config.js`, lấy từ Figma.
- Cấu hình: `tailwind.config.js`, `src/global.css` (import trong `src/app/_layout.tsx`), `babel.config.js`, `metro.config.js`, `nativewind-env.d.ts`.
- **Màu theo vai trò** (chốt 2026-11-22), khớp biến "Color" trong Figma: `bg-page|surface|sunken|primary|primary-pressed|success|warning|danger|inverse`, `text-primary|secondary|muted|accent|on-primary|on-success|on-warning|on-danger|danger`, `border-strong|default|subtle|danger`. Màu gốc chỉ nằm trong biến `palette` của `tailwind.config.js`, không dùng trực tiếp trong code giao diện. `bg-primary` là cam đất, `text-primary` là mực đen.
- **Font** nạp bằng `@expo-google-fonts/*` + `useFonts` trong `src/app/_layout.tsx` (giữ màn chờ tới khi nạp xong). Mỗi độ đậm là một tên font riêng; không dùng `font-bold`/`font-semibold` với font Fleazo.
- **Chữ: luôn dùng `AppText`** (`src/components/ui/app-text.tsx`) thay cho `Text`, chọn `variant` theo kiểu chữ Figma (`display-xl`, `heading-l`, `heading-m`, `title-s`, `body-m` mặc định, `body-s`, `label-m`, `label-s`, `hand-l`, `hand-m`); màu và lề thêm bằng `className`.
- **Khoảng cách** dùng thang mặc định của Tailwind (`p-1`=4 … `p-10`=40, đã khớp Figma). **Bo góc** theo Figma: `rounded-sm`=4, `rounded-md`=10, `rounded-lg`=16, `rounded-full`. **Viền**: `border-thin`=1.5, `border-bold`=2.
- **Bóng đổ cứng** (chốt 2026-11-22): dùng `style={hardShadow}` từ `src/constants/shadow.ts` (thuộc tính `boxShadow` của React Native, `3px 3px 0px` màu mực). Không dùng class `shadow-*` của NativeWind (Android không hiện bóng lệch).
- `darkMode: "class"`: app chỉ có giao diện sáng.
- Root Stack tắt header mặc định (`headerShown: false`); mỗi màn tự vẽ header theo Figma.
- **Điều hướng** (chốt 2026-11-24): 4 tab trong `src/app/(tabs)/` (`(kham-pha)` Khám phá là một Stack, `tin-nhan`, `da-luu`, `tai-khoan`), dùng `Tabs` từ `expo-router/js-tabs` với thanh tab tự vẽ `src/components/layout/tab-bar.tsx`. Thanh tab thu gọn so với Figma (chốt 2026-12-10): nút + 48px, đáy chừa `insets.bottom - 14`. Nút + giữa không phải tab: `router.push("/dang-tin")`, màn `src/app/dang-tin.tsx` nằm ngoài `(tabs)`, `presentation: "fullScreenModal"`. Màn cần che thanh tab thì đặt ngoài `(tabs)`. Tên đường dẫn tiếng Việt không dấu, gạch nối, như web Fleazo.
- **Icon** (chốt 2026-11-24): `phosphor-react-native`, `weight="bold"`, import riêng từng icon: `import { HouseIcon } from "phosphor-react-native/src/icons/House"` (không import từ gốc gói, nạp cả bộ). Màu icon truyền qua prop `color` lấy từ `src/constants/colors.ts` (khớp `tailwind.config.js`, thêm màu khi cần).
- Sửa file cấu hình Babel/Metro/Tailwind, sửa `.env.local`, hoặc cài/gỡ thư viện xong phải tắt server và chạy lại `npx expo start --clear` (không thì Metro báo "Requiring unknown module").
- **Nút bấm** (chốt 2026-12-09): không viết `style={({ pressed }) => …}` trên `Pressable` có `className` (NativeWind bỏ qua style dạng hàm). Dùng con dạng hàm `{({ pressed }) => <View …/>}`, hiệu ứng lấy từ `src/constants/press.ts` (`sinkStyle` cho nút có bóng, `shrinkStyle` cho nút còn lại). Dùng sẵn `Button`, `IconButton`, `TextButton` trong `src/components/ui/`. Mọi thứ bấm được phải có phản hồi khi nhấn.
- **Form** (chốt 2026-12-09): nút gửi luôn bấm được; bấm thì kiểm tra trên máy trước (`src/lib/validation.ts`, câu lỗi chép từ DTO backend), lỗi hiện đỏ dưới từng ô, gõ lại thì xóa lỗi ô đó. Chỉ tắt nút khi đang gửi hoặc khi có lý do riêng (ví dụ chờ 60 giây mới được gửi lại mã).
- Nội dung sát mép trên/dưới phải tránh vùng an toàn (Dynamic Island, thanh vuốt) bằng `react-native-safe-area-context`. Màn bọc `<SafeAreaView edges={["top"]}>`; padding riêng đặt ở `View` bên trong (SafeAreaView tự đặt padding nên đè mất `p-*` ghi chung). Thanh tab tự chừa đáy bằng `insets.bottom`.
