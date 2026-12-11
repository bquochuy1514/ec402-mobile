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
| `src/app/(tabs)/`     | Nhóm 4 tab dưới (xem mục 9). `(tabs)/index.tsx` là màn mở đầu tiên | route group `(tên)`     |
| `src/components/`     | Component dùng lại, chia theo vai trò: `ui/` (chữ, chip, nhãn giá), `layout/` (thanh tab, khung màn), `listings/` (thẻ tin) | `components/` (web cũng chia `ui/`, `layout/`, `listings/`) |
| `src/lib/`            | Hàm gọi API theo từng nhóm (`products.ts`, `categories.ts`), client axios, hàm định dạng | `lib/` |
| `src/hooks/`          | Hook tự viết (`useApi`) | `hooks/` |
| `src/constants/`      | Giá trị cố định dùng trong JavaScript: màu cho icon, bóng đổ, icon danh mục | (web để trong CSS) |
| `app.json`            | Cấu hình app: tên, icon, màn chờ, `scheme` (link mở thẳng vào app) | `next.config`           |
| `assets/` (chưa có)   | Icon app, ảnh màn chờ. Ảnh mẫu Expo đã xóa, chờ làm icon Fleazo    | `public/`               |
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
- Hot reload chỉ gửi lại code. Metro đọc `babel.config.js`, `metro.config.js`, `tailwind.config.js`, `.env.local` **một lần lúc khởi động** → sửa các file này, hoặc cài/gỡ thư viện, thì phải tắt server và chạy lại `npx expo start --clear` (`--clear` xóa bộ nhớ đệm của Metro). Không làm vậy Metro có thể báo "Requiring unknown module": nó đánh số mọi file lúc gom code, thư viện đổi mà bảng số cũ vẫn còn.
- Dòng vàng "No apps connected. Sending sendDevCommand…" chỉ là cảnh báo: server muốn gửi lệnh cho điện thoại nhưng Expo Go đang đóng.

## 6. Viết style bằng NativeWind

React Native không có CSS. Mặc định style viết bằng object JavaScript:

```tsx
<View style={{ flex: 1, padding: 24, backgroundColor: '#FFFBEB' }} />
```

**NativeWind** (bản 4, đi với Tailwind CSS 3) cho viết `className` giống Tailwind bên web:

```tsx
<View className="flex-1 p-6 bg-amber-50" />
```

Lúc build, NativeWind đọc các class đang dùng, nhờ Tailwind tính ra style, rồi đổi `className` thành `style` mà React Native hiểu. Kết quả trên máy giống hệt viết tay object style.

Các file liên quan:

| File                  | Vai trò                                                                                                                                   |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `tailwind.config.js`  | Khai báo file nào chứa class (`src/**`) và **theme riêng của Fleazo** (màu, font…). Tương đương `@theme` trong CSS của Tailwind 4 bên web |
| `src/global.css`      | 3 dòng `@tailwind` gốc, nạp một lần trong `src/app/_layout.tsx`                                                                           |
| `babel.config.js`     | Cho phép viết `className` trên `View`, `Text`… (Babel là bộ dịch code TSX thành JavaScript)                                               |
| `metro.config.js`     | Gắn NativeWind vào Metro để xử lý `global.css`                                                                                            |
| `nativewind-env.d.ts` | Khai báo kiểu để TypeScript chấp nhận prop `className`                                                                                    |

Khác với Tailwind trên web: không có hover; một số thuộc tính CSS không tồn tại trên mobile (ví dụ `grid`), bố cục dùng flexbox và **mặc định xếp theo cột** (`flex-direction: column`), ngược với web.

`darkMode: "class"` trong `tailwind.config.js`: Fleazo chỉ có giao diện sáng, app không tự đổi màu khi iPhone bật chế độ tối (để mặc định thì bản web còn báo lỗi "Cannot manually set color scheme").

## 7. Theme Fleazo: màu, font, kiểu chữ

Toàn bộ thông số lấy từ file Figma "Fleazo Mobile" (trang Design System), gọi là **design token**: đặt tên cho từng giá trị thiết kế rồi cả app dùng tên đó thay vì gõ mã màu, cỡ chữ trực tiếp. Muốn đổi tông màu cả app chỉ sửa một chỗ.

### Màu: 2 lớp

1. **Màu gốc** (12 màu, đặt theo chất liệu chợ): paper, kraft, ink (mực), clay (cam đất), moss (xanh rêu), turmeric (vàng nghệ), brick (đỏ gạch), cream. Chỉ nằm trong biến `palette` của `tailwind.config.js`.
2. **Màu theo vai trò** (23 màu, trỏ vào màu gốc), code chỉ dùng lớp này:

| Loại | Class | Ví dụ |
| --- | --- | --- |
| Nền | `bg-page`, `bg-surface`, `bg-sunken`, `bg-primary`, `bg-warning`… | nền màn = `bg-page` (paper-200) |
| Chữ | `text-primary`, `text-secondary`, `text-muted`, `text-accent`, `text-on-primary`… | chữ chính = `text-primary` (mực đen) |
| Viền | `border-strong`, `border-default`, `border-subtle`, `border-danger` | viền thẻ = `border-strong` |

Lưu ý: `bg-primary` là **cam đất** (nút chính), còn `text-primary` là **mực đen** (chữ chính) — giống cách đặt tên trong Figma.

### Khoảng cách, bo góc, viền

- **Khoảng cách** Figma (4, 8, 12, 16, 20, 24, 32, 40) khớp sẵn thang của Tailwind: mỗi đơn vị = 4px → `p-4` = 16px, `gap-3` = 12px.
- **Bo góc** đặt tên theo Figma: `rounded-sm` = 4, `rounded-md` = 10, `rounded-lg` = 16, `rounded-full` = tròn hẳn.
- **Độ dày viền**: `border-thin` = 1.5px, `border-bold` = 2px (viền mực đậm của thẻ, nút).

### Bóng đổ cứng

Thẻ và nút Fleazo có bóng màu mực lệch 3px sang phải, 3px xuống, **không mờ** (như sticker dán trên giấy). Trên web viết `box-shadow: 3px 3px 0 #2B2118`. Trên mobile, trước đây iOS và Android vẽ bóng theo hai kiểu khác nhau, và Android không vẽ được bóng lệch sắc nét. Từ React Native 0.76 có thuộc tính `boxShadow` viết y như CSS, chạy giống nhau trên iOS, Android và web.

App để sẵn một hằng số dùng chung trong `src/constants/shadow.ts`:

```tsx
export const hardShadow: ViewStyle = { boxShadow: "3px 3px 0px #2B2118" };

<View className="rounded-lg border-bold border-strong bg-surface p-5" style={hardShadow} />
```

`className` và `style` dùng chung được trên một thẻ: NativeWind đổi `className` thành style rồi gộp với `style`. Bóng viết bằng `style` (không phải class Tailwind) vì cách đổi class bóng của NativeWind không hiện trên Android.

### Font

3 font Google, nạp bằng gói `@expo-google-fonts/*` trong `src/app/_layout.tsx`:

- **Bricolage Grotesque** (Bold, ExtraBold): tiêu đề.
- **Be Vietnam Pro** (Regular, Medium, SemiBold): nội dung, nhãn.
- **Patrick Hand**: chữ viết tay (giá, ghi chú, nhãn dán).

Cách nạp:

1. `SplashScreen.preventAutoHideAsync()` giữ màn chờ khi app vừa mở.
2. `useFonts({...})` nạp 6 font. Trên iOS font tự thêm không đổi độ đậm theo `fontWeight`, nên **mỗi độ đậm là một tên font riêng** (`BeVietnamPro-SemiBold`…).
3. Chưa nạp xong thì layout trả về `null` (không vẽ gì); nạp xong mới tắt màn chờ và vẽ app → không bị nháy font.

### Kiểu chữ: component `AppText`

React Native không có chỗ đặt font chung cho cả app như `body` trên web: `<Text>` nào không ghi font sẽ dùng font hệ thống. Vì vậy app dùng component tự viết `AppText` (`src/components/ui/app-text.tsx`) thay cho `<Text>`:

```tsx
<AppText variant="heading-l" className="text-accent">Lục theo sạp</AppText>
<AppText>Mặc định là Body M, màu chữ chính</AppText>
```

- `variant` = một trong 10 kiểu chữ Figma: `display-xl`, `heading-l`, `heading-m`, `title-s`, `body-m`, `body-s`, `label-m`, `label-s`, `hand-l`, `hand-m`. Mỗi variant gắn sẵn font + cỡ chữ + chiều cao dòng (khai báo trong `tailwind.config.js` mục `fontFamily`, `fontSize`).
- Không ghi `variant` → Body M. Không ghi màu → `text-primary`.
- `className` vẫn dùng bình thường để thêm màu, lề…
- TypeScript báo lỗi nếu gõ sai tên variant.

Đây là ví dụ **component dùng lại** của React: định nghĩa một lần, cả app dùng chung, đổi kiểu chữ chỉ sửa một nơi.

### Khung điều hướng

`src/app/_layout.tsx` dùng `<Stack screenOptions={{ headerShown: false }}>`: tắt thanh tiêu đề mặc định của Stack (vốn hiện tên file, ví dụ "index"), vì mỗi màn Fleazo tự vẽ header theo Figma. Cử chỉ vuốt từ mép trái để quay lại vẫn còn. Bên trong Stack là nhóm tab và màn Đăng tin, xem mục 9.

## 8. Gọi API: client axios

Mọi lời gọi backend đi qua một client chung `api` trong `src/lib/api.ts`, chuyển gần nguyên từ `lib/api.ts` của web Fleazo:

```tsx
const res = await api.get<Category[]>("/categories"); // = GET <EXPO_PUBLIC_API_URL>/categories
```

### Địa chỉ backend: file `.env.local`

```
EXPO_PUBLIC_API_URL=https://fleazo-backend.onrender.com/api
```

- Giống `NEXT_PUBLIC_*` bên Next.js: biến có tiền tố `EXPO_PUBLIC_` được Metro chép thẳng vào code lúc gom code → đọc bằng `process.env.EXPO_PUBLIC_API_URL`. Vì vậy **không để bí mật** (khóa API, mật khẩu) trong biến này.
- `.env.local` không đưa lên git; `.env.example` là file mẫu.
- Dev gọi backend trên máy qua đường hầm https, demo gọi bản Render: chỉ đổi một dòng này rồi chạy lại `npx expo start --clear`.

### Đăng nhập bằng token (JWT)

Backend không dùng cookie. Đăng nhập xong backend trả về 2 token:

| Token | Hạn | Dùng để |
| --- | --- | --- |
| `access_token` | 1 giờ | Gửi kèm mỗi request: header `Authorization: Bearer <token>` |
| `refresh_token` | 7 ngày | Đổi lấy cặp token mới khi access token hết hạn (`POST /auth/refresh`) |

`api.ts` dùng **interceptor** của axios (hàm chạy tự động trước/sau mọi request):

1. **Trước request:** đọc access token và gắn header `Authorization`.
2. **Sau response bị 401:** gọi `/auth/refresh` lấy token mới, lưu lại, rồi gửi lại request cũ. Người dùng không thấy gì. Nhiều request cùng 401 thì chỉ làm mới một lần (dùng chung `refreshPromise`).
3. Làm mới thất bại (refresh token cũng hết hạn) → xóa token, báo phiên đăng nhập hết (`registerAuthFailureHandler`, nối vào phần quản lý đăng nhập sau).

`parseApiError(err)` đổi lỗi axios thành `{ message }` hoặc `{ errors: { email: "..." } }` để màn hình hiện thông báo tiếng Việt.

### Cất token: `src/lib/token-storage.ts`

Khác web duy nhất ở chỗ cất token:

| | Web | Mobile |
| --- | --- | --- |
| Nơi cất | `localStorage` | `expo-secure-store`: Keychain của iPhone (mã hóa, app khác không đọc được) |
| Cách đọc | Đồng bộ `getItem()` | Bất đồng bộ `await getItemAsync()` → interceptor là hàm `async` |

`expo-secure-store` không chạy trên trình duyệt nên khi xem bản web trên laptop, file này tự dùng `localStorage` (kiểm tra `Platform.OS === "web"`).

Lưu ý bản web: backend chỉ cho phép trang web Fleazo gọi tới (CORS), nên bản web của app ở `localhost:8081` bị chặn khi gọi API. App trên iPhone không bị CORS (CORS là luật của trình duyệt).

## 9. Điều hướng: thanh tab dưới

### Hai lớp điều hướng lồng nhau

```
Stack (src/app/_layout.tsx)            chồng màn: màn mới đè lên màn cũ
├── (tabs)  (src/app/(tabs)/_layout.tsx)   4 tab dưới
│   ├── index.tsx      Khám phá
│   ├── tin-nhan.tsx   Tin nhắn
│   ├── da-luu.tsx     Đã lưu
│   └── tai-khoan.tsx  Tài khoản
└── dang-tin.tsx       Đăng tin: trượt từ dưới lên, che cả thanh tab
```

- **Stack** giống lịch sử trình duyệt: mở màn mới thì đè lên, bấm quay lại thì gỡ màn trên cùng ra.
- **Tabs**: mỗi tab là một màn **luôn được giữ lại**. Chuyển sang tab khác rồi quay về, màn cũ vẫn y nguyên (đang cuộn tới đâu, đã tải dữ liệu gì), không tải lại. Bên Next.js, chuyển trang thì component trang cũ bị gỡ; ở đây thì không.
- `(tabs)` có ngoặc là **nhóm đường dẫn**, giống route group của Next.js: gom 4 màn vào chung một layout, tên nhóm không xuất hiện trong đường dẫn (`/tin-nhan`, không phải `/(tabs)/tin-nhan`).
- Màn Đăng tin để **ngoài** nhóm `(tabs)` nên khi mở nó đè lên toàn bộ, kể cả thanh tab (đúng Figma màn 11). `presentation: "fullScreenModal"` cho màn trượt từ dưới lên và không vuốt xuống để đóng được, tránh lỡ tay mất tin đang viết; muốn đóng phải bấm ✕ (`router.back()`).

### Thanh tab tự vẽ: `src/components/layout/tab-bar.tsx`

Thanh tab mặc định của thư viện không giống Figma (không có nút + nổi, viền mực, bóng cứng), nên app vẽ lại và đưa vào qua prop `tabBar`:

```tsx
// src/app/(tabs)/_layout.tsx
<Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
```

Expo Router gọi `TabBar` và truyền vào:

| Prop | Là gì | Dùng để |
| --- | --- | --- |
| `state.routes`, `state.index` | danh sách tab và vị trí tab đang mở | vẽ từng nút, tô nền cho tab đang mở |
| `emitter` | bộ phát sự kiện | báo `tabPress` cho màn (sau này: bấm lại tab đang mở thì cuộn lên đầu) |
| `navigateToTab(key)` | hàm chuyển tab | gọi khi bấm một tab khác |
| `insets` | khoảng cần chừa ở 4 mép màn hình | chừa chỗ cho thanh vuốt của iPhone ở đáy |

Nút **Đăng tin** ở giữa không phải tab: nó chỉ gọi `router.push("/dang-tin")` (giống `router.push` của Next.js). Code chèn nút này vào giữa danh sách 4 tab: `[tab1, tab2, nút +, tab3, tab4]`.

`Tabs` import từ `expo-router/js-tabs` (SDK 58 đổi chỗ, import từ `expo-router` vẫn chạy nhưng bị đánh dấu cũ).

### Vùng an toàn (safe area)

iPhone đời mới có **Dynamic Island** ở trên và **thanh vuốt** ở dưới. Nội dung đặt sát mép sẽ bị che. Thư viện `react-native-safe-area-context` cho biết mỗi mép cần chừa bao nhiêu (`insets`), Expo Router đã bọc sẵn ở ngoài cùng.

- **Mép trên:** mỗi màn bọc trong `<SafeAreaView edges={["top"]}>`, tự đẩy nội dung xuống dưới Dynamic Island. `SafeAreaView` tự đặt padding để chừa chỗ, nên **padding riêng của màn phải đặt ở `View` bên trong**, đặt chung sẽ bị đè mất.
- **Mép dưới:** thanh tab lấy `insets.bottom` (khoảng 34px trên iPhone có thanh vuốt). Figma chừa 26px, nên code chừa `insets.bottom - 8`, tối thiểu 12px cho máy không có thanh vuốt.

Không giống web: trình duyệt tự lo phần này, còn trên app mỗi màn phải tự chừa.

### Icon: Phosphor

Figma dùng bộ icon **Phosphor, nét Bold**. App cài `phosphor-react-native` (vẽ icon bằng `react-native-svg`). Import **riêng từng icon** để app chỉ nạp đúng icon cần dùng (cả bộ hơn 1.500 icon, nạp hết thì bundle nặng thêm vài MB):

```tsx
import { HouseIcon } from "phosphor-react-native/src/icons/House";

<HouseIcon size={24} weight="bold" color={colors.textPrimary} />
```

Icon nhận màu qua prop `color` (không qua `className`), nên các màu cần dùng trong JavaScript đặt ở `src/constants/colors.ts`, giá trị khớp `tailwind.config.js`.

## 10. Trang chủ Khám phá: tải dữ liệu và thẻ tin

Màn `src/app/(tabs)/index.tsx` (màn 01 trong Figma): logo, ô tìm kiếm, hàng danh mục, thẻ trợ lý AI, lưới **Tin mới đăng** 2 cột. Ô tìm kiếm, nút lọc, "Hỏi AI", "Tất cả", "Xem tất cả" mới chỉ là hình, sẽ nối khi làm các màn tương ứng.

### Đường đi của dữ liệu

```
Màn HomeScreen
  └─ useApi(getCategories)            src/hooks/use-api.ts
       └─ getCategories()             src/lib/categories.ts
            └─ api.get("/categories") src/lib/api.ts → backend
```

Tách 3 lớp như web Fleazo (`lib/categories.ts` bên web cũng có `getCategories`):

| Lớp | File | Việc |
| --- | --- | --- |
| Gọi API | `src/lib/products.ts`, `src/lib/categories.ts` | Một hàm cho mỗi API, khai báo kiểu dữ liệu trả về |
| Trạng thái | `src/hooks/use-api.ts` | Đang tải / lỗi / dữ liệu / tải lại |
| Giao diện | màn + component | Chỉ vẽ theo trạng thái |

### Khác web: không có Server Component

Trang chủ web là Server Component: `await getCategories()` chạy trên server, HTML gửi về đã có dữ liệu. App mobile không có server riêng, mọi code chạy trên điện thoại, nên màn **hiện trước, tải sau**: lần đầu vẽ chữ "Đang tải…", API trả về thì vẽ lại có dữ liệu. Đây chính là cách `useEffect` + `useState` trong React thường (Client Component).

### Hook `useApi`

```tsx
const categories = useApi(getCategories);
// categories.data, categories.loading, categories.error, categories.reload()
```

Bên trong: `useState` giữ dữ liệu, `useEffect` gọi API một lần khi màn mở. Có cờ `cancelled`: nếu màn đóng trước khi API trả về thì bỏ qua kết quả (tránh cập nhật màn đã đóng). Hàm truyền vào phải cố định (khai báo ngoài component), nếu không mỗi lần vẽ lại sẽ là hàm mới và gọi API lại mãi.

**Kéo xuống để tải lại** là cử chỉ quen thuộc trên điện thoại: `ScrollView` nhận `refreshControl={<RefreshControl onRefresh={...} />}`, khi người dùng kéo xuống thì gọi `reload()` của cả danh mục và tin. Web không có sẵn cử chỉ này.

### Thẻ tin `ListingCard`

| Phần | Lấy từ | Ghi chú |
| --- | --- | --- |
| Ảnh | `images` có `order` nhỏ nhất | Backend trả mảng ảnh chưa sắp xếp, không lấy `images[0]` |
| Nhãn giá | `price` (chuỗi, vì Prisma Decimal) | `formatShortPrice`: 350000 → "350k", 12000000 → "12tr" (web ghi "350.000 ₫") |
| Chip | `condition` | `LIKE_NEW` → "Như mới" (bảng `CONDITION_LABELS`) |
| Dòng phụ | `wardName`, `createdAt` | Bỏ chữ "Phường" cho gọn, "2 giờ trước" do `timeAgo` tự tính (web dùng thư viện dayjs) |

Ảnh hiện bằng `Image` của **expo-image** (không phải `Image` của React Native): tự lưu ảnh vào bộ nhớ đệm, cuộn qua lại không tải lại, giống `next/image` bên web.

**Lưới 2 cột:** React Native không có CSS Grid. Code chia danh sách thành từng hàng 2 thẻ (`toRows`), mỗi hàng là `flex-row`, mỗi thẻ `flex-1` tự chia đôi bề ngang. Không tính chiều rộng bằng pixel vì số lẻ (174,5px) dễ làm thẻ thứ hai rớt xuống dòng.

### Icon danh mục

Backend chỉ trả tên và `slug`. `src/constants/categories.ts` ghép `slug` với icon Phosphor và nhãn ngắn ("Điện tử & Công nghệ" → "Điện tử"). Danh mục mới chưa có trong bảng thì hiện icon nhãn mác và tên đầy đủ. Thứ tự danh mục giữ theo backend (nhiều tin nhất lên trước).

## 11. Chi tiết tin và xem ảnh: màn có tham số

| Màn | File | Đường dẫn | Mở bằng |
| --- | --- | --- | --- |
| Chi tiết tin (02) | `src/app/san-pham/[id].tsx` | `/san-pham/12` | Bấm thẻ tin |
| Xem ảnh (06) | `src/app/san-pham/[id]/anh.tsx` | `/san-pham/12/anh?index=2` | Bấm ảnh ở màn chi tiết |

### Tham số trong đường dẫn

`[id]` trong tên file là **tham số động**, giống `app/san-pham/[id]/page.tsx` bên Next.js. Khác Next.js: không nhận `params` qua props mà đọc bằng hook:

```tsx
const { id } = useLocalSearchParams<{ id: string }>(); // "/san-pham/12" → id = "12" (luôn là chuỗi)
```

Mở màn: thẻ tin bọc trong `<Link href={{ pathname: "/san-pham/[id]", params: { id } }} asChild>`, giống `<Link>` của Next.js. `asChild` nghĩa là không tạo thêm thẻ, dùng luôn `Pressable` bên trong làm chỗ bấm. Trong code thì dùng `router.push(...)`.

Hai màn nằm ngoài `(tabs)` nên che thanh tab. Chi tiết tin trượt từ phải sang (vuốt từ mép trái để quay lại, kiểu mặc định của iPhone); xem ảnh là `fullScreenModal` hiện dần lên (`animation: "fade"`).

### Hàm tải phụ thuộc tham số: `useCallback`

`useApi` cần một hàm cố định. Hàm tải chi tiết phụ thuộc `id`, nên không khai báo ngoài component được; bọc `useCallback` để hàm chỉ đổi khi `id` đổi:

```tsx
const fetchProduct = useCallback(() => getProduct(Number(id)), [id]);
const { data: product, error, loading, reload } = useApi(fetchProduct);
```

Tin không tồn tại hoặc đã ẩn: backend trả 404 kèm câu "Sản phẩm không tồn tại", màn hiện câu đó và nút Thử lại.

### Vuốt qua từng ảnh: `FlatList` ngang + `pagingEnabled`

