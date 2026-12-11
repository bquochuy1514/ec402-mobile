import { router } from "expo-router";
import { CaretRightIcon } from "phosphor-react-native/src/icons/CaretRight";
import { ChatCircleDotsIcon } from "phosphor-react-native/src/icons/ChatCircleDots";
import { SparkleIcon } from "phosphor-react-native/src/icons/Sparkle";
import { TagIcon } from "phosphor-react-native/src/icons/Tag";
import { useCallback, useEffect } from "react";
import { FlatList, Pressable, RefreshControl, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { ChatAvatar } from "@/components/chat/chat-avatar";
import { EmptyState } from "@/components/layout/empty-state";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { TextButton } from "@/components/ui/text-button";
import { colors } from "@/constants/colors";
import { sinkStyle } from "@/constants/press";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { useProductPreviews } from "@/hooks/use-product-previews";
import { useReloadOnFocus } from "@/hooks/use-reload-on-focus";
import { useSocket } from "@/hooks/use-socket";
import { getConversations, type Conversation } from "@/lib/chat";
import { formatChatTime } from "@/lib/format";

// Tab Tin nhắn (màn 14, trống: 30a). Khách thấy lời mời đăng nhập.
// Thẻ "Hỏi Fleazo AI" ở đầu mở màn Chatbot (16); khách cũng dùng được.
export default function MessagesScreen() {
  const { user, isLoading } = useAuth();

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-page">
      {isLoading ? null : user ? (
        // key: đổi tài khoản thì dựng lại danh sách từ đầu
        <ConversationList key={user.id} myId={user.id} />
      ) : (
        <View className="px-4">
          <Header />
          <AiCard />
          <EmptyState
            icon={ChatCircleDotsIcon}
            title="Đăng nhập để nhắn tin"
            message="Hỏi thêm về món đồ, chốt giá, hẹn chỗ gặp với người bán. Cần tài khoản Fleazo nha."
          >
            <Button label="Đăng nhập" onPress={() => router.push("/dang-nhap")} />
            <Button label="Tạo tài khoản mới" variant="secondary" onPress={() => router.push("/dang-ky")} />
          </EmptyState>
        </View>
      )}
    </SafeAreaView>
  );
}

function Header() {
  return (
    <View className="gap-0.5 pb-3.5 pt-2">
      <AppText variant="heading-l">Tin nhắn</AppText>
      <AppText variant="hand-m" className="text-secondary">
        Hẹn giờ, chốt giá, hỏi thêm về món đồ
      </AppText>
    </View>
  );
}

// Thẻ vàng "Hỏi Fleazo AI" (màn 14) → màn Chatbot AI
function AiCard() {
  return (
    <Pressable onPress={() => router.push("/tro-ly-ai")} accessibilityRole="button" accessibilityLabel="Hỏi Fleazo AI">
      {({ pressed }) => (
        <View
          className="flex-row items-center gap-3 rounded-[14px] border-bold border-strong bg-warning px-3.5 py-3"
          style={sinkStyle(pressed)}
        >
          <View className="h-11 w-11 items-center justify-center rounded-full border-bold border-strong bg-surface">
            <SparkleIcon size={22} weight="bold" color={colors.textAccent} />
          </View>
          <View className="flex-1 gap-0.5">
            <AppText variant="title-s" className="text-on-warning">
              Hỏi Fleazo AI
            </AppText>
            <AppText variant="body-s" className="text-on-warning">
              Tìm món giúp bạn, giải đáp cách đăng tin và gói thành viên
            </AppText>
          </View>
          <CaretRightIcon size={20} weight="bold" color={colors.textPrimary} />
        </View>
      )}
    </Pressable>
  );
}

