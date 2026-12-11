import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { CaretLeftIcon } from "phosphor-react-native/src/icons/CaretLeft";
import { ChecksIcon } from "phosphor-react-native/src/icons/Checks";
import * as Clipboard from "expo-clipboard";
import { ArrowBendUpLeftIcon } from "phosphor-react-native/src/icons/ArrowBendUpLeft";
import { ArrowCounterClockwiseIcon } from "phosphor-react-native/src/icons/ArrowCounterClockwise";
import { PaperPlaneRightIcon } from "phosphor-react-native/src/icons/PaperPlaneRight";
import { StarIcon } from "phosphor-react-native/src/icons/Star";
import { XIcon } from "phosphor-react-native/src/icons/X";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Pressable, TextInput, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { ChatAvatar } from "@/components/chat/chat-avatar";
import { MessageBubble, type LocalMessage } from "@/components/chat/message-bubble";
import { MessageMenu, type BubbleFrame } from "@/components/chat/message-menu";
import { TypingDots } from "@/components/chat/typing-dots";
import { Dialog } from "@/components/layout/dialog";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { TextButton } from "@/components/ui/text-button";
import { colors } from "@/constants/colors";
import { shrinkStyle } from "@/constants/press";
import { useAuth } from "@/hooks/use-auth";
import { useProductPreviews } from "@/hooks/use-product-previews";
import { useSocket } from "@/hooks/use-socket";
import { parseApiError } from "@/lib/api";
import { getMessages, type ChatMessage } from "@/lib/chat";
import { formatChatDay, formatPrice } from "@/lib/format";
import { CONDITION_LABELS, coverImage } from "@/lib/products";

// Tham số mở màn: id cuộc trò chuyện + thông tin người kia (để vẽ header ngay, khỏi chờ tải).
// productId: món đồ đang nói tới (mở từ "Nhắn người bán" hoặc món gần nhất của cuộc trò chuyện).
type Params = { id: string; otherId: string; name: string; avatar?: string; productId?: string };

// Người kia ngừng gõ mà không báo (mất mạng…) thì tự tắt "đang nhập" sau chừng này
const TYPING_TIMEOUT = 6000;
// Tự báo "ngừng gõ" khi mình không gõ thêm chừng này
const STOP_TYPING_DELAY = 2500;
// Tin gửi đi mà chưa thấy backend trả về sau chừng này thì coi như lỗi
const SEND_TIMEOUT = 10000;

// Một dòng trong danh sách: tin nhắn hoặc dòng ngăn ngày "— Hôm nay —"
type Row = { type: "day"; key: string; label: string } | { type: "message"; key: string; message: LocalMessage };