`FlatList` là danh sách cuộn của React Native (chỉ vẽ những phần tử đang thấy, hợp với danh sách dài). `horizontal` cho cuộn ngang, `pagingEnabled` cho mỗi lần vuốt lật trọn một ảnh. Mỗi ảnh rộng đúng bề ngang máy (`useWindowDimensions`). Số đếm "1 / 4" tính từ vị trí cuộn: `Math.round(x / bề ngang)`.

Màn xem ảnh dùng thêm:
- `initialScrollIndex` + `getItemLayout`: mở thẳng ở ảnh đã bấm (biết trước mỗi ảnh rộng bao nhiêu thì nhảy tới ngay, không phải đo).
- `scrollToIndex`: nút ‹ › và hàng ảnh nhỏ cuộn tới ảnh thứ i.
- `<StatusBar style="light" />` (expo-status-bar): nền tối nên chữ giờ, pin đổi sang màu sáng; rời màn thì tự trả lại như cũ.
- Màn xem ảnh tự tải lại tin theo `id` để lấy danh sách ảnh: đường dẫn chỉ nên chứa id, không nhét cả mảng ảnh.

### Nút chia sẻ: `Share` có sẵn

```tsx
Share.share({ message: `${title} - ${giá}\n${WEB_URL}/san-pham/${id}` });
```

Mở bảng chia sẻ của máy (Zalo, Messenger, sao chép…). Link trỏ về web Fleazo nên người nhận không cần cài app.

### Những phần chưa chạy

- Nút ♥ và "Nhắn người bán" cần đăng nhập: nối vào màn Mời đăng nhập (28) khi làm phần đăng nhập.
- Thẻ người bán: mở hồ sơ người bán (05) khi làm màn đó.
- Chưa có chụm hai ngón để phóng to ảnh.

### Backend: số lượt đánh giá

`GET /products/:id` vốn trả người bán kèm `avgRating` nhưng không có số lượt đánh giá. Đã thêm vào `fleazo-backend` (`products.service.ts`, hàm `findOne`) một dòng:

```ts
_count: { select: { reviewsReceived: true } }, // Prisma tự đếm số dòng Review của người bán
```

Response có thêm `seller._count.reviewsReceived`. Chỉ thêm trường, web Fleazo không bị ảnh hưởng. App coi trường này là tùy chọn: Render chưa deploy bản mới thì chỉ ẩn phần "· 12 đánh giá".

### Component mới

| Component | Thư mục | Việc |
| --- | --- | --- |
| `IconButton` | `ui/` | Nút tròn chỉ có icon (quay lại, chia sẻ, đóng, ảnh trước/sau); nút 40px tự nới vùng chạm đủ 44 bằng `hitSlop` |
| `PriceTag size="large"` | `ui/` | Nhãn giá to ở màn chi tiết: giá đầy đủ "350.000đ", có bóng đổ |
| `ListingGallery` | `listing-detail/` | Ảnh lớn vuốt ngang, nhãn giá, số đếm |
| `SellerCard` | `listing-detail/` | Thẻ người bán: ảnh đại diện (không có thì hiện chữ cái đầu), trường, số sao |

Vạch đứt trong bảng thông tin: iOS không vẽ được viền đứt chỉ ở một cạnh, nên vẽ một khung viền đứt rồi cắt chỉ giữ cạnh trên (`DashedDivider`).

## 12. Đăng nhập: AuthProvider và cụm màn (auth)

### Trạng thái đăng nhập dùng chung: Context

Giống hệt web (`providers/auth-provider.tsx`): `src/providers/auth-provider.tsx` bọc ngoài cùng trong `src/app/_layout.tsx`, màn nào cần thì gọi:

```tsx
const { user, isLoading, signIn, signOut } = useAuth(); // user = null nghĩa là khách
```

| Lúc nào | Việc |
| --- | --- |
| Mở app | Còn access token từ lần trước → gọi `GET /users/profile` lấy người dùng. Lỗi → xóa token, coi như khách. Trong lúc chờ: `isLoading = true` |
| `signIn(email, mật khẩu)` | `POST /auth/login` → cất 2 token vào kho bảo mật (`tokenStorage`) → `GET /users/profile` → `setUser` |
| `signOut()` | `POST /auth/logout` (lỗi mạng cũng bỏ qua) → xóa token → `setUser(null)` |
| Phiên hết hẳn giữa chừng | `api.ts` làm mới token thất bại → gọi hàm đã đăng ký qua `registerAuthFailureHandler` → `setUser(null)` |

Khác web: token cất trong `expo-secure-store` (Keychain của iPhone, đã mã hóa) thay cho `localStorage`, và mọi thao tác đọc/ghi là `async`.

### Cụm màn đăng nhập mở dạng modal

```
src/app/(auth)/
  _layout.tsx             Stack riêng của cụm
  dang-nhap.tsx           màn 07
  dang-ky.tsx             màn 08
  xac-thuc-tai-khoan.tsx  màn 09 (nhập mã OTP)
```

Stack gốc mở cả nhóm `(auth)` với `presentation: "modal"`: trượt từ dưới lên, vuốt xuống là đóng ("Để sau"). Bên trong cụm, màn mới trượt từ phải sang như thường. Đây là **Stack lồng trong Stack**: Next.js không có khái niệm này vì web chỉ đổi URL.

Đóng cụm và quay về đúng màn đang xem (ví dụ đang xem tin thì quay lại tin đó):
- `router.back()` ở màn đầu cụm: tự đóng cả cụm.
- Đăng nhập xong hoặc bấm "Để sau" (`useCloseAuth`): `navigation.getParent()` là Stack gốc, `goBack()` ở đó gỡ nguyên cụm, về đúng màn trước đó. (Bản thử `dismissAll()` rồi `back()` bị nhảy về trang chủ: `back()` thứ hai chạy trong lịch sử tab, lùi từ tab Tài khoản về tab Khám phá.) Nếu không còn màn nào bên dưới thì `router.replace("/")` về trang chủ.

Lỗi màn trắng chấm than đỏ khi bấm "Để sau" (terminal in `The action 'GO_BACK' was not handled by any navigator`): Expo Go tải lại app trong lúc đang ở màn Đăng nhập thì app **mở thẳng vào màn đó**, Stack gốc chỉ có mỗi cụm `(auth)`, `back()` không có chỗ quay về. Sửa hai lớp:
- `export const unstable_settings = { anchor: "(tabs)" }` trong `src/app/_layout.tsx`: "neo" 4 tab luôn nằm dưới cùng Stack gốc, mở thẳng vào màn nào thì bên dưới vẫn có tab.
- `useCloseAuth` kiểm `canGoBack()` của Stack gốc trước khi `goBack()`.
- `router.dismissTo("/dang-nhap")`: lùi về màn Đăng nhập nếu có trong cụm, không có thì thay màn hiện tại bằng nó (dùng ở "Đã có tài khoản? Đăng nhập" và sau khi xác thực OTP).

### Luồng đăng ký

```
Đăng ký ──POST /auth/register──▶ backend gửi mã 6 số tới email
   │
   ▼
Xác thực (email truyền qua tham số) ──POST /auth/verify-otp──▶ tài khoản được kích hoạt
   │
   ▼
Đăng nhập (email điền sẵn, hiện "Xác thực xong!") ──signIn──▶ đóng cụm
```

Đăng nhập bằng tài khoản chưa xác thực: backend trả `errorCode: "ACCOUNT_NOT_VERIFIED"` → màn hiện nút "Xác thực tài khoản" → gửi mã mới (`/auth/resend-otp`) rồi sang màn nhập mã.

### Form: useState và lỗi từ backend

Mỗi ô một `useState` (màn Đăng ký gom 4 ô vào một object), giống form React bên web. Lỗi đến từ hai chỗ, hiện cùng một kiểu (chữ đỏ dưới ô):

1. **Kiểm tra trên máy trước khi gửi** (`src/lib/validation.ts`): bấm nút mà ô trống, email sai dạng, mật khẩu chưa đủ điều kiện, nhập lại không khớp → báo ngay, không gửi. Câu báo lỗi chép đúng từ DTO của backend.
2. **Lỗi từ backend**: `parseApiError` trả `errors.email`, `errors.password`… (theo từng ô) hoặc `message` (lỗi chung: sai mật khẩu, email đã được dùng…).

Nút gửi luôn bấm được (không làm mờ chờ điền đủ): bấm mà không có phản hồi gì thì người dùng không biết sai ở đâu. Gõ lại vào ô nào thì lỗi của ô đó biến mất. Danh sách điều kiện mật khẩu (`PasswordRules`) vẫn tự tích khi gõ.

`TextInput` (ô nhập của React Native, như `<input>`) có vài prop riêng cho điện thoại:
- `keyboardType="email-address"`, `autoCapitalize="none"`: bàn phím có @, không tự viết hoa.
- `textContentType` / `autoComplete`: iPhone gợi ý email, mật khẩu đã lưu, gợi ý mật khẩu mạnh khi đăng ký, tự điền mã OTP vừa nhận.
- `secureTextEntry`: ẩn chữ thành dấu chấm (nút 👁 bật tắt).

### Ô mã OTP: một ô nhập ẩn, sáu ô vẽ

`OtpInput` có **một** `TextInput` trong suốt phủ lên 6 ô vuông. Gõ, dán mã, xóa lùi, iPhone tự điền mã đều chạy như ô nhập thường; 6 ô chỉ vẽ lại từng chữ số của `value`. Làm 6 ô nhập thật thì phải tự xử lý nhảy ô, xóa lùi, dán cả mã: rất rối.

Đếm ngược 5 phút: lưu **mốc hết hạn** (`expiresAt`), `setInterval` mỗi giây cập nhật `now`, số giây còn lại = mốc − bây giờ. Rời màn thì `clearInterval` (hàm dọn dẹp của `useEffect`). "Gửi lại" khóa 60 giây sau mỗi lần gửi.

### Component mới

| Component | Thư mục | Việc |
| --- | --- | --- |
| `TextField` | `ui/` | Ô nhập có nhãn, 3 trạng thái viền (thường / đang gõ / lỗi), dòng lỗi, nút 👁 cho mật khẩu |
| `Button` | `ui/` | Nút `primary` / `secondary` / `ghost`, trạng thái `disabled` (mờ 40%) và `loading` (vòng xoay) |
| `AuthScreen` | `auth/` | Khung chung: nền giấy, cuộn được, tự chừa chỗ khi bàn phím hiện |
| `OtpInput`, `PasswordRules` | `auth/` | Ô mã 6 số; danh sách điều kiện mật khẩu |

### Hiệu ứng khi nhấn nút (và một bẫy của NativeWind)

Bản đầu viết `<Pressable className="…" style={({ pressed }) => …}>` như ví dụ của React Native. Với NativeWind, khi có `className` thì **style dạng hàm bị bỏ qua**: nút tròn mất kích thước (mũi tên quay lại bè ngang hoặc teo nhỏ), mất hiệu ứng nhấn, nút bị tắt cũng không mờ đi.

Cách đúng: `Pressable` chỉ lo việc bấm, con của nó là **một hàm** nhận `pressed` và trả về phần vẽ:

```tsx
<Pressable onPress={...}>
  {({ pressed }) => <View className="…" style={sinkStyle(pressed)}>…</View>}
</Pressable>
```

Hiệu ứng dùng chung ở `src/constants/press.ts`:

| Loại nút | Khi nhấn |
| --- | --- |
| Có bóng đổ cứng (nút cam, nút + Đăng tin) | `sinkStyle`: dịch xuống phải 3px đúng bằng bóng và mất bóng, như ấn tờ giấy xuống bàn |
| Nút tròn, nút viền, thẻ tin | `shrinkStyle`: co nhẹ còn 95%, nền tối đi |
| Chữ bấm được (`TextButton`: "Đăng ký", "Gửi lại", "Thử lại", "Để sau") | Chữ mờ đi |
| Tab dưới | Hiện nền viên thuốc sau icon |

