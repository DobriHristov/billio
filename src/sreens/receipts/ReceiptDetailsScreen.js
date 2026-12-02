import { useCallback, useRef, useState } from "react";
import { Alert, Image, ScrollView, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { deleteReceipt, getReceipt, photoUrl } from "../../lib/api";
import { Button, Card, ErrorView, Loading, styles } from "../../components/ui";
import { categoryOf, formatDate, money } from "../../utils/constants";
import { colors } from "../../theme";
import { shareBillImage, shareBillText, shares } from "../../lib/exportBill";

export default function ReceiptDetailsScreen({ route, navigation }) {
  const { id } = route.params;
  const [receipt, setReceipt] = useState(null);
  const [image, setImage] = useState(null);
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [split, setSplit] = useState([]);
  const shotRef = useRef(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const r = await getReceipt(id);
      setReceipt(r);
      shares(r)
        .then(setSplit)
        .catch(() => {});
      navigation.setOptions({ title: r.store });
      setImage(await photoUrl(r.photo_path));
    } catch (e) {
      setError(e.message);
    }
  }, [id, navigation]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const confirmDelete = () =>
    Alert.alert("Изтриване", "Да изтрия ли тази покупка?", [
      { text: "Отказ", style: "cancel" },
      {
        text: "Изтрий",
        style: "destructive",
        onPress: async () => {
          try {
            setDeleting(true);
            await deleteReceipt(id);
            navigation.goBack();
          } catch (e) {
            setDeleting(false);
            Alert.alert("Грешка", e.message);
          }
        },
      },
    ]);

  if (error) return <ErrorView message={error} onRetry={load} />;

  if (!receipt) return <Loading />;

  const cat = categoryOf(receipt.category);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ padding: 16, gap: 14 }}
    >
      <View
        ref={shotRef}
        collapsable={false}
        style={{ gap: 14, backgroundColor: colors.bg, paddingVertical: 4 }}
      >
        <Card>
          <Text style={styles.muted}>
            {formatDate(receipt.purchase_date)}
            {receipt.purchase_time
              ? ` · ${receipt.purchase_time.slice(0, 5)}`
              : ""}
          </Text>
          <Text style={[styles.h1, { marginVertical: 4 }]}>
            {money(receipt.total)}
          </Text>
          {Number(receipt.discount_total) > 0 ? (
            <Text
              style={{
                color: colors.success,
                fontWeight: "800",
                marginBottom: 4,
              }}
            >
              🎉 Спести {money(receipt.discount_total)} от отстъпки
            </Text>
          ) : null}
          <Text style={{ color: cat.color, fontWeight: "700" }}>
            {cat.icon} {cat.label}
            {receipt.paid_by_card ? " · платено с карта" : " · в брой"}
          </Text>
          {receipt.receipt_number ? (
            <Text style={[styles.muted, { marginTop: 8 }]}>
              Бележка №{receipt.receipt_number} · ФП {receipt.fiscal_memory}
            </Text>
          ) : null}
          {receipt.notes ? (
            <Text style={{ marginTop: 8, color: colors.ink }}>
              {receipt.notes}
            </Text>
          ) : null}
        </Card>

        <Card>
          <Text style={[styles.h2, { marginBottom: 8 }]}>Артикули</Text>
          {receipt.receipt_items.length === 0 ? (
            <Text style={styles.muted}>Няма въведени артикули.</Text>
          ) : null}
          {receipt.receipt_items.map((it) => (
            <View
              key={it.id}
              style={{
                flexDirection: "row",
                paddingVertical: 8,
                borderBottomWidth: 1,
                borderBottomColor: colors.line,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.ink, fontWeight: "600" }}>
                  {it.name}
                </Text>
                <Text style={styles.muted}>
                  {categoryOf(it.category).icon} {Number(it.quantity)} ×{" "}
                  {money(it.price)}
                </Text>
                {Number(it.discount) > 0 ? (
                  <Text
                    style={{
                      color: colors.success,
                      fontSize: 12,
                      fontWeight: "700",
                    }}
                  >
                    Отстъпка −{money(it.discount)}
                  </Text>
                ) : null}
              </View>
              <Text style={{ fontWeight: "700", color: colors.ink }}>
                {money(
                  Math.max(
                    0,
                    it.quantity * it.price - Number(it.discount || 0),
                  ),
                )}
              </Text>
            </View>
          ))}
        </Card>

        {split.length ? (
          <Card>
            <Text style={[styles.h2, { marginBottom: 8 }]}>
              👥 Кой колко дължи
            </Text>
            {split.map((p) => (
              <View
                key={p.name}
                style={{
                  flexDirection: "row",
                  paddingVertical: 8,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.line,
                }}
              >
                <Text style={{ flex: 1, color: colors.ink, fontWeight: "600" }}>
                  {p.name}
                </Text>
                <Text style={{ fontWeight: "800", color: colors.primary }}>
                  {money(p.amount)}
                </Text>
              </View>
            ))}
          </Card>
        ) : null}
        <Text style={[styles.muted, { textAlign: "center", fontSize: 12 }]}>
          Billio
        </Text>
      </View>

      {image ? (
        <Image
          source={{ uri: image }}
          style={{ width: "100%", height: 420, borderRadius: 14 }}
          resizeMode="contain"
        />
      ) : null}

      <View style={{ flexDirection: "row", gap: 10 }}>
        <Button
          title="Сподели"
          icon="📤"
          variant="secondary"
          style={{ flex: 1 }}
          onPress={() =>
            shareBillText(receipt).catch((e) =>
              Alert.alert("Грешка", e.message),
            )
          }
        />
        <Button
          title="Снимка"
          icon="🖼"
          variant="secondary"
          style={{ flex: 1 }}
          onPress={() =>
            shareBillImage(shotRef).catch((e) =>
              Alert.alert("Грешка", e.message),
            )
          }
        />
      </View>
      <Button
        title="Раздели сметката"
        icon="👥"
        variant="secondary"
        onPress={() => navigation.navigate("SplitBill", { id })}
      />
      <Button
        title="Редактирай"
        icon="✏️"
        onPress={() => navigation.navigate("ReceiptForm", { id })}
      />
      <Button
        title="Изтрий"
        icon="🗑"
        variant="danger"
        onPress={confirmDelete}
        loading={deleting}
      />
    </ScrollView>
  );
}
