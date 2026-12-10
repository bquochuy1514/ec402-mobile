import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router, Stack } from "expo-router";
import { CameraIcon } from "phosphor-react-native/src/icons/Camera";
import { CaretLeftIcon } from "phosphor-react-native/src/icons/CaretLeft";
import { LockKeyIcon } from "phosphor-react-native/src/icons/LockKey";
import { PencilSimpleIcon } from "phosphor-react-native/src/icons/PencilSimple";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { Dialog } from "@/components/layout/dialog";
import { ListPickerSheet } from "@/components/listing-form/picker-sheet";
import { SelectField } from "@/components/listing-form/select-field";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { TextField } from "@/components/ui/text-field";
import { colors } from "@/constants/colors";
import { shrinkStyle } from "@/constants/press";
import { useApi } from "@/hooks/use-api";
import { useAuth } from "@/hooks/use-auth";
import { parseApiError } from "@/lib/api";
import {
  getUniversities,
  updateAvatar,
  updateProfile,
  type ProfileField,
  type ProfileForm,
  type User,
} from "@/lib/auth";
import { initials, shortProvinceName } from "@/lib/format";
import { getProvinces } from "@/lib/locations";
import { validateProfile } from "@/lib/validation";

type Sheet = "university" | "province" | "ward" | null;

// Màn Sửa hồ sơ (18). Mở từ tab Tài khoản và từ hộp 13 (hồ sơ thiếu) của form Đăng tin.
export default function EditProfileScreen() {
  const { user } = useAuth();
  if (!user) return null;
  // key: form lấy giá trị ban đầu từ user một lần lúc mở màn
  return <ProfileEditor key={user.id} user={user} />;
}

// Giá trị ban đầu của form, lấy từ hồ sơ hiện tại
function toForm(user: User): ProfileForm {
  return {
    fullName: user.fullName,
    phone: user.phone ?? "",
    universityId: user.university?.id,
    provinceCode: user.provinceCode ?? undefined,
    provinceName: user.provinceName ?? undefined,
    wardCode: user.wardCode ?? undefined,
    wardName: user.wardName ?? undefined,
    addressDetail: user.addressDetail ?? "",
  };
}