## 13. Đăng nhập đợt 2: quên mật khẩu, mời đăng nhập, lưu tin

### Quên mật khẩu: 3 màn, email đi qua tham số

```
src/app/(auth)/
  quen-mat-khau.tsx              10a  nhập email     → POST /auth/forgot-password
  quen-mat-khau/nhap-ma.tsx      10b  nhập mã 6 số   → POST /auth/verify-forgot-otp
  quen-mat-khau/mat-khau-moi.tsx 10c  mật khẩu mới   → POST /auth/reset-password
```

Mỗi bước `router.push({ pathname, params: { email } })` sang bước sau. Backend tự nhớ email nào đã nhập đúng mã, nên bước 3 chỉ cần gửi email + mật khẩu mới, không cần token. Xong thì `router.dismissTo("/dang-nhap", { email, reset: "1" })`: lùi qua cả 3 màn về Đăng nhập, email điền sẵn, hiện "Đổi mật khẩu xong!". Muốn gửi lại mã thì gọi lại bước 1 (backend không có API gửi lại riêng).

`StepBar` (thư mục `auth/`): 3 vạch, bước đã qua tô cam, dòng "Bước 2/3 · Nhập mã".

### Một phần thân OTP cho hai màn

Màn 09 (xác thực tài khoản) và 10b (quên mật khẩu) giống nhau, chỉ khác câu chữ và API. Phần chung tách thành `OtpStep` (`src/components/auth/otp-step.tsx`): phong bì, ô mã, đếm ngược, nút Xác nhận, "Gửi lại". Màn nào dùng thì truyền vào:

```tsx
<OtpStep
  email={email}
  subtitle="Mã đặt lại mật khẩu đã gửi tới"
  onVerify={async (code) => { await verifyForgotOtp(email, code); router.push(...) }}
  onResend={() => forgotPassword(email)}
/>
```

`onVerify` gặp lỗi thì cứ ném ra (`throw`), `OtpStep` bắt lại và hiện chữ đỏ. Giống truyền hàm xử lý vào component con bên React web, chỉ khác là hàm `async`.

### Màn Mời đăng nhập (28) và `useRequireAuth`

Khách bấm nút cần tài khoản (♥, "Nhắn người bán", sau này là Đăng tin) thì hiện khung trượt từ dưới lên, màn đang xem vẫn thấy mờ phía sau.

- `src/app/moi-dang-nhap.tsx`, Stack gốc mở với `presentation: "transparentModal"`: nền màn trong suốt, màn phía dưới không bị gỡ. Lớp tối và khung trượt tự vẽ; bấm lớp tối = "Để sau".
- Trượt lên bằng `Animated` (có sẵn trong React Native): giá trị `translateY` bắt đầu 500 rồi `Animated.spring` về 0 (nảy nhẹ). `useNativeDriver: true` đẩy hiệu ứng xuống luồng native nên mượt.
- Tham số `reason` (`chat` / `save` / `post`) đổi icon và tiêu đề.
- Bấm "Đăng nhập": `router.replace("/dang-nhap")` **thay** màn 28 bằng cụm đăng nhập. Đăng nhập xong hay "Để sau" thì về thẳng tin đang xem, không quay lại khung mời.

Hook `useRequireAuth` (`src/hooks/use-require-auth.ts`) gom việc "đã đăng nhập thì làm, chưa thì mời":

```tsx
const requireAuth = useRequireAuth();
<Pressable onPress={() => requireAuth("save", toggleSave)} />
```

### Lưu tin (nút ♥ ở màn chi tiết)

`POST` / `DELETE /products/:id/save`. Bấm là tim đổi ngay (tô kín màu cam), số "N người lưu tin này" cộng/trừ 1, rồi mới gọi API; lỗi thì trả lại như cũ. Cách này gọi là **cập nhật lạc quan** (optimistic update): người dùng không phải chờ mạng.

Backend chỉ biết tin "đã lưu chưa" (`isSaved`) khi request có token. Khách mở tin rồi đăng nhập từ màn 28 thì phải tải lại tin. Cách làm: màn bọc nội dung trong `<ProductDetailContent key={user?.id ?? "khach"} />`. **Đổi `key` là React dựng lại component từ đầu** (state mới, `useApi` tải lại): cách "reset" một component quen thuộc bên React web.

Chưa làm: "Nhắn người bán" khi đã đăng nhập (chờ phần chat), tab Đã lưu, Đăng nhập Google.

## 14. Tìm kiếm, bộ lọc, danh mục

### Stack lồng trong tab Khám phá

Figma giữ thanh tab ở màn Kết quả (03) và Danh mục (04). Muốn mở màn chồng lên mà thanh tab vẫn hiện thì tab đó phải có **Stack riêng**:

```
src/app/(tabs)/
  (kham-pha)/
    _layout.tsx   <Stack />: Stack của riêng tab Khám phá
    index.tsx     Trang chủ           "/"
    tim-kiem.tsx  Kết quả tìm kiếm    "/tim-kiem"
    danh-muc.tsx  Danh mục            "/danh-muc"
  tin-nhan.tsx, da-luu.tsx, tai-khoan.tsx
```

Thư mục có ngoặc `(kham-pha)` là **nhóm**: không thêm đoạn nào vào đường dẫn, nên trang chủ vẫn là `/`. Chuyển tab rồi quay lại thì vẫn đứng ở màn đang xem trong tab Khám phá (mỗi Stack nhớ lịch sử riêng). Chi tiết tin, bộ lọc nằm ở Stack gốc nên vẫn che thanh tab.

### Bộ lọc nằm trên đường dẫn

Giống web Fleazo để bộ lọc trong URL query, app để bộ lọc trong **tham số của màn**:

```
/tim-kiem?keyword=giáo trình&categoryId=3&condition=LIKE_NEW&maxPrice=500000&sort=newest
```

- Màn kết quả đọc bằng `useLocalSearchParams`, đổi thành query API bằng `toProductQuery` (`src/lib/search-filters.ts`; tham số đường dẫn luôn là chuỗi nên phải đổi sang số, kiểm giá trị hợp lệ).
- Đổi bộ lọc = `router.setParams({ condition: undefined })` (giống `router.replace("?…")` bên Next.js). Màn không mở mới, chỉ đổi tham số → hook thấy bộ lọc mới → tải lại.
- Nút trang chủ chỉ cần tạo đường dẫn: bấm danh mục → `/tim-kiem?categoryId=…`, "Xem tất cả" → `/tim-kiem?sort=newest`, ô tìm kiếm → `/tim-kiem?focus=1` (mở bàn phím ngay).
- Ô tìm kiếm: gõ chỉ đổi state của ô; bấm "Tìm" trên bàn phím (`returnKeyType="search"`, `onSubmitEditing`) mới đưa `keyword` lên đường dẫn và gọi API.

### Bảng Bộ lọc (`src/app/bo-loc.tsx`) và màn Chọn danh mục

```
Kết quả ──push(bo-loc, bộ lọc hiện tại)──▶ Bộ lọc (transparentModal)
                                             │ mỗi lần bấm chip: router.setParams(...)
                                             │──push(chon-danh-muc, bộ lọc đang chỉnh)──▶ Chọn danh mục (modal)
                                             │◀──dismissTo(bo-loc, bộ lọc + categoryId)──┘
Kết quả ◀──dismissTo(tim-kiem, bộ lọc)───────┘ bấm "Xem N món"
```

- Bộ lọc **đang chỉnh** cũng nằm trên tham số của bảng lọc (không phải `useState`). Lý do: màn Chọn danh mục mở chồng lên cần trả kết quả về. Expo Router không có "giá trị trả về" khi đóng màn, nên màn chọn gửi lại nguyên bộ lọc kèm `categoryId` mới bằng `router.dismissTo({ pathname: "/bo-loc", params })`: lùi về bảng lọc và thay tham số của nó.
- Nút "Xem N món": đếm trước bằng `GET /products?limit=1` (chỉ lấy con số `total`). Chờ 400ms sau lần đổi cuối mới gọi (**debounce**: `setTimeout` trong `useEffect`, hàm dọn dẹp `clearTimeout` hủy lần chờ cũ khi bộ lọc đổi tiếp).
- Ô giá chỉ nhận số, hiện dấu chấm ngăn hàng nghìn (`toLocaleString("vi-VN")`), khi gõ thì bỏ hết ký tự không phải số.
- Khung trượt dùng chung `BottomSheet` (`src/components/layout/bottom-sheet.tsx`) với màn 28.
- Chưa làm (đợt sau): Khu vực (tỉnh, phường) và Trường của người bán.

### Danh sách dài: FlatList và tải thêm khi cuộn

Màn kết quả dùng `FlatList` thay `ScrollView`: chỉ vẽ những hàng đang thấy trên màn, cuộn tới đâu vẽ tới đó (như "virtualized list" bên web). Backend trả 20 tin mỗi trang; `onEndReached` (cuộn còn nửa màn là tới đáy, `onEndReachedThreshold={0.5}`) gọi `loadMore()` lấy trang tiếp và nối vào cuối.

Hook `useProductSearch(query)` (`src/hooks/use-product-search.ts`), cùng kiểu `useApi`:
- Trả `items`, `total`, `loading`, `error`, `hasMore`, `loadingMore`, `refreshing`, `loadMore`, `reload`.
- Bộ lọc đổi thì tải lại trang 1. Kết quả lưu kèm `key` (bộ lọc lúc tải, dạng chuỗi JSON); `key` khác bộ lọc hiện tại nghĩa là đang tải → không phải `setLoading(true)` trong `useEffect` (lint của React cấm).
- `JSON.stringify(query)`: object bộ lọc được tạo mới mỗi lần vẽ, so sánh bằng chuỗi mới biết nội dung có đổi thật không.

Lưới 2 cột: `ListingRow` + `toRows` (`src/components/listings/listing-row.tsx`) dùng chung cho trang chủ và màn kết quả.

### Màn Danh mục (04)

`CategoryBrowser` (`src/components/categories/category-browser.tsx`): cột trái danh mục gốc (gốc đang chọn có vạch cam), bên phải danh mục con. `GET /categories` trả sẵn gốc kèm `children`. Dùng ở 2 chỗ, chỉ khác việc khi bấm:
- Màn Danh mục: bấm "Xem tất cả" hoặc một danh mục con → mở kết quả lọc theo danh mục đó (backend tự gom danh mục con khi lọc theo gốc).
- Màn Chọn danh mục: bấm là chọn, có dấu ✓ ở danh mục đang chọn, nút "Bỏ chọn".

Component mới khác: `SelectChip` (`ui/`): chip bấm được, có kiểu đang chọn (nền mực) và kiểu có ✕.

## 15. Tab Đã lưu

`src/app/(tabs)/da-luu.tsx` (màn 21, trống: 21b), gọi `GET /products/saved` (chỉ tin còn đang bán, mới lưu xếp trước; tải một lần tối đa 100 tin, không chia trang).