// Màn Chat (15). Gửi/nhận tin realtime qua Socket.IO; tải tin cũ qua REST.
// Nhấn giữ một tin: menu Trả lời / Sao chép / Thu hồi (15b); đang trả lời thì có thanh trích dẫn trên ô nhập (15c).
export default function ChatScreen() {
  const params = useLocalSearchParams<Params>();
  const conversationId = Number(params.id);
  const otherId = Number(params.otherId);
  const productParam = params.productId ? Number(params.productId) : undefined;
  const { user } = useAuth();
  const myId = user?.id ?? 0;
  const insets = useSafeAreaInsets();
  const { socket, connected, connectionKey, onlineUserIds, setActiveConversation } = useSocket();

  const [messages, setMessages] = useState<LocalMessage[]>([]); // xếp cũ → mới
  const [loadError, setLoadError] = useState<string>();
  const [loaded, setLoaded] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [text, setText] = useState("");
  const [otherTyping, setOtherTyping] = useState(false);
  // Online theo câu trả lời của joinConversation và sự kiện userOnline/userOffline
  const [otherOnline, setOtherOnline] = useState<boolean>();
  // Menu nhấn giữ: tin đang chọn + vị trí bong bóng của nó
  const [menu, setMenu] = useState<{ message: LocalMessage; frame: BubbleFrame } | null>(null);
  const [replyTo, setReplyTo] = useState<LocalMessage | null>(null); // tin đang trả lời (15c)
  const [recallTarget, setRecallTarget] = useState<LocalMessage | null>(null); // tin chờ xác nhận thu hồi
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const typingRef = useRef(false); // mình đang báo "đang gõ"
  const stopTypingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const otherTypingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ----- Tải tin nhắn -----

  // Trang 1 (mới nhất). Gọi khi mở màn và mỗi lần kết nối lại (lấy tin bị lỡ lúc mất kết nối).
  // Giữ lại các tin mình vừa gửi mà backend chưa xác nhận.
  const loadLatest = useCallback(
    () =>
      // Viết bằng .then thay vì await: mọi setState nằm trong callback chạy sau khi tải xong
      getMessages(conversationId, 1)
        .then((result) => {
          setMessages((prev) => [...result.data, ...prev.filter((m) => m.pending || m.failed)]);
          setTotalPages(result.totalPages);
          setPage(1);
          setLoadError(undefined);
        })
        .catch((err) => setLoadError(parseApiError(err).message))
        .finally(() => setLoaded(true)),
    [conversationId],
  );

  // Kéo lên đầu: tải thêm trang cũ hơn, ghép vào trước (bỏ tin trùng)
  const loadOlder = async () => {
    if (loadingOlder || page >= totalPages) return;
    setLoadingOlder(true);
    try {
      const result = await getMessages(conversationId, page + 1);
      setMessages((prev) => {
        const ids = new Set(prev.map((m) => m.id));
        return [...result.data.filter((m) => !ids.has(m.id)), ...prev];
      });
      setPage(page + 1);
      setTotalPages(result.totalPages);
    } catch {
      // Lỗi thì thôi, lần cuộn sau thử lại
    } finally {
      setLoadingOlder(false);
    }
  };

  // Tải khi mở màn và khi kết nối lại (connectionKey tăng)
  useEffect(() => {
    loadLatest();
  }, [loadLatest, connectionKey]);

  // ----- Realtime -----

  // Đang mở cuộc trò chuyện này: tin mới của nó không tính là chưa đọc (số cam ở tab)
  useEffect(() => {
    setActiveConversation(conversationId);
    return () => setActiveConversation(null);
  }, [conversationId, setActiveConversation]);

  // Vào "phòng" của cuộc trò chuyện để nhận tin; backend đồng thời đánh dấu đã xem.
  // Làm lại mỗi lần kết nối lại, vì kết nối mới chưa ở trong phòng nào.
  useEffect(() => {
    if (!socket || !connected) return;
    socket.emit("joinConversation", { conversationId }, (ack: { otherUserOnline?: boolean }) => {
      setOtherOnline(!!ack?.otherUserOnline);
    });
  }, [socket, connected, connectionKey, conversationId]);

  // Nghe các sự kiện của cuộc trò chuyện này
  useEffect(() => {
    if (!socket) return;

    const onNewMessage = (message: ChatMessage) => {
      if (message.conversationId !== conversationId) return;
      setMessages((prev) => {
        if (prev.some((m) => m.id === message.id)) return prev;
        if (message.senderId === myId) {
          // Tin mình gửi được backend trả về: thay tin tạm đang chờ có cùng nội dung
          const index = prev.findIndex((m) => (m.pending || m.failed) && m.content === message.content);
          if (index >= 0) return [...prev.slice(0, index), message, ...prev.slice(index + 1)];
        }
        return [...prev, message];
      });
      if (message.senderId !== myId) {
        setOtherTyping(false);
        // Đang mở màn này: báo backend đánh dấu đã xem luôn (người kia thấy "Đã xem")
        socket.emit("joinConversation", { conversationId });
      }
    };

    const onMessagesRead = ({ conversationId: cid, readerId }: { conversationId: number; readerId: number }) => {
      if (cid !== conversationId || readerId !== otherId) return;
      setMessages((prev) => prev.map((m) => (m.senderId === myId && !m.isRead ? { ...m, isRead: true } : m)));
    };

    const onTyping = ({ conversationId: cid, userId }: { conversationId: number; userId: number }) => {
      if (cid !== conversationId || userId !== otherId) return;
      setOtherTyping(true);
      if (otherTypingTimer.current) clearTimeout(otherTypingTimer.current);
      otherTypingTimer.current = setTimeout(() => setOtherTyping(false), TYPING_TIMEOUT);
    };

    const onStopTyping = ({ conversationId: cid, userId }: { conversationId: number; userId: number }) => {
      if (cid === conversationId && userId === otherId) setOtherTyping(false);
    };

    const onRecalled = ({ messageId }: { messageId: number }) => {
      // Tin đang được trả lời vừa bị thu hồi: thanh trích dẫn cũng đổi theo
      setReplyTo((r) => (r?.id === messageId ? { ...r, isRecalled: true } : r));
      setMessages((prev) =>
        prev.map((m) => {
          if (m.id === messageId) return { ...m, isRecalled: true };
          if (m.replyTo?.id === messageId) return { ...m, replyTo: { ...m.replyTo, isRecalled: true } };
          return m;
        }),
      );
    };

    const onOnline = ({ userId }: { userId: number }) => userId === otherId && setOtherOnline(true);
    const onOffline = ({ userId }: { userId: number }) => {
      if (userId !== otherId) return;
      setOtherOnline(false);
      setOtherTyping(false);
    };

    socket.on("newMessage", onNewMessage);
    socket.on("messagesRead", onMessagesRead);
    socket.on("typing", onTyping);
    socket.on("stopTyping", onStopTyping);
    socket.on("messageRecalled", onRecalled);
    socket.on("userOnline", onOnline);
    socket.on("userOffline", onOffline);
    return () => {
      socket.off("newMessage", onNewMessage);
      socket.off("messagesRead", onMessagesRead);
      socket.off("typing", onTyping);
      socket.off("stopTyping", onStopTyping);
      socket.off("messageRecalled", onRecalled);
      socket.off("userOnline", onOnline);
      socket.off("userOffline", onOffline);
    };
  }, [socket, conversationId, otherId, myId]);

  // Rời màn khi đang gõ dở: báo "ngừng gõ" để bên kia không bị kẹt ba chấm
  useEffect(() => {
    return () => {
      if (typingRef.current) socket?.emit("stopTyping", { conversationId });
      if (stopTypingTimer.current) clearTimeout(stopTypingTimer.current);
      if (otherTypingTimer.current) clearTimeout(otherTypingTimer.current);
    };
  }, [socket, conversationId]);

  // ----- Gõ và gửi -----

  const stopTyping = () => {
    if (stopTypingTimer.current) clearTimeout(stopTypingTimer.current);
    if (typingRef.current) {
      socket?.emit("stopTyping", { conversationId });
      typingRef.current = false;
    }
  };

  const onChangeText = (value: string) => {
    setText(value);
    if (!socket?.connected) return;
    // Báo "đang gõ" một lần, rồi tự báo "ngừng gõ" nếu im lặng một lúc
    if (!typingRef.current && value.trim()) {
      socket.emit("typing", { conversationId });
      typingRef.current = true;
    }
    if (stopTypingTimer.current) clearTimeout(stopTypingTimer.current);
    stopTypingTimer.current = setTimeout(stopTyping, STOP_TYPING_DELAY);
  };

  // Gửi qua socket (gửi qua REST thì người kia không nhận ngay). Backend không trả lời riêng cho lệnh gửi,
  // mà phát lại tin vào phòng (sự kiện newMessage) → tin tạm được thay bằng tin thật ở onNewMessage.
  const emitMessage = (message: LocalMessage) => {
    socket?.emit("sendMessage", {
      conversationId,
      content: message.content,
      ...(message.productId && { productId: message.productId }),
      ...(message.replyToId && { replyToId: message.replyToId }),
    });
    // Quá lâu chưa thấy tin trả về thì đánh dấu lỗi để người dùng bấm gửi lại
    setTimeout(() => {
      setMessages((prev) => prev.map((m) => (m.id === message.id && m.pending ? { ...m, pending: false, failed: true } : m)));
    }, SEND_TIMEOUT);
  };

  const send = () => {
    const content = text.trim();
    if (!content) return;
    if (!socket?.connected) {
      Alert.alert("Mất kết nối", "Đang kết nối lại, bạn thử gửi lại sau chút nha.");
      return;
    }
    stopTyping();
    // Tin đầu tiên nói về món đồ đang xem thì gắn món đó (thẻ món đồ trong bong bóng)
    const attachProduct = productParam && !messages.some((m) => m.productId === productParam) ? productParam : null;
    const temp: LocalMessage = {
      id: -Date.now(), // id tạm (âm) cho tới khi backend trả về tin thật
      conversationId,
      senderId: myId,
      productId: attachProduct,
      // Đang trả lời: gắn tin được trích để bong bóng tạm cũng hiện trích dẫn
      replyToId: replyTo?.id ?? null,
      replyTo: replyTo ?? null,
      content,
      isRead: false,
      isRecalled: false,
      createdAt: new Date().toISOString(),
      pending: true,
    };
    setMessages((prev) => [...prev, temp]);
    setText("");
    setReplyTo(null);
    emitMessage(temp);
  };

  const retry = (message: LocalMessage) => {
    if (!socket?.connected) {
      Alert.alert("Mất kết nối", "Đang kết nối lại, bạn thử gửi lại sau chút nha.");
      return;
    }
    const again = { ...message, failed: false, pending: true };
    setMessages((prev) => prev.map((m) => (m.id === message.id ? again : m)));
    emitMessage(again);
  };

  // ----- Menu nhấn giữ: trả lời, sao chép, thu hồi -----

  const reply = () => {
    if (!menu) return;
    setReplyTo(menu.message);
    setMenu(null);
    inputRef.current?.focus(); // mở bàn phím luôn để gõ câu trả lời
  };

  const copy = async () => {
    if (!menu) return;
    const content = menu.message.content;
    setMenu(null);
    await Clipboard.setStringAsync(content);
  };

  // Thu hồi không hoàn tác được nên hỏi lại trước (hộp xác nhận)
  const askRecall = () => {
    if (!menu) return;
    setRecallTarget(menu.message);
    setMenu(null);
  };

  // Backend không trả lời riêng: thu hồi xong thì phát messageRecalled vào phòng → onRecalled ở trên đổi tin
  const recall = () => {
    if (!recallTarget) return;
    if (!socket?.connected) {
      Alert.alert("Mất kết nối", "Đang kết nối lại, bạn thử thu hồi lại sau chút nha.");
      return;
    }
    socket.emit("recallMessage", { messageId: recallTarget.id });
    setRecallTarget(null);
  };

  // ----- Dữ liệu để vẽ -----

  // Món đồ ở dải đầu màn: món mở màn, không thì món được nhắc gần nhất trong các tin đã tải
  const latestProductInMessages = [...messages].reverse().find((m) => m.productId)?.productId ?? undefined;
  const currentProductId = productParam ?? latestProductInMessages;
  const products = useProductPreviews([currentProductId, ...messages.map((m) => m.productId)]);
  const currentProduct = currentProductId ? products[currentProductId] : undefined;

  // Chèn dòng ngăn ngày, rồi đảo ngược cho FlatList lật ngược (tin mới nhất nằm đáy)
  const rows = useMemo(() => {
    const result: Row[] = [];
    let lastDay = "";
    for (const message of messages) {
      const day = new Date(message.createdAt).toDateString();
      if (day !== lastDay) {
        result.push({ type: "day", key: `day-${day}`, label: formatChatDay(message.createdAt) });
        lastDay = day;
      }
      result.push({ type: "message", key: String(message.id), message });
    }
    return result.reverse();
  }, [messages]);

  const lastMessage = messages[messages.length - 1];
  const seen = !!lastMessage && lastMessage.senderId === myId && lastMessage.isRead && !lastMessage.pending;
  const online = otherOnline ?? onlineUserIds.has(otherId);

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-surface">
      {/* Header: quay lại, avatar + trạng thái online, nút "Đánh giá" (mở màn 22) */}
      <View className="flex-row items-center gap-3 border-b-bold border-strong bg-surface px-4 pb-2.5 pt-1">
        <IconButton icon={CaretLeftIcon} label="Quay lại" size={40} onPress={() => router.back()} />
        <ChatAvatar name={params.name} avatar={params.avatar || null} size={42} online={online} />
        <View className="flex-1">
          <AppText variant="title-s" numberOfLines={1}>
            {params.name}
          </AppText>
          {online && (
            <AppText variant="label-s" style={{ color: colors.success }}>
              Đang hoạt động
            </AppText>
          )}
        </View>
        <Pressable
          onPress={() =>
            router.push({
              pathname: "/viet-danh-gia",
              params: { sellerId: String(otherId), name: params.name, avatar: params.avatar ?? "" },
            })
          }
          hitSlop={7}
          accessibilityRole="button"
          accessibilityLabel={`Đánh giá ${params.name}`}
        >
          {({ pressed }) => (
            <View
              className="flex-row items-center gap-1 rounded-full border-thin border-strong bg-surface px-3 py-1.5"
              style={shrinkStyle(pressed)}
            >
              <StarIcon size={14} weight="bold" color={colors.textPrimary} />
              <AppText variant="label-s">Đánh giá</AppText>
            </View>
          )}
        </Pressable>
      </View>

      {/* Dải món đồ đang nói tới */}
      {currentProductId && (
        <View className="flex-row items-center gap-2.5 border-b-thin border-default bg-sunken px-4 py-2">
          <View className="h-10 w-10 overflow-hidden rounded-[8px] border-thin border-strong bg-surface">
            {currentProduct && coverImage(currentProduct) && (
              <Image source={coverImage(currentProduct)} contentFit="cover" style={{ width: "100%", height: "100%" }} />
            )}
          </View>
          <View className="flex-1">
            <AppText variant="label-m" numberOfLines={1}>
              {currentProduct === null ? "Tin không còn hiển thị" : (currentProduct?.title ?? "Đang tải…")}
            </AppText>
            {currentProduct && (
              <AppText variant="body-s">
                {formatPrice(currentProduct.price)} · {CONDITION_LABELS[currentProduct.condition]}
              </AppText>
            )}
          </View>
          {currentProduct && (
            <Pressable
              onPress={() => router.push({ pathname: "/san-pham/[id]", params: { id: String(currentProductId) } })}
              hitSlop={7}
              accessibilityRole="button"
            >
              {({ pressed }) => (
                <View
                  className="rounded-full border-thin border-strong bg-surface px-3 py-1.5"
                  style={shrinkStyle(pressed)}
                >
                  <AppText variant="label-s">Xem tin</AppText>
                </View>
              )}
            </Pressable>
          )}
        </View>
      )}

      {/* KeyboardAvoidingView (iOS): bàn phím mở thì đẩy danh sách và ô nhập lên, không bị che */}
      <KeyboardAvoidingView behavior="padding" className="flex-1 bg-page">
        {!loaded ? (
          <ActivityIndicator className="mt-10" color={colors.textPrimary} />
        ) : loadError && messages.length === 0 ? (
          <View className="items-center gap-2 px-4 pt-10">
            <AppText className="text-center text-danger">{loadError}</AppText>
            <TextButton label="Thử lại" onPress={loadLatest} />
          </View>
        ) : (
          // inverted: lật ngược danh sách, phần tử đầu nằm ở đáy → mở màn là thấy tin mới nhất,
          // kéo lên trên (onEndReached) thì tải tin cũ hơn. Cách quen thuộc của các app chat.
          <FlatList
            inverted
            data={rows}
            keyExtractor={(row) => row.key}
            contentContainerClassName="gap-2.5 px-4 py-3.5"
            keyboardShouldPersistTaps="handled"
            onEndReached={loadOlder}
            onEndReachedThreshold={0.3}
            renderItem={({ item }) =>
              item.type === "day" ? (
                <AppText variant="hand-m" className="text-center text-muted">
                  — {item.label} —
                </AppText>
              ) : (
                <MessageBubble
                  message={item.message}
                  mine={item.message.senderId === myId}
                  otherName={params.name}
                  product={item.message.productId ? products[item.message.productId] : undefined}
                  onRetry={() => retry(item.message)}
                  onLongPress={(frame) => setMenu({ message: item.message, frame })}
                />
              )
            }
            // Danh sách lật ngược: "header" nằm ở đáy, ngay dưới tin mới nhất
            ListHeaderComponent={
              <View className="gap-2.5">
                {seen && (
                  <View className="flex-row items-center justify-end gap-1">
                    <ChecksIcon size={14} weight="bold" color={colors.textMuted} />
                    <AppText variant="label-s" className="text-muted">
                      Đã xem
                    </AppText>
                  </View>
                )}
                {otherTyping && (
                  // Ba chấm nhấp nhô "đang nhập"
                  <View className="flex-row">
                    <TypingDots />
                  </View>
                )}
              </View>
            }
            ListFooterComponent={loadingOlder ? <ActivityIndicator color={colors.textPrimary} /> : undefined}
            // Danh sách lật ngược thì phần "trống" cũng bị lật: lật lại cho chữ đứng đúng chiều
            ListEmptyComponent={
              <View className="items-center px-6 pt-10" style={{ transform: [{ scaleY: -1 }] }}>
                <AppText variant="hand-m" className="text-center text-secondary">
                  Gửi lời chào để bắt đầu hỏi về món đồ nha
                </AppText>
              </View>
            }
          />
        )}

        {/* Ô nhập + nút gửi; đang trả lời thì có thanh trích dẫn phía trên (15c) */}
        <View
          className="gap-2.5 border-t-bold border-strong bg-surface px-4 pt-2.5"
          style={{ paddingBottom: Math.max(insets.bottom, 10) }}
        >
          {replyTo && (
            <View className="flex-row items-center gap-2.5">
              <ArrowBendUpLeftIcon size={20} weight="bold" color={colors.textAccent} />
              <View
                className="flex-1 gap-px rounded-[6px] bg-sunken py-1.5 pl-2.5 pr-2"
                style={{ borderLeftWidth: 3, borderLeftColor: colors.bgPrimary }}
              >
                <AppText variant="label-s">
                  {replyTo.senderId === myId ? "Đang trả lời tin của bạn" : `Đang trả lời ${params.name}`}
                </AppText>
                <AppText variant="body-s" numberOfLines={1}>
                  {replyTo.isRecalled ? "Tin nhắn đã thu hồi" : replyTo.content}
                </AppText>
              </View>
              <Pressable onPress={() => setReplyTo(null)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Bỏ trả lời">
                {({ pressed }) => (
                  <View
                    className="h-7 w-7 items-center justify-center rounded-full border-thin border-strong bg-surface"
                    style={shrinkStyle(pressed)}
                  >
                    <XIcon size={14} weight="bold" color={colors.textPrimary} />
                  </View>
                )}
              </Pressable>
            </View>
          )}

          <View className="flex-row items-end gap-2.5">
            <TextInput
              ref={inputRef}
              value={text}
              onChangeText={onChangeText}
              placeholder="Nhắn gì đó…"
              placeholderTextColor={colors.textMuted}
              selectionColor={colors.textAccent}
              multiline
              className="max-h-[120px] min-h-[48px] flex-1 rounded-[24px] border-bold border-strong bg-page px-4 pb-3 pt-3 font-vietnam text-[15px] text-primary"
            />
            <Pressable onPress={send} disabled={!text.trim()} accessibilityRole="button" accessibilityLabel="Gửi">
              {({ pressed }) => (
                <View
                  className="mb-px h-[46px] w-[46px] items-center justify-center rounded-full border-bold border-strong bg-primary"
                  style={[shrinkStyle(pressed), !text.trim() && { opacity: 0.4 }]}
                >
                  <PaperPlaneRightIcon size={22} weight="bold" color={colors.textOnPrimary} />
                </View>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>

      <MessageMenu
        frame={menu?.frame ?? null}
        mine={menu?.message.senderId === myId}
        onReply={reply}
        onCopy={copy}
        onRecall={askRecall}
        onClose={() => setMenu(null)}
      />

      <Dialog
        visible={!!recallTarget}
        icon={ArrowCounterClockwiseIcon}
        title="Thu hồi tin nhắn?"
        message="Tin sẽ bị gỡ ở cả hai bên, chỉ còn dòng “Tin nhắn đã thu hồi”. Không khôi phục được."
        onClose={() => setRecallTarget(null)}
      >
        <View className="gap-1">
          <Button label="Thu hồi" variant="danger" onPress={recall} />
          <Button label="Giữ lại" variant="ghost" onPress={() => setRecallTarget(null)} />
        </View>
      </Dialog>
    </SafeAreaView>
  );
}
