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
import { useRequireAuth } from "@/hooks/use-require-auth";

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
        accessibilityLabel={tab.label}
      >
        {({ pressed }) => (
          <View className="w-[68px] items-center gap-1 pt-1.5">
            {/* Tab đang mở (hoặc đang bị nhấn) có nền trũng hình viên thuốc sau icon */}
            <View
              className={`h-7 w-[52px] items-center justify-center rounded-full ${focused || pressed ? "bg-sunken" : ""}`}
            >
              <tab.Icon size={24} weight="bold" color={focused ? colors.textPrimary : colors.textSecondary} />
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