- **Khách:** hiện màn trống "Đăng nhập để xem tin đã lưu" kèm 2 nút, không gọi API (API cần token).
- **Đã đăng nhập:** `<SavedList key={user.id} />`. Đổi `key` khi đổi tài khoản → React dựng lại danh sách, không lẫn tin của người trước (cùng mẹo với màn chi tiết tin).
- **Tự cập nhật khi quay lại tab:** `useFocusEffect` (Expo Router) giống `useEffect` nhưng chạy **mỗi lần màn được hiện ra**, không chỉ lần đầu. Tab không bị gỡ khi chuyển tab, nên `useEffect` chỉ chạy một lần; muốn thấy tin vừa lưu ở màn chi tiết thì phải dùng `useFocusEffect`. Lần đầu bỏ qua (`useRef` nhớ "đã hiện lần nào chưa") vì `useApi` đã tự tải. Tải lại kiểu lặng lẽ: `reload({ silent: true })` không hiện vòng xoay.
- **Bỏ lưu:** nút ♥ tô kín ở góc ảnh (`ListingCard` nhận thêm `onUnsave`). Bấm là thẻ biến mất ngay (danh sách `removedIds` lọc bỏ), rồi mới gọi `DELETE /products/:id/save`; lỗi thì hiện lại. Không hỏi xác nhận vì làm lại được (mở tin bấm ♥).
- `Pressable` lồng trong thẻ (thẻ cũng là `Pressable` mở tin): bấm trúng nút trong thì nút trong nhận, thẻ không mở tin. Giống `event.stopPropagation()` bên web nhưng React Native tự làm: phần tử trong cùng được ưu tiên nhận chạm.

Component mới: `EmptyState` (`layout/`): sticker icon dán nghiêng, tiêu đề, lời nhắn, nút. Dùng lại cho các màn trống sau (30a–c).

## 16. Đăng tin (đợt 1)

`src/app/dang-tin.tsx` (màn 11b), mở bằng nút + giữa thanh tab. Khách bấm + thì mở màn 28 Mời đăng nhập (`useRequireAuth("post", …)` trong `tab-bar.tsx`).

**Dữ liệu khi mở màn** (4 lần `useApi`, chạy song song):
- `getProfile`: hồ sơ **mới nhất** từ backend (không dùng bản trong `useAuth`, vì người dùng có thể vừa sửa hồ sơ bên web).
- `getMyMembership` (`src/lib/membership.ts`): tên gói, số ảnh tối đa mỗi tin, số chỗ đăng tin đã dùng → dòng "Gói Miễn phí · tối đa 3 ảnh/tin · đang dùng 2/3 chỗ đăng tin".
- `getCategories`, `getProvinces` (`src/lib/locations.ts`, tỉnh kèm phường).

**Form:** mỗi ô một `useState`, giống form React bên web. Bấm Gửi duyệt thì `validateListing` (`src/lib/validation.ts`) kiểm tra trên máy trước, lỗi hiện đỏ dưới từng ô; gõ lại ô nào thì xóa lỗi ô đó. Ô giá tự thêm dấu chấm khi gõ (`formatPriceInput`), gửi đi thì bỏ dấu chấm.

**Ảnh** (`components/listing-form/photo-picker.tsx`, thư viện `expo-image-picker`):
- Bấm "Thêm ảnh" → `Alert.alert` có 2 nút: Chụp ảnh / Chọn từ thư viện (hộp chọn có sẵn của iOS).
- Camera phải xin quyền (`requestCameraPermissionsAsync`); thư viện ảnh thì iOS tự mở khung chọn riêng, không cần xin.
- Ảnh chưa tải lên ngay, chỉ giữ `uri` (đường dẫn file trên máy). Ảnh đầu là ảnh bìa; bấm ảnh khác để đặt làm bìa, ✕ để xóa.

**Gửi ảnh lên backend** (`createProduct` trong `src/lib/products.ts`): dùng `FormData` (multipart) như web. Khác web: React Native không có `File`, mỗi ảnh là object `{ uri, name, type }`; thư viện mạng của React Native tự đọc file từ `uri` để gửi. Backend nhận bằng `FilesInterceptor('images')` rồi đẩy lên Cloudinary.

**Khung chọn** (`components/listing-form/picker-sheet.tsx`): dùng `<Modal>` có sẵn của React Native (`presentationStyle="pageSheet"`: thẻ trượt lên, vuốt xuống để đóng) thay vì một route riêng như bảng Bộ lọc. Lý do: chọn xong trả thẳng về `useState` của form, không phải nhét cả form (có ảnh) vào tham số đường dẫn. Danh mục dùng lại `CategoryBrowser` (ẩn dòng "Chọn cả…" vì backend chỉ nhận danh mục con); tỉnh, phường dùng `ListPickerSheet` có ô tìm không dấu (`normalizeText`). Tỉnh lấy sẵn từ hồ sơ; đổi tỉnh thì phải chọn lại phường.

**Hồ sơ người bán** (`profile-gate-dialog.tsx`, màn 13): backend chỉ cho đăng tin khi có số điện thoại, khu vực, mật khẩu (`assertSellerProfileComplete`). App kiểm tra trước bằng `isSellerProfileComplete`: thiếu thì hiện hộp ngay khi mở màn, và lại hiện khi bấm Gửi duyệt. "Hoàn thiện hồ sơ" tạm mở trang `/ca-nhan` của web Fleazo bằng `expo-web-browser` (app chưa có màn Sửa hồ sơ); đóng trình duyệt thì tải lại hồ sơ.

**Gửi xong:** hộp "Đã gửi duyệt" rồi đóng màn. Lỗi backend: theo từng ô (`errors`), hồ sơ thiếu (`INCOMPLETE_SELLER_PROFILE`, mở lại hộp 13), hết chỗ đăng tin (`LISTING_LIMIT_REACHED`, hiện câu của backend trên nút).

Đợt 2: xem mục 17. Lưu nháp làm cùng màn Tin của tôi.

## 17. Đăng tin đợt 2: trợ lý AI, hỏi trước khi bỏ tin

**Trợ lý AI** (thẻ vàng `ai-assist-card.tsx`, khung `ai-assist-sheet.tsx`):
- Đường đi của ảnh: app → `POST /products/listing-assistant/suggest` (backend NestJS) → dịch vụ **fleazo-ai** (Python, gọi Gemini) → backend trả `{ title, description, categoryId }` về app. App không gọi thẳng Gemini: khóa API nằm ở server, không lộ trong app.
- Chỉ gửi 3 ảnh đầu (`MAX_IMAGES_FOR_AI`, khớp backend). Chưa có ảnh thì báo dưới mục ảnh, không gọi.
- Khung là `<Modal transparent>` chứa `BottomSheet`. Modal đóng thì phần bên trong bị gỡ, nên mỗi lần mở là một lượt gọi mới.
- Đang chờ (12a): `setInterval` đổi số `tick` mỗi 600ms; viền cam và chấm cam chạy theo `tick` cho thấy app vẫn đang làm.
- **Hủy / Thử lại:** mỗi lượt gọi có số `attempt`. Kết quả về thì lưu kèm số lượt; chỉ hiện nếu đúng lượt hiện tại. Hủy (khung bị gỡ) hay Thử lại (lượt mới) thì cờ `cancelled` trong `useEffect` bỏ qua kết quả cũ. Backend vẫn chạy nốt, app chỉ không dùng.
- **Dùng gợi ý** (12b): điền đè tiêu đề, mô tả, danh mục (chỉ nhận danh mục con). Tình trạng và giá người dùng tự chọn.
- Chạy trên máy: phải bật fleazo-ai (`uvicorn app.main:app --reload` trong `fleazo-ai/`), không thì backend báo "AI đang bận, vui lòng thử lại sau."

**Bỏ tin đang viết (29c):** bấm ✕ khi form đã có nội dung thì hỏi; form trống thì đóng luôn. Nút "Viết tiếp" (an toàn) và "Bỏ tin" (chữ đỏ, `Button variant="danger-ghost"`). Khi có Lưu nháp thì "Viết tiếp" đổi thành "Lưu nháp" như Figma.

Component mới dùng chung: `Dialog` (`layout/dialog.tsx`), hộp thoại giữa màn có sticker icon; hộp 13 và 29c đều dùng, sau này dùng cho 29a (Đánh dấu đã bán), 29b (Hủy tin).

## 18. Gói thành viên và thanh toán PayOS

Màn `src/app/goi-thanh-vien.tsx` (24) và `src/app/goi-thanh-vien/ket-qua.tsx` (25a–c). Mở từ tab Tài khoản, từ dòng gói ở đầu form Đăng tin, hoặc nút "Nâng cấp gói" khi đăng tin bị báo hết chỗ.

**Dữ liệu lưu ở đâu (backend):** bảng `MembershipPlan` (các gói: giá, số tin, số ảnh, số ngày), bảng `MembershipTransaction` (mỗi lần mua: người mua, gói, số tiền, `payosOrderCode`, trạng thái PENDING/SUCCESS/FAILED), và trên `User` có `membershipPlanId` + `membershipExpiresAt`.

**Luồng thanh toán từng bước:**
1. Người dùng chọn gói, bấm "Thanh toán 59.000đ".
2. App gọi `POST /membership/purchase` với `planKey` và `returnUrl` = địa chỉ của app (`Linking.createURL("goi-thanh-vien/ket-qua")`, trong Expo Go có dạng `exp://192.168.x.x:8081/--/goi-thanh-vien/ket-qua`). Backend tạo dòng `MembershipTransaction` PENDING rồi xin PayOS một link thanh toán, trả về `checkoutUrl` và `orderCode`.
3. App mở `checkoutUrl` bằng `WebBrowser.openAuthSessionAsync(checkoutUrl, returnUrl)`: trình duyệt riêng của iOS, **tự đóng** khi trang chuyển tới `returnUrl`. Người dùng quét mã QR VietQR bằng app ngân hàng.
4. Trả xong, PayOS làm **2 việc song song**:
   - Chuyển trình duyệt tới `returnUrl?code=00&status=PAID&cancel=false&orderCode=…` → trình duyệt đóng, app đọc kết quả bằng `Linking.parse`.
   - Gọi **webhook** `POST /membership/webhook` của backend trên Render (server với server). Backend kiểm chữ ký, đổi giao dịch thành SUCCESS, đổi gói của người dùng và đặt hạn = hôm nay + 30 ngày (không cộng dồn).
5. Màn kết quả: PayOS báo đã trả → màn 25b "Đang xác nhận…", hỏi `GET /membership/me` mỗi 2 giây (tối đa ~30 giây) tới khi gói đã đổi → màn 25a kèm biên nhận. Hủy hoặc tự đóng trình duyệt → 25c.

**Vì sao không tin luôn kết quả ở bước 4a?** Địa chỉ trả về đi qua máy người dùng nên có thể bị sửa tay; chỉ webhook (có chữ ký PayOS) mới đổi gói thật. App chỉ dùng nó để biết hiện màn nào, còn gói thì luôn hỏi lại backend.

**Khác web:** web chuyển cả trang sang PayOS rồi PayOS chuyển về trang `/goi-thanh-vien?membership=success`. App không phải trang web nên phải gửi thêm `returnUrl` (backend chỉ nhận địa chỉ bắt đầu bằng `exp://`, `exps://`, `ec402mobile://` để không bị lợi dụng chuyển hướng sang trang lạ); web không gửi nên chạy y như cũ.

**Mã kiểm tra lượt:** màn kết quả dùng `round` (bấm "Kiểm tra lại" là lượt mới) và `setTimeout` nối tiếp; rời màn thì `clearTimeout` + cờ `cancelled` dừng hỏi.

## 19. Tài khoản và Tin của tôi (đợt 1)

**Màn 17 Tài khoản** (`src/app/(tabs)/tai-khoan.tsx`): thẻ hồ sơ, sticker gói thành viên (bấm để mở màn Gói), nhóm Hoạt động (Tin của tôi, kèm nhãn "N chờ duyệt"), nhóm Hồ sơ (Sửa hồ sơ, kèm nhãn còn thiếu gì: "Thiếu SĐT", "Thiếu khu vực", "Chưa đặt mật khẩu"), nút Đăng xuất.
- Các dòng chưa có màn (Xem trang của tôi, Đánh giá tôi đã viết, Đổi mật khẩu) đang ẩn. Sửa hồ sơ tạm mở trang `/ca-nhan` của web.
- Màn gọi 3 API cùng lúc: `GET /users/profile` (hồ sơ mới nhất, vì có thể vừa sửa trên web), `GET /membership/me`, `GET /products/me` (đếm tin chờ duyệt).
- Phần đã đăng nhập tách thành component `AccountContent` bọc `key={user.id}`: đổi tài khoản thì React dựng lại từ đầu, không lẫn số liệu của người trước.

