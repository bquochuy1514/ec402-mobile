import { api } from "@/lib/api";
import type { Product } from "@/lib/products";

// ===== Trợ lý Fleazo AI (màn 16) =====
// Backend chuyển tiếp sang dịch vụ fleazo-ai (Gemini). Không cần đăng nhập.

export type ChatbotRole = "user" | "model"; // "model" = câu của AI (cách gọi của Gemini)

export type ChatbotMessage = { role: ChatbotRole; content: string };

export type ChatbotResponse = {
  reply: string;
  listings?: Product[] | null; // tin tìm được khi người dùng hỏi tìm đồ (cùng dạng GET /products)
};

// Gửi kèm tối đa chừng này tin gần nhất làm "trí nhớ" cho AI, để request không phình mãi
const MAX_HISTORY = 20;

// POST /chatbot/message: câu hỏi mới + lịch sử trò chuyện (backend không lưu gì, app tự giữ)
export async function sendChatbotMessage(message: string, history: ChatbotMessage[]) {
  const { data } = await api.post<ChatbotResponse>("/chatbot/message", {
    message,
    history: history.slice(-MAX_HISTORY),
  });
  return data;
}
