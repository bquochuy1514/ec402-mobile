import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { CaretRightIcon } from "phosphor-react-native/src/icons/CaretRight";
import { ClockIcon } from "phosphor-react-native/src/icons/Clock";
import { PencilSimpleIcon } from "phosphor-react-native/src/icons/PencilSimple";
import { TagIcon } from "phosphor-react-native/src/icons/Tag";
import { XIcon } from "phosphor-react-native/src/icons/X";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, View } from "react-native";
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
  createDraft,
  createProduct,
  getMyProduct,
  updateProduct,
  updateProductStatus,
  type ListingSuggestion,
  type LocalImage,
  type MyProduct,
  type ProductCondition,
  type ProductFormField,
} from "@/lib/products";
import { validateListing } from "@/lib/validation";

type Place = { code: number; name: string };
type Sheet = "category" | "province" | "ward" | null;

// Màn Đăng tin (11b) và Sửa tin (26), cùng một form.
// - Không có tham số id: đăng tin mới, mở bằng nút + giữa thanh tab (chỉ khi đã đăng nhập).
// - Có id: sửa tin của mình (mở từ nút Sửa ở màn Tin của tôi), form điền sẵn nội dung tin.
// Nằm ngoài (tabs) nên che thanh tab.
export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  if (!id) return <ListingForm />;
  return <EditLoader id={Number(id)} />;
}

// Sửa tin: tải tin trước, có dữ liệu rồi mới dựng form (để useState lấy được giá trị ban đầu)
function EditLoader({ id }: { id: number }) {
  // useCallback: hàm truyền vào useApi phải cố định (xem src/hooks/use-api.ts)
  const fetcher = useCallback(() => getMyProduct(id), [id]);
  const product = useApi(fetcher);

  if (product.data) return <ListingForm editing={product.data} />;
  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-page">
      <View className="flex-row items-center gap-3 px-4 pb-2 pt-2">
        <IconButton icon={XIcon} label="Đóng" onPress={() => router.back()} />
        <AppText variant="heading-m">Sửa tin</AppText>
      </View>
      {product.error ? (
        <View className="items-center gap-3 px-4 pt-10">
          <AppText className="text-center text-secondary">{product.error}</AppText>
          <Button label="Thử lại" variant="secondary" onPress={() => product.reload()} />
        </View>
      ) : (
        <ActivityIndicator className="mt-10" color={colors.textPrimary} />
      )}
    </SafeAreaView>
  );
}

// Giá trị ban đầu của các ô khi sửa tin
function initialImages(product?: MyProduct): LocalImage[] {
  if (!product) return [];
  return [...product.images].sort((a, b) => a.order - b.order).map((img) => ({ uri: img.url, id: img.id }));
}

