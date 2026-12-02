import { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as ImagePicker from "expo-image-picker";
import { useForm, Controller, useFieldArray } from "react-hook-form";
import {
  getParticipants,
  getReceipt,
  listGroups,
  listPeople,
  photoUrl,
  saveReceipt,
  toNum,
} from "../../lib/api";
import {
  AvatarStack,
  LinePeople,
  ParticipantsPicker,
} from "../../components/SplitPeople";
import { splitReceipt } from "../../utils/split";
import Avatar from "../../components/Avatar";
import {
  Button,
  Card,
  CategoryPicker,
  ErrorView,
  Field,
  Loading,
  styles,
} from "../../components/ui";
import {
  categoryOf,
  formatDate,
  money,
  toISODate,
  CATEGORIES,
} from "../../utils/constants";
import { colors } from "../../theme";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

const emptyItem = (category = "food") => ({
  name: "",
  quantity: "1",
  price: "",
  discount: "0",
  category,
  assigned_person_ids: [],
});

const lineTotal = (it) =>
  Math.max(
    0,
    toNum(it.quantity || 1) * toNum(it.price) - Math.abs(toNum(it.discount)),
  );

const validCat = (c) => (CATEGORIES.some((x) => x.key === c) ? c : "other");

function fromScan(s) {
  return {
    store: s.store ?? "",
    purchase_date:
      /^\d{4}-\d{2}-\d{2}$/.test(s.date ?? "") &&
      s.date <= toISODate(new Date())
        ? s.date
        : toISODate(new Date()),
    purchase_time: s.time ?? null,
    category: validCat(s.category),
    paid_by_card: s.paid_by_card ?? true,
    notes: "",
    total: s.total != null ? String(s.total) : "",
    items: (s.items ?? []).map((it) => ({
      name: it.name ?? "",
      quantity: String(it.quantity || 1),
      price: String(it.unit_price ?? it.total ?? 0),
      discount: String(it.discount || 0),
      category: validCat(it.category),
      assigned_person_ids: [],
    })),
  };
}

export default function ReceiptFormScreen({ route, navigation }) {
  const id = route.params?.id;
  const prefill = route.params?.prefill;
  const scanned = route.params?.scanned;
  const [loading, setLoading] = useState(!!id);
  const [loadError, setLoadError] = useState(null);
  const [showDate, setShowDate] = useState(false);
  const [photo, setPhoto] = useState(route.params?.photo ?? null);
  const [photoPath, setPhotoPath] = useState(null);
  const [existingUrl, setExistingUrl] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [people, setPeople] = useState([]);
  const [groups, setGroups] = useState([]);
  const [selected, setSelected] = useState([]);
  const [splitOn, setSplitOn] = useState(false);

  useEffect(() => {
    listPeople()
      .then(setPeople)
      .catch(() => {});

    listGroups()
      .then(setGroups)
      .catch(() => {});

    if (id)
      getParticipants(id)
        .then((p) => {
          setSelected(p);
          if (p.length) setSplitOn(true);
        })
        .catch(() => {});
  }, [id]);

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: scanned
      ? fromScan(scanned)
      : {
          store: "",
          purchase_date: prefill?.date ?? toISODate(new Date()),
          purchase_time: prefill?.time ?? null,
          category: "food",
          paid_by_card: true,
          notes: "",
          total: prefill ? String(prefill.total) : "",
          items: [],
        },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  useEffect(() => {
    if (!id) return;

    getReceipt(id)
      .then(async (r) => {
        reset({
          store: r.store,
          purchase_date: r.purchase_date,
          purchase_time: r.purchase_time,
          category: r.category,
          paid_by_card: r.paid_by_card,
          notes: r.notes ?? "",
          total: String(r.total),
          items: r.receipt_items.map((it) => ({
            name: it.name,
            quantity: String(it.quantity),
            price: String(it.price),
            discount: String(it.discount ?? 0),
            category: it.category,
            assigned_person_ids: it.assigned_person_ids?.length
              ? it.assigned_person_ids
              : it.assigned_person_id
                ? [it.assigned_person_id]
                : [],
          })),
        });
        setPhotoPath(r.photo_path);
        setExistingUrl(await photoUrl(r.photo_path));
      })
      .catch((e) => setLoadError(e.message))
      .finally(() => setLoading(false));
  }, [id, reset]);

  const items = watch("items");
  const itemsSum = items.reduce((s, it) => s + lineTotal(it), 0);
  const discountSum = items.reduce(
    (s, it) => s + Math.abs(toNum(it.discount)),
    0,
  );
  const printedTotal = scanned?.total;
  const shares =
    splitOn && selected.length
      ? splitReceipt(
          items.map((it, i) => ({
            ...it,
            id: i,
            quantity: toNum(it.quantity),
            price: toNum(it.price),
            discount: Math.abs(toNum(it.discount)),
          })),
          selected,
        )
      : {};
  const byPerson = Object.fromEntries(people.map((p) => [p.id, p]));
  const mismatch =
    scanned &&
    printedTotal != null &&
    items.length &&
    Math.abs(printedTotal - itemsSum) > 0.05;

  const pickPhoto = async (fromCamera) => {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted)
      return Alert.alert(
        "Няма разрешение",
        "Разрешете достъпа от настройките на телефона.",
      );
    const opts = { quality: 0.5, base64: true, mediaTypes: ["images"] };
    const res = fromCamera
      ? await ImagePicker.launchCameraAsync(opts)
      : await ImagePicker.launchImageLibraryAsync(opts);
    if (!res.canceled) setPhoto(res.assets[0]);
  };

  const onSubmit = async (v) => {
    try {
      const total = v.items.length ? itemsSum : toNum(v.total);

      await saveReceipt(
        id,
        {
          store: v.store.trim(),
          purchase_date: v.purchase_date,
          purchase_time: v.purchase_time,
          category: v.category,
          paid_by_card: v.paid_by_card,
          notes: v.notes.trim() || null,
          total: Math.round(total * 100) / 100,
          discount_total:
            Math.round(
              (v.items.length ? discountSum : toNum(scanned?.discount_total)) *
                100,
            ) / 100,
          photo_path: photoPath,
          fiscal_memory:
            prefill?.fiscalMemory ?? scanned?.fiscal_memory ?? undefined,
          receipt_number:
            prefill?.receiptNumber ?? scanned?.receipt_number ?? undefined,
        },
        v.items,
        splitOn ? selected : id ? [] : null,
        photo?.base64 ?? null,
      );
      navigation.popToTop();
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
      contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
      keyboardShouldPersistTaps="handled"
    >
      {scanned ? (
        <Card
          style={{
            marginBottom: 16,
            backgroundColor: colors.primarySoft,
            shadowOpacity: 0,
          }}
        >
          <Text
            style={{ color: colors.primary, fontWeight: "800", fontSize: 16 }}
          >
            ✨ Разчетохме {items.length} артикула
          </Text>
          <Text style={[styles.muted, { color: colors.ink, marginTop: 4 }]}>
            Провери имената, цените и отстъпките. Докосни ред, за да го
            редактираш.
          </Text>
        </Card>
      ) : prefill ? (
        <Card
          style={{
            marginBottom: 16,
            backgroundColor: colors.primarySoft,
            shadowOpacity: 0,
          }}
        >
          <Text style={{ color: colors.primary, fontWeight: "800" }}>
            ✓ QR кодът е сканиран
          </Text>
          <Text style={{ color: colors.ink }}>
            №{prefill.receiptNumber} · {formatDate(prefill.date)} {prefill.time}{" "}
            · {money(prefill.total)}
          </Text>
        </Card>
      ) : null}

      <Controller
        control={control}
        name="store"
        rules={{
          required: "Въведете магазин",
          minLength: { value: 2, message: "Минимум 2 символа" },
          maxLength: { value: 60, message: "Максимум 60 символа" },
        }}
        render={({ field }) => (
          <Field
            label="Магазин"
            placeholder="напр. Lidl"
            value={field.value}
            onChangeText={field.onChange}
            error={errors.store?.message}
          />
        )}
      />

      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Дата</Text>
          <Controller
            control={control}
            name="purchase_date"
            render={({ field }) => (
              <>
                <Pressable
                  onPress={() => setShowDate(true)}
                  style={[styles.input, { marginBottom: 14 }]}
                >
                  <Text style={{ fontSize: 16, color: colors.ink }}>
                    📅 {formatDate(field.value)}
                  </Text>
                </Pressable>
                {showDate ? (
                  <DateTimePicker
                    value={new Date(field.value)}
                    mode="date"
                    maximumDate={new Date()}
                    onChange={(e, d) => {
                      setShowDate(Platform.OS === "ios");
                      if (d) field.onChange(toISODate(d));
                    }}
                  />
                ) : null}
              </>
            )}
          />
        </View>
        <Controller
          control={control}
          name="purchase_time"
          render={({ field }) => (
            <Field
              style={{ width: 110 }}
              label="Час"
              placeholder="18:30"
              value={field.value ?? ""}
              onChangeText={(t) => field.onChange(t || null)}
            />
          )}
        />
      </View>

      <Text style={styles.label}>Основна категория</Text>
      <Controller
        control={control}
        name="category"
        render={({ field }) => (
          <CategoryPicker value={field.value} onChange={field.onChange} />
        )}
      />

      <Controller
        control={control}
        name="paid_by_card"
        render={({ field }) => (
          <Card
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: 8,
              paddingVertical: 12,
              shadowOpacity: 0,
              borderWidth: 1,
              borderColor: colors.line,
            }}
          >
            <Text style={{ fontSize: 16, color: colors.ink }}>
              {field.value ? "💳 Платено с карта" : "💶 Платено в брой"}
            </Text>
            <Switch
              value={field.value}
              onValueChange={field.onChange}
              trackColor={{ true: colors.primary }}
            />
          </Card>
        )}
      />

      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginTop: 16,
          marginBottom: 10,
        }}
      >
        <Text style={styles.h2}>
          Артикули {items.length ? `(${items.length})` : ""}
        </Text>
        <Text
          onPress={() => {
            append(emptyItem(watch("category")));
            setExpanded(fields.length);
          }}
          style={{ color: colors.primary, fontWeight: "800" }}
        >
          ＋ Добави
        </Text>
      </View>

      {fields.map((f, i) => {
        const it = items[i] ?? f;
        const open = expanded === i || !it.name;
        const cat = categoryOf(it.category);
        if (!open) {
          return (
            <Pressable
              key={f.id}
              onPress={() => setExpanded(i)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: colors.card,
                borderRadius: 14,
                padding: 12,
                marginBottom: 8,
                borderWidth: 1,
                borderColor: errors.items?.[i] ? colors.danger : colors.line,
              }}
            >
              <Text style={{ fontSize: 18, marginRight: 10 }}>{cat.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text
                  style={{ color: colors.ink, fontWeight: "600" }}
                  numberOfLines={1}
                >
                  {it.name}
                </Text>
                <Text style={[styles.muted, { fontSize: 12 }]}>
                  {toNum(it.quantity)} × {money(toNum(it.price))}
                  {toNum(it.discount)
                    ? `  ·  отстъпка −${money(Math.abs(toNum(it.discount)))}`
                    : ""}
                </Text>
              </View>
              {splitOn && selected.length ? (
                <View style={{ marginRight: 8 }}>
                  <AvatarStack
                    people={people}
                    ids={it.assigned_person_ids ?? []}
                    size={24}
                  />
                </View>
              ) : null}
              <Text style={{ fontWeight: "800", color: colors.ink }}>
                {money(lineTotal(it))}
              </Text>
            </Pressable>
          );
        }
        return (
          <Card
            key={f.id}
            style={{
              marginBottom: 10,
              borderWidth: 1,
              borderColor: colors.primary,
            }}
          >
            <Controller
              control={control}
              name={`items.${i}.name`}
              rules={{ required: "Име на артикула" }}
              render={({ field }) => (
                <Field
                  label="Артикул"
                  placeholder="напр. Мляко 3%"
                  value={field.value}
                  onChangeText={field.onChange}
                  error={errors.items?.[i]?.name?.message}
                />
              )}
            />
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Controller
                control={control}
                name={`items.${i}.quantity`}
                rules={{ validate: (v) => toNum(v) > 0 || "> 0" }}
                render={({ field }) => (
                  <Field
                    style={{ flex: 0.8 }}
                    label="К-во"
                    keyboardType="decimal-pad"
                    value={field.value}
                    onChangeText={field.onChange}
                    error={errors.items?.[i]?.quantity?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name={`items.${i}.price`}
                rules={{
                  required: "Цена",
                  validate: (v) => toNum(v) >= 0 || "Невалидна",
                }}
                render={({ field }) => (
                  <Field
                    style={{ flex: 1 }}
                    label="Ед. цена"
                    keyboardType="decimal-pad"
                    value={field.value}
                    onChangeText={field.onChange}
                    error={errors.items?.[i]?.price?.message}
                  />
                )}
              />
              <Controller
                control={control}
                name={`items.${i}.discount`}
                render={({ field }) => (
                  <Field
                    style={{ flex: 1 }}
                    label="Отстъпка"
                    keyboardType="decimal-pad"
                    value={field.value}
                    onChangeText={field.onChange}
                  />
                )}
              />
            </View>
            <Controller
              control={control}
              name={`items.${i}.category`}
              render={({ field }) => (
                <CategoryPicker value={field.value} onChange={field.onChange} />
              )}
            />
            {splitOn && selected.length ? (
              <View style={{ marginBottom: 12 }}>
                <Text style={styles.label}>Чий е този ред? (може няколко)</Text>
                <Controller
                  control={control}
                  name={`items.${i}.assigned_person_ids`}
                  render={({ field }) => (
                    <LinePeople
                      people={people}
                      selected={selected}
                      value={field.value ?? []}
                      onChange={field.onChange}
                    />
                  )}
                />
              </View>
            ) : null}
            <View
              style={{ flexDirection: "row", justifyContent: "space-between" }}
            >
              <Text
                onPress={() => {
                  remove(i);
                  setExpanded(null);
                }}
                style={{ color: colors.danger, fontWeight: "700" }}
              >
                🗑 Премахни
              </Text>
              <Text
                onPress={() => setExpanded(null)}
                style={{ color: colors.primary, fontWeight: "800" }}
              >
                Готово ✓
              </Text>
            </View>
          </Card>
        );
      })}

      {fields.length ? (
        <Card
          style={{
            marginTop: 6,
            shadowOpacity: 0,
            borderWidth: 1,
            borderColor: colors.line,
          }}
        >
          {discountSum > 0 ? (
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                marginBottom: 6,
              }}
            >
              <Text style={styles.muted}>Отстъпки</Text>
              <Text style={{ color: colors.success, fontWeight: "700" }}>
                −{money(discountSum)}
              </Text>
            </View>
          ) : null}
          <View
            style={{ flexDirection: "row", justifyContent: "space-between" }}
          >
            <Text style={styles.h2}>Общо</Text>
            <Text style={styles.h2}>{money(itemsSum)}</Text>
          </View>
          {mismatch ? (
            <Text style={{ color: colors.danger, marginTop: 8, fontSize: 13 }}>
              ⚠️ На бележката пише {money(printedTotal)}. Провери дали някой ред
              или отстъпка не е разчетен грешно.
            </Text>
          ) : null}
        </Card>
      ) : (
        <Controller
          control={control}
          name="total"
          rules={{
            validate: (v) =>
              toNum(v) > 0 || "Въведете сума или добавете артикули",
          }}
          render={({ field }) => (
            <Field
              label="Обща сума (€)"
              keyboardType="decimal-pad"
              value={field.value}
              onChangeText={field.onChange}
              error={errors.total?.message}
            />
          )}
        />
      )}

      <Card
        style={{
          marginTop: 16,
          shadowOpacity: 0,
          borderWidth: 1,
          borderColor: colors.line,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text style={{ fontSize: 16, color: colors.ink, fontWeight: "700" }}>
            👥 Раздели сметката
          </Text>
          <Switch
            value={splitOn}
            onValueChange={setSplitOn}
            trackColor={{ true: colors.primary }}
          />
        </View>
        {splitOn ? (
          <View style={{ marginTop: 12 }}>
            <ParticipantsPicker
              people={people}
              setPeople={setPeople}
              groups={groups}
              selected={selected}
              setSelected={setSelected}
            />
            {selected.length ? (
              <>
                <Text style={[styles.muted, { marginTop: 12 }]}>
                  Отвори ред и избери на кого е. Ред за няколко души се дели
                  между тях, а „Всички“ – между всички.
                </Text>
                <View style={{ marginTop: 10 }}>
                  {selected.map((pid) =>
                    byPerson[pid] ? (
                      <View
                        key={pid}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 10,
                          paddingVertical: 8,
                          borderTopWidth: 1,
                          borderTopColor: colors.line,
                        }}
                      >
                        <Avatar person={byPerson[pid]} size={30} />
                        <Text
                          style={{
                            flex: 1,
                            fontWeight: "700",
                            color: colors.ink,
                          }}
                        >
                          {byPerson[pid].name}
                        </Text>
                        <Text
                          style={{ fontWeight: "800", color: colors.primary }}
                        >
                          {money(
                            items.length
                              ? (shares[pid] ?? 0)
                              : toNum(watch("total")) / selected.length,
                          )}
                        </Text>
                      </View>
                    ) : null,
                  )}
                </View>
              </>
            ) : null}
          </View>
        ) : null}
      </Card>

      <Controller
        control={control}
        name="notes"
        render={({ field }) => (
          <Field
            label="Бележки"
            multiline
            value={field.value}
            onChangeText={field.onChange}
            style={{ marginTop: 16 }}
          />
        )}
      />

      <Text style={styles.label}>Снимка на бележката</Text>
      {photo?.uri || existingUrl ? (
        <Image
          source={{ uri: photo?.uri ?? existingUrl }}
          style={{ height: 220, borderRadius: 16, marginBottom: 10 }}
          resizeMode="cover"
        />
      ) : null}
      <View style={{ flexDirection: "row", gap: 10, marginBottom: 20 }}>
        <Button
          title="Снимай"
          icon="📷"
          variant="secondary"
          style={{ flex: 1 }}
          onPress={() => pickPhoto(true)}
        />
        <Button
          title="Галерия"
          icon="🖼"
          variant="secondary"
          style={{ flex: 1 }}
          onPress={() => pickPhoto(false)}
        />
      </View>

      <Button
        title={id ? "Запази промените" : "Запиши покупката"}
        onPress={handleSubmit(onSubmit)}
        loading={isSubmitting}
      />
    </KeyboardAwareScrollView>
  );
}
