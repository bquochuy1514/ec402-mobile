import { createContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState } from "react-native";
import { io, type Socket } from "socket.io-client";

import { useAuth } from "@/hooks/use-auth";
import { refreshSession } from "@/lib/api";
import { getConversations } from "@/lib/chat";
import { tokenStorage } from "@/lib/token-storage";

// Kết nối chat realtime (Socket.IO) dùng chung cả app, giống providers/socket-provider của web.
// - Đăng nhập thì kết nối, đăng xuất thì ngắt.
// - App xuống nền thì ngắt (iOS không cho giữ kết nối khi app không mở); mở lại thì kết nối lại,
//   tăng connectionKey để các màn chat tải lại tin bị lỡ.
// - Giữ số tin chưa đọc từng cuộc trò chuyện (cho số cam ở tab Tin nhắn) và ai đang online.
type SocketContextValue = {
  socket: Socket | null;
  connected: boolean;
  connectionKey: number; // tăng mỗi lần kết nối (lại) thành công
  onlineUserIds: Set<number>;
  unreadTotal: number;
  setUnread: (conversationId: number, count: number) => void;
  setUnreadFromList: (counts: { id: number; unreadCount: number }[]) => void;
  // Cuộc trò chuyện đang mở: tin mới của nó không tính là chưa đọc
  setActiveConversation: (conversationId: number | null) => void;
};

export const SocketContext = createContext<SocketContextValue | undefined>(undefined);

// Địa chỉ socket là gốc của backend, bỏ đuôi /api của REST. Giữ /api thì Socket.IO hiểu là
// "namespace" (kênh con) tên /api, server không có kênh đó nên từ chối ("Invalid namespace").
const SOCKET_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/api\/?$/, "");

// Backend từ chối token (hết hạn) bằng cách ngắt kết nối; thử làm mới token và nối lại tối đa vài lần
const MAX_AUTH_RETRIES = 2;

export function SocketProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id;

  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [connectionKey, setConnectionKey] = useState(0);
  const [onlineUserIds, setOnlineUserIds] = useState<Set<number>>(new Set());
  const [unreadByConversation, setUnreadByConversation] = useState<Record<number, number>>({});
  const activeConversationRef = useRef<number | null>(null);

  const setUnread = useCallback((conversationId: number, count: number) => {
    setUnreadByConversation((prev) => (prev[conversationId] === count ? prev : { ...prev, [conversationId]: count }));
  }, []);

  const setUnreadFromList = useCallback((counts: { id: number; unreadCount: number }[]) => {
    const next: Record<number, number> = {};
    for (const c of counts) next[c.id] = c.id === activeConversationRef.current ? 0 : c.unreadCount;
    setUnreadByConversation(next);
  }, []);

  const setActiveConversation = useCallback(
    (conversationId: number | null) => {
      activeConversationRef.current = conversationId;
      if (conversationId !== null) setUnread(conversationId, 0);
    },
    [setUnread],
  );

  // Tạo kết nối khi đăng nhập; đổi tài khoản hay đăng xuất thì dọn kết nối cũ
  useEffect(() => {
    if (!userId) return;

    let authRetries = 0;
    const client = io(SOCKET_URL, {
      transports: ["websocket"], // React Native: dùng thẳng WebSocket, bỏ bước "long polling" của trình duyệt
      autoConnect: false,
      // auth dạng hàm: mỗi lần nối (lại) đều đọc token mới nhất trong máy
      auth: (cb) => {
        tokenStorage.getAccessToken().then((token) => cb({ token }));
      },
    });

    client.on("connect", () => {
      setConnected(true);
      // Hỏi ai đang online; trả lời được nghĩa là token hợp lệ
      client.emit("getOnlineStatus", (ack: { onlineUserIds?: number[] }) => {
        authRetries = 0;
        setOnlineUserIds(new Set(ack?.onlineUserIds ?? []));
        setConnectionKey((k) => k + 1);
      });
      // Số chưa đọc có thể đã đổi lúc mất kết nối
      getConversations()
        .then(setUnreadFromList)
        .catch(() => {});
    });

    client.on("disconnect", async (reason) => {
      setConnected(false);
      // "io server disconnect": backend chủ động ngắt, thường do token hết hạn → làm mới rồi nối lại.
      // Các lý do khác (mất mạng) thì socket.io tự nối lại.
      if (reason === "io server disconnect" && authRetries < MAX_AUTH_RETRIES) {
        authRetries += 1;
        const token = await refreshSession();
        if (token) client.connect();
      }
    });

    client.on("userOnline", ({ userId: id }: { userId: number }) =>
      setOnlineUserIds((prev) => new Set(prev).add(id)),
    );
    client.on("userOffline", ({ userId: id }: { userId: number }) =>
      setOnlineUserIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      }),
    );

    // Có tin mới ở cuộc trò chuyện nào đó (không phải tin mình gửi)
    client.on("newMessageNotification", ({ conversationId, unreadCount }: { conversationId: number; unreadCount: number }) => {
      setUnread(conversationId, conversationId === activeConversationRef.current ? 0 : unreadCount);
    });

    client.connect();
    // Cất socket vào state để các màn dùng; làm trong callback (không gọi setState thẳng trong effect)
    queueMicrotask(() => setSocket(client));

    // App xuống nền thì ngắt, mở lại thì nối lại
    const appStateSub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        if (!client.connected) client.connect();
      } else if (state === "background") {
        client.disconnect();
      }
    });

    return () => {
      appStateSub.remove();
      client.removeAllListeners();
      client.disconnect();
      setSocket(null);
      setConnected(false);
      setOnlineUserIds(new Set());
      setUnreadByConversation({});
    };
  }, [userId, setUnread, setUnreadFromList]);

  const unreadTotal = useMemo(
    () => Object.values(unreadByConversation).reduce((sum, n) => sum + n, 0),
    [unreadByConversation],
  );

  const value = useMemo(
    () => ({
      socket,
      connected,
      connectionKey,
      onlineUserIds,
      unreadTotal,
      setUnread,
      setUnreadFromList,
      setActiveConversation,
    }),
    [socket, connected, connectionKey, onlineUserIds, unreadTotal, setUnread, setUnreadFromList, setActiveConversation],
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}
