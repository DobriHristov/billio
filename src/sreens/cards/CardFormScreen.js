import { useEffect, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { useForm, Controller } from "react-hook-form";
import { getCard, listCards, saveCard } from "../../lib/api";
import {
  Button,
  Chips,
  ErrorView,
  Field,
  Loading,
  styles,
} from "../../components/ui";
import { CARD_BRANDS, brandOf, detectBrand } from "../../utils/constants";
import Barcode from "../../components/Barcode";
import LoyaltyCard from "../../components/LoyaltyCard";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

const COLORS = [
  null,
  "#1E5EFF",
  "#111827",
  "#8A6BB8",
  "#F39200",
  "#0050AA",
  "#E10915",
];
const TYPES = [
  { key: "code128", label: "Баркод" },
  { key: "ean13", label: "EAN-13" },
  { key: "qr", label: "QR код" },
];

export default function CardFormScreen({ route, navigation }) {
  const id = route.params?.id;
  const scanned = route.params?.scanned;
  const [loading, setLoading] = useState(!!id);
  const [loadError, setLoadError] = useState(null);
  const [myBrands, setMyBrands] = useState([]);

  useEffect(() => {
    listCards()
      .then((cs) => setMyBrands([...new Set(cs.map((c) => c.brand))]))
      .catch(() => {});
  }, []);

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      brand: detectBrand(scanned?.code) ?? "",
      name: "",
      code: scanned?.code ?? "",
      code_type: scanned?.type ?? "code128",
      color: null,
      notes: "",
    },
  });

  useEffect(() => {
    if (!id) return;
    getCard(id)
      .then((c) =>
        reset({
          brand: c.brand,
          name: c.name,
          code: c.code,
          code_type: c.code_type,
          color: c.color,
          notes: c.notes ?? "",
        }),
      )
      .catch((e) => setLoadError(e.message))
      .finally(() => setLoading(false));
  }, [id, reset]);

  const onSubmit = async (v) => {
    try {
      await saveCard(id, {
        ...v,
        brand: brandOf(v.brand).custom ? v.brand.trim() : brandOf(v.brand).key,
        name: v.name.trim() || v.brand.trim(),
        code: v.code.trim(),
        notes: v.notes.trim() || null,
      });
      navigation.goBack();
    } catch (e) {
      Alert.alert("Неуспешен запис", e.message);
    }
  };

  if (loading) return <Loading />;

  if (loadError) return <ErrorView message={loadError} />;

  return (
    <KeyboardAwareScrollView
      bottomOffset={40}
      style={styles.screen}
      contentContainerStyle={{ padding: 16, paddingBottom: 80 }}
      keyboardShouldPersistTaps="handled"
    >
      <LoyaltyCard
        card={{
          ...watch(),
          brand: watch("brand") || "Магазин",
          name: watch("name") || "Карта за лоялност",
          code: watch("code") || "0000",
        }}
        height={170}
        compact
      />
      {watch("code") ? (
        <View
          style={{
            backgroundColor: "#fff",
            borderRadius: 16,
            padding: 14,
            marginTop: 12,
            marginBottom: 18,
            alignItems: "center",
          }}
        >
          <Barcode
            value={watch("code")}
            type={watch("code_type")}
            width={280}
            height={70}
            showText={false}
          />
        </View>
      ) : (
        <View style={{ height: 18 }} />
      )}
      <Controller
        control={control}
        name="brand"
        rules={{
          validate: (v) =>
            (v || "").trim().length > 0 || "Изберете или въведете магазин",
          maxLength: { value: 30, message: "Максимум 30 символа" },
        }}
        render={({ field }) => {
          const q = (field.value || "").trim().toLowerCase();
          const all = [
            ...new Set([...myBrands, ...CARD_BRANDS.map((b) => b.key)]),
          ];
          const exact = all.some((b) => b.toLowerCase() === q);
          const shown =
            q && !exact ? all.filter((b) => b.toLowerCase().includes(q)) : all;
          return (
            <View style={{ marginBottom: 6 }}>
              <Field
                label="Магазин / верига"
                placeholder="Търси или напиши нов, напр. Multisport"
                value={field.value}
                onChangeText={field.onChange}
                error={errors.brand?.message}
              />
              <View
                style={{
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: 8,
                  marginTop: -4,
                  marginBottom: 12,
                }}
              >
                {shown.map((b) => {
                  const active = b.toLowerCase() === q;
                  const c = brandOf(b);
                  return (
                    <Pressable
                      key={b}
                      onPress={() => field.onChange(b)}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: 999,
                        backgroundColor: active ? "#0B1B3A" : "#FFFFFF",
                        borderWidth: 1,
                        borderColor: active ? "#0B1B3A" : "#E2E8F2",
                      }}
                    >
                      <View
                        style={{
                          width: 10,
                          height: 10,
                          borderRadius: 5,
                          backgroundColor: c.color,
                        }}
                      />
                      <Text
                        style={{
                          fontWeight: "700",
                          color: active ? "#FFFFFF" : "#0B1B3A",
                        }}
                      >
                        {b}
                      </Text>
                    </Pressable>
                  );
                })}
                {q && !exact ? (
                  <Pressable
                    onPress={() => field.onChange(field.value.trim())}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 999,
                      backgroundColor: "#E6EEFF",
                      borderWidth: 1,
                      borderColor: "#1E5EFF",
                    }}
                  >
                    <Text style={{ fontWeight: "800", color: "#1E5EFF" }}>
                      + Добави „{field.value.trim()}“
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          );
        }}
      />

      <Controller
        control={control}
        name="name"
        rules={{ maxLength: { value: 40, message: "Максимум 40 символа" } }}
        render={({ field }) => (
          <Field
            label="Име на картата (по желание)"
            placeholder="напр. Lidl Plus"
            value={field.value}
            onChangeText={(t) => {
              field.onChange(t);
              const d = detectBrand(t);
              if (d && !watch("brand"))
                reset({ ...watch(), name: t, brand: d });
            }}
            error={errors.name?.message}
          />
        )}
      />

      <Controller
        control={control}
        name="code"
        rules={{
          required: "Въведете номер на картата",
          minLength: { value: 4, message: "Минимум 4 символа" },
          pattern: {
            value: /^[\x20-\x7E]+$/,
            message: "Само латински букви, цифри и символи",
          },
        }}
        render={({ field }) => (
          <Field
            label="Номер / баркод"
            keyboardType="default"
            autoCapitalize="characters"
            value={field.value}
            onChangeText={field.onChange}
            error={errors.code?.message}
          />
        )}
      />

      <Text style={styles.label}>Вид код</Text>
      <Controller
        control={control}
        name="code_type"
        render={({ field }) => (
          <Chips
            options={TYPES}
            value={
              /ean/i.test(field.value || "")
                ? "ean13"
                : /qr/i.test(field.value || "")
                  ? "qr"
                  : "code128"
            }
            onChange={field.onChange}
          />
        )}
      />

      <Text style={styles.label}>Цвят</Text>
      <Controller
        control={control}
        name="color"
        render={({ field }) => (
          <View style={{ flexDirection: "row", gap: 10, marginBottom: 16 }}>
            {COLORS.map((c) => (
              <Pressable
                key={c ?? "auto"}
                onPress={() => field.onChange(c)}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: c || brandOf(watch("brand")).color,
                  borderWidth: field.value === c ? 3 : 1,
                  borderColor: field.value === c ? "#0B1B3A" : "#E2E8F2",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {c === null ? (
                  <Text
                    style={{
                      fontSize: 10,
                      fontWeight: "800",
                      color: brandOf(watch("brand")).text,
                    }}
                  >
                    АВТО
                  </Text>
                ) : null}
              </Pressable>
            ))}
          </View>
        )}
      />

      <Controller
        control={control}
        name="notes"
        render={({ field }) => (
          <Field
            label="Бележки"
            multiline
            value={field.value}
            onChangeText={field.onChange}
          />
        )}
      />

      <Button
        title={id ? "Запази" : "Добави карта"}
        onPress={handleSubmit(onSubmit)}
        loading={isSubmitting}
      />
    </KeyboardAwareScrollView>
  );
}