**Hook `useReloadOnFocus`** (`src/hooks/use-reload-on-focus.ts`): gom cách "quay lại màn thì tải lại lặng lẽ" (đã viết tay ở Đã lưu, Đăng tin) thành một hook. Bên trong là `useFocusEffect` của Expo Router: giống `useEffect` nhưng chạy mỗi lần màn hiện ra; lần đầu bỏ qua vì `useApi` đã tự tải. Web Next.js không có khái niệm này vì rời trang là trang bị gỡ; trên app, màn cũ vẫn nằm dưới ngăn xếp nên phải tự tải lại khi quay về.

**Màn 20 Tin của tôi** (`src/app/tin-cua-toi.tsx`, thẻ ở `src/components/my-listings/my-listing-card.tsx`):
- Tải một lần tối đa 100 tin (`GET /products/me?limit=100`), rồi **đếm và lọc ngay trên máy** bằng `useMemo` (giống `useMemo` bên React web). Bấm chip đổi danh sách tức thì, không gọi API lại.
- Mỗi thẻ có nhãn trạng thái (màu theo Figma), dòng phụ đổi theo trạng thái ("12 lượt lưu · còn 18 ngày", "gửi 2 giờ trước", "bán ngày 08/11"…), khung báo đang chờ duyệt bản sửa, khung lý do từ chối.
- Nút theo trạng thái, đúng đường backend cho phép (`PATCH /products/:id/status`):

| Trạng thái | Nút |
|---|---|
| Đang bán | Hủy tin, Đánh dấu đã bán |
| Chờ duyệt | Hủy tin |
| Nháp | Hủy tin, Gửi duyệt |
| Bị từ chối | Đăng tin mới (backend không cho hủy tin bị từ chối) |
| Đã bán, Hết hạn, Đã hủy | không có |

- Hủy tin và Đánh dấu đã bán không hoàn tác được nên hỏi lại bằng hộp 29a/29b (`Dialog`). Gửi duyệt bị chặn (hết chỗ, hồ sơ thiếu) thì hiện câu lỗi của backend kèm nút "Nâng cấp gói" hoặc "Hoàn thiện hồ sơ".
- Chỉ thẻ Đang bán bấm được (mở chi tiết tin), vì backend chỉ cho xem chi tiết tin đang hiển thị.
- Đăng tin xong, form hỏi "Xem ở Tin của tôi" hay "Đóng". Nếu form được mở từ Tin của tôi (tham số `from=tin-cua-toi`) thì chỉ quay lại.
- Nút Sửa và Lưu nháp: xem mục 22.

## 20. Sửa hồ sơ (màn 18)

File `src/app/sua-ho-so.tsx`. Mở từ dòng "Sửa hồ sơ" ở tab Tài khoản, nút "Hoàn thiện hồ sơ" ở hộp 13 (form Đăng tin) và khi Gửi duyệt tin nháp bị báo hồ sơ thiếu. Hàm mở dùng chung: `openProfileEditor(user)` trong `src/components/listing-form/profile-gate-dialog.tsx`. Riêng khi hồ sơ **chỉ còn thiếu mật khẩu** (tài khoản Google) thì mở màn Đặt mật khẩu (19b, mục 21).

**API (có sẵn ở backend, không phải sửa):**
- `PUT /users/me`: họ tên, SĐT, trường (`universityId`), tỉnh/phường (mã và tên phải đi cùng nhau), địa chỉ chi tiết.
- `PUT /users/me/avatar`: gửi ảnh dạng multipart (ô `avatar`), backend tải lên Cloudinary rồi trả về địa chỉ ảnh.
- `GET /universities`: khoảng 300 trường.

**Ảnh đại diện:** bấm avatar → hộp chọn "Chụp ảnh / Chọn từ thư viện" (`Alert.alert` nhiều nút) → `expo-image-picker` với `allowsEditing` + `aspect: [1, 1]` (khung cắt vuông của iOS) → **tải lên ngay**, không chờ bấm Lưu (giống web). Trong lúc tải hiện ảnh vừa chọn kèm vòng xoay.

**Form:** `useState` giữ cả form trong một object, giá trị ban đầu lấy từ hồ sơ. Bấm "Lưu thay đổi" thì kiểm tra trên máy trước (`validateProfile` trong `src/lib/validation.ts`). Backend chưa kiểm tra định dạng SĐT nên app tự kiểm tra: đúng 10 số, bắt đầu bằng 0. Email chỉ để xem (khóa). Trường, tỉnh, phường chọn bằng khung có ô tìm của form Đăng tin (`ListPickerSheet`); đổi tỉnh thì xóa phường.

**Lưu xong:** gọi `refreshUser()` mới thêm vào `AuthProvider` (lấy lại người dùng từ backend), nên mọi màn đang dùng `useAuth()` thấy thông tin mới ngay. Giống gọi lại `setUser` trong Context bên web.

**Rời màn khi chưa lưu:** so form hiện tại với giá trị ban đầu (`dirty`). Còn thay đổi thì nút ← hỏi "Bỏ thay đổi?" (`Dialog`), và **tắt vuốt lùi** bằng `<Stack.Screen options={{ gestureEnabled: !dirty }} />` đặt ngay trong màn: Expo Router cho một màn tự đổi tùy chọn của chính nó trong lúc chạy.

## 21. Đổi mật khẩu / Đặt mật khẩu (màn 19, 19b)

Một file `src/app/doi-mat-khau.tsx` cho cả hai màn, chọn theo `user.hasPassword`:
- **Có mật khẩu → 19 Đổi mật khẩu:** mật khẩu hiện tại, mật khẩu mới, nhập lại. Gọi `PUT /users/me/change-password`.
- **Chưa có (tài khoản Google) → 19b Đặt mật khẩu:** chỉ mật khẩu và nhập lại, kèm ghi chú viết tay "Bạn đang vào bằng Google…". Gọi `POST /auth/set-initial-password`, xong `refreshUser()` để `hasPassword` thành `true`. Hiện app chưa có đăng nhập Google nên chưa ai thấy 19b; làm sẵn để khỏi phải mở web.

Mở từ dòng "Đổi mật khẩu" (hoặc "Đặt mật khẩu") ở tab Tài khoản, và từ `openProfileEditor` khi hồ sơ chỉ còn thiếu mật khẩu.

**Kiểm tra trên máy:** dùng lại `newPasswordError`, `confirmPasswordError` và khung điều kiện `PasswordRules` của màn Đăng ký. Sai mật khẩu hiện tại thì backend chỉ trả câu báo chung, app đặt câu đó dưới ô "Mật khẩu hiện tại" cho dễ thấy.

**Xong:** báo "Đã đổi mật khẩu" rồi quay về, **vẫn giữ đăng nhập** (backend không thu hồi phiên, giống web).

**"Quên mật khẩu?"** mở lại luồng quên mật khẩu 3 bước có sẵn (cụm `(auth)`, dạng modal), email điền sẵn. Bước cuối (`quen-mat-khau/mat-khau-moi.tsx`) giờ kiểm tra: đang đăng nhập thì không về màn Đăng nhập nữa, mà báo rồi gỡ **2 lớp** ở Stack gốc (cả cụm modal lẫn màn Đổi mật khẩu bên dưới) bằng `navigation.getParent()?.dispatch({ type: "POP", payload: { count: 2 } })`. `getParent()` là Stack gốc vì màn này nằm trong Stack riêng của cụm `(auth)`. Giống `history.go(-2)` bên web, nhưng đi theo ngăn xếp màn của app.

## 22. Sửa tin (màn 26) và Lưu nháp

**Một form cho cả Đăng tin và Sửa tin** (`src/app/dang-tin.tsx`). Màn đọc tham số `id`:
- Không có `id` → đăng tin mới (như cũ).
- Có `id` → `EditLoader` tải tin trước (`getMyProduct`: lấy `GET /products/me` rồi tìm theo id, vì `GET /products/:id` chỉ trả tin Đang bán), có dữ liệu rồi mới dựng `ListingForm editing={tin}`. Phải chờ dữ liệu vì `useState(giá trị ban đầu)` chỉ đọc giá trị ban đầu **một lần** lúc component dựng lên, giống React web.

Mở Sửa tin từ nút **Sửa** trên thẻ ở Tin của tôi (tin Đang bán, Chờ duyệt, Nháp).

**Khác nhau theo trạng thái tin:**

| Trạng thái | Khung báo đầu form | Nút | Backend |
|---|---|---|---|
| Đang bán | "Tin đang hiển thị. Sửa xong cần duyệt lại…" | Gửi duyệt thay đổi | cất thành bản sửa chờ duyệt, người mua vẫn thấy bản cũ |
| Chờ duyệt | "Tin đang chờ duyệt…" | Lưu thay đổi | đổi luôn |
| Nháp | không | Gửi duyệt + Lưu nháp | đổi luôn; Gửi duyệt gọi thêm `PATCH /products/:id/status` → `PENDING` |

Tin Đang bán đã có bản sửa chờ duyệt: backend không trả nội dung bản đó, nên form bắt đầu từ bản đang hiển thị và khung báo ghi thêm "Bản sửa trước đang chờ duyệt sẽ được thay bằng bản này."

**Ảnh cũ và ảnh mới chung một hàng:** mỗi ảnh là `LocalImage`; ảnh đã có trên server mang thêm `id`. Khi gửi `PATCH /products/:id` (multipart), app tính:
- `deleteImageIds`: id các ảnh cũ đã bấm ✕.
- `imagesOrder`: thứ tự cuối cùng, ví dụ `[{"type":"existing","id":12},{"type":"new","fileIndex":0}]` (ảnh mới đánh số theo thứ tự file gửi lên).
- Chỉ ảnh mới (không có `id`) được gửi kèm dạng file.

**Đã sửa gì chưa:** gom mọi ô vào một chuỗi `JSON.stringify([...])`, so với chuỗi lúc mở form. Khác thì bấm ✕ hỏi "Bỏ thay đổi?"; giống mà bấm Gửi duyệt thay đổi thì báo "Bạn chưa thay đổi gì."

**Lưu nháp** (`POST /products/draft`): backend vẫn bắt đủ các ô như khi gửi duyệt, chỉ ảnh được để trống. Đăng tin mới mà bấm ✕ khi form có nội dung → hộp 29c đúng Figma: **Lưu nháp** (nút thường, an toàn) / **Bỏ tin** (chữ đỏ). Thiếu ô thì đóng hộp, báo đỏ dưới ô kèm câu "Nháp cần đủ thông tin, chỉ ảnh là để sau được". Nháp không tính vào số chỗ đăng tin và không cần hồ sơ người bán đủ (chỉ khi Gửi duyệt mới cần).

## 23. Nhắn tin realtime (màn 14, 15, 30a)

**Hai đường nói chuyện với backend:**
- **REST** (axios, như mọi màn khác) để *tải* dữ liệu: danh sách hội thoại `GET /chat/conversations`, tin cũ `GET /chat/conversations/:id/messages` (30 tin/trang), mở cuộc trò chuyện `POST /chat/conversations {recipientId}`. Hàm nằm ở `src/lib/chat.ts`.
- **Socket.IO** (thư viện `socket.io-client`, giống web) để *gửi/nhận tức thì*: một đường nối luôn mở giữa app và server, server chủ động "đẩy" sự kiện xuống mà app không cần hỏi. Gửi tin bắt buộc qua socket, vì gửi qua REST thì backend không báo cho người kia.

