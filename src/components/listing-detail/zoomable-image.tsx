import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { View } from "react-native";
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;

type ZoomableImageProps = {
  uri: string;
  width: number;
  height: number;
  active: boolean; // đang là ảnh được xem; chuyển sang ảnh khác thì ảnh này tự thu về cỡ thường
  onZoomChange: (zoomed: boolean) => void; // báo màn cha để khóa vuốt chuyển ảnh khi đang phóng to
};

// Một ảnh phóng to được (màn 06): chụm hai ngón, chạm hai lần, đang phóng to thì một ngón kéo để xem các góc.
//
// Khác React trên web: cử chỉ không chạy qua state + render lại mỗi lần ngón tay nhúc nhích (quá chậm, giật).
// Độ phóng (scale) và độ dời (tx, ty) là "shared value" của Reanimated, nằm ở luồng giao diện (UI thread);
// các hàm có chữ 'worklet' cũng chạy ở đó, nên ảnh đi theo ngón tay 60–120 khung hình/giây.
// Chỉ khi cần báo cho React (đã phóng to hay chưa) mới gọi về luồng JS bằng scheduleOnRN.
export function ZoomableImage({ uri, width, height, active, onZoomChange }: ZoomableImageProps) {
  const scale = useSharedValue(1);
  const tx = useSharedValue(0);
  const ty = useSharedValue(0);
  // Giá trị lúc bắt đầu chụm, để tính theo tỉ lệ so với lúc đó
  const startScale = useSharedValue(1);
  const startX = useSharedValue(0);
  const startY = useSharedValue(0);

  const [zoomed, setZoomed] = useState(false);
  const reportZoom = (value: boolean) => {
    setZoomed(value);
    onZoomChange(value);
  };

  // Rời ảnh này (vuốt hay bấm ảnh khác): thu về cỡ thường. Chỉ gán shared value, không setState.
  // .get()/.set() thay cho .value: cách Reanimated khuyên dùng để hợp với React Compiler
  useEffect(() => {
    if (!active) {
      scale.set(1);
      tx.set(0);
      ty.set(0);
    }
  }, [active, scale, tx, ty]);

  // Giữ ảnh không bị kéo lộ khoảng trống: ở độ phóng s, ảnh chỉ được dời tối đa (cạnh × (s − 1)) / 2 mỗi phía
  const clamp = (value: number, s: number, size: number) => {
    "worklet";
    const max = (size * (s - 1)) / 2;
    return Math.min(max, Math.max(-max, value));
  };

  // Thả tay: nhỏ hơn cỡ thường thì bật về 1, lố mép thì trượt về sát mép
  const settle = () => {
    "worklet";
    const s = Math.min(MAX_SCALE, Math.max(1, scale.get()));
    scale.set(withTiming(s));
    tx.set(withTiming(clamp(tx.get(), s, width)));
    ty.set(withTiming(clamp(ty.get(), s, height)));
    scheduleOnRN(reportZoom, s > 1.01);
  };

  const pinch = usePinchGesture({
    onActivate: () => {
      "worklet";
      startScale.set(scale.get());
      startX.set(tx.get());
      startY.set(ty.get());
    },
    onUpdate: (e) => {
      "worklet";
      // Cho thu nhỏ quá 1 một chút khi đang chụm (thả tay sẽ bật về), không cho quá MAX_SCALE
      const s = Math.min(MAX_SCALE, Math.max(0.8, startScale.get() * e.scale));
      // Giữ điểm giữa hai ngón đứng yên: tọa độ tính từ tâm ảnh
      const fx = e.focalX - width / 2;
      const fy = e.focalY - height / 2;
      tx.set(fx - (fx - startX.get()) * (s / startScale.get()));
      ty.set(fy - (fy - startY.get()) * (s / startScale.get()));
      scale.set(s);
    },
    onDeactivate: () => {
      "worklet";
      settle();
    },
  });

  // Kéo một ngón: chỉ bật khi đang phóng to; cỡ thường thì để danh sách ảnh nhận cú vuốt chuyển ảnh
  const pan = usePanGesture({
    enabled: zoomed,
    maxPointers: 1,
    onUpdate: (e) => {
      "worklet";
      tx.set(clamp(tx.get() + e.changeX, scale.get(), width));
      ty.set(clamp(ty.get() + e.changeY, scale.get(), height));
    },
  });

  // Chạm hai lần: đang phóng to thì thu về, không thì phóng 2,5 lần ngay chỗ chạm
  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onActivate: (e) => {
      "worklet";
      if (scale.get() > 1.01) {
        scale.set(withTiming(1));
        tx.set(withTiming(0));
        ty.set(withTiming(0));
        scheduleOnRN(reportZoom, false);
      } else {
        const fx = e.x - width / 2;
        const fy = e.y - height / 2;
        scale.set(withTiming(DOUBLE_TAP_SCALE));
        tx.set(withTiming(clamp(-fx * (DOUBLE_TAP_SCALE - 1), DOUBLE_TAP_SCALE, width)));
        ty.set(withTiming(clamp(-fy * (DOUBLE_TAP_SCALE - 1), DOUBLE_TAP_SCALE, height)));
        scheduleOnRN(reportZoom, true);
      }
    },
  });

  const gesture = useSimultaneousGestures(pinch, pan, doubleTap);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tx.get() }, { translateY: ty.get() }, { scale: scale.get() }],
  }));

  return (
    // Bắt cử chỉ ở khung đứng yên bên ngoài, chỉ ảnh bên trong di chuyển → tọa độ ngón tay luôn tính theo khung
    <GestureDetector gesture={gesture}>
      <View style={{ width, height, overflow: "hidden" }}>
        <Animated.View style={[{ width, height }, animatedStyle]}>
          {/* contain: hiện trọn ảnh, không cắt mất phần nào */}
          <Image source={uri} contentFit="contain" style={{ width, height }} />
        </Animated.View>
      </View>
    </GestureDetector>
  );
}
