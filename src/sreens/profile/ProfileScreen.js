import { useCallback, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useAuth } from "../../context/AuthContext";
import {
  allTimeSummary,
  getProfile,
  listCards,
  toNum,
  updateProfile,
} from "../../lib/api";
import {
  Button,
  Card,
  ErrorView,
  Field,
  Loading,
  Progress,
  SectionTitle,
  Stat,
  styles,
} from "../../components/ui";
import { money, monthStart } from "../../utils/constants";
import { colors } from "../../theme";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

const AVATARS = ["🐷", "🦊", "🐻", "🐼", "🐨", "🦁", "🐸", "🐙", "🦄", "😎"];

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState(null);
  const [summary, setSummary] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [p, r, c] = await Promise.all([
        getProfile(),
        allTimeSummary(),
        listCards(),
      ]);
      setProfile(p);
      const month = r.filter((x) => x.purchase_date >= monthStart());
      setSummary({
        receipts: r.length,
        total: r.reduce((a, x) => a + Number(x.total), 0),
        saved: r.reduce((a, x) => a + Number(x.discount_total || 0), 0),
        stores: new Set(r.map((x) => x.store.toLowerCase())).size,
        cards: c.length,
        month: month.reduce((a, x) => a + Number(x.total), 0),
      });
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const startEdit = () => {
    setForm({
      full_name: profile.full_name ?? "",
      avatar_emoji: profile.avatar_emoji,
      city: profile.city ?? "",
      phone: profile.phone ?? "",
      monthly_budget: profile.monthly_budget
        ? String(profile.monthly_budget)
        : "",
      savings_goal: profile.savings_goal ? String(profile.savings_goal) : "",
    });
    setEditing(true);
  };

  const save = async () => {
    if (form.full_name.trim().length < 2)
      return Alert.alert("Името е твърде кратко");

    if (form.phone && !/^[+\d\s-]{6,20}$/.test(form.phone))
      return Alert.alert("Невалиден телефон");

    try {
      setSaving(true);
      setProfile(
        await updateProfile({
          full_name: form.full_name.trim(),
          avatar_emoji: form.avatar_emoji,
          city: form.city.trim() || null,
          phone: form.phone.trim() || null,
          monthly_budget: Math.max(0, toNum(form.monthly_budget)),
          savings_goal: Math.max(0, toNum(form.savings_goal)),
        }),
      );
      setEditing(false);
    } catch (e) {
      Alert.alert("Неуспешен запис", e.message);
    } finally {
      setSaving(false);
    }
  };

  const logout = () =>
    Alert.alert("Изход", "Сигурни ли сте?", [
      { text: "Отказ", style: "cancel" },
      { text: "Изход", style: "destructive", onPress: () => signOut() },
    ]);

  if (error) return <ErrorView message={error} onRetry={load} />;

  if (!profile || !summary) return <Loading />;

  const name =
    profile.full_name || user?.user_metadata?.full_name || "Потребител";
  const goal = Number(profile.savings_goal || 0);
  const budget = Number(profile.monthly_budget || 0);
  const badges = [
    { icon: "🧾", title: "Първа бележка", done: summary.receipts >= 1 },
    { icon: "📚", title: "25 бележки", done: summary.receipts >= 25 },
    { icon: "💳", title: "3 карти", done: summary.cards >= 3 },
    { icon: "🎯", title: "Бюджет", done: budget > 0 },
    { icon: "🎉", title: "Спестени 20 €", done: summary.saved >= 20 },
    { icon: "🛒", title: "5 магазина", done: summary.stores >= 5 },
  ];

  return (
    <KeyboardAwareScrollView
      bottomOffset={40}
      style={styles.screen}
      contentContainerStyle={{ padding: 16, paddingBottom: 120 }}
      keyboardShouldPersistTaps="handled"
    >
      <View
        style={{
          backgroundColor: colors.primary,
          borderRadius: 24,
          padding: 22,
          alignItems: "center",
        }}
      >
        <View
          style={{
            width: 88,
            height: 88,
            borderRadius: 44,
            backgroundColor: colors.accent,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 46 }}>{profile.avatar_emoji}</Text>
        </View>
        <Text
          style={{
            color: colors.white,
            fontSize: 22,
            fontWeight: "800",
            marginTop: 12,
          }}
        >
          {name}
        </Text>
        <Text style={{ color: colors.primarySoft }}>{user?.email}</Text>
        <Text style={{ color: colors.primarySoft, marginTop: 4, fontSize: 13 }}>
          {profile.city ? `📍 ${profile.city} · ` : ""}В Billio от{" "}
          {new Date(user?.created_at).toLocaleDateString("bg-BG")}
        </Text>
      </View>

      <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
        <Stat icon="🧾" label="Бележки" value={String(summary.receipts)} />
        <Stat icon="💳" label="Карти" value={String(summary.cards)} />
        <Stat
          icon="🎉"
          label="Спестени"
          value={money(summary.saved)}
        />
      </View>

      <SectionTitle>Цели</SectionTitle>
      <Card style={{ gap: 14 }}>
        <View>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginBottom: 6,
            }}
          >
            <Text style={{ fontWeight: "700", color: colors.ink }}>
              🎯 Месечен бюджет
            </Text>
            <Text style={styles.muted}>
              {budget
                ? `${money(summary.month)} / ${money(budget)}`
                : "не е зададен"}
            </Text>
          </View>
          <Progress
            value={budget ? summary.month / budget : 0}
            color={summary.month > budget ? colors.danger : colors.primary}
          />
        </View>
        <View>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              marginBottom: 6,
            }}
          >
            <Text style={{ fontWeight: "700", color: colors.ink }}>
              🐷 Спестявания от отстъпки
            </Text>
            <Text style={styles.muted}>
              {goal
                ? `${money(summary.saved)} / ${money(goal)}`
                : "не е зададена"}
            </Text>
          </View>
          <Progress
            value={goal ? summary.saved / goal : 0}
            color={colors.accent}
          />
        </View>
      </Card>

      <SectionTitle>Постижения</SectionTitle>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
        {badges.map((b) => (
          <View
            key={b.title}
            style={{
              width: "31%",
              flexGrow: 1,
              backgroundColor: b.done ? colors.accentSoft : colors.card,
              borderRadius: 16,
              padding: 12,
              alignItems: "center",
              borderWidth: 1,
              borderColor: b.done ? colors.accent : colors.line,
              opacity: b.done ? 1 : 0.55,
            }}
          >
            <Text style={{ fontSize: 26 }}>{b.done ? b.icon : "🔒"}</Text>
            <Text
              style={{
                fontSize: 12,
                fontWeight: "700",
                color: colors.ink,
                marginTop: 4,
                textAlign: "center",
              }}
            >
              {b.title}
            </Text>
          </View>
        ))}
      </View>

      <SectionTitle
        right={
          !editing ? (
            <Text
              onPress={startEdit}
              style={{ color: colors.primary, fontWeight: "800" }}
            >
              ✏️ Редактирай
            </Text>
          ) : null
        }
      >
        Лични данни
      </SectionTitle>
      {editing ? (
        <Card>
          <Text style={styles.label}>Аватар</Text>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 8,
              marginBottom: 14,
            }}
          >
            {AVATARS.map((a) => (
              <Pressable
                key={a}
                onPress={() => setForm((f) => ({ ...f, avatar_emoji: a }))}
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor:
                    form.avatar_emoji === a ? colors.accent : colors.bg,
                }}
              >
                <Text style={{ fontSize: 22 }}>{a}</Text>
              </Pressable>
            ))}
          </View>
          <Field
            label="Име"
            value={form.full_name}
            onChangeText={(v) => setForm((f) => ({ ...f, full_name: v }))}
          />
          <Field
            label="Град"
            value={form.city}
            onChangeText={(v) => setForm((f) => ({ ...f, city: v }))}
          />
          <Field
            label="Телефон"
            keyboardType="phone-pad"
            value={form.phone}
            onChangeText={(v) => setForm((f) => ({ ...f, phone: v }))}
          />
          <Field
            label="Месечен бюджет (€)"
            keyboardType="decimal-pad"
            value={form.monthly_budget}
            onChangeText={(v) => setForm((f) => ({ ...f, monthly_budget: v }))}
            hint="Ще ти показваме колко остава до края на месеца"
          />
          <Field
            label="Цел за спестяване (€)"
            keyboardType="decimal-pad"
            value={form.savings_goal}
            onChangeText={(v) => setForm((f) => ({ ...f, savings_goal: v }))}
          />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Button
              title="Отказ"
              variant="ghost"
              style={{ flex: 1 }}
              onPress={() => setEditing(false)}
            />
            <Button
              title="Запази"
              style={{ flex: 1 }}
              onPress={save}
              loading={saving}
            />
          </View>
        </Card>
      ) : (
        <Card style={{ gap: 10 }}>
          {[
            ["👤", "Име", name],
            ["📍", "Град", profile.city],
            ["📞", "Телефон", profile.phone],
            ["✉️", "Имейл", user?.email],
            ["💶", "Общо похарчено", money(summary.total)],
          ].map(([i, l, v]) => (
            <View
              key={l}
              style={{ flexDirection: "row", alignItems: "center" }}
            >
              <Text style={{ width: 28, fontSize: 16 }}>{i}</Text>
              <Text style={[styles.muted, { flex: 1 }]}>{l}</Text>
              <Text style={{ color: colors.ink, fontWeight: "600" }}>
                {v || "—"}
              </Text>
            </View>
          ))}
        </Card>
      )}

      <Button
        title="Изход от профила"
        variant="danger"
        onPress={logout}
        style={{ marginTop: 22 }}
      />
      <Text
        style={[
          styles.muted,
          { textAlign: "center", marginTop: 14, fontSize: 12 },
        ]}
      >
        Billio v3.0
      </Text>
    </KeyboardAwareScrollView>
  );
}
