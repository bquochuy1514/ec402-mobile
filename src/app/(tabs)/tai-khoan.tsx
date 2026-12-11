import { Image } from "expo-image";
import { router } from "expo-router";
import type { Icon } from "phosphor-react-native";
import { CaretRightIcon } from "phosphor-react-native/src/icons/CaretRight";
import { CrownSimpleIcon } from "phosphor-react-native/src/icons/CrownSimple";
import { GraduationCapIcon } from "phosphor-react-native/src/icons/GraduationCap";
import { LockKeyIcon } from "phosphor-react-native/src/icons/LockKey";
import { PencilSimpleIcon } from "phosphor-react-native/src/icons/PencilSimple";
import { SignOutIcon } from "phosphor-react-native/src/icons/SignOut";
import { StarIcon } from "phosphor-react-native/src/icons/Star";
import { StorefrontIcon } from "phosphor-react-native/src/icons/Storefront";
import { TagIcon } from "phosphor-react-native/src/icons/Tag";
import { useCallback, type ReactNode } from "react";
import { Pressable, RefreshControl, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/app-text";
import { openProfileEditor } from "@/components/listing-form/profile-gate-dialog";
import { Button } from "@/components/ui/button";
import { colors } from "@/constants/colors";
import { shrinkStyle } from "@/constants/press";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { useReloadOnFocus } from "@/hooks/use-reload-on-focus";
import { getProfile, type User } from "@/lib/auth";
import { initials } from "@/lib/format";
import { getMyMembership } from "@/lib/membership";
import { getMyProducts } from "@/lib/products";

// Tab Tài khoản (màn 17). Khách thấy lời mời đăng nhập; đã đăng nhập thì thấy hồ sơ, gói, các mục.
export default function AccountScreen() {
  const { user, isLoading } = useAuth();

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-page">
      {isLoading ? null : user ? (
        // key: đổi tài khoản thì dựng lại màn từ đầu, không lẫn số liệu của người trước
        <AccountContent key={user.id} user={user} />
      ) : (
        <View className="gap-4 px-4 pt-4">
          <AppText variant="heading-l">Tài khoản</AppText>
          <AppText className="text-secondary">
            Xem tin thì thoải mái. Còn nhắn tin, lưu tin hay đăng tin thì cần tài khoản Fleazo nha.
          </AppText>
          <Button label="Đăng nhập" onPress={() => router.push("/dang-nhap")} />
          <Button label="Tạo tài khoản mới" variant="secondary" onPress={() => router.push("/dang-ky")} />
        </View>
      )}
    </SafeAreaView>
  );
}

