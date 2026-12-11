import { api } from "@/lib/api";
import type { Paginated } from "@/lib/products";

// ===== Nhắn tin (backend: module chat) =====
// REST dùng để tải dữ liệu; gửi/nhận tin realtime đi qua Socket.IO (src/providers/socket-provider.tsx).

export type ChatUser = { id: number; fullName: string; avatar: string | null };

export type ChatMessage = {
  id: number;
  conversationId: number;
  senderId: number;
  productId: number | null; // tin nhắn đang nói về món đồ nào (gắn ở tin đầu tiên hỏi về món đó)
  replyToId: number | null;
  replyTo: ChatMessage | null; // tin được trả lời (trích dẫn)
  content: string;
  isRead: boolean;
  isRecalled: boolean;
  createdAt: string;
};

export type Conversation = {
  id: number;
  otherUser: ChatUser; // người còn lại trong cuộc trò chuyện
  lastMessage: ChatMessage | null;
  latestProductId: number | null; // món đồ được nhắc tới gần nhất
  unreadCount: number; // số tin người kia gửi mà mình chưa xem
  updatedAt: string;
};

// GET /chat/conversations: các cuộc trò chuyện đã có tin nhắn, mới hoạt động xếp trước
export async function getConversations() {
  const { data } = await api.get<Conversation[]>("/chat/conversations");
  return data;
}

// POST /chat/conversations: tìm cuộc trò chuyện với người này, chưa có thì tạo (mỗi cặp chỉ có một).
// Cuộc trò chuyện chưa có tin nhắn nào thì không hiện trong danh sách.
export async function openConversation(recipientId: number) {
  const { data } = await api.post<{ id: number }>("/chat/conversations", { recipientId });
  return data;
}

export const MESSAGES_PAGE_SIZE = 30;

// GET /chat/conversations/:id/messages: 30 tin mỗi trang, trang 1 là mới nhất, trong trang xếp cũ → mới
export async function getMessages(conversationId: number, page: number) {
  const { data } = await api.get<Paginated<ChatMessage>>(`/chat/conversations/${conversationId}/messages`, {
    params: { page, limit: MESSAGES_PAGE_SIZE },
  });
  return data;
}