**`SocketProvider`** (`src/providers/socket-provider.tsx`, đọc bằng `useSocket()`), bọc trong `AuthProvider` ở `_layout.tsx`, giống `providers/socket-provider` bên web:
- Đăng nhập → tạo kết nối; đăng xuất (user đổi) → dọn kết nối trong hàm cleanup của `useEffect`.
- Địa chỉ socket = `EXPO_PUBLIC_API_URL` bỏ đuôi `/api` (web dùng biến riêng `NEXT_PUBLIC_SOCKET_URL`). Phần đường dẫn sau tên miền Socket.IO hiểu là **namespace** (kênh con); để `/api` thì server báo "Invalid namespace" và không bao giờ nối được.
- Token gửi qua `auth` dạng hàm: mỗi lần nối (lại) đều đọc token mới nhất từ SecureStore. Backend từ chối token hết hạn bằng cách ngắt kết nối (`reason = "io server disconnect"`) → app gọi `refreshSession()` (hàm làm mới token dùng chung với axios trong `api.ts`) rồi nối lại.
- **Khác web:** iOS không cho app giữ kết nối khi xuống nền. `AppState` (API của React Native báo app đang mở/ở nền) → xuống nền thì `disconnect()`, mở lại thì `connect()`. Mỗi lần nối lại thành công `connectionKey` tăng 1; các màn chat theo dõi số này để tải lại tin bị lỡ.
- Giữ chung cả app: ai đang online (`getOnlineStatus`, `userOnline`/`userOffline`) và số chưa đọc từng cuộc trò chuyện (`newMessageNotification`) → tổng hiện thành số cam trên icon tab Tin nhắn (`tab-bar.tsx`).

**Màn 14 – Tin nhắn** (`src/app/(tabs)/tin-nhan.tsx`): `useApi(getConversations)`, tải lại khi quay về tab, khi kết nối lại và khi có `newMessageNotification` (dòng có tin mới nhảy lên đầu). Mỗi dòng: avatar + chấm xanh online (`ChatAvatar`), tên, giờ (`formatChatTime`: "10:24", "Hôm qua", "T2", "12/11"), món đồ gần nhất, tin cuối ("Bạn: …" nếu mình gửi), số chưa đọc. Chưa có cuộc nào → màn trống 30a. Khách → mời đăng nhập.

**Màn 15 – Chat** (`src/app/tin-nhan/[id].tsx`, nằm ngoài `(tabs)` để che thanh tab). Tham số: id cuộc trò chuyện, tên/avatar người kia (vẽ header ngay không chờ tải), `productId` (món đang hỏi).
- **Danh sách lật ngược** (`FlatList inverted`): phần tử đầu nằm ở đáy, nên mở màn là thấy tin mới nhất; cuộn lên tới đầu (`onEndReached`) thì tải trang cũ hơn. Mảng tin giữ thứ tự cũ → mới, chèn dòng ngăn ngày rồi `reverse()` trước khi đưa vào list.
- **Vào phòng:** `emit("joinConversation")` → server cho vào phòng của cuộc trò chuyện (để nhận `newMessage`), đánh dấu đã xem, trả lời người kia có online không. Làm lại mỗi lần kết nối lại. Có tin mới khi đang mở màn → gửi lại `joinConversation` để đánh dấu đã xem ngay (như web), bên kia thấy "Đã xem".
- **Gửi tin ("cập nhật lạc quan"):** thêm ngay một tin tạm (id âm, mờ, "Đang gửi…") rồi `emit("sendMessage")`. Server không trả lời riêng mà phát `newMessage` vào phòng, cả người gửi cũng nhận → thay tin tạm bằng tin thật. Quá 10 giây chưa thấy → "Chưa gửi được · bấm để gửi lại".
- Tin đầu tiên khi mở từ "Nhắn người bán" gắn `productId` → bong bóng có thẻ món đồ. Dải món đồ trên đầu màn lấy từ `GET /products/:id`, nhớ tạm trong `useProductPreviews` (dùng chung mọi màn); tin không còn Đang bán thì backend trả 404 → hiện "Tin không còn hiển thị".
- **Đang nhập:** gõ chữ → `emit("typing")` một lần; ngừng gõ 2,5 giây, gửi tin hoặc rời màn → `stopTyping`. Bên nhận hiện ba chấm, tự tắt sau 6 giây nếu không nghe gì thêm.
- `KeyboardAvoidingView`: bàn phím mở thì đẩy danh sách và ô nhập lên (web không cần vì trình duyệt tự lo).
- Tin đã thu hồi (`messageRecalled`) hiện "Tin nhắn đã thu hồi" (viền đứt nét). Chatbot AI (16): xem mục 24.

**"Nhắn người bán"** (chi tiết tin): khách → màn 28; đã đăng nhập → `openConversation(seller.id)` (có rồi thì backend trả cuộc cũ) → mở màn chat kèm `productId`. Tin của chính mình thì báo không nhắn được. Cuộc trò chuyện chưa có tin nào không hiện ở màn 14.

### 23b. Nhấn giữ tin: Trả lời, Sao chép, Thu hồi (màn 15b, 15c)

- **Nhấn giữ** (`Pressable onLongPress`, giữ 0,3 giây): bong bóng có `ref` (giống `useRef` + `ref` bên React web) để gọi `measureInWindow` → biết bong bóng đang nằm ở đâu trên màn. Màn chat cất `{ tin, vị trí }` vào state rồi vẽ `MessageMenu` (`src/components/chat/message-menu.tsx`).
- **`MessageMenu`**: `<Modal transparent>` có nền tối mờ (bấm nền để đóng). Menu đặt ngay dưới bong bóng; gần đáy màn thì bật lên trên. Tin của mình canh mép phải, tin người kia canh mép trái. Tin người kia không có "Thu hồi" (backend chỉ cho người gửi thu hồi). Tin đang gửi, gửi lỗi hay đã thu hồi thì không mở menu.
- **Trả lời**: cất tin vào state `replyTo`, hiện thanh "Đang trả lời …" trên ô nhập (nút ✕ để bỏ) và gọi `inputRef.current?.focus()` để mở bàn phím. Gửi thì kèm `replyToId` trong `sendMessage`; backend trả tin có `replyTo` → bong bóng hiện trích dẫn viền cam.
- **Sao chép**: thư viện `expo-clipboard` (`Clipboard.setStringAsync`). React Native không còn Clipboard có sẵn (web dùng `navigator.clipboard`).
- **Thu hồi**: hỏi lại bằng `Dialog` "Thu hồi tin nhắn?" (nút đỏ) vì không hoàn tác được; web thì không hỏi. Đồng ý → `emit("recallMessage", { messageId })`. Backend chỉ đánh dấu `isRecalled` (nội dung vẫn trong DB) rồi phát `messageRecalled` cho cả phòng → hai bên cùng đổi thành "Tin nhắn đã thu hồi", kể cả trích dẫn đang trỏ tới tin đó.

## 24. Trợ lý Fleazo AI (màn 16)

**Đường đi của một câu hỏi:** app → `POST /chatbot/message` (fleazo-backend, không cần đăng nhập) → backend chuyển tiếp sang dịch vụ **fleazo-ai** (Python) → fleazo-ai hỏi **Gemini**. Nếu người dùng muốn tìm đồ, Gemini gọi "hàm" `search_listings`; fleazo-ai gọi `GET /products` của backend rồi trả về cả câu trả lời (`reply`) lẫn danh sách tin (`listings`). App không nói chuyện thẳng với Gemini, nên khóa API nằm yên trên server.

**Không ai lưu cuộc trò chuyện:** backend không có bảng nào cho chatbot. App giữ mảng tin trong `useState` và mỗi lần hỏi gửi kèm `history` (tối đa 20 tin gần nhất, `src/lib/chatbot.ts`) để AI "nhớ" ngữ cảnh. Vai trò `user` / `model` là cách gọi của Gemini. Lịch sử phải xen kẽ người dùng / AI, nên khi lỗi app vẫn thêm một câu của AI (câu báo lỗi), giống web.

**Màn `src/app/tro-ly-ai.tsx`** (ngoài `(tabs)`, mở từ thẻ vàng "Hỏi Fleazo AI" ở đầu tab Tin nhắn, khách cũng thấy):
- Lời chào + 3 gợi ý bấm là gửi (ẩn khi đã có tin). "Làm mới" xóa state, không hỏi lại vì không có gì được lưu.
- Danh sách dùng `ScrollView` thường (không lật ngược như màn chat) để lời chào nằm trên đầu; `onContentSizeChange` → `scrollToEnd` để luôn thấy câu mới nhất.
- Kết quả tìm đồ: `ScrollView horizontal` chứa `MiniListingCard` (`src/components/chat/`), bấm mở trang tin. Mở tin rồi quay lại thì cuộc trò chuyện vẫn còn, vì màn trợ lý vẫn nằm bên dưới trong Stack (chưa bị gỡ); bấm ← thoát hẳn thì mất.
- **Markdown**: Gemini hay viết `**đậm**` và dòng `- `. `BotText` tự xử lý đúng hai kiểu đó (tách chuỗi bằng biểu thức chính quy, phần đậm là `AppText` lồng trong `AppText`, giống `<strong>` trong `<p>`), không cài thư viện. Web dùng `react-markdown`.
- Thử trên máy thì phải bật `fleazo-ai`; bản Render có thể "ngủ", lần hỏi đầu chậm.

### 24b. Ba chấm nhấp nhô "đang soạn tin"

`TypingDots` (`src/components/chat/typing-dots.tsx`), dùng ở màn chat (người kia đang gõ) và màn trợ lý AI (đang chờ trả lời).
- Dùng **`Animated`** có sẵn của React Native (không cài thư viện). Mỗi chấm có một `Animated.Value` chạy từ 0 → 1 → 0; `interpolate` đổi giá trị đó thành `translateY` (nhảy lên 5px) và độ đậm. Ba chấm bắt đầu lệch nhau 150ms nên thành "làn sóng"; `Animated.loop` lặp mãi, cleanup của `useEffect` dừng khi ba chấm biến mất.
- `useNativeDriver: true`: chuyển động chạy ở phía native, không phải JavaScript tính từng khung hình, nên vẫn mượt khi JS đang bận. Bên web làm bằng CSS `@keyframes` + `animation-delay`.
- Tạo `Animated.Value` bằng `useState(() => …)` để chỉ tạo một lần khi component dựng lên (giống `useRef`, nhưng đọc trong lúc vẽ thì không bị lint bắt lỗi).

## 25. Đánh giá người bán (màn 05, 05b, 22, 23)

**Luật của backend** (đọc ở `reviews.service.ts`): đánh giá chấm *người bán*, không gắn với món đồ. Mỗi cặp (người viết, người bán) chỉ có **1** đánh giá: `POST /reviews` là "upsert" (chưa có thì tạo, có rồi thì ghi đè). Không tự đánh giá mình. Phải **từng nhắn tin** với người bán (cuộc trò chuyện có ít nhất 1 tin, tin đã thu hồi vẫn tính). Điểm trung bình tính trực tiếp từ bảng đánh giá mỗi lần gọi `GET /users/:id/public`, không lưu sẵn.

**API** (`src/lib/reviews.ts`): `getPublicProfile`, `getSellerReviews` (20/trang), `getMyGivenReviews` (100 bản một lần), `submitReview`. Tin đang bán của người bán: `GET /products?sellerId=` qua `useProductSearch` có sẵn.

**Màn 05/05b `src/app/nguoi-dung/[id].tsx`** (ngoài `(tabs)` như chi tiết tin, nên không có thanh tab; ← luôn về đúng chỗ đã mở):
- Mở từ thẻ người bán ở chi tiết tin, và "Xem trang của tôi" ở tab Tài khoản.
- Một `FlatList` cho cả hai tab: `ListHeaderComponent` là thẻ hồ sơ + nút chuyển tab; dữ liệu đổi theo tab (hàng 2 tin, hoặc thẻ đánh giá). Mỗi tab tự tải thêm khi cuộn (`onEndReached`).
- Trang của chính mình: thay "Nhắn người bán" + "Đánh giá" bằng "Sửa hồ sơ".
- Quay về từ màn Viết đánh giá thì tải lại điểm và danh sách (`useReloadOnFocus`).