function ListingForm({ editing }: { editing?: MyProduct }) {
  // from = "tin-cua-toi": mở từ màn Tin của tôi, đăng xong chỉ cần quay lại màn đó
  const { from } = useLocalSearchParams<{ from?: string }>();
  const insets = useSafeAreaInsets();
  const status = editing?.status; // undefined = đăng tin mới

  // Dữ liệu cần khi mở màn. Hồ sơ lấy mới từ backend (không dùng bản trong useAuth)
  // vì người dùng có thể vừa sửa hồ sơ.
  const profile = useApi(getProfile);
  const membership = useApi(getMyMembership);
  const categories = useApi(getCategories);
  const provinces = useApi(getProvinces);

  // Các ô của form: mỗi ô một useState, giống form React bên web. Sửa tin thì điền sẵn nội dung tin.
  const [images, setImages] = useState<LocalImage[]>(() => initialImages(editing));
  const [title, setTitle] = useState(editing?.title ?? "");
  const [categoryId, setCategoryId] = useState<number | undefined>(editing?.categoryId);
  const [condition, setCondition] = useState<ProductCondition | undefined>(editing?.condition);
  // dạng hiển thị "45.000" (giá backend trả về dạng chuỗi, ví dụ "45000")
  const [price, setPrice] = useState(editing ? formatPriceInput(String(Math.round(Number(editing.price)))) : "");
  const [description, setDescription] = useState(editing?.description ?? "");
  // undefined = chưa tự chọn → dùng tỉnh trong hồ sơ người bán (chỉ khi đăng tin mới)
  const [pickedProvince, setPickedProvince] = useState<Place | undefined>(
    editing ? { code: editing.provinceCode, name: editing.provinceName } : undefined,
  );
  const [ward, setWard] = useState<Place | undefined>(
    editing ? { code: editing.wardCode, name: editing.wardName } : undefined,
  );
  const [addressDetail, setAddressDetail] = useState(editing?.addressDetail ?? "");

  const [sheet, setSheet] = useState<Sheet>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  // Hộp hồ sơ thiếu (13) chỉ tự hiện khi đăng tin mới; sửa tin thì chỉ hiện khi gửi duyệt nháp
  const [gateDismissed, setGateDismissed] = useState(!!editing);
  const [errors, setErrors] = useState<Partial<Record<ProductFormField, string>>>({});
  const [formMessage, setFormMessage] = useState<string>();
  const [submitting, setSubmitting] = useState<"submit" | "draft" | null>(null); // nút nào đang gửi
  const [limitReached, setLimitReached] = useState(false); // hết chỗ đăng tin của gói → hiện nút Nâng cấp gói

  // Quay lại form (ví dụ vừa mua gói, sửa hồ sơ xong): tải lại gói và hồ sơ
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

  // Ảnh chụp nhanh nội dung form, để biết khi sửa tin đã thay đổi gì chưa
  const snapshot = JSON.stringify([
    images.map((image) => image.id ?? image.uri),
    title,
    categoryId,
    condition,
    price,
    description,
    province?.code,
    ward?.code,
    addressDetail,
  ]);
  const [initialSnapshot] = useState(snapshot);
  const changed = snapshot !== initialSnapshot;

  // Đăng tin mới: form đã có gì chưa (có thì bấm ✕ phải hỏi). Sửa tin: đã sửa gì chưa.
  const hasContent = editing
    ? changed
    : images.length > 0 ||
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

  // "Hoàn thiện hồ sơ": mở màn Sửa hồ sơ; quay lại form thì hồ sơ tự tải lại (useFocusEffect ở trên)
  const completeProfile = () => {
    if (!user) return;
    setGateDismissed(true);
    openProfileEditor(user);
  };

  // Kiểm tra form trên máy. Lưu nháp thì bỏ qua ảnh (backend cho nháp chưa có ảnh).
  const validate = (forDraft: boolean) => {
    const found = validateListing({
      imageCount: forDraft ? 1 : images.length,
      title,
      categoryId,
      condition,
      price: price.replace(/\D/g, ""),
      description,
      provinceCode: province?.code,
      wardCode: ward?.code,
    });
    setErrors(found);
    if (Object.keys(found).length === 0) return true;
    setFormMessage(
      forDraft
        ? "Nháp cần đủ thông tin, chỉ ảnh là để sau được. Kéo lên xem các ô báo đỏ nha."
        : "Còn vài ô chưa điền, kéo lên xem các ô báo đỏ nha.",
    );
    return false;
  };

  // Nội dung form gửi lên backend (gọi sau khi validate đã qua)
  const formValues = () => ({
    title: title.trim(),
    description: description.trim(),
    price: Number(price.replace(/\D/g, "")),
    condition: condition!,
    categoryId: categoryId!,
    provinceCode: province!.code,
    provinceName: province!.name,
    wardCode: ward!.code,
    wardName: ward!.name,
    addressDetail: addressDetail.trim(),
  });

  // Lỗi từ backend: hồ sơ thiếu → hộp 13; lỗi theo ô → báo đỏ dưới ô; còn lại (hết chỗ, lỗi mạng) → dòng báo chung
  const showError = (err: unknown) => {
    const parsed = parseApiError<ProductFormField>(err);
    if (parsed.errorCode === "INCOMPLETE_SELLER_PROFILE") {
      setGateDismissed(false);
      profile.reload({ silent: true });
    } else if (parsed.errors) {
      setErrors(parsed.errors);
      setFormMessage("Còn vài ô chưa hợp lệ, kéo lên xem các ô báo đỏ nha.");
    } else {
      setFormMessage(parsed.message);
      setLimitReached(parsed.errorCode === "LISTING_LIMIT_REACHED");
    }
  };

  // Báo xong việc rồi đóng form. Mở từ chỗ khác Tin của tôi thì hỏi có muốn xem ở Tin của tôi không.
  const finish = (alertTitle: string, message?: string) => {
    if (editing || from === "tin-cua-toi") {
      Alert.alert(alertTitle, message, [{ text: "OK", onPress: () => router.back() }]);
      return;
    }
    Alert.alert(alertTitle, message, [
      { text: "Đóng", style: "cancel", onPress: () => router.back() },
      {
        text: "Xem ở Tin của tôi",
        onPress: () => {
          router.back();
          router.push("/tin-cua-toi");
        },
      },
    ]);
  };

  // Nút chính: Gửi duyệt (tin mới, nháp), Gửi duyệt thay đổi (Đang bán), Lưu thay đổi (Chờ duyệt)
  const submit = async () => {
    setFormMessage(undefined);
    setLimitReached(false);
    if (!validate(false)) return;
    if (editing && !changed && status !== "DRAFT") {
      setFormMessage("Bạn chưa thay đổi gì.");
      return;
    }
    // Gửi duyệt (tin mới hoặc nháp) cần hồ sơ người bán đủ
    if ((!editing || status === "DRAFT") && !profileComplete) {
      setGateDismissed(false);
      return;
    }

    setSubmitting("submit");
    try {
      if (!editing) {
        await createProduct(formValues(), images);
        finish("Đã gửi duyệt", "Tin sẽ hiển thị công khai sau khi được duyệt.");
      } else {
        const originalIds = editing.images.map((img) => img.id);
        if (changed) await updateProduct(editing.id, formValues(), images, originalIds);
        if (status === "DRAFT") {
          // Nháp: lưu nội dung rồi chuyển sang Chờ duyệt
          await updateProductStatus(editing.id, "PENDING");
          finish("Đã gửi duyệt", "Tin sẽ hiển thị công khai sau khi được duyệt.");
        } else if (status === "ACTIVE") {
          finish("Đã gửi duyệt thay đổi", "Trong lúc chờ duyệt, người mua vẫn thấy bản cũ.");
        } else {
          finish("Đã lưu thay đổi");
        }
      }
    } catch (err) {
      showError(err);
    } finally {
      setSubmitting(null);
    }
  };

  // Lưu nháp: từ hộp 29c (tin mới) hoặc nút phụ khi sửa nháp
  const saveDraft = async () => {
    setDiscardOpen(false);
    setFormMessage(undefined);
    setLimitReached(false);
    if (!validate(true)) return;

    setSubmitting("draft");
    try {
      if (editing) {
        await updateProduct(editing.id, formValues(), images, editing.images.map((img) => img.id));
      } else {
        await createDraft(formValues(), images);
      }
      finish("Đã lưu nháp", "Vào Tin của tôi để viết tiếp hoặc gửi duyệt.");
    } catch (err) {
      showError(err);
    } finally {
      setSubmitting(null);
    }
  };

  const heading = editing ? "Sửa tin" : "Đăng tin";
  const submitLabel = status === "ACTIVE" ? "Gửi duyệt thay đổi" : status === "PENDING" ? "Lưu thay đổi" : "Gửi duyệt";
  const footnote =
    status === "ACTIVE"
      ? "Nếu không duyệt, tin vẫn giữ nguyên bản cũ."
      : status === "PENDING"
        ? "Tin vẫn chờ duyệt như cũ."
        : "Tin cần được duyệt trước khi hiển thị.";

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-page">
      <View className="flex-row items-center gap-3 px-4 pb-2 pt-2">
        <IconButton icon={XIcon} label="Đóng" onPress={close} />
        <AppText variant="heading-m" className="flex-1">
          {heading}
        </AppText>
      </View>

      {/* automaticallyAdjustKeyboardInsets (iOS): bàn phím mở thì tự chừa chỗ, ô đang gõ không bị che */}
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-5 px-4 pb-8 pt-2"
      >
        {/* Sửa tin đang hiển thị / đang chờ duyệt: báo trước chuyện duyệt lại (màn 26) */}
        {(status === "ACTIVE" || status === "PENDING") && (
          <View className="flex-row gap-2 rounded-md bg-sunken px-3 py-2.5">
            <ClockIcon size={18} weight="bold" color={colors.textPrimary} />
            <AppText variant="body-s" className="flex-1">
              {status === "ACTIVE"
                ? "Tin đang hiển thị. Sửa xong cần duyệt lại, trong lúc chờ người mua vẫn thấy bản cũ."
                : "Tin đang chờ duyệt. Sửa xong tin vẫn chờ duyệt như cũ."}
              {status === "ACTIVE" && editing?.revision && " Bản sửa trước đang chờ duyệt sẽ được thay bằng bản này."}
            </AppText>
          </View>
        )}

        {plan && (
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

        {/* Figma 26 (Sửa tin) không có trợ lý AI */}
        {!editing && <AiAssistCard onPress={openAi} />}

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

      {/* Thanh dưới cố định: nút gửi, chừa thanh vuốt của iPhone */}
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
        <Button label={submitLabel} loading={submitting === "submit"} disabled={submitting === "draft"} onPress={submit} />
        {/* Sửa nháp: thêm nút Lưu nháp (giữ là nháp, chưa gửi duyệt) */}
        {status === "DRAFT" && (
          <Button
            label="Lưu nháp"
            variant="secondary"
            loading={submitting === "draft"}
            disabled={submitting === "submit"}
            onPress={saveDraft}
          />
        )}
        <AppText variant="body-s" className="text-center text-muted">
          {footnote}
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

      {!editing && (
        <AiAssistSheet
          visible={aiOpen}
          images={images}
          categories={categories.data}
          onApply={applySuggestion}
          onClose={() => setAiOpen(false)}
        />
      )}

      {editing ? (
        // Sửa tin mà bấm ✕ khi còn thay đổi chưa lưu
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
      ) : (
        // 29c: tin mới đang viết dở. Lưu nháp là lựa chọn an toàn (màu thường), Bỏ tin màu đỏ.
        <Dialog
          visible={discardOpen}
          icon={PencilSimpleIcon}
          rotate="-5deg"
          title="Bỏ tin đang viết?"
          message="Tin chưa được lưu. Lưu nháp để lần sau viết tiếp, hoặc bỏ hẳn."
          onClose={() => setDiscardOpen(false)}
        >
          <View className="gap-1">
            <Button label="Lưu nháp" onPress={saveDraft} />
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
      )}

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
