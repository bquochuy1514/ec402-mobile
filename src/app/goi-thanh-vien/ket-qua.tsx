import { router, useLocalSearchParams } from "expo-router";
import type { Icon } from "phosphor-react-native";
import { ClockIcon } from "phosphor-react-native/src/icons/Clock";
import { CrownSimpleIcon } from "phosphor-react-native/src/icons/CrownSimple";
import { XIcon } from "phosphor-react-native/src/icons/X";
import { useEffect, useState, type ReactNode } from "react";
import { View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { colors } from "@/constants/colors";
import { useApi } from "@/hooks/use-api";
import { formatDate, formatPrice } from "@/lib/format";
import { FREE_PLAN_KEY, getMyMembership, getPlans, type MembershipFrom, type MyMembership } from "@/lib/membership";

type Params = {
  outcome: "paid" | "cancelled"; // PayOS báo đã trả hay đã hủy (đóng trình duyệt cũng tính là hủy)
  planKey: string; // gói vừa mua
  orderCode: string; // mã đơn PayOS, in trên biên nhận
  before: string; // hạn gói trước khi mua ("" nếu đang Miễn phí), để biết webhook đã đổi gói chưa
  from: MembershipFrom;
};

const POLL_EVERY_MS = 2000;
const POLL_TRIES = 15; // tối đa khoảng 30 giây

// Kết quả của một lượt kiểm tra; round = lượt nào sinh ra nó (bấm "Kiểm tra lại" là lượt mới)
type Check = { round: number; membership?: MyMembership; timedOut?: boolean };

// Màn kết quả thanh toán: 25a thành công, 25b đang xác nhận, 25c chưa thanh toán.
// PayOS báo "đã trả" cho app ngay, nhưng gói chỉ đổi khi webhook của PayOS gọi tới backend
// (server với server, có thể chậm vài giây). Vì vậy app hỏi lại GET /membership/me mỗi 2 giây.
export default function PaymentResultScreen() {
  const { outcome, planKey, orderCode, before, from } = useLocalSearchParams<Params>();
  const insets = useSafeAreaInsets();
  const plans = useApi(getPlans);
  const [round, setRound] = useState(1);
  const [check, setCheck] = useState<Check>();
  const current = check?.round === round ? check : undefined;

  useEffect(() => {
    if (outcome !== "paid") return;
    let cancelled = false;
    let tries = 0;
    let timer: ReturnType<typeof setTimeout>;

    const poll = async () => {
      tries += 1;
      try {
        const membership = await getMyMembership();
        if (cancelled) return;
        // Webhook xong khi gói đã là gói vừa mua và hạn dùng đổi khác lúc trước (tính cả gia hạn)
        if (membership.plan.key === planKey && membership.expiresAt && membership.expiresAt !== before) {
          setCheck({ round, membership });
          return;
        }
      } catch {
        // Lỗi mạng một lần thì hỏi lại lần sau
      }
      if (cancelled) return;
      if (tries >= POLL_TRIES) setCheck({ round, timedOut: true });
      else timer = setTimeout(poll, POLL_EVERY_MS);
    };
    poll();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [outcome, planKey, before, round]);

  // Điều hướng của các nút (stack lúc này: … → [Đăng tin] → Gói thành viên → Kết quả)
  const goAccount = () => router.dismissTo("/tai-khoan");
  const postNow = () => {
    router.dismiss(2); // bỏ màn Kết quả và Gói thành viên
    if (from !== "dang-tin") router.push("/dang-tin"); // mở từ Đăng tin thì về lại form đang viết
  };

  const footer = (children: ReactNode) => (
    <View className="gap-2 px-4 pt-3" style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
      {children}
    </View>
  );

  // 25c: chưa thanh toán
  if (outcome !== "paid") {
    return (
      <Screen
        sticker={{ icon: XIcon, rotate: "-3deg", bg: "bg-sunken" }}
        title="Chưa thanh toán"
        message="Bạn đã thoát khỏi trang PayOS nên giao dịch chưa hoàn tất. Gói hiện tại của bạn vẫn giữ nguyên."
        footer={footer(
          <>
            <Button label="Thử lại" onPress={() => router.back()} />
            <Button label="Để sau" variant="ghost" onPress={() => router.dismiss(2)} />
          </>,
        )}
      />
    );
  }

  const membership = current?.membership;

  // 25b: đang chờ webhook
  if (!membership) {
    return (
      <Screen
        sticker={{ icon: ClockIcon, rotate: "3deg", bg: "bg-surface" }}
        title="Đang xác nhận…"
        message={
          current?.timedOut
            ? "PayOS báo chậm hơn thường lệ. Gói sẽ tự đổi khi xác nhận xong, bạn không cần thanh toán lại."
            : "Fleazo đang chờ PayOS báo kết quả. Gói sẽ tự đổi khi xác nhận xong, bạn không cần thanh toán lại."
        }
        extra={!current?.timedOut && <Dots />}
        footer={footer(
          <>
            {current?.timedOut ? (
              <Button label="Kiểm tra lại" onPress={() => setRound((r) => r + 1)} />
            ) : (
              <Button label="Đang xác nhận…" loading />
            )}
            <Button label="Về Tài khoản" variant="ghost" onPress={goAccount} />
          </>,
        )}
      />
    );
  }

  // 25a: thành công
  const plan = membership.plan;
  const free = plans.data?.find((p) => p.key === FREE_PLAN_KEY);
  const ratio = free ? plan.maxActiveListings / free.maxActiveListings : 0;
  const cheer = !free
    ? undefined
    : Number.isInteger(ratio) && ratio >= 2
      ? `Rộng gấp ${ratio} lần gói Miễn phí đó!`
      : `Đăng thêm được ${plan.maxActiveListings - free.maxActiveListings} tin so với gói Miễn phí đó!`;

  return (
    <Screen
      sticker={{ icon: CrownSimpleIcon, rotate: "-4deg", bg: "bg-warning" }}
      title={`Lên ${plan.name} rồi!`}
      message={`Giờ bạn đăng được ${plan.maxActiveListings} tin cùng lúc, mỗi tin tối đa ${plan.maxImagesPerListing} ảnh.`}
      extra={
        <>
          <View className="w-full gap-2.5 rounded-lg border-bold border-strong bg-surface px-4 py-3.5">
            <AppText variant="label-s" className="text-muted">
              BIÊN NHẬN
            </AppText>
            <ReceiptRow label="Gói" value={`${plan.name} · ${plan.durationDays} ngày`} />
            <ReceiptRow label="Số tiền" value={formatPrice(plan.price)} />
            <ReceiptRow label="Dùng đến" value={formatDate(membership.expiresAt!)} />
            <ReceiptRow label="Mã đơn" value={orderCode} />
          </View>
          {cheer && (
            <AppText variant="hand-m" className="text-accent">
              {cheer}
            </AppText>
          )}
        </>
      }
      footer={footer(
        <>
          <Button label="Đăng tin ngay" onPress={postNow} />
          <Button label="Về Tài khoản" variant="ghost" onPress={goAccount} />
        </>,
      )}
    />
  );
}

// Khung chung của 3 trạng thái: sticker dán nghiêng, tiêu đề, lời nhắn, phần thêm, nút dưới đáy
function Screen(props: {
  sticker: { icon: Icon; rotate: string; bg: string };
  title: string;
  message: string;
  extra?: ReactNode;
  footer: ReactNode;
}) {
  const { icon: StickerIcon, rotate, bg } = props.sticker;
  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-page">
      <View className="flex-1 justify-center gap-3.5 px-8">
        <View
          className={`mb-2.5 h-[104px] w-[104px] items-center justify-center rounded-[24px] border-bold border-strong ${bg}`}
          style={{ transform: [{ rotate }] }}
        >
          <StickerIcon size={52} weight="bold" color={colors.textPrimary} />
        </View>
        <AppText variant="heading-l">{props.title}</AppText>
        <AppText className="text-secondary">{props.message}</AppText>
        {props.extra}
      </View>
      {props.footer}
    </SafeAreaView>
  );
}

function ReceiptRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between gap-2">
      <AppText variant="body-s" className="text-secondary">
        {label}
      </AppText>
      <AppText variant="title-s" className="text-[14px]">
        {value}
      </AppText>
    </View>
  );
}

// 3 chấm, chấm cam chạy vòng để cho thấy app vẫn đang chờ
function Dots() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 500);
    return () => clearInterval(id);
  }, []);
  return (
    <View className="flex-row gap-2 pt-1.5">
      {[0, 1, 2].map((i) => (
        <View key={i} className={`h-2.5 w-2.5 rounded-full ${tick % 3 === i ? "bg-primary" : "bg-inverse opacity-40"}`} />
      ))}
    </View>
  );
}