**Màn 22 `src/app/viet-danh-gia.tsx`** (`presentation: "modal"`, trượt từ dưới lên). Tham số: `sellerId`, `name`, `avatar`. Mở từ trang người bán, nút "Đánh giá" ở header chat, nút Sửa ở màn 23.
- Trước khi hiện form tải **song song** (`Promise.all`) danh sách hội thoại và đánh giá mình đã viết:
  - chưa có hội thoại với người này (và chưa từng đánh giá) → hiện "Nhắn tin trước đã nha" + nút Nhắn người bán, khỏi phải viết xong mới bị backend từ chối;
  - đã đánh giá → điền sẵn sao và nhận xét cũ, tiêu đề "Sửa đánh giá", nút "Cập nhật đánh giá".
- Form chỉ dựng sau khi tải xong, vì `useState(giá trị ban đầu)` chỉ đọc giá trị ban đầu một lần (giống Sửa tin).
- Chưa chọn sao mà bấm gửi → dòng đỏ "Chọn số sao trước nha". Nhãn "4 sao · Ưng ý" là sticker vàng chữ viết tay.

**Màn 23 `src/app/danh-gia-cua-toi.tsx`**: danh sách `ReviewCard` có nút Sửa (mở màn 22). Thẻ đánh giá và hàng sao dùng chung ở `src/components/reviews/`.

## 26. Đăng nhập bằng Google (màn 07)

**OAuth chạy ở backend, app chỉ mở trình duyệt.** App không gọi Google trực tiếp (thư viện Google Sign-In gốc không chạy trong Expo Go). Thay vào đó dùng luồng web có sẵn của backend:

1. Bấm "Tiếp tục với Google" → `WebBrowser.openAuthSessionAsync(url, returnUrl)` mở `GET /auth/google/login?returnUrl=<địa chỉ app>` trong trình duyệt "đăng nhập" của iOS. `returnUrl = Linking.createURL("dang-nhap")`, trong Expo Go có dạng `exp://192.168.x.x:8081/--/dang-nhap`.
2. Backend (`GoogleAuthGuard`) chuyển sang trang Google, gửi kèm địa chỉ app trong tham số **`state`** của OAuth. Google trả `state` y nguyên khi gọi lại callback, nên đây là cách "nhớ" yêu cầu đến từ app mà không cần lưu gì.
3. Người dùng chọn tài khoản → Google gọi `/auth/google/callback` → backend tìm hoặc tạo tài khoản theo email, tạo token. Thấy `state` là địa chỉ app → chuyển về `exp://…/--/dang-nhap?access_token=…&refresh_token=…`. Không có `state` (web) → về trang web như cũ.
4. Trình duyệt thấy địa chỉ bắt đầu bằng `returnUrl` thì tự đóng và trả URL về cho app. App đọc token bằng `Linking.parse`, gọi `signInWithTokens` (cất token vào SecureStore, tải hồ sơ) rồi đóng cụm Đăng nhập.

**Luôn hỏi chọn tài khoản:** trình duyệt của `openAuthSessionAsync` dùng chung cookie với Safari, nên nếu Safari chỉ đăng nhập một tài khoản Google thì Google tự dùng luôn tài khoản đó, không cho đổi. Vì vậy với yêu cầu từ app, backend gửi thêm `prompt=select_account` để Google luôn hiện danh sách tài khoản kèm "Dùng tài khoản khác" (web không đổi).

**An toàn:** backend chỉ nhận `exp://`, `exps://`, `ec402mobile://` (cùng luật với `returnUrl` của PayOS). Nếu nhận mọi địa chỉ, kẻ xấu có thể gửi link đăng nhập kèm `returnUrl=https://trang-cua-no` để lấy token của nạn nhân ("open redirect").

**Lỗi:** từ chối ở Google hay tài khoản bị khóa → bộ bắt lỗi `GoogleCallbackExceptionFilter` (chỉ gắn ở callback) chuyển về app kèm `?error=<câu tiếng Việt>` → app hiện Alert. Bấm "Hủy" của iOS thì `result.type` là `"cancel"`, app im lặng.

**Tài khoản Google mới** chưa có mật khẩu (`hasPassword: false`) → tab Tài khoản hiện "Đặt mật khẩu" (màn 19b). Email đã đăng ký bằng mật khẩu thì đăng nhập Google vào luôn tài khoản đó.

Backend sửa và push 2026-12-11 (commit `feat(auth): support Google login from the mobile app`).

## 27. Bộ lọc đợt 2: Khu vực và Trường người bán (màn 03b)

- Backend có sẵn: `GET /products` nhận `provinceCode`, `wardCode`, `sellerUniversityId` (lọc tin có người bán đang học trường đó). Không sửa backend.
- Trên đường dẫn thêm 3 tham số `provinceCode`, `wardCode`, `universityId` (đặt tên ngắn; `toProductQuery` trong `src/lib/search-filters.ts` đổi `universityId` thành `sellerUniversityId` khi gửi API). Vẫn đổi bằng `router.setParams` như các bộ lọc cũ, nên "Xem N món", "Đặt lại", nút ← đều tự đúng.
- Bảng lọc (`src/app/bo-loc.tsx`) thêm mục **Khu vực** (Tỉnh/Thành phố, Phường/Xã) và **Người bán học trường**. Bấm ô nào thì mở `ListPickerSheet` (khung chọn có ô tìm không dấu của form Đăng tin), dòng đầu "Tất cả…" để bỏ lọc. Ô phường mờ đi khi chưa chọn tỉnh; đổi tỉnh thì bỏ phường cũ.
- **Nhớ tạm danh sách:** `getProvinces()` (34 tỉnh kèm khoảng 3.300 phường) và `getUniversities()` (khoảng 300 trường) giữ lại **Promise** của lần tải đầu trong biến ngoài component. Gọi lần sau trả luôn Promise cũ, không gọi mạng; lỗi thì xóa để lần sau thử lại. Đăng tin, Sửa hồ sơ, Bộ lọc, màn kết quả dùng chung.
- **Chip ở màn kết quả:** khu vực gộp một chip ("Linh Trung, TP. Hồ Chí Minh" hoặc "TP. Hồ Chí Minh"), ✕ bỏ cả tỉnh lẫn phường; trường một chip riêng, tên dài cắt bớt. Màn kết quả chỉ tải danh sách tỉnh/trường khi đang lọc theo chúng (để lấy tên hiện trên chip).
- Mặc định là "Tất cả", không tự điền theo hồ sơ (chốt 2026-12-11).

## 28. Phóng to ảnh (màn 06) và avatar ở tab Tài khoản

**Phóng to ảnh** (`src/components/listing-detail/zoomable-image.tsx`): chụm hai ngón (tối đa 4 lần), chạm hai lần để phóng 2,5 lần ngay chỗ chạm hoặc thu về, đang phóng to thì một ngón kéo xem các góc.

- Hai thư viện có sẵn trong Expo Go: **react-native-gesture-handler** (nhận cử chỉ: `usePinchGesture`, `usePanGesture`, `useTapGesture`, gộp bằng `useSimultaneousGestures`, gắn vào `<GestureDetector>`) và **react-native-reanimated** (chạy chuyển động). App phải bọc `<GestureHandlerRootView>` ngoài cùng trong `src/app/_layout.tsx`.
- **Vì sao không dùng useState:** trên web có thể `setState` theo sự kiện chuột, nhưng ngón tay nhúc nhích 60–120 lần mỗi giây; mỗi lần render lại React thì ảnh giật. Reanimated để độ phóng, độ dời trong **shared value** (`useSharedValue`) ở luồng giao diện; các hàm có `'worklet'` cũng chạy ở đó và `useAnimatedStyle` đổi `transform` mà không qua React. Chỉ khi cần báo React ("đang phóng to") mới gọi về bằng `scheduleOnRN`. Đọc/ghi bằng `.get()`/`.set()` (thay `.value`) để hợp với React Compiler.
- **Giữ điểm giữa hai ngón đứng yên:** tọa độ tính từ tâm ảnh; điểm dưới ngón lúc bắt đầu là `(f − t₀)/s₀`, nên độ dời mới `t = f − (f − t₀) × s/s₀`.
- **Không kéo lộ nền:** ở độ phóng s, ảnh chỉ dời tối đa `cạnh × (s − 1) / 2` mỗi phía. Thả tay: nhỏ hơn 1 thì bật về 1, lố mép thì trượt về mép (`withTiming`).
- **Không tranh với vuốt chuyển ảnh:** cử chỉ kéo một ngón chỉ bật khi đang phóng to, và màn cha tắt `scrollEnabled` của `FlatList` lúc đó. Ảnh không còn được xem (`active = false`) thì tự thu về; nút ‹ › và ảnh nhỏ vẫn chuyển ảnh. Không có vuốt xuống để đóng, không kéo qua mép để sang ảnh kế (chốt 2026-12-11).

**Avatar ở tab Tài khoản** (`src/components/layout/tab-bar.tsx`): đã đăng nhập thì thay icon bằng ảnh đại diện tròn 26px (chưa có ảnh thì chữ tắt), viền đậm khi tab đang mở. Lấy `user` từ `useAuth()`, nên đổi ảnh ở Sửa hồ sơ hay đăng xuất thì thanh tab tự đổi theo.

## 29. "Đang xem quanh…" ở trang chủ (màn 01)

- **Lấy khu vực:** chưa tự chọn thì lấy tỉnh trong hồ sơ (`user.provinceCode`, `user.provinceName`); khách hoặc hồ sơ chưa có tỉnh thì "Đang xem toàn quốc". Không hỏi vị trí điện thoại (tên tỉnh của iOS là tên trước sáp nhập 2025, khó khớp 34 tỉnh mới).
- **Giá trị suy ra, không cần useEffect:** state `picked` chỉ giữ lựa chọn của người dùng (`undefined` = chưa chọn, `null` = toàn quốc). Khu vực đang xem = `picked` nếu đã chọn, không thì tính thẳng từ `user` mỗi lần render. Nhờ vậy đăng nhập/đăng xuất thì dòng này tự đổi, không phải "đồng bộ" state theo `user` (cách React khuyên: tính được thì đừng cất thêm state).
- **Chỉ nhớ trong lúc app mở:** `picked` là state của màn Khám phá; tab này luôn được giữ nên lựa chọn còn khi đổi tab, tắt hẳn app thì về theo hồ sơ (chốt 2026-12-11).
- **Lọc:** `fetchLatest` bọc `useCallback` phụ thuộc `provinceCode` → đổi tỉnh là hàm mới → `useApi` tự tải lại "Tin mới đăng". Mọi đường từ trang chủ sang màn kết quả ("Xem tất cả", danh mục, ô tìm kiếm, nút lọc) mang theo `provinceCode`, hiện thành chip có ✕ ở màn 03. Tỉnh chưa có tin thì hiện "Quanh … chưa có tin nào" kèm nút "Xem toàn quốc".
- **Khung chọn:** dùng lại `ListPickerSheet`, dòng đầu "Toàn quốc". Danh sách tỉnh chỉ tải khi mở khung lần đầu (`getProvinces` có nhớ tạm).
- Cùng lần này nối hai chỗ trước đó chưa bấm được: nút **"Hỏi AI"** mở Trợ lý AI (16); thẻ vàng **"Dọn phòng cuối kỳ?"** mở Đăng tin (đầu form có thẻ trợ lý AI), khách thì mời đăng nhập như nút +.
