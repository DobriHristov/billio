import { useCallback, useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { getProfile, receiptsInPeriod } from "../../lib/api";
import {
  Card,
  Chips,
  Empty,
  ErrorView,
  Loading,
  Progress,
  SectionTitle,
  Stat,
  styles,
} from "../../components/ui";
import {
  categoryOf,
  formatDate,
  money,
  toISODate,
} from "../../utils/constants";
import { colors } from "../../theme";

const PERIODS = [
  { key: "week", label: "7 дни" },
  { key: "month", label: "Този месец" },
  { key: "last", label: "Мин. месец" },
  { key: "quarter", label: "3 месеца" },
  { key: "year", label: "Година" },
  { key: "custom", label: "Период…" },
];

function rangeFor(key) {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();

  switch (key) {
    case "week":
      return [new Date(now.getTime() - 6 * 864e5), now];
    case "last":
      return [new Date(y, m - 1, 1), new Date(y, m, 0)];
    case "quarter":
      return [new Date(y, m - 2, 1), now];
    case "year":
      return [new Date(y, 0, 1), now];
    default:
      return [new Date(y, m, 1), now];
  }
}

const WEEKDAYS = ["Нд", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];

export default function StatsScreen() {
  const [period, setPeriod] = useState("month");
  const [custom, setCustom] = useState(rangeFor("month"));
  const [picker, setPicker] = useState(null);
  const [data, setData] = useState(null);
  const [budget, setBudget] = useState(0);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const [from, to] = period === "custom" ? custom : rangeFor(period);
  const fromIso = toISODate(from);
  const toIso = toISODate(to);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [r, p] = await Promise.all([
        receiptsInPeriod(fromIso, toIso),
        getProfile().catch(() => null),
      ]);
      setData(r);
      setBudget(Number(p?.monthly_budget || 0));
    } catch (e) {
      setError(e.message);
    }
  }, [fromIso, toIso]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const s = useMemo(() => {
    if (!data) return null;

    const total = data.reduce((a, r) => a + Number(r.total), 0);
    const saved = data.reduce((a, r) => a + Number(r.discount_total || 0), 0);
    const byCat = {};
    const byStore = {};
    const byItem = {};
    const byDay = Array(7).fill(0);

    data.forEach((r) => {
      byStore[r.store] = (byStore[r.store] || 0) + Number(r.total);
      byDay[new Date(r.purchase_date).getDay()] += Number(r.total);

      if (r.receipt_items.length) {
        r.receipt_items.forEach((it) => {
          const v = Math.max(
            0,
            it.quantity * it.price - Number(it.discount || 0),
          );
          byCat[it.category] = (byCat[it.category] || 0) + v;
          const k = it.name.trim().toLowerCase();
          byItem[k] = byItem[k] || { name: it.name, total: 0, count: 0 };
          byItem[k].total += v;
          byItem[k].count += Number(it.quantity);
        });
      } else {
        byCat[r.category] = (byCat[r.category] || 0) + Number(r.total);
      }
    });

    const days = Math.max(1, Math.round((to - from) / 864e5) + 1);
    const sort = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]);

    return {
      total,
      saved,
      count: data.length,
      avg: data.length ? total / data.length : 0,
      perDay: total / days,
      cats: sort(byCat),
      stores: sort(byStore).slice(0, 5),
      byDay,
      items: Object.values(byItem)
        .sort((a, b) => b.total - a.total)
        .slice(0, 5),
      card: data
        .filter((r) => r.paid_by_card)
        .reduce((a, r) => a + Number(r.total), 0),
    };
  }, [data, from, to]);

  if (error) return <ErrorView message={error} onRetry={load} />;

  const maxDay = s ? Math.max(...s.byDay, 1) : 1;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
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
    >
      {!s ? (
        <Loading />
      ) : (
        <>
          <View
            style={{
              backgroundColor: colors.primary,
              borderRadius: 24,
              padding: 20,
            }}
          >
            <Text style={{ color: colors.primarySoft, fontWeight: "600" }}>
              {formatDate(fromIso)} – {formatDate(toIso)}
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
              {money(s.total)}
            </Text>

            <Text
              style={{
                color: colors.primarySoft,
                marginBottom: budget && period === "month" ? 12 : 0,
              }}
            >
              {s.count} покупки · {money(s.perDay)} на ден
            </Text>

            {budget && period === "month" ? (
              <>
                <Progress
                  value={s.total / budget}
                  color={s.total > budget ? colors.danger : colors.accent}
                />
                <Text
                  style={{
                    color: colors.primarySoft,
                    marginTop: 6,
                    fontSize: 13,
                  }}
                >
                  {s.total > budget
                    ? `Над бюджета с ${money(s.total - budget)}`
                    : `Остават ${money(budget - s.total)} от бюджет ${money(budget)}`}
                </Text>
              </>
            ) : null}
          </View>

          <View style={{ marginTop: 15 }}>
            <Chips
              options={PERIODS}
              value={period}
              onChange={(k) => {
                setPeriod(k);
                if (k === "custom") setPicker(0);
              }}
            />

            {period === "custom" ? (
              <View style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}>
                {[0, 1].map((i) => (
                  <Pressable
                    key={i}
                    onPress={() => setPicker(i)}
                    style={[styles.input, { flex: 1 }]}
                  >
                    <Text style={styles.label}>{i ? "До" : "От"}</Text>
                    <Text style={{ color: colors.ink, fontSize: 16 }}>
                      📅 {formatDate(toISODate(custom[i]))}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            {picker !== null ? (
              <DateTimePicker
                value={custom[picker]}
                mode="date"
                maximumDate={new Date()}
                onChange={(e, d) => {
                  const i = picker;
                  setPicker(Platform.OS === "ios" ? i : null);
                  if (d) {
                    setCustom((c) =>
                      i === 0
                        ? [d, d > c[1] ? d : c[1]]
                        : [d < c[0] ? d : c[0], d],
                    );
                  }
                }}
              />
            ) : null}
          </View>

          <View style={{ flexDirection: "row", gap: 10, marginTop: 0 }}>
            <Stat icon="🧾" label="Средно на бележка" value={money(s.avg)} />
            <Stat icon="🎉" label="Спестени" value={money(s.saved)} />
          </View>
          <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
            <Stat icon="💳" label="С карта" value={money(s.card)} />
            <Stat icon="💶" label="В брой" value={money(s.total - s.card)} />
          </View>

          {s.count === 0 ? (
            <Empty
              icon="📊"
              title="Няма покупки за периода"
              subtitle="Избери друг период или добави бележка."
            />
          ) : (
            <>
              <SectionTitle>За какво харча</SectionTitle>
              <Card>
                <View
                  style={{
                    flexDirection: "row",
                    height: 14,
                    borderRadius: 7,
                    overflow: "hidden",
                    marginBottom: 14,
                  }}
                >
                  {s.cats.map(([k, v]) => (
                    <View
                      key={k}
                      style={{ flex: v, backgroundColor: categoryOf(k).color }}
                    />
                  ))}
                </View>
                {s.cats.map(([k, v]) => {
                  const c = categoryOf(k);
                  return (
                    <View
                      key={k}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        paddingVertical: 7,
                      }}
                    >
                      <Text style={{ fontSize: 18, width: 30 }}>{c.icon}</Text>
                      <Text
                        style={{
                          flex: 1,
                          color: colors.ink,
                          fontWeight: "600",
                        }}
                      >
                        {c.label}
                      </Text>
                      <Text style={[styles.muted, { marginRight: 10 }]}>
                        {Math.round((v / s.total) * 100)}%
                      </Text>
                      <Text style={{ fontWeight: "800", color: colors.ink }}>
                        {money(v)}
                      </Text>
                    </View>
                  );
                })}
              </Card>

              <SectionTitle>По дни от седмицата</SectionTitle>
              <Card
                style={{
                  flexDirection: "row",
                  alignItems: "flex-end",
                  justifyContent: "space-between",
                  height: 170,
                }}
              >
                {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                  <View key={d} style={{ alignItems: "center", flex: 1 }}>
                    <View
                      style={{
                        width: 22,
                        height: Math.max(4, (s.byDay[d] / maxDay) * 110),
                        borderRadius: 8,
                        backgroundColor:
                          s.byDay[d] === maxDay
                            ? colors.accent
                            : colors.primary,
                      }}
                    />
                    <Text
                      style={[styles.muted, { fontSize: 12, marginTop: 6 }]}
                    >
                      {WEEKDAYS[d]}
                    </Text>
                  </View>
                ))}
              </Card>

              <SectionTitle>Топ магазини</SectionTitle>
              <Card>
                {s.stores.map(([name, v], i) => (
                  <View key={name} style={{ paddingVertical: 7 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        marginBottom: 5,
                      }}
                    >
                      <Text style={{ color: colors.ink, fontWeight: "600" }}>
                        {i + 1}. {name}
                      </Text>
                      <Text style={{ fontWeight: "800", color: colors.ink }}>
                        {money(v)}
                      </Text>
                    </View>
                    <Progress value={v / s.stores[0][1]} height={6} />
                  </View>
                ))}
              </Card>

              {s.items.length ? (
                <>
                  <SectionTitle>Най-скъпи артикули</SectionTitle>
                  <Card>
                    {s.items.map((it) => (
                      <View
                        key={it.name}
                        style={{ flexDirection: "row", paddingVertical: 7 }}
                      >
                        <Text
                          style={{ flex: 1, color: colors.ink }}
                          numberOfLines={1}
                        >
                          {it.name}
                        </Text>
                        <Text style={[styles.muted, { marginRight: 10 }]}>
                          ×{Number(it.count.toFixed(2))}
                        </Text>
                        <Text style={{ fontWeight: "800", color: colors.ink }}>
                          {money(it.total)}
                        </Text>
                      </View>
                    ))}
                  </Card>
                </>
              ) : null}
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}
