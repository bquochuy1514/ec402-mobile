import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { CaretRightIcon } from "phosphor-react-native/src/icons/CaretRight";
import { PencilSimpleIcon } from "phosphor-react-native/src/icons/PencilSimple";
import { TagIcon } from "phosphor-react-native/src/icons/Tag";
import { XIcon } from "phosphor-react-native/src/icons/X";
import { useCallback, useRef, useState } from "react";
import { Alert, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { CategoryBrowser } from "@/components/categories/category-browser";
import { Dialog } from "@/components/layout/dialog";
import { AiAssistCard } from "@/components/listing-form/ai-assist-card";
import { AiAssistSheet } from "@/components/listing-form/ai-assist-sheet";
import { ListPickerSheet, PickerSheetFrame } from "@/components/listing-form/picker-sheet";
import { PhotoPicker } from "@/components/listing-form/photo-picker";
import { isSellerProfileComplete, openProfileEditor, ProfileGateDialog } from "@/components/listing-form/profile-gate-dialog";
import { SelectField } from "@/components/listing-form/select-field";
import { AppText } from "@/components/ui/app-text";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { TextButton } from "@/components/ui/text-button";
import { SelectChip } from "@/components/ui/select-chip";
import { TextField } from "@/components/ui/text-field";
import { colors } from "@/constants/colors";
import { shrinkStyle } from "@/constants/press";
import { useApi } from "@/hooks/use-api";
import { parseApiError } from "@/lib/api";
import { getProfile } from "@/lib/auth";
import { categoryPath, getCategories } from "@/lib/categories";
import { formatPriceInput, shortProvinceName } from "@/lib/format";
import { getProvinces } from "@/lib/locations";
import { getMyMembership } from "@/lib/membership";
import {
  CONDITION_HINTS,
  CONDITION_LABELS,
  createProduct,
  type ListingSuggestion,
  type LocalImage,
  type ProductCondition,
  type ProductFormField,
} from "@/lib/products";
import { validateListing } from "@/lib/validation";

type Place = { code: number; name: string };
type Sheet = "category" | "province" | "ward" | null;

// Màn Đăng tin (11b), mở bằng nút + giữa thanh tab (chỉ khi đã đăng nhập). Nằm ngoài (tabs) nên che thanh tab.
// Gồm: ảnh, trợ lý AI (12a/b), thông tin món đồ, chỗ hẹn gặp, Gửi duyệt, hộp hồ sơ thiếu (13),
// hỏi trước khi bỏ tin đang viết (29c). Lưu nháp làm cùng màn Tin của tôi.
export default function PostScreen() {
  // from = "tin-cua-toi": mở từ màn Tin của tôi, đăng xong chỉ cần quay lại màn đó
  const { from } = useLocalSearchParams<{ from?: string }>();
  const insets = useSafeAreaInsets();

  // Dữ liệu cần khi mở màn. Hồ sơ lấy mới từ backend (không dùng bản trong useAuth)
  // vì người dùng có thể vừa sửa hồ sơ bên web.
  const profile = useApi(getProfile);
  const membership = useApi(getMyMembership);
  const categories = useApi(getCategories);
  const provinces = useApi(getProvinces);

  // Các ô của form: mỗi ô một useState, giống form React bên web
  const [images, setImages] = useState<LocalImage[]>([]);
  const [title, setTitle] = useState("");
  const [categoryId, setCategoryId] = useState<number>();
  const [condition, setCondition] = useState<ProductCondition>();
  const [price, setPrice] = useState(""); // dạng hiển thị "45.000"
  const [description, setDescription] = useState("");
  // undefined = chưa tự chọn → dùng tỉnh trong hồ sơ người bán
  const [pickedProvince, setPickedProvince] = useState<Place>();
  const [ward, setWard] = useState<Place>();
  const [addressDetail, setAddressDetail] = useState("");

  const [sheet, setSheet] = useState<Sheet>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [gateDismissed, setGateDismissed] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<ProductFormField, string>>>({});
  const [formMessage, setFormMessage] = useState<string>();
  const [submitting, setSubmitting] = useState(false);
  const [limitReached, setLimitReached] = useState(false); // hết chỗ đăng tin của gói → hiện nút Nâng cấp gói

  // Quay lại form (ví dụ vừa mua gói xong): tải lại gói để dòng gói và số ảnh tối đa cập nhật
  const firstFocus = useRef(true);
  const { reload: reloadMembership } = membership;
  const { reload: reloadProfile } = profile;
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      reloadMembership({ silent: true });
      reloadProfile({ silent: true }); // vừa sửa hồ sơ xong thì hộp 13 biết hồ sơ đã đủ
    }, [reloadMembership, reloadProfile]),
  );
  const openMembership = () => router.push({ pathname: "/goi-thanh-vien", params: { from: "dang-tin" } });

  const user = profile.data;
  const profileComplete = user ? isSellerProfileComplete(user) : true;
  const province: Place | undefined =
    pickedProvince ??
    (user?.provinceCode && user.provinceName ? { code: user.provinceCode, name: user.provinceName } : undefined);
  const wardOptions = provinces.data?.find((p) => p.code === province?.code)?.wards ?? [];
  const plan = membership.data?.plan;
  const activeCount = membership.data?.activeListingsCount ?? 0;
  const maxImages = plan?.maxImagesPerListing ?? 3;

  // Gõ lại vào ô nào thì xóa lỗi của ô đó
  const clearError = (field: ProductFormField) => setErrors((e) => ({ ...e, [field]: undefined }));

  // Form đã có gì chưa: có thì bấm ✕ phải hỏi trước, trống thì đóng luôn
  const hasContent =
    images.length > 0 ||
    !!title.trim() ||
    !!categoryId ||
    !!condition ||
    !!price ||
    !!description.trim() ||
    !!pickedProvince ||
    !!ward ||
    !!addressDetail.trim();
  const close = () => (hasContent ? setDiscardOpen(true) : router.back());

  // Trợ lý AI cần ảnh để xem: chưa có ảnh thì báo ngay dưới mục ảnh, không gọi AI
  const openAi = () => {
    if (images.length === 0) {
      setErrors((e) => ({ ...e, images: "Thêm ít nhất 1 ảnh để AI xem nha" }));
      return;
    }
    setAiOpen(true);
  };

  // "Dùng gợi ý": điền đè cả 3 ô (người dùng đã xem trước ở khung 12b).
  // Danh mục chỉ nhận nếu là danh mục con, vì backend không cho đăng vào danh mục gốc.
  const applySuggestion = (suggestion: ListingSuggestion) => {
    setTitle(suggestion.title);
    setDescription(suggestion.description);
    if (categories.data && categoryPath(categories.data, suggestion.categoryId)?.child) {
      setCategoryId(suggestion.categoryId);
      clearError("categoryId");
    }
    clearError("title");
    clearError("description");
    setAiOpen(false);
  };

  // Mở trang hồ sơ trên web Fleazo (app chưa có màn Sửa hồ sơ). Trình duyệt đóng lại thì tải lại hồ sơ.
  // "Hoàn thiện hồ sơ": mở màn Sửa hồ sơ; quay lại form thì hồ sơ tự tải lại (useFocusEffect ở trên)
  const completeProfile = async () => {
    if (!user) return;
    setGateDismissed(true);
    await openProfileEditor(user);
  };

  const submit = async () => {
    setFormMessage(undefined);
    setLimitReached(false);
    const found = validateListing({
      imageCount: images.length,
      title,
      categoryId,
      condition,
      price: price.replace(/\D/g, ""),
      description,
      provinceCode: province?.code,
      wardCode: ward?.code,
    });
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setFormMessage("Còn vài ô chưa điền, kéo lên xem các ô báo đỏ nha.");
      return;
    }
    if (!profileComplete) {
      setGateDismissed(false);
      return;
    }

    setSubmitting(true);
    try {
      await createProduct(
        {
          title: title.trim(),
          description: description.trim(),
          price: Number(price.replace(/\D/g, "")),
          condition: condition!,
          categoryId: categoryId!,
          provinceCode: province!.code,
          provinceName: province!.name,
          wardCode: ward!.code,
          wardName: ward!.name,
          addressDetail: addressDetail.trim() || undefined,
        },
        images,
      );
      if (from === "tin-cua-toi") {
        Alert.alert("Đã gửi duyệt", "Tin sẽ hiển thị công khai sau khi được duyệt.", [
          { text: "OK", onPress: () => router.back() },
        ]);
      } else {
        // Hỏi có muốn xem tin vừa đăng ở Tin của tôi không: đóng form rồi mở màn đó
        Alert.alert("Đã gửi duyệt", "Tin sẽ hiển thị công khai sau khi được duyệt.", [
          { text: "Đóng", style: "cancel", onPress: () => router.back() },
          {
            text: "Xem ở Tin của tôi",
            onPress: () => {
              router.back();
              router.push("/tin-cua-toi");
            },
          },
        ]);
      }
    } catch (err) {
      const parsed = parseApiError<ProductFormField>(err);
      if (parsed.errorCode === "INCOMPLETE_SELLER_PROFILE") {
        setGateDismissed(false);
        profile.reload({ silent: true });
      } else if (parsed.errors) {
        setErrors(parsed.errors);
        setFormMessage("Còn vài ô chưa hợp lệ, kéo lên xem các ô báo đỏ nha.");
      } else {
        // Ví dụ: hết chỗ đăng tin của gói (LISTING_LIMIT_REACHED), lỗi mạng
        setFormMessage(parsed.message);
        setLimitReached(parsed.errorCode === "LISTING_LIMIT_REACHED");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-page">
      <View className="flex-row items-center gap-3 px-4 pb-2 pt-2">
        <IconButton icon={XIcon} label="Đóng" onPress={close} />
        <AppText variant="heading-m" className="flex-1">
          Đăng tin
        </AppText>
      </View>

      {/* automaticallyAdjustKeyboardInsets (iOS): bàn phím mở thì tự chừa chỗ, ô đang gõ không bị che */}
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-5 px-4 pb-8 pt-2"
      >
        {plan && membership.data && (
          // Bấm dòng gói để mở màn Gói thành viên
          <Pressable onPress={openMembership} accessibilityRole="button" accessibilityLabel="Xem gói thành viên">
            {({ pressed }) => (
              <View className="flex-row items-center gap-2 rounded-md bg-sunken px-3 py-2.5" style={shrinkStyle(pressed)}>
                <TagIcon size={18} weight="bold" color={colors.textPrimary} />
                <AppText variant="body-s" className="flex-1">
                  Gói {plan.name} · tối đa {plan.maxImagesPerListing} ảnh/tin · đang dùng{" "}
                  {activeCount}/{plan.maxActiveListings} chỗ đăng tin
                </AppText>
                <CaretRightIcon size={16} weight="bold" color={colors.textPrimary} />
              </View>
            )}
          </Pressable>
        )}

        <PhotoPicker
          images={images}
          max={maxImages}
          error={errors.images}
          onChange={(next) => {
            setImages(next);
            clearError("images");
          }}
        />

        <AiAssistCard onPress={openAi} />

        <View className="gap-2.5">
          <AppText variant="title-s">Thông tin món đồ</AppText>
          <TextField
            label="Tiêu đề"
            placeholder="VD: Giáo trình Giải tích 1, còn mới 90%"
            value={title}
            onChangeText={(text) => {
              setTitle(text);
              clearError("title");
            }}
            error={errors.title}
          />
          <SelectField
            label="Danh mục"
            placeholder="Chọn danh mục"
            value={categories.data && categoryId ? categoryPath(categories.data, categoryId)?.label : undefined}
            error={errors.categoryId}
            onPress={() => setSheet("category")}
          />

          <View className="gap-2">
            <AppText variant="label-s">Tình trạng</AppText>
            <View className="flex-row flex-wrap gap-2">
              {(Object.keys(CONDITION_LABELS) as ProductCondition[]).map((value) => (
                <SelectChip
                  key={value}
                  label={CONDITION_LABELS[value]}
                  selected={condition === value}
                  onPress={() => {
                    setCondition(value);
                    clearError("condition");
                  }}
                />
              ))}
            </View>
            {errors.condition ? (
              <AppText variant="body-s" className="text-danger">
                {errors.condition}
              </AppText>
            ) : (
              condition && (
                <AppText variant="body-s" className="text-muted">
                  {CONDITION_HINTS[condition]}
                </AppText>
              )
            )}
          </View>

          <TextField
            label="Giá bán"
            placeholder="45.000"
            keyboardType="number-pad"
            suffix="đ"
            value={price}
            onChangeText={(text) => {
              setPrice(formatPriceInput(text));
              clearError("price");
            }}
            error={errors.price}
          />
          <TextField
            label="Mô tả"
            placeholder="Kể về món đồ: mua khi nào, dùng ra sao, có lỗi gì không…"
            multiline
            value={description}
            onChangeText={(text) => {
              setDescription(text);
              clearError("description");
            }}
            error={errors.description}
            helper="Ghi rõ trầy xước, lỗi nhỏ (nếu có) để người mua yên tâm."
          />
        </View>

        <View className="gap-2.5">
          <View className="flex-row items-baseline gap-2">
            <AppText variant="title-s">Chỗ hẹn gặp</AppText>
            <AppText variant="body-s" className="text-muted">
              phường/xã hiện công khai
            </AppText>
          </View>
          <SelectField
            label="Tỉnh/Thành phố"
            placeholder="Chọn tỉnh/thành phố"
            value={province ? shortProvinceName(province.name) : undefined}
            error={errors.provinceCode}
            onPress={() => setSheet("province")}
          />
          <SelectField
            label="Phường/Xã"
            placeholder="Chọn phường/xã"
            value={ward?.name}
            error={errors.wardCode}
            onPress={() => {
              if (!province) {
                setErrors((e) => ({ ...e, provinceCode: "Chọn tỉnh/thành phố trước" }));
                return;
              }
              setSheet("ward");
            }}
          />
          <TextField
            label="Địa chỉ chi tiết (không bắt buộc)"
            placeholder="VD: Cổng B ký túc xá khu A"
            value={addressDetail}
            onChangeText={setAddressDetail}
            helper="Không hiện công khai, chỉ dùng để bạn ghi nhớ."
          />
        </View>
      </ScrollView>

      {/* Thanh dưới cố định: nút Gửi duyệt, chừa thanh vuốt của iPhone */}
      <View
        className="gap-2 border-t-bold border-strong bg-surface px-4 pt-3"
        style={{ paddingBottom: Math.max(insets.bottom, 12) }}
      >
        {formMessage && (
          <AppText variant="body-s" className="text-center text-danger">
            {formMessage}
          </AppText>
        )}
        {limitReached && (
          <View className="items-center">
            <TextButton label="Nâng cấp gói" onPress={openMembership} />
          </View>
        )}
        <Button label="Gửi duyệt" loading={submitting} onPress={submit} />
        <AppText variant="body-s" className="text-center text-muted">
          Tin cần được duyệt trước khi hiển thị.
        </AppText>
      </View>

      {/* Khung chọn danh mục (27a): chỉ chọn danh mục con, backend không nhận danh mục gốc */}
      <PickerSheetFrame visible={sheet === "category"} title="Chọn danh mục" onClose={() => setSheet(null)}>
        {categories.data ? (
          <CategoryBrowser
            categories={categories.data}
            initialRootId={categoryId ? categoryPath(categories.data, categoryId)?.root.id : undefined}
            selectedId={categoryId}
            onSelectChild={(child) => {
              setCategoryId(child.id);
              clearError("categoryId");
              setSheet(null);
            }}
            bottomInset={insets.bottom}
          />
        ) : (
          <AppText className="px-4 text-secondary">{categories.error ?? "Đang tải…"}</AppText>
        )}
      </PickerSheetFrame>

      <ListPickerSheet
        visible={sheet === "province"}
        title="Chọn tỉnh/thành phố"
        searchLabel="Tìm tỉnh/thành phố"
        searchPlaceholder="VD: Hồ Chí Minh"
        options={(provinces.data ?? []).map((p) => ({ value: p.code, label: p.name }))}
        selected={province?.code}
        onSelect={(code) => {
          const picked = provinces.data?.find((p) => p.code === code);
          if (picked && picked.code !== province?.code) setWard(undefined); // đổi tỉnh thì chọn lại phường
          if (picked) setPickedProvince({ code: picked.code, name: picked.name });
          clearError("provinceCode");
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />

      <ListPickerSheet
        visible={sheet === "ward"}
        title="Chọn phường/xã"
        searchLabel={province ? `Trong ${shortProvinceName(province.name)}` : "Phường/xã"}
        searchPlaceholder="Tìm phường/xã…"
        options={wardOptions.map((w) => ({ value: w.code, label: w.name }))}
        selected={ward?.code}
        onSelect={(code) => {
          const picked = wardOptions.find((w) => w.code === code);
          if (picked) setWard({ code: picked.code, name: picked.name });
          clearError("wardCode");
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />

      <AiAssistSheet
        visible={aiOpen}
        images={images}
        categories={categories.data}
        onApply={applySuggestion}
        onClose={() => setAiOpen(false)}
      />

      {/* 29c: chưa có Lưu nháp nên nút an toàn là "Viết tiếp"; làm Lưu nháp thì đổi lại như Figma */}
      <Dialog
        visible={discardOpen}
        icon={PencilSimpleIcon}
        rotate="-5deg"
        title="Bỏ tin đang viết?"
        message="Những gì bạn vừa điền sẽ mất."
        onClose={() => setDiscardOpen(false)}
      >
        <View className="gap-1">
          <Button label="Viết tiếp" onPress={() => setDiscardOpen(false)} />
          <Button
            label="Bỏ tin"
            variant="danger-ghost"
            onPress={() => {
              setDiscardOpen(false);
              router.back();
            }}
          />
        </View>
      </Dialog>

      {user && (
        <ProfileGateDialog
          visible={!profileComplete && !gateDismissed}
          user={user}
          onComplete={completeProfile}
          onClose={() => setGateDismissed(true)}
        />
      )}
    </SafeAreaView>
  );
}
