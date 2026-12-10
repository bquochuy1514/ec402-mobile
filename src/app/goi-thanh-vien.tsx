import * as Linking from "expo-linking";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { CaretLeftIcon } from "phosphor-react-native/src/icons/CaretLeft";
import { CheckCircleIcon } from "phosphor-react-native/src/icons/CheckCircle";
import { CircleIcon } from "phosphor-react-native/src/icons/Circle";
import { TagIcon } from "phosphor-react-native/src/icons/Tag";
import { useCallback, useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { TextButton } from "@/components/ui/text-button";
import { colors } from "@/constants/colors";
import { shrinkStyle } from "@/constants/press";
import { useApi } from "@/hooks/use-api";
import { parseApiError } from "@/lib/api";
import { formatDate, formatPrice } from "@/lib/format";
import {
  FREE_PLAN_KEY,
  getMyMembership,
  getPlans,
  purchaseMembership,
  type MembershipFrom,
  type MembershipPlan,
} from "@/lib/membership";

// Màn 24 Gói thành viên: so 3 gói, chọn gói rồi thanh toán qua PayOS.
// from: mở từ đâu (form Đăng tin hay tab Tài khoản), để màn kết quả biết quay về chỗ nào.
export default function MembershipScreen() {
  const { from = "tai-khoan" } = useLocalSearchParams<{ from?: MembershipFrom }>();
  const insets = useSafeAreaInsets();
  const plans = useApi(getPlans);
  const membership = useApi(getMyMembership);
  const [pickedKey, setPickedKey] = useState<string>();
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string>();

  // Quay lại màn này (ví dụ bấm "Thử lại" ở màn kết quả): tải lại gói đang dùng
  const firstFocus = useRef(true);
  const { reload } = membership;
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      reload({ silent: true });
    }, [reload]),
  );

  const current = membership.data;
  const paidPlans = (plans.data ?? []).filter((p) => p.key !== FREE_PLAN_KEY);
  // Mặc định chọn gói đang dùng (nếu là gói trả tiền), không thì chọn gói cao nhất (như Figma)
  const defaultKey =
    current && current.plan.key !== FREE_PLAN_KEY ? current.plan.key : paidPlans[paidPlans.length - 1]?.key;
  const selected = paidPlans.find((p) => p.key === (pickedKey ?? defaultKey));
  const renewing = !!selected && selected.key === current?.plan.key;

  const pay = async () => {
    if (!selected || !current) return;
    setError(undefined);
    setPaying(true);
    try {
      // Địa chỉ của app để PayOS chuyển về. Trong Expo Go có dạng exp://192.168.x.x:8081/--/goi-thanh-vien/ket-qua
      const returnUrl = Linking.createURL("goi-thanh-vien/ket-qua");
      const { checkoutUrl, orderCode } = await purchaseMembership(selected.key, returnUrl);

      // Mở trang PayOS trong trình duyệt "đăng nhập" của iOS. Khi trang chuyển tới returnUrl,
      // trình duyệt tự đóng và trả URL đó về (kèm ?code=00&status=PAID&cancel=false…).
      const result = await WebBrowser.openAuthSessionAsync(checkoutUrl, returnUrl);
      let outcome: "paid" | "cancelled" = "cancelled";
      if (result.type === "success") {
        const query = Linking.parse(result.url).queryParams ?? {};
        if (query.cancel !== "true" && query.code === "00") outcome = "paid";
      }
      // Người dùng tự đóng trình duyệt (result.type "cancel") cũng coi như chưa thanh toán
      router.push({
        pathname: "/goi-thanh-vien/ket-qua",
        params: {
          outcome,
          planKey: selected.key,
          orderCode: String(orderCode),
          before: current.expiresAt ?? "",
          from,
        },
      });
    } catch (err) {
      setError(parseApiError(err).message);
    } finally {
      setPaying(false);
    }
  };

  const loadError = plans.error ?? membership.error;

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-page">
      <View className="flex-row items-center gap-3 px-4 pb-2 pt-2">
        <IconButton icon={CaretLeftIcon} label="Quay lại" onPress={() => router.back()} />
        <AppText variant="heading-m">Gói thành viên</AppText>
      </View>

      {!plans.data || !current ? (
        <View className="items-start gap-2 px-4 pt-4">
          {loadError ? (
            <>
              <AppText className="text-danger">{loadError}</AppText>
              <TextButton
                label="Thử lại"
                onPress={() => {
                  plans.reload();
                  membership.reload();
                }}
              />
            </>
          ) : (
            <AppText className="text-secondary">Đang tải…</AppText>
          )}
        </View>
      ) : (
        <>
          <ScrollView contentContainerClassName="gap-3.5 px-4 pb-6 pt-2">
            <View className="gap-0.5">
              <AppText variant="hand-m" className="text-accent">
                Bạn đang dùng {current.activeListingsCount}/{current.plan.maxActiveListings} chỗ đăng tin của gói{" "}
                {current.plan.name}
              </AppText>
              {current.expiresAt && (
                <AppText variant="body-s" className="text-secondary">
                  Gói {current.plan.name} dùng đến {formatDate(current.expiresAt)}
                </AppText>
              )}
            </View>

            {plans.data.map((plan) => (
              <PlanCard
                key={plan.key}
                plan={plan}
                isCurrent={plan.key === current.plan.key}
                selected={plan.key === selected?.key}
                onPress={plan.key === FREE_PLAN_KEY ? undefined : () => setPickedKey(plan.key)}
              />
            ))}
          </ScrollView>

          <View
            className="gap-2 border-t-bold border-strong bg-surface px-4 pt-3"
            style={{ paddingBottom: Math.max(insets.bottom, 12) }}
          >
            {error && (
              <AppText variant="body-s" className="text-center text-danger">
                {error}
              </AppText>
            )}
            <AppText variant="body-s" className="text-center text-muted">
              Trả qua PayOS. Gói tính {selected?.durationDays ?? 30} ngày từ lúc trả, không cộng dồn ngày còn lại.
            </AppText>
            {selected && (
              <Button
                label={`${renewing ? "Gia hạn" : "Thanh toán"} ${formatPrice(selected.price)}`}
                loading={paying}
                onPress={pay}
              />
            )}
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

// Thẻ gói (Plan/… trong Figma). Gói Miễn phí: nền trũng, không chọn được.
// Gói trả tiền: nút tròn chọn (○ / ✓), đang chọn thì viền cam.
function PlanCard(props: { plan: MembershipPlan; isCurrent: boolean; selected: boolean; onPress?: () => void }) {
  const { plan, isCurrent, selected, onPress } = props;
  const free = plan.key === FREE_PLAN_KEY;

  const body = (pressed: boolean) => (
    <View
      className={`gap-2.5 rounded-lg px-4 py-3.5 ${
        selected ? "border-bold border-primary" : "border-bold border-strong"
      } ${free ? "bg-sunken" : pressed ? "bg-sunken" : "bg-surface"}`}
      style={onPress ? shrinkStyle(pressed) : undefined}
    >
      <View className="flex-row items-center gap-2.5">
        {!free &&
          (selected ? (
            <CheckCircleIcon size={22} weight="fill" color={colors.bgPrimary} />
          ) : (
            <CircleIcon size={22} weight="bold" color={colors.textSecondary} />
          ))}
        <AppText variant="heading-m" className="flex-1">
          {plan.name}
        </AppText>
        {isCurrent && (
          <View className="rounded-full border-thin border-strong bg-surface px-2.5 py-1">
            <AppText variant="label-s">Đang dùng</AppText>
          </View>
        )}
        <View className="items-end">
          <AppText variant="heading-m" className={free ? "" : "text-accent"}>
            {formatPrice(plan.price)}
          </AppText>
          <AppText variant="label-s" className={free ? "" : "text-muted"}>
            {free ? "mặc định" : `/ ${plan.durationDays} ngày`}
          </AppText>
        </View>
      </View>
      <View className="gap-1.5">
        <Feature text={`Đăng cùng lúc ${plan.maxActiveListings} tin`} />
        <Feature text={`Tối đa ${plan.maxImagesPerListing} ảnh mỗi tin`} />
        <Feature text={`Mỗi tin hiển thị ${plan.listingDurationDays} ngày`} />
      </View>
    </View>
  );

  if (!onPress) return body(false);
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected }}>
      {({ pressed }) => body(pressed)}
    </Pressable>
  );
}

function Feature({ text }: { text: string }) {
  return (
    <View className="flex-row items-center gap-2">
      <TagIcon size={16} weight="bold" color={colors.textSecondary} />
      <AppText variant="body-s" className="text-secondary">
        {text}
      </AppText>
    </View>
  );
}
