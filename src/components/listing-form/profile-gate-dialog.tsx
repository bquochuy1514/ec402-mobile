import type { Icon } from "phosphor-react-native";
import { CheckCircleIcon } from "phosphor-react-native/src/icons/CheckCircle";
import { CircleIcon } from "phosphor-react-native/src/icons/Circle";
import { LockKeyIcon } from "phosphor-react-native/src/icons/LockKey";
import { MapPinIcon } from "phosphor-react-native/src/icons/MapPin";
import { PhoneIcon } from "phosphor-react-native/src/icons/Phone";
import { StorefrontIcon } from "phosphor-react-native/src/icons/Storefront";
import { Modal, Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { colors } from "@/constants/colors";
import { hardShadow } from "@/constants/shadow";
import type { User } from "@/lib/auth";
import { shortProvinceName, shortWardName } from "@/lib/format";

// Khớp điều kiện đăng tin của backend (assertSellerProfileComplete): có số điện thoại, khu vực, mật khẩu
export function isSellerProfileComplete(user: User) {
  return !!user.phone && user.provinceCode !== null && user.wardCode !== null && user.hasPassword;
}

type ProfileGateDialogProps = {
  visible: boolean;
  user: User;
  onComplete: () => void; // "Hoàn thiện hồ sơ"
  onClose: () => void; // "Để sau" hoặc bấm nền tối
};

// Hộp "Sắp đăng được rồi!" (màn 13): hồ sơ người bán còn thiếu thì chưa gửi duyệt được.
// Danh sách 3 mục, mục nào có rồi thì tích xanh, còn thiếu thì ghi chữ cam.
export function ProfileGateDialog({ visible, user, onComplete, onClose }: ProfileGateDialogProps) {
  const area =
    user.provinceName && user.wardName
      ? `${shortProvinceName(user.provinceName)} · ${shortWardName(user.wardName)}`
      : null;

  return (
    // transparent: Modal không tự vẽ nền, màn Đăng tin vẫn thấy mờ phía sau
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 items-center justify-center px-6">
        <Pressable
          className="absolute inset-0"
          style={{ backgroundColor: `${colors.textPrimary}80` }}
          onPress={onClose}
          accessibilityLabel="Đóng"
        />
        <View
          className="w-full gap-4 rounded-[20px] border-bold border-strong bg-page px-5 pb-5 pt-6"
          style={hardShadow}
        >
          {/* Sticker trang trí dán nghiêng */}
          <View
            className="h-[68px] w-[68px] items-center justify-center rounded-[18px] border-bold border-strong bg-primary"
            style={{ transform: [{ rotate: "-4deg" }] }}
          >
            <StorefrontIcon size={36} weight="bold" color={colors.textOnPrimary} />
          </View>
          <AppText variant="heading-l">Sắp đăng được rồi!</AppText>
          <AppText className="text-secondary">
            Trước khi gửi duyệt, bạn cần điền đủ vài thông tin để người mua liên hệ và tin tưởng bạn.
          </AppText>

          <View className="rounded-[12px] border-bold border-strong bg-surface">
            <CheckRow icon={PhoneIcon} title="Số điện thoại" done={!!user.phone} note={user.phone ?? "Chưa có"} />
            <CheckRow
              icon={MapPinIcon}
              title="Khu vực (tỉnh, phường)"
              done={user.provinceCode !== null && user.wardCode !== null}
              note={area ?? "Chưa có"}
              divider
            />
            <CheckRow
              icon={LockKeyIcon}
              title="Mật khẩu đăng nhập"
              done={user.hasPassword}
              note={user.hasPassword ? "Đã đặt" : "Bạn vào bằng Google, cần đặt thêm"}
              divider
            />
          </View>

          <View className="gap-1">
            <Button label="Hoàn thiện hồ sơ" onPress={onComplete} />
            <Button label="Để sau" variant="ghost" onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function CheckRow(props: { icon: Icon; title: string; note: string; done: boolean; divider?: boolean }) {
  const { icon: RowIcon, title, note, done, divider } = props;
  return (
    <View className={`flex-row items-center gap-3 px-3.5 py-3 ${divider ? "border-t-thin border-default" : ""}`}>
      <RowIcon size={22} weight="bold" color={colors.textPrimary} />
      <View className="flex-1 gap-0.5">
        <AppText variant="title-s">{title}</AppText>
        <AppText variant="body-s" className={done ? "text-secondary" : "text-accent"}>
          {note}
        </AppText>
      </View>
      {done ? (
        <CheckCircleIcon size={22} weight="fill" color={colors.success} />
      ) : (
        <CircleIcon size={22} weight="bold" color={colors.textSecondary} />
      )}
    </View>
  );
}
