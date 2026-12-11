import { router } from "expo-router";
import { ArrowClockwiseIcon } from "phosphor-react-native/src/icons/ArrowClockwise";
import { CaretLeftIcon } from "phosphor-react-native/src/icons/CaretLeft";
import { PaperPlaneRightIcon } from "phosphor-react-native/src/icons/PaperPlaneRight";
import { SparkleIcon } from "phosphor-react-native/src/icons/Sparkle";
import { useRef, useState, type ComponentRef, type ReactNode } from "react";
import { KeyboardAvoidingView, Pressable, ScrollView, TextInput, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { BotText } from "@/components/chat/bot-text";
import { MiniListingCard } from "@/components/chat/mini-listing-card";
import { AppText } from "@/components/ui/app-text";
import { IconButton } from "@/components/ui/icon-button";
import { colors } from "@/constants/colors";
import { shrinkStyle } from "@/constants/press";
import { parseApiError } from "@/lib/api";
import { sendChatbotMessage, type ChatbotMessage } from "@/lib/chatbot";
import type { Product } from "@/lib/products";

// Tin trên màn: thêm danh sách tin tìm được (chỉ để vẽ, không gửi lại cho AI)
type DisplayMessage = ChatbotMessage & { listings?: Product[] };

// Gợi ý dưới lời chào (theo Figma): bấm là gửi luôn câu đó
const SUGGESTIONS = ["Tìm giáo trình dưới 50k", "Đăng tin thế nào?", "Gói thành viên có gì?"];

// Màn Chatbot AI (16). Không lưu ở đâu cả: cuộc trò chuyện nằm trong state, thoát màn là mất (như web).
// Mở một tin rồi quay lại thì vẫn còn, vì màn này vẫn nằm dưới trong Stack.
export default function ChatbotScreen() {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const send = async (raw: string) => {
    const content = raw.trim();
    if (!content || sending) return;
    // Lịch sử gửi cho AI chỉ gồm vai trò + nội dung, bỏ danh sách tin
    const history = messages.map(({ role, content: c }) => ({ role, content: c }));
    setMessages((prev) => [...prev, { role: "user", content }]);
    setText("");
    setSending(true);
    try {
      const res = await sendChatbotMessage(content, history);
      setMessages((prev) => [...prev, { role: "model", content: res.reply, listings: res.listings ?? undefined }]);
    } catch (err) {
      // Lỗi cũng thêm một câu của AI (như web): lịch sử phải xen kẽ người dùng / AI,
      // nếu không lần hỏi sau backend Gemini sẽ báo lỗi
      const message = parseApiError(err).message ?? "Xin lỗi, mình đang gặp lỗi. Bạn thử lại nha.";
      setMessages((prev) => [...prev, { role: "model", content: message }]);
    } finally {
      setSending(false);
    }
  };

  // Làm mới: xóa hết, quay về lời chào (không hỏi lại vì cuộc trò chuyện vốn không được lưu)
  const reset = () => {
    setMessages([]);
    setText("");
  };

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      <View className="flex-row items-center gap-3 border-b-bold border-strong bg-surface px-4 pb-2.5 pt-1">
        <IconButton icon={CaretLeftIcon} label="Quay lại" size={40} onPress={() => router.back()} />
        {/* Sticker trợ lý: trang trí, không bấm được nên được nghiêng */}
        <View
          className="h-[42px] w-[42px] items-center justify-center rounded-[12px] border-bold border-strong bg-warning"
          style={{ transform: [{ rotate: "-4deg" }] }}
        >
          <SparkleIcon size={22} weight="bold" color={colors.textPrimary} />
        </View>
        <View className="flex-1">
          <AppText variant="title-s">Fleazo AI</AppText>
          <AppText variant="hand-m" className="text-secondary">
            Trợ lý của chợ
          </AppText>
        </View>
        {messages.length > 0 && (
          <Pressable onPress={reset} hitSlop={6} accessibilityRole="button" accessibilityLabel="Làm mới cuộc trò chuyện">
            {({ pressed }) => (
              <View
                className="flex-row items-center gap-1 rounded-full border-thin border-strong bg-surface px-3 py-1.5"
                style={shrinkStyle(pressed)}
              >
                <ArrowClockwiseIcon size={14} weight="bold" color={colors.textPrimary} />
                <AppText variant="label-s">Làm mới</AppText>
              </View>
            )}
          </Pressable>
        )}
      </View>

      <KeyboardAvoidingView behavior="padding" className="flex-1 bg-page">
        <ScrollView
          ref={scrollRef}
          contentContainerClassName="gap-3 px-4 py-4"
          keyboardShouldPersistTaps="handled"
          // Nội dung dài thêm (tin mới, ba chấm) thì tự cuộn xuống cuối
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          <BotRow>
            <BotBubble>
              <AppText>
                Chào bạn! Mình là trợ lý của chợ Fleazo. Mình tìm món giúp bạn, hoặc giải đáp cách đăng tin, gói
                thành viên.
              </AppText>
            </BotBubble>
            {messages.length === 0 && (
              <View className="flex-row flex-wrap gap-2">
                {SUGGESTIONS.map((suggestion) => (
                  <Pressable key={suggestion} onPress={() => send(suggestion)} hitSlop={6} accessibilityRole="button">
                    {({ pressed }) => (
                      <View
                        className={`rounded-full border-thin border-strong px-3 py-1 ${pressed ? "bg-sunken" : "bg-surface"}`}
                        style={shrinkStyle(pressed)}
                      >
                        <AppText variant="label-s">{suggestion}</AppText>
                      </View>
                    )}
                  </Pressable>
                ))}
              </View>
            )}
          </BotRow>

          {messages.map((message, index) =>
            message.role === "user" ? (
              <View key={index} className="flex-row justify-end">
                <View className="max-w-[278px] rounded-[16px] rounded-br-[4px] border-bold border-strong bg-primary px-3.5 py-[11px]">
                  <AppText className="text-on-primary">{message.content}</AppText>
                </View>
              </View>
            ) : (
              <BotRow key={index}>
                <BotBubble>
                  <BotText text={message.content} />
                </BotBubble>
                {message.listings && message.listings.length > 0 && (
                  // Hàng thẻ tin cuộn ngang, tràn ra sát mép phải màn
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={{ marginRight: -16 }}
                    contentContainerClassName="gap-2.5 pr-4"
                  >
                    {message.listings.map((product) => (
                      <MiniListingCard key={product.id} product={product} />
                    ))}
                  </ScrollView>
                )}
              </BotRow>
            ),
          )}

          {sending && (
            // Ba chấm "đang trả lời"
            <BotRow>
              <View className="flex-row gap-[5px] self-start rounded-[16px] border-bold border-strong bg-surface px-3.5 py-3">
                {[colors.textSecondary, colors.textMuted, colors.textMuted].map((color, i) => (
                  <View key={i} className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                ))}
              </View>
            </BotRow>
          )}
        </ScrollView>

        <View
          className="gap-2 border-t-bold border-strong bg-surface px-4 pt-2.5"
          style={{ paddingBottom: Math.max(insets.bottom - 6, 10) }}
        >
          <View className="flex-row items-end gap-2.5">
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Hỏi Fleazo AI…"
              placeholderTextColor={colors.textMuted}
              selectionColor={colors.textAccent}
              multiline
              className="max-h-[120px] min-h-[48px] flex-1 rounded-[24px] border-bold border-strong bg-page px-4 pb-3 pt-3 font-vietnam text-[15px] text-primary"
            />
            <Pressable
              onPress={() => send(text)}
              disabled={!text.trim() || sending}
              accessibilityRole="button"
              accessibilityLabel="Gửi"
            >
              {({ pressed }) => (
                <View
                  className="mb-px h-[46px] w-[46px] items-center justify-center rounded-full border-bold border-strong bg-primary"
                  style={[shrinkStyle(pressed), (!text.trim() || sending) && { opacity: 0.4 }]}
                >
                  <PaperPlaneRightIcon size={22} weight="bold" color={colors.textOnPrimary} />
                </View>
              )}
            </Pressable>
          </View>
          <AppText variant="label-s" className="text-center text-muted">
            AI có thể nhầm, nhớ xem kỹ tin trước khi hẹn mua nhé.
          </AppText>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Một lượt của AI: avatar tròn vàng bên trái, nội dung bên phải
function BotRow({ children }: { children: ReactNode }) {
  return (
    <View className="flex-row gap-2">
      <View className="h-[30px] w-[30px] items-center justify-center rounded-full border-bold border-strong bg-warning">
        <SparkleIcon size={16} weight="bold" color={colors.textPrimary} />
      </View>
      <View className="flex-1 gap-2">{children}</View>
    </View>
  );
}

function BotBubble({ children }: { children: ReactNode }) {
  return (
    <View className="max-w-[278px] self-start rounded-[16px] rounded-tl-[4px] border-bold border-strong bg-surface px-3.5 py-[11px]">
      {children}
    </View>
  );
}
