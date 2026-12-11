import { create, isAxiosError, type InternalAxiosRequestConfig } from "axios";

import { tokenStorage } from "@/lib/token-storage";

// Client gọi fleazo-backend, chuyển từ lib/api.ts của web Fleazo.
// Khác web: token cất trong tokenStorage (async) thay cho localStorage, không có "ghi nhớ đăng nhập".

// Lỗi backend trả về: message chung, hoặc errors theo từng ô nhập
export type ApiErrorResponse<TFields extends string = string> = {
  message?: string;
  errorCode?: string;
  errors?: Partial<Record<TFields, string>>;
};

// Biến EXPO_PUBLIC_* trong file .env được Metro chép thẳng vào code lúc gom code
const baseURL = process.env.EXPO_PUBLIC_API_URL;
if (!baseURL) {
  console.warn("Chưa đặt EXPO_PUBLIC_API_URL trong .env.local");
}

// create = axios.create bên web: tạo một client riêng có sẵn baseURL
export const api = create({ baseURL });

export { isAxiosError };

// Đổi lỗi bất kỳ thành ApiErrorResponse để màn hình hiện thông báo tiếng Việt
export function parseApiError<TFields extends string = string>(
  err: unknown,
): ApiErrorResponse<TFields> {
  const res = isAxiosError<ApiErrorResponse<TFields>>(err) ? err.response?.data : undefined;
  const hasFieldErrors = res?.errors && Object.keys(res.errors).length > 0;

  return {
    ...(hasFieldErrors
      ? { errors: res.errors }
      : { message: res?.message ?? "Đã có lỗi xảy ra, vui lòng thử lại." }),
    errorCode: res?.errorCode,
  };
}

// Trước mỗi request: gắn access token, trừ khi đã có Authorization
// (request làm mới token bên dưới tự gắn refresh token).
api.interceptors.request.use(async (config) => {
  if (!config.headers.Authorization) {
    const token = await tokenStorage.getAccessToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Khi phiên đăng nhập hết hẳn, báo cho phần quản lý đăng nhập (làm sau) để đưa về trạng thái khách.
// api.ts không phải component nên không gọi hook được, phải đăng ký hàm từ bên ngoài.
type AuthFailureHandler = () => void;
let authFailureHandler: AuthFailureHandler | null = null;

export function registerAuthFailureHandler(handler: AuthFailureHandler) {
  authFailureHandler = handler;
}

// 401 ở các đường này không phải do token hết hạn (sai mật khẩu…),
// và refresh/logout bị 401 thì không được làm mới tiếp (lặp vô hạn).
const AUTH_EXEMPT_PATHS = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/logout"];

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  _retried?: boolean;
};

// Nhiều request cùng bị 401 thì chỉ gọi /auth/refresh một lần, các request khác chờ chung
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = await tokenStorage.getRefreshToken();
  if (!refreshToken) return null;

  try {
    const { data } = await api.post<{ access_token: string; refresh_token: string }>(
      "/auth/refresh",
      {},
      { headers: { Authorization: `Bearer ${refreshToken}` } },
    );
    await tokenStorage.setTokens(data.access_token, data.refresh_token);
    return data.access_token;
  } catch {
    return null;
  }
}

// Làm mới access token, dùng chung một lần gọi nếu nhiều nơi cùng cần.
// Kết nối chat (socket) cũng gọi hàm này khi backend từ chối token đã hết hạn.
export function refreshSession(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = refreshAccessToken().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

// Sau mỗi response: gặp 401 do access token hết hạn → làm mới token rồi gửi lại request cũ
api.interceptors.response.use(
  (res) => res,
  async (error: unknown) => {
    if (!isAxiosError(error) || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    const originalRequest = error.config as RetriableRequestConfig | undefined;
    if (!originalRequest) return Promise.reject(error);

    const url = originalRequest.url ?? "";
    if (AUTH_EXEMPT_PATHS.some((path) => url.includes(path))) {
      return Promise.reject(error);
    }

    // Request không gắn token (khách) → 401 không phải do hết hạn
    if (!originalRequest.headers?.Authorization) {
      return Promise.reject(error);
    }

    // Đã làm mới rồi mà vẫn 401 → phiên đăng nhập hết hẳn
    if (originalRequest._retried) {
      await tokenStorage.clear();
      authFailureHandler?.();
      return Promise.reject(error);
    }

    const newAccessToken = await refreshSession();

    if (!newAccessToken) {
      await tokenStorage.clear();
      authFailureHandler?.();
      return Promise.reject(error);
    }

    originalRequest._retried = true;
    originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
    return api(originalRequest);
  },
);
