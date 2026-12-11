import { Image } from "expo-image";
import { router } from "expo-router";
import { WarningIcon } from "phosphor-react-native/src/icons/Warning";
import { useRef, type ComponentRef } from "react";
import { Pressable, View } from "react-native";

import type { BubbleFrame } from "@/components/chat/message-menu";

import { AppText } from "@/components/ui/app-text";
import { colors } from "@/constants/colors";
import { shrinkStyle } from "@/constants/press";
import type { ChatMessage } from "@/lib/chat";
import { formatClock, formatPrice } from "@/lib/format";
import { coverImage, type ProductDetail } from "@/lib/products";

// Tin nhắn trên máy: tin vừa gửi chưa được backend xác nhận thì pending, quá lâu thì failed
export type LocalMessage = ChatMessage & { pending?: boolean; failed?: boolean };

type MessageBubbleProps = {
  message: LocalMessage;
  mine: boolean;
  otherName: string;
  // Món đồ gắn với tin (nếu có): undefined = đang tải, null = không còn hiển thị
  product?: ProductDetail | null;
  onRetry?: () => void; // bấm vào tin gửi lỗi để gửi lại
  onLongPress?: (frame: BubbleFrame) => void; // nhấn giữ: mở menu Trả lời / Sao chép / Thu hồi (15b)
};

// Bong bóng tin nhắn (màn 15): tin mình gửi nền cam lệch phải, tin nhận nền giấy lệch trái.
// Có thể kèm thẻ món đồ (tin đầu tiên hỏi về món đó) và trích dẫn tin được trả lời.
export function MessageBubble({ message, mine, otherName, product, onRetry, onLongPress }: MessageBubbleProps) {
  // ref trỏ tới View bong bóng (giống useRef + ref={...} bên React web) để đo vị trí khi nhấn giữ
  const bubbleRef = useRef<ComponentRef<typeof View>>(null);

  // Tin đã thu hồi: chỉ còn dòng chữ mờ
  if (message.isRecalled) {
    return (
      <View className={`flex-row ${mine ? "justify-end" : "justify-start"}`}>
        {/* Viền đứt nét như Figma */}
        <View className="rounded-[16px] border-thin border-default bg-page px-3 py-[9px]" style={{ borderStyle: "dashed" }}>
          <AppText variant="body-s" className="text-muted">
            Tin nhắn đã thu hồi
          </AppText>
        </View>
      </View>
    );
  }

  const textColor = mine ? "text-on-primary" : "text-primary";
  const metaColor = mine ? "text-on-primary" : "text-muted";

  const bubble = (
    <View
      ref={bubbleRef}
      className={`max-w-[264px] gap-1.5 border-bold border-strong px-3 py-[9px] ${
        mine ? "rounded-[16px] rounded-br-[4px] bg-primary" : "rounded-[16px] rounded-bl-[4px] bg-surface"
      }`}
      style={message.pending ? { opacity: 0.6 } : undefined}
    >
      {message.productId && <ProductCard productId={message.productId} product={product} />}

      {message.replyTo && (
        // Trích dẫn tin được trả lời: viền trái cam
        <View
          className="gap-px rounded-[6px] bg-sunken py-[5px] pl-2.5 pr-2"
          style={{ borderLeftWidth: 3, borderLeftColor: colors.bgPrimary }}
        >
          {/* Tác giả tin được trích: cùng người gửi tin này hay người còn lại */}
          <AppText variant="label-s">
            {(message.replyTo.senderId === message.senderId) === mine ? "Bạn" : otherName}
          </AppText>
          <AppText variant="body-s" numberOfLines={2}>
            {message.replyTo.isRecalled ? "Tin nhắn đã thu hồi" : message.replyTo.content}
          </AppText>
        </View>
      )}

      <AppText className={textColor}>{message.content}</AppText>

      <View className="flex-row items-center gap-1">
        {message.failed && <WarningIcon size={12} weight="bold" color={colors.textOnPrimary} />}
        <AppText variant="label-s" className={metaColor}>
          {message.failed ? "Chưa gửi được · bấm để gửi lại" : message.pending ? "Đang gửi…" : formatClock(message.createdAt)}
        </AppText>
      </View>
    </View>
  );

  return (
    <View className={`flex-row ${mine ? "justify-end" : "justify-start"}`}>
      {message.failed && onRetry ? (
        <Pressable onPress={onRetry} accessibilityRole="button" accessibilityLabel="Gửi lại tin nhắn">
          {({ pressed }) => <View style={shrinkStyle(pressed)}>{bubble}</View>}
        </Pressable>
      ) : onLongPress && !message.pending ? (
        // Nhấn giữ: đo vị trí bong bóng trên màn (measureInWindow) rồi báo lên màn chat mở menu
        <Pressable
          onLongPress={() =>
            bubbleRef.current?.measureInWindow((x, y, width, height) => onLongPress({ x, y, width, height }))
          }
          delayLongPress={300}
          accessibilityHint="Nhấn giữ để trả lời, sao chép hoặc thu hồi"
        >
          {({ pressed }) => <View style={shrinkStyle(pressed)}>{bubble}</View>}
        </Pressable>
      ) : (
        bubble
      )}
    </View>
  );
}

// Thẻ món đồ nhỏ trong bong bóng: ảnh, tên, giá. Bấm để mở trang tin.
function ProductCard({ productId, product }: { productId: number; product?: ProductDetail | null }) {
  if (product === null) {
    return (
      <View className="rounded-md border-thin border-strong bg-surface px-2 py-1.5">
        <AppText variant="label-s" className="text-muted">
          Tin không còn hiển thị
        </AppText>
      </View>
    );
  }
  const image = product ? coverImage(product) : undefined;
  return (
    <Pressable
      onPress={() => router.push({ pathname: "/san-pham/[id]", params: { id: String(productId) } })}
      accessibilityRole="button"
      accessibilityLabel={product ? `Xem tin ${product.title}` : "Xem tin"}
    >
      {({ pressed }) => (
        <View
          className="flex-row items-center gap-2 self-start rounded-md border-thin border-strong bg-surface p-1.5"
          style={shrinkStyle(pressed)}
        >
          <View className="h-9 w-9 overflow-hidden rounded-[6px] bg-sunken">
            {image && <Image source={image} contentFit="cover" style={{ width: "100%", height: "100%" }} />}
          </View>
          <View className="max-w-[180px]">
            <AppText variant="label-s" numberOfLines={1}>
              {product?.title ?? "Đang tải…"}
            </AppText>
            {product && (
              <AppText variant="label-s" className="text-accent">
                {formatPrice(product.price)}
              </AppText>
            )}
          </View>
        </View>
      )}
    </Pressable>
  );
}
