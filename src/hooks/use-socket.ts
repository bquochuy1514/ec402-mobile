import { useContext } from "react";

import { SocketContext } from "@/providers/socket-provider";

// Đọc kết nối chat: const { socket, connected, onlineUserIds, unreadTotal } = useSocket();
export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error("useSocket phải dùng bên trong <SocketProvider>");
  }
  return context;
}