function ConversationList({ myId }: { myId: number }) {
  const conversations = useApi(getConversations);
  const { socket, connectionKey, onlineUserIds, setUnreadFromList } = useSocket();
  const { reload } = conversations;

  // Quay lại tab (vừa chat xong) thì tải lại lặng lẽ
  useReloadOnFocus(useCallback(() => reload({ silent: true }), [reload]));

  // Kết nối lại (app vừa mở lại) thì tải lại; lần kết nối đầu bỏ qua vì useApi đã tải
  useEffect(() => {
    if (connectionKey > 1) reload({ silent: true });
  }, [connectionKey, reload]);

  // Có tin mới gửi tới mình (realtime) thì tải lại danh sách để dòng đó nhảy lên đầu
  useEffect(() => {
    if (!socket) return;
    const onNotify = () => reload({ silent: true });
    socket.on("newMessageNotification", onNotify);
    return () => {
      socket.off("newMessageNotification", onNotify);
    };
  }, [socket, reload]);

  // Đồng bộ số chưa đọc cho số cam ở thanh tab
  useEffect(() => {
    if (conversations.data) setUnreadFromList(conversations.data);
  }, [conversations.data, setUnreadFromList]);

  const list = conversations.data ?? [];
  const products = useProductPreviews(list.map((c) => c.latestProductId));

  if (!conversations.data) {
    return (
      <View className="px-4">
        <Header />
        {conversations.error ? (
          <View className="items-start gap-2">
            <AppText className="text-danger">{conversations.error}</AppText>
            <TextButton label="Thử lại" onPress={() => reload()} />
          </View>
        ) : (
          <AppText className="text-secondary">Đang tải…</AppText>
        )}
      </View>
    );
  }

  return (
    <FlatList
      data={list}
      keyExtractor={(c) => String(c.id)}
      contentContainerClassName="px-4 pb-6"
      ListHeaderComponent={
        <View className="pb-1">
          <Header />
          <AiCard />
        </View>
      }
      renderItem={({ item, index }) => (
        <ConversationRow
          conversation={item}
          myId={myId}
          online={onlineUserIds.has(item.otherUser.id)}
          productTitle={item.latestProductId ? products[item.latestProductId]?.title : undefined}
          divider={index > 0}
        />
      )}
      ListEmptyComponent={
        // Màn 30a
        <EmptyState
          icon={ChatCircleDotsIcon}
          title="Chưa có cuộc trò chuyện nào"
          message="Thấy món ưng thì bấm “Nhắn người bán” ở trang tin để hỏi thêm và hẹn gặp."
        >
          <Button
            label="Xem tin mới"
            onPress={() => router.push({ pathname: "/tim-kiem", params: { sort: "newest" } })}
          />
        </EmptyState>
      }
      refreshControl={<RefreshControl refreshing={conversations.refreshing} onRefresh={() => reload()} />}
    />
  );
}

type ConversationRowProps = {
  conversation: Conversation;
  myId: number;
  online: boolean;
  productTitle?: string; // món đồ được nhắc gần nhất (nếu còn hiển thị)
  divider: boolean;
};

// Một dòng hội thoại: avatar (chấm xanh khi online), tên, giờ, món đồ, tin cuối, số chưa đọc
function ConversationRow({ conversation, myId, online, productTitle, divider }: ConversationRowProps) {
  const { otherUser, lastMessage, unreadCount } = conversation;
  const unread = unreadCount > 0;
  const mine = lastMessage?.senderId === myId;
  const preview = !lastMessage
    ? ""
    : lastMessage.isRecalled
      ? "Tin nhắn đã thu hồi"
      : `${mine ? "Bạn: " : ""}${lastMessage.content}`;

  const open = () =>
    router.push({
      pathname: "/tin-nhan/[id]",
      params: {
        id: String(conversation.id),
        otherId: String(otherUser.id),
        name: otherUser.fullName,
        avatar: otherUser.avatar ?? "",
        productId: conversation.latestProductId ? String(conversation.latestProductId) : "",
      },
    });

  return (
    <Pressable onPress={open} accessibilityRole="button" accessibilityLabel={`Trò chuyện với ${otherUser.fullName}`}>
      {({ pressed }) => (
        <View
          className={`flex-row items-center gap-3 py-3 ${divider ? "border-t-thin border-default" : ""} ${
            pressed ? "bg-sunken" : ""
          }`}
          // Vạch ngăn nét đứt như Figma
          style={divider ? { borderStyle: "dashed" } : undefined}
        >
          <ChatAvatar name={otherUser.fullName} avatar={otherUser.avatar} size={52} online={online} />
          <View className="flex-1 gap-[3px]">
            <View className="flex-row items-center gap-2">
              <AppText variant="title-s" numberOfLines={1} className="flex-1">
                {otherUser.fullName}
              </AppText>
              <AppText variant="label-s" className={unread ? "text-accent" : "text-muted"}>
                {formatChatTime(lastMessage?.createdAt ?? conversation.updatedAt)}
              </AppText>
            </View>
            {productTitle && (
              <View className="flex-row items-center gap-1">
                <TagIcon size={12} weight="bold" color={colors.textMuted} />
                <AppText variant="label-s" numberOfLines={1} className="flex-shrink text-muted">
                  {productTitle}
                </AppText>
              </View>
            )}
            <View className="flex-row items-center gap-2">
              <AppText
                variant="body-s"
                numberOfLines={1}
                className={`flex-1 ${
                  lastMessage?.isRecalled ? "text-muted" : unread ? "text-primary" : "text-secondary"
                }`}
                // Chưa đọc: chữ đậm hơn
                style={unread ? { fontFamily: "BeVietnamPro-SemiBold" } : undefined}
              >
                {preview}
              </AppText>
              {unread && (
                <View className="min-w-[20px] items-center rounded-full bg-primary px-[7px] py-px">
                  <AppText variant="label-s" className="text-on-primary">
                    {unreadCount}
                  </AppText>
                </View>
              )}
            </View>
          </View>
        </View>
      )}
    </Pressable>
  );
}
