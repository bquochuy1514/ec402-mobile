import { Image } from "expo-image";
import { router } from "expo-router";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { ChatCircleDotsIcon } from "phosphor-react-native/src/icons/ChatCircleDots";
import { HeartIcon } from "phosphor-react-native/src/icons/Heart";
import { HouseIcon } from "phosphor-react-native/src/icons/House";
import { PlusIcon } from "phosphor-react-native/src/icons/Plus";
import { UserCircleIcon } from "phosphor-react-native/src/icons/UserCircle";
import { Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { colors } from "@/constants/colors";
import { sinkStyle } from "@/constants/press";
import { useAuth } from "@/hooks/use-auth";
import { useSocket } from "@/hooks/use-socket";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { initials } from "@/lib/format";

// Nhãn và icon của 4 tab, khóa là tên file (hoặc thư mục) trong src/app/(tabs)/
const TABS = {
  "(kham-pha)": { label: "Khám phá", Icon: HouseIcon },
  "tin-nhan": { label: "Tin nhắn", Icon: ChatCircleDotsIcon },
  "da-luu": { label: "Đã lưu", Icon: HeartIcon },
  "tai-khoan": { label: "Tài khoản", Icon: UserCircleIcon },
} as const;

type TabName = keyof typeof TABS;

// Thanh tab dưới vẽ theo component "TabBar" trong Figma.
// Expo Router gọi hàm này và truyền vào: state (tab nào đang mở), emitter (phát sự kiện),
// navigateToTab (chuyển tab), insets (khoảng cần chừa cho thanh vuốt của iPhone).
export function TabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const requireAuth = useRequireAuth();
  // Tổng tin chưa đọc (realtime từ SocketProvider) → số cam trên icon tab Tin nhắn
  const { unreadTotal } = useSocket();
  const { user } = useAuth();
  const tabs = state.routes.map((route, index) => {
    const tab = TABS[route.name as TabName];
    const focused = index === state.index;

    const onPress = () => {
      // Báo cho màn biết tab vừa được bấm (màn có thể chặn), rồi mới chuyển tab
      const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
      if (!focused && !event.defaultPrevented) navigateToTab(route.key);
    };

    return (
      <Pressable
        key={route.key}
        onPress={onPress}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={route.name === "tin-nhan" && unreadTotal > 0 ? `${tab.label}, ${unreadTotal} tin chưa đọc` : tab.label}
      >
        {({ pressed }) => (
          <View className="w-[68px] items-center gap-1 pt-1.5">
            {/* Tab đang mở (hoặc đang bị nhấn) có nền trũng hình viên thuốc sau icon */}
            <View
              className={`h-7 w-[52px] items-center justify-center rounded-full ${focused || pressed ? "bg-sunken" : ""}`}
            >
              {/* Đã đăng nhập: tab Tài khoản hiện ảnh đại diện (chưa có ảnh thì chữ tắt) thay cho icon */}
              {route.name === "tai-khoan" && user ? (
                <UserBadge name={user.fullName} avatar={user.avatar} focused={focused} />
              ) : (
                <tab.Icon size={24} weight="bold" color={focused ? colors.textPrimary : colors.textSecondary} />
              )}
              {route.name === "tin-nhan" && unreadTotal > 0 && (
                <View className="absolute -top-1 left-[30px] min-w-[18px] items-center rounded-full border-thin border-strong bg-primary px-1">
                  <AppText variant="label-s" className="text-on-primary" style={{ fontSize: 11, lineHeight: 15 }}>
                    {unreadTotal > 99 ? "99+" : unreadTotal}
                  </AppText>
                </View>
              )}
            </View>
            <AppText
              variant="label-s"
              className={focused ? "text-primary" : "text-secondary"}
              // Tab đang mở dùng chữ đậm hơn; viết bằng style để chắc chắn đè font của variant
              style={focused ? { fontFamily: "BeVietnamPro-SemiBold" } : undefined}
            >
              {tab.label}
            </AppText>
          </View>
        )}
      </Pressable>
    );
  });

  // Nút Đăng tin chen vào giữa: không phải tab, bấm thì mở màn đăng tin đè lên (khách thì mời đăng nhập)
  const postButton = (
    <Pressable
      key="dang-tin"
      onPress={() => requireAuth("post", () => router.push("/dang-tin"))}
      accessibilityRole="button"
      accessibilityLabel="Đăng tin"
    >
      {({ pressed }) => (
        <View className="w-[68px] items-center gap-1">
          {/* Nhấn thì nút tròn "lún" xuống, mất bóng đổ */}
          <View
            className="h-12 w-12 items-center justify-center rounded-full border-bold border-strong bg-primary"
            style={sinkStyle(pressed)}
          >
            <PlusIcon size={24} weight="bold" color={colors.textOnPrimary} />
          </View>
          <AppText variant="label-s" style={{ fontFamily: "BeVietnamPro-SemiBold" }}>
            Đăng tin
          </AppText>
        </View>
      )}
    </Pressable>
  );

  return (
    <View
      className="flex-row items-end justify-between border-t-bold border-strong bg-surface px-2 pt-1.5"
      // Thu gọn so với Figma (chốt 2026-12-10): nút + 48px thay 52px, đáy chừa 20px trên máy có
      // thanh vuốt (34px) thay 26px; máy không có thanh vuốt chừa 8px. Thanh cao ~94px thay ~106px.
      style={{ paddingBottom: Math.max(insets.bottom - 14, 8) }}
    >
      {[...tabs.slice(0, 2), postButton, ...tabs.slice(2)]}
    </View>
  );
}

// Ảnh đại diện tròn 26px ở tab Tài khoản. Tab đang mở: viền mực đậm; không thì viền nhạt, như màu icon các tab khác.
function UserBadge({ name, avatar, focused }: { name: string; avatar: string | null; focused: boolean }) {
  return (
    <View
      className="h-[26px] w-[26px] items-center justify-center overflow-hidden rounded-full bg-sunken"
      style={{ borderWidth: 2, borderColor: focused ? colors.textPrimary : colors.textSecondary }}
    >
      {avatar ? (
        <Image source={avatar} contentFit="cover" style={{ width: "100%", height: "100%" }} />
      ) : (
        <AppText variant="label-s" style={{ fontSize: 10, lineHeight: 13 }}>
          {initials(name)}
        </AppText>
      )}
    </View>
  );
}
