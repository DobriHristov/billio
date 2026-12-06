import { useCallback, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getProfile, listReceipts } from "../../lib/api";
import {
  Button,
  Empty,
  ErrorView,
  Loading,
  Logo,
  Progress,
  styles,
} from "../../components/ui";
import {
  categoryOf,
  formatDate,
  greeting,
  money,
  monthStart,
} from "../../utils/constants";
import { colors } from "../../theme";

export default function ReceiptsListScreen({ navigation }) {
  const [receipts, setReceipts] = useState(null);
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    try {
      setError(null);
      const [r, p] = await Promise.all([
        listReceipts(),
        getProfile().catch(() => null),
      ]);
      setReceipts(r);
      setProfile(p);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const month = useMemo(() => {
    const from = monthStart();
    const list = (receipts ?? []).filter((r) => r.purchase_date >= from);
    return {
      total: list.reduce((s, r) => s + Number(r.total), 0),
      saved: list.reduce((s, r) => s + Number(r.discount_total || 0), 0),
      count: list.length,
    };
  }, [receipts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q
      ? (receipts ?? []).filter((r) => r.store.toLowerCase().includes(q))
      : (receipts ?? []);
  }, [receipts, query]);

  if (error && !receipts) return <ErrorView message={error} onRetry={load} />;

  if (!receipts) return <Loading />;

  const budget = Number(profile?.monthly_budget || 0);
  const firstName = profile?.full_name?.split(" ")[0];

  const header = (
    <View>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          marginBottom: 32,
          marginTop: 2,
        }}
      >
        <View
          style={{
            flex: 1,
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Text style={[styles.h2, { fontSize: 22 }]}>Billio</Text>
          <Text style={styles.muted}>
            {greeting()}
            {firstName ? `, ${firstName}` : ""} 👋
          </Text>
        </View>
      </View>

      <View
        style={{
          backgroundColor: colors.primary,
          borderRadius: 24,
          padding: 20,
        }}
      >
        <Text style={{ color: colors.primarySoft, fontWeight: "600" }}>
          Похарчено този месец
        </Text>
        <Text
          style={{
            color: colors.white,
            fontSize: 38,
            fontWeight: "800",
            marginVertical: 4,
            letterSpacing: -1,
          }}
        >
          {money(month.total)}
        </Text>
        <Text
          style={{ color: colors.primarySoft, marginBottom: budget ? 12 : 0 }}
        >
          {month.count} покупки · спестени {money(month.saved)} от отстъпки
        </Text>
        {budget ? (
          <>
            <Progress
              value={month.total / budget}
              color={month.total > budget ? colors.danger : colors.accent}
            />
            <Text
              style={{ color: colors.primarySoft, marginTop: 6, fontSize: 13 }}
            >
              {month.total > budget
                ? `Над бюджета с ${money(month.total - budget)}`
                : `Остават ${money(budget - month.total)} от бюджет ${money(budget)}`}
            </Text>
          </>
        ) : null}
      </View>

      <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
        <Button
          title="Сканирай"
          icon="📸"
          variant="secondary"
          style={{ flex: 1 }}
          onPress={() => navigation.navigate("ScanReceipt")}
        />
        <Button
          title="Ръчно"
          icon="✍️"
          variant="secondary"
          style={{ flex: 1 }}
          onPress={() => navigation.navigate("ReceiptForm")}
        />
      </View>

      {receipts.length ? (
        <>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="🔎  Търси по магазин"
            placeholderTextColor={colors.muted}
            style={[styles.input, { marginTop: 18 }]}
          />
          <Text style={[styles.h2, { marginTop: 20, marginBottom: 10 }]}>
            Последни покупки
          </Text>
        </>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={["top"]}>
      <FlatList
        data={filtered}
        keyExtractor={(r) => r.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        ListHeaderComponent={header}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
        ListEmptyComponent={
          <Empty
            title={query ? "Няма съвпадения" : "Още няма покупки"}
            subtitle="Снимай първата си касова бележка – Billio ще разчете артикулите вместо теб."
          />
        }
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item }) => {
          const cat = categoryOf(item.category);
          return (
            <Pressable
              onPress={() =>
                navigation.navigate("ReceiptDetails", { id: item.id })
              }
              style={({ pressed }) => [
                {
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  backgroundColor: colors.card,
                  borderRadius: 18,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: colors.line,
                },
                pressed && { opacity: 0.8 },
              ]}
            >
              <View
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 14,
                  backgroundColor: cat.color + "22",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ fontSize: 22 }}>{cat.icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{ fontSize: 16, fontWeight: "700", color: colors.ink }}
                  numberOfLines={1}
                >
                  {item.store}
                </Text>
                <Text style={styles.muted}>
                  {formatDate(item.purchase_date)} ·{" "}
                  {item.receipt_items?.[0]?.count ?? 0} арт.
                </Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text
                  style={{ fontSize: 16, fontWeight: "800", color: colors.ink }}
                >
                  {money(item.total)}
                </Text>
                {Number(item.discount_total) > 0 ? (
                  <Text
                    style={{
                      color: colors.success,
                      fontSize: 12,
                      fontWeight: "700",
                    }}
                  >
                    −{money(item.discount_total)}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}