function ProfileEditor({ user }: { user: User }) {
  const { refreshUser } = useAuth();
  const insets = useSafeAreaInsets();
  const universities = useApi(getUniversities);
  const provinces = useApi(getProvinces);

  const [initial] = useState(() => toForm(user)); // để biết form đã bị sửa chưa
  const [form, setForm] = useState(initial);
  const [universityName, setUniversityName] = useState(user.university?.name);
  const [errors, setErrors] = useState<Partial<Record<ProfileField, string>>>({});
  const [formMessage, setFormMessage] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string>(); // ảnh vừa chọn, hiện trong lúc tải lên
  const [avatarUploading, setAvatarUploading] = useState(false);

  // Form đã khác lúc mở màn chưa (so từng ô)
  const dirty = (Object.keys(form) as (keyof ProfileForm)[]).some((key) => form[key] !== initial[key]);

  const change = <K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    // Gõ lại thì xóa lỗi của ô đó
    if (key in errors) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const wardOptions = provinces.data?.find((p) => p.code === form.provinceCode)?.wards ?? [];

  // Còn thay đổi chưa lưu thì hỏi trước khi rời màn
  const close = () => (dirty ? setDiscardOpen(true) : router.back());

  // Ảnh đại diện: chọn xong là tải lên ngay (giống web), không chờ bấm Lưu
  const pickAvatar = (source: "camera" | "library") => async () => {
    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: ["images"],
      allowsEditing: true, // khung cắt của iOS
      aspect: [1, 1], // cắt vuông cho avatar tròn
      quality: 0.7,
    };
    let result: ImagePicker.ImagePickerResult;
    if (source === "camera") {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Chưa có quyền dùng camera", "Mở Cài đặt của iPhone để cho Expo Go dùng camera nha.");
        return;
      }
      result = await ImagePicker.launchCameraAsync(options);
    } else {
      result = await ImagePicker.launchImageLibraryAsync(options);
    }
    if (result.canceled) return;

    const asset = result.assets[0];
    setAvatarPreview(asset.uri);
    setAvatarUploading(true);
    try {
      await updateAvatar(asset);
      await refreshUser(); // cả app thấy ảnh mới
    } catch (err) {
      setAvatarPreview(undefined);
      Alert.alert("Chưa đổi được ảnh", parseApiError(err).message);
    } finally {
      setAvatarUploading(false);
    }
  };

  const askAvatarSource = () =>
    Alert.alert("Đổi ảnh đại diện", undefined, [
      { text: "Chụp ảnh", onPress: pickAvatar("camera") },
      { text: "Chọn từ thư viện", onPress: pickAvatar("library") },
      { text: "Hủy", style: "cancel" },
    ]);

  const save = async () => {
    setFormMessage(undefined);
    const found = validateProfile(form);
    if (found) {
      setErrors(found);
      return;
    }
    setSaving(true);
    try {
      await updateProfile(form);
      await refreshUser(); // tab Tài khoản, form Đăng tin… thấy hồ sơ mới
      router.back();
    } catch (err) {
      const parsed = parseApiError<ProfileField>(err);
      if (parsed.errors) setErrors(parsed.errors);
      else setFormMessage(parsed.message);
    } finally {
      setSaving(false);
    }
  };

  const avatar = avatarPreview ?? user.avatar;

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-page">
      {/* Còn thay đổi chưa lưu thì tắt vuốt lùi, để nút ← hỏi lại trước khi bỏ */}
      <Stack.Screen options={{ gestureEnabled: !dirty }} />

      <View className="flex-row items-center gap-3 px-4 pb-2 pt-2">
        <IconButton icon={CaretLeftIcon} label="Quay lại" onPress={close} />
        <AppText variant="heading-m">Sửa hồ sơ</AppText>
      </View>

      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-[18px] px-4 pb-8 pt-2"
      >
        {/* Ảnh đại diện + nút máy ảnh */}
        <Pressable
          onPress={askAvatarSource}
          disabled={avatarUploading}
          accessibilityRole="button"
          accessibilityLabel="Đổi ảnh đại diện"
          className="items-center"
        >
          {({ pressed }) => (
            <View className="items-center gap-2" style={shrinkStyle(pressed)}>
              <View className="h-24 w-24">
                <View className="h-24 w-24 items-center justify-center overflow-hidden rounded-full border-bold border-strong bg-sunken">
                  {avatar ? (
                    <Image source={avatar} contentFit="cover" style={{ width: "100%", height: "100%" }} />
                  ) : (
                    <AppText variant="heading-l">{initials(user.fullName)}</AppText>
                  )}
                  {avatarUploading && (
                    <View className="absolute inset-0 items-center justify-center" style={{ backgroundColor: `${colors.textPrimary}66` }}>
                      <ActivityIndicator color={colors.textOnPrimary} />
                    </View>
                  )}
                </View>
                <View className="absolute bottom-0 right-0 h-[34px] w-[34px] items-center justify-center rounded-full border-bold border-strong bg-primary">
                  <CameraIcon size={18} weight="bold" color={colors.textOnPrimary} />
                </View>
              </View>
              <AppText variant="label-m" className="text-accent">
                {avatarUploading ? "Đang tải ảnh lên…" : "Đổi ảnh đại diện"}
              </AppText>
            </View>
          )}
        </Pressable>

        <View className="gap-3">
          <AppText variant="title-s">Thông tin cơ bản</AppText>
          <TextField
            label="Họ và tên"
            value={form.fullName}
            onChangeText={(v) => change("fullName", v)}
            error={errors.fullName}
            autoCapitalize="words"
            textContentType="name"
          />
          {/* Email chỉ để xem: khóa, không đổi được */}
          <View className="gap-1">
            <AppText variant="label-s">Email</AppText>
            <View className="h-[50px] flex-row items-center gap-2 rounded-md border-thin border-default bg-sunken px-4">
              <AppText numberOfLines={1} className="flex-1">
                {user.email}
              </AppText>
              <LockKeyIcon size={20} weight="bold" color={colors.textPrimary} />
            </View>
            <AppText variant="body-s" className="text-secondary">
              Email dùng để đăng nhập, không đổi được.
            </AppText>
          </View>
          <TextField
            label="Số điện thoại"
            value={form.phone}
            onChangeText={(v) => change("phone", v)}
            error={errors.phone}
            helper="Cần có để đăng tin. Người mua sẽ thấy số này ở tin đăng của bạn."
            placeholder="09xx xxx xxx"
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            maxLength={10}
          />
          <SelectField
            label="Trường đang học"
            value={universityName}
            placeholder="Chọn trường"
            helper="Giúp bạn cùng trường tìm thấy trang của bạn."
            onPress={() => setSheet("university")}
          />
        </View>

        <View className="gap-3">
          <AppText variant="title-s">Khu vực</AppText>
          <SelectField
            label="Tỉnh/Thành phố"
            value={form.provinceName ? shortProvinceName(form.provinceName) : undefined}
            placeholder="Chọn tỉnh/thành phố"
            error={errors.provinceCode}
            onPress={() => setSheet("province")}
          />
          <SelectField
            label="Phường/Xã"
            value={form.wardName}
            placeholder="Chọn phường/xã"
            error={errors.wardCode}
            onPress={() => {
              if (!form.provinceCode) {
                setErrors((e) => ({ ...e, provinceCode: "Chọn tỉnh/thành phố trước" }));
                return;
              }
              setSheet("ward");
            }}
          />
          <TextField
            label="Địa chỉ chi tiết (không bắt buộc)"
            value={form.addressDetail}
            onChangeText={(v) => change("addressDetail", v)}
            helper="Không hiện công khai."
            placeholder="VD: KTX khu A, tòa B3"
          />
        </View>
      </ScrollView>

      {/* Thanh dưới cố định: nút Lưu thay đổi, chừa thanh vuốt của iPhone */}
      <View
        className="gap-2 border-t-bold border-strong bg-surface px-4 pt-3"
        style={{ paddingBottom: Math.max(insets.bottom, 12) }}
      >
        {formMessage && (
          <AppText variant="body-s" className="text-center text-danger">
            {formMessage}
          </AppText>
        )}
        <Button label="Lưu thay đổi" loading={saving} onPress={save} />
      </View>

      <ListPickerSheet
        visible={sheet === "university"}
        title="Chọn trường"
        searchLabel="Tìm trường"
        searchPlaceholder="VD: Công nghệ Thông tin"
        options={(universities.data ?? []).map((u) => ({ value: u.id, label: u.name }))}
        selected={form.universityId}
        onSelect={(id) => {
          change("universityId", id);
          setUniversityName(universities.data?.find((u) => u.id === id)?.name);
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />

      <ListPickerSheet
        visible={sheet === "province"}
        title="Chọn tỉnh/thành phố"
        searchLabel="Tìm tỉnh/thành phố"
        searchPlaceholder="VD: Hồ Chí Minh"
        options={(provinces.data ?? []).map((p) => ({ value: p.code, label: p.name }))}
        selected={form.provinceCode}
        onSelect={(code) => {
          const picked = provinces.data?.find((p) => p.code === code);
          if (picked && picked.code !== form.provinceCode) {
            // Đổi tỉnh thì chọn lại phường
            setForm((f) => ({ ...f, provinceCode: picked.code, provinceName: picked.name, wardCode: undefined, wardName: undefined }));
            setErrors((e) => ({ ...e, provinceCode: undefined }));
          }
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />

      <ListPickerSheet
        visible={sheet === "ward"}
        title="Chọn phường/xã"
        searchLabel={form.provinceName ? `Trong ${shortProvinceName(form.provinceName)}` : "Phường/xã"}
        searchPlaceholder="Tìm phường/xã…"
        options={wardOptions.map((w) => ({ value: w.code, label: w.name }))}
        selected={form.wardCode}
        onSelect={(code) => {
          const picked = wardOptions.find((w) => w.code === code);
          if (picked) {
            setForm((f) => ({ ...f, wardCode: picked.code, wardName: picked.name }));
            setErrors((e) => ({ ...e, wardCode: undefined }));
          }
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />

      {/* Rời màn khi còn thay đổi chưa lưu */}
      <Dialog
        visible={discardOpen}
        icon={PencilSimpleIcon}
        rotate="-5deg"
        title="Bỏ thay đổi?"
        message="Những gì bạn vừa sửa chưa được lưu sẽ mất."
        onClose={() => setDiscardOpen(false)}
      >
        <View className="gap-1">
          <Button label="Sửa tiếp" onPress={() => setDiscardOpen(false)} />
          <Button
            label="Bỏ thay đổi"
            variant="danger-ghost"
            onPress={() => {
              setDiscardOpen(false);
              router.back();
            }}
          />
        </View>
      </Dialog>
    </SafeAreaView>
  );
}