function AccountContent({ user }: { user: User }) {
  const { signOut } = useAuth();
  // Hồ sơ tải lại từ backend: người dùng có thể vừa sửa trên web (SĐT, khu vực…)
  const profile = useApi(getProfile);
  const membership = useApi(getMyMembership);
  const myProducts = useApi(getMyProducts);

  // Quay lại tab (vừa đăng tin, mua gói, sửa hồ sơ…) thì tải lại lặng lẽ
  const { reload: reloadProfile } = profile;
  const { reload: reloadMembership } = membership;
  const { reload: reloadProducts } = myProducts;
  const reloadAll = useCallback(
    (options?: { silent?: boolean }) => {
      reloadProfile(options);
      reloadMembership(options);
      reloadProducts(options);
    },
    [reloadProfile, reloadMembership, reloadProducts],
  );
  useReloadOnFocus(useCallback(() => reloadAll({ silent: true }), [reloadAll]));

  const me = profile.data ?? user;
  const plan = membership.data?.plan;
  const activeCount = membership.data?.activeListingsCount ?? 0;
  const pendingCount = myProducts.data?.filter((p) => p.status === "PENDING").length ?? 0;
  const missing = missingProfileLabel(me);


  return (
    <ScrollView
      contentContainerClassName="gap-4 px-4 pb-32 pt-4"
      refreshControl={
        <RefreshControl
          refreshing={profile.refreshing || membership.refreshing || myProducts.refreshing}
          onRefresh={() => reloadAll()}
        />
      }
    >
      <AppText variant="heading-l">Tài khoản</AppText>

      {/* Thẻ hồ sơ */}
      <View className="flex-row items-center gap-3.5 rounded-lg border-bold border-strong bg-surface p-3.5">
        <View className="h-[60px] w-[60px] items-center justify-center overflow-hidden rounded-full border-bold border-strong bg-sunken">
          {me.avatar ? (
            <Image source={me.avatar} contentFit="cover" style={{ width: "100%", height: "100%" }} />
          ) : (
            <AppText variant="label-m">{initials(me.fullName)}</AppText>
          )}
        </View>
        <View className="flex-1 gap-[3px]">
          <AppText variant="heading-m" numberOfLines={1}>
            {me.fullName}
          </AppText>
          {me.university ? (
            <View className="flex-row items-center gap-1.5">
              <GraduationCapIcon size={16} weight="bold" color={colors.textSecondary} />
              <AppText variant="body-s" numberOfLines={1} className="flex-shrink text-secondary">
                {me.university.name}
              </AppText>
            </View>
          ) : (
            <AppText variant="body-s" numberOfLines={1} className="text-secondary">
              {me.email}
            </AppText>
          )}
        </View>
      </View>

      {/* Sticker gói thành viên: bấm cả khối để mở màn Gói thành viên */}
      {plan && (
        <Pressable
          onPress={() => router.push({ pathname: "/goi-thanh-vien", params: { from: "tai-khoan" } })}
          accessibilityRole="button"
          accessibilityLabel={`Gói ${plan.name}. Nâng gói`}
        >
          {({ pressed }) => (
            <View
              className="flex-row items-center gap-3 rounded-[14px] border-bold border-strong bg-warning px-3.5 py-3"
              style={shrinkStyle(pressed)}
            >
              <CrownSimpleIcon size={26} weight="bold" color={colors.textPrimary} />
              <View className="flex-1 gap-0.5">
                <AppText variant="hand-l">Gói {plan.name}</AppText>
                <AppText variant="body-s">
                  Đang dùng {activeCount}/{plan.maxActiveListings} chỗ đăng tin
                </AppText>
              </View>
              <View className="rounded-full border-thin border-strong bg-surface px-3 py-[7px]">
                <AppText variant="label-s">Nâng gói</AppText>
              </View>
            </View>
          )}
        </Pressable>
      )}

      <Section title="Hoạt động">
        <MenuRow
          icon={TagIcon}
          label="Tin của tôi"
          badge={pendingCount > 0 ? { text: `${pendingCount} chờ duyệt`, className: "bg-warning" } : undefined}
          onPress={() => router.push("/tin-cua-toi")}
        />
        <MenuRow
          icon={StorefrontIcon}
          label="Xem trang của tôi"
          divider
          onPress={() => router.push({ pathname: "/nguoi-dung/[id]", params: { id: String(me.id) } })}
        />
        <MenuRow
          icon={StarIcon}
          label="Đánh giá tôi đã viết"
          divider
          onPress={() => router.push("/danh-gia-cua-toi")}
        />
      </Section>

      <Section title="Hồ sơ">
        <MenuRow
          icon={PencilSimpleIcon}
          label="Sửa hồ sơ"
          badge={missing ? { text: missing, className: "bg-sunken" } : undefined}
          onPress={() => openProfileEditor(me)}
        />
        {/* Tài khoản Google chưa có mật khẩu: dòng này là "Đặt mật khẩu" (màn 19b) */}
        <MenuRow
          icon={LockKeyIcon}
          label={me.hasPassword ? "Đổi mật khẩu" : "Đặt mật khẩu"}
          divider
          onPress={() => router.push("/doi-mat-khau")}
        />
      </Section>

      {/* Đăng xuất không hỏi xác nhận (quy ước Hộp xác nhận trong AGENTS.md) */}
      <Pressable onPress={signOut} accessibilityRole="button">
        {({ pressed }) => (
          <View
            className="flex-row items-center justify-center gap-2.5 rounded-[14px] border-thin border-default py-3"
            style={shrinkStyle(pressed)}
          >
            <SignOutIcon size={20} weight="bold" color={colors.danger} />
            <AppText variant="label-m" className="text-danger">
              Đăng xuất
            </AppText>
          </View>
        )}
      </Pressable>
    </ScrollView>
  );
}

// Nhãn nhắc hồ sơ còn thiếu gì để đăng tin được (cùng điều kiện với hộp 13)
function missingProfileLabel(user: User): string | null {
  if (!user.phone) return "Thiếu SĐT";
  if (user.provinceCode === null || user.wardCode === null) return "Thiếu khu vực";
  if (!user.hasPassword) return "Chưa đặt mật khẩu";
  return null;
}

// Nhóm mục có tiêu đề nhỏ viết hoa ("HOẠT ĐỘNG", "HỒ SƠ") và khung bo góc bọc các dòng
function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <AppText variant="label-s" className="uppercase text-muted">
        {title}
      </AppText>
      <View className="overflow-hidden rounded-[14px] border-bold border-strong bg-surface">{children}</View>
    </View>
  );
}

type MenuRowProps = {
  icon: Icon;
  label: string;
  badge?: { text: string; className: string }; // nhãn nhỏ bên phải, ví dụ "1 chờ duyệt"
  onPress: () => void;
  divider?: boolean; // kẻ vạch phía trên, ngăn với dòng trước trong cùng nhóm
};

// Một dòng trong nhóm mục: icon, tên, nhãn (nếu có), mũi tên
function MenuRow({ icon: IconComponent, label, badge, onPress, divider }: MenuRowProps) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      {({ pressed }) => (
        <View
          className={`flex-row items-center gap-3 px-3.5 py-[13px] ${divider ? "border-t-thin border-default" : ""} ${
            pressed ? "bg-sunken" : ""
          }`}
        >
          <IconComponent size={22} weight="bold" color={colors.textPrimary} />
          <AppText variant="label-m" className="flex-1">
            {label}
          </AppText>
          {badge && (
            <View className={`rounded-[8px] px-2 py-0.5 ${badge.className}`}>
              <AppText variant="label-s">{badge.text}</AppText>
            </View>
          )}
          <CaretRightIcon size={18} weight="bold" color={colors.textPrimary} />
        </View>
      )}
    </Pressable>
  );
}
