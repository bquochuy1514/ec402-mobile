import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { CameraIcon } from "phosphor-react-native/src/icons/Camera";
import { XIcon } from "phosphor-react-native/src/icons/X";
import { Alert, Pressable, View } from "react-native";

import { AppText } from "@/components/ui/app-text";
import { colors } from "@/constants/colors";
import { shrinkStyle } from "@/constants/press";
import type { LocalImage } from "@/lib/products";

type PhotoPickerProps = {
  images: LocalImage[];
  max: number; // số ảnh tối đa theo gói thành viên
  error?: string;
  onChange: (images: LocalImage[]) => void;
};

// Mục "Ảnh món đồ" của form Đăng tin: các ô ảnh 104×104, ảnh đầu là ảnh bìa, ô "Thêm ảnh" viền đứt.
// ✕ trên ảnh: xóa ảnh. Bấm vào ảnh (không phải ảnh bìa): hỏi có đặt làm ảnh bìa không.
export function PhotoPicker({ images, max, error, onChange }: PhotoPickerProps) {
  const remaining = max - images.length;

  // Ảnh trả về từ thư viện ảnh hoặc camera: chỉ lấy đủ số chỗ còn trống
  const addFrom = async (source: "camera" | "library") => {
    const options: ImagePicker.ImagePickerOptions = {
      mediaTypes: ["images"],
      quality: 0.7, // nén bớt cho nhẹ khi tải lên; iOS trả về JPEG thay cho HEIC
    };
    let result: ImagePicker.ImagePickerResult;
    if (source === "camera") {
      // Camera luôn phải xin quyền; thư viện ảnh thì iOS tự mở khung chọn riêng, không cần xin
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Chưa có quyền dùng camera", "Mở Cài đặt của iPhone để cho Expo Go dùng camera nha.");
        return;
      }
      result = await ImagePicker.launchCameraAsync(options);
    } else {
      result = await ImagePicker.launchImageLibraryAsync({
        ...options,
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        orderedSelection: true, // iOS: đánh số theo thứ tự chọn, trả về đúng thứ tự đó
      });
    }
    if (result.canceled) return;
    const picked = result.assets.map(({ uri, mimeType, fileName }) => ({ uri, mimeType, fileName }));
    onChange([...images, ...picked].slice(0, max));
  };

  // Alert.alert có nhiều nút: hộp chọn có sẵn của hệ điều hành, giống window.confirm nhưng nhiều lựa chọn
  const askSource = () =>
    Alert.alert("Thêm ảnh món đồ", undefined, [
      { text: "Chụp ảnh", onPress: () => addFrom("camera") },
      { text: "Chọn từ thư viện", onPress: () => addFrom("library") },
      { text: "Hủy", style: "cancel" },
    ]);

  const makeCover = (index: number) =>
    Alert.alert("Đặt làm ảnh bìa?", "Ảnh bìa hiện đầu tiên trên thẻ tin.", [
      { text: "Hủy", style: "cancel" },
      { text: "Đặt làm ảnh bìa", onPress: () => onChange([images[index], ...images.filter((_, i) => i !== index)]) },
    ]);

  return (
    <View className="gap-2.5">
      <View className="flex-row items-baseline gap-2">
        <AppText variant="title-s">Ảnh món đồ</AppText>
        <AppText variant="body-s" className="text-muted">
          {images.length}/{max}
        </AppText>
      </View>

      <View className="flex-row flex-wrap gap-2.5">
        {images.map((image, index) => (
          <Pressable
            key={image.uri}
            onPress={index === 0 ? undefined : () => makeCover(index)}
            accessibilityLabel={index === 0 ? "Ảnh bìa" : `Ảnh ${index + 1}, bấm để đặt làm ảnh bìa`}
          >
            {({ pressed }) => (
              <View
                className="h-[104px] w-[104px] overflow-hidden rounded-[12px] border-bold border-strong bg-sunken"
                style={shrinkStyle(pressed)}
              >
                <Image source={image.uri} contentFit="cover" style={{ width: "100%", height: "100%" }} />
                {index === 0 && (
                  <View className="absolute bottom-1.5 left-1.5 rounded-[6px] bg-inverse px-2 py-[3px]">
                    <AppText variant="label-s" className="text-on-success">
                      Ảnh bìa
                    </AppText>
                  </View>
                )}
                {/* Nút ✕ 26px, nới vùng chạm bằng hitSlop */}
                <Pressable
                  onPress={() => onChange(images.filter((_, i) => i !== index))}
                  hitSlop={9}
                  accessibilityRole="button"
                  accessibilityLabel={`Xóa ảnh ${index + 1}`}
                  className="absolute right-1.5 top-1.5"
                >
                  {({ pressed: xPressed }) => (
                    <View
                      className="h-[26px] w-[26px] items-center justify-center rounded-full border-thin border-strong bg-surface"
                      style={shrinkStyle(xPressed)}
                    >
                      <XIcon size={14} weight="bold" color={colors.textPrimary} />
                    </View>
                  )}
                </Pressable>
              </View>
            )}
          </Pressable>
        ))}

        {remaining > 0 && (
          <Pressable onPress={askSource} accessibilityRole="button" accessibilityLabel="Thêm ảnh">
            {({ pressed }) => (
              <View
                className={`h-[104px] w-[104px] items-center justify-center gap-1 rounded-[12px] border-bold border-dashed ${
                  error ? "border-danger" : "border-default"
                } ${pressed ? "bg-sunken" : ""}`}
                style={shrinkStyle(pressed)}
              >
                <CameraIcon size={28} weight="bold" color={colors.textSecondary} />
                <AppText variant="label-s" className="text-secondary">
                  Thêm ảnh
                </AppText>
              </View>
            )}
          </Pressable>
        )}
      </View>

      {error ? (
        <AppText variant="body-s" className="text-danger">
          {error}
        </AppText>
      ) : (
        <AppText variant="body-s" className="text-muted">
          Ảnh đầu tiên làm ảnh bìa. Bấm vào ảnh để đổi ảnh bìa, bấm ✕ để xóa.
        </AppText>
      )}
    </View>
  );
}
