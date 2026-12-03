import { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  addPerson,
  getParticipants,
  getReceipt,
  listGroups,
  listPeople,
  saveSplit,
} from "../../lib/api";
import {
  Button,
  Card,
  ErrorView,
  Loading,
  SectionTitle,
  styles,
} from "../../components/ui";
import Avatar from "../../components/Avatar";
import { lineTotal, peopleOf, splitReceipt } from "../../utils/split";
import { AvatarStack, LinePeople } from "../../components/SplitPeople";
import { money } from "../../utils/constants";
import { colors, personColors } from "../../theme";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

export default function SplitBillScreen({ route, navigation }) {
  const { id } = route.params;
  const insets = useSafeAreaInsets();
  const [receipt, setReceipt] = useState(null);
  const [people, setPeople] = useState([]);
  const [groups, setGroups] = useState([]);
  const [selected, setSelected] = useState([]);
  const [assign, setAssign] = useState({});
  const [newName, setNewName] = useState("");
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [openItem, setOpenItem] = useState(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [r, p, g, part] = await Promise.all([
        getReceipt(id),
        listPeople(),
        listGroups(),
        getParticipants(id),
      ]);
      setReceipt(r);
      setPeople(p);
      setGroups(g);
      setSelected(part);
      setAssign(
        Object.fromEntries(r.receipt_items.map((it) => [it.id, peopleOf(it)])),
      );
    } catch (e) {
      setError(e.message);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const shares = useMemo(
    () =>
      receipt ? splitReceipt(receipt.receipt_items, selected, assign) : {},
    [receipt, selected, assign],
  );

  const byId = Object.fromEntries(people.map((p) => [p.id, p]));

  const toggle = (pid) =>
    setSelected((s) =>
      s.includes(pid) ? s.filter((x) => x !== pid) : [...s, pid],
    );

  const applyGroup = (g) =>
    setSelected((s) => [
      ...new Set([...s, ...g.split_group_members.map((m) => m.person_id)]),
    ]);

  const add = async () => {
    if (!newName.trim()) return;

    try {
      const p = await addPerson(
        newName,
        personColors[people.length % personColors.length],
      );
      setPeople((x) => [...x, p]);
      setSelected((s) => [...s, p.id]);
      setNewName("");
    } catch (e) {
      Alert.alert("Грешка", e.message);
    }
  };

  const save = async () => {
    try {
      setSaving(true);
      await saveSplit(id, selected, assign);
      navigation.goBack();
    } catch (e) {
      Alert.alert("Грешка", e.message);
      setSaving(false);
    }
  };

  if (error) return <ErrorView message={error} onRetry={load} />;

  if (!receipt) return <Loading />;

  return (
    <KeyboardAwareScrollView
      bottomOffset={40}
      style={styles.screen}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 + insets.bottom }}
      keyboardShouldPersistTaps="handled"
    >
      <Card style={{ backgroundColor: colors.primary }}>
        <Text style={{ color: colors.white, opacity: 0.8, fontWeight: "600" }}>
          {receipt.store}
        </Text>
        <Text
          style={{
            color: colors.white,
            fontSize: 30,
            fontWeight: "800",
            marginTop: 4,
          }}
        >
          {money(receipt.total)}
        </Text>
        <Text style={{ color: colors.white, opacity: 0.8, marginTop: 4 }}>
          {selected.length
            ? `Дели се между ${selected.length} души`
            : "Избери кой участва в сметката"}
        </Text>
      </Card>

      {groups.length ? (
        <>
          <SectionTitle>Групи</SectionTitle>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {groups.map((g) => (
              <Pressable
                key={g.id}
                onPress={() => applyGroup(g)}
                style={[styles.chip, { flexDirection: "row" }]}
              >
                <Text style={styles.chipText}>
                  👥 {g.name} · {g.split_group_members.length}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      ) : null}

      <SectionTitle
        right={
          <Pressable onPress={() => navigation.navigate("People")}>
            <Text style={{ color: colors.primary, fontWeight: "700" }}>
              Управление
            </Text>
          </Pressable>
        }
      >
        Участници
      </SectionTitle>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
        {people.map((p) => (
          <Pressable
            key={p.id}
            onPress={() => toggle(p.id)}
            style={{ alignItems: "center", width: 64 }}
          >
            <Avatar person={p} size={50} active={selected.includes(p.id)} />
            <Text
              numberOfLines={1}
              style={{
                fontSize: 12,
                marginTop: 4,
                color: selected.includes(p.id) ? colors.ink : colors.muted,
                fontWeight: "600",
              }}
            >
              {p.name}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: "row", gap: 8, marginTop: 14 }}>
        <TextInput
          value={newName}
          onChangeText={setNewName}
          placeholder="Добави човек…"
          placeholderTextColor={colors.muted}
          onSubmitEditing={add}
          style={[styles.input, { flex: 1 }]}
        />
        <Button title="+" onPress={add} style={{ paddingHorizontal: 20 }} />
      </View>

      {selected.length ? (
        <>
          <SectionTitle>Артикули</SectionTitle>
          <Text style={[styles.muted, { marginBottom: 10 }]}>
            Докосни ред и избери един или няколко души – сумата се дели между
            тях. „Всички“ се дели поравно.
          </Text>
          <Card style={{ paddingVertical: 4 }}>
            {receipt.receipt_items.map((it, i) => {
              const ids = (assign[it.id] ?? []).filter((p) =>
                selected.includes(p),
              );
              const names = ids.map((p) => byId[p]?.name).filter(Boolean);
              return (
                <View
                  key={it.id}
                  style={{
                    paddingVertical: 12,
                    borderTopWidth: i ? 1 : 0,
                    borderTopColor: colors.line,
                  }}
                >
                  <Pressable
                    onPress={() =>
                      setOpenItem(openItem === it.id ? null : it.id)
                    }
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 12,
                    }}
                  >
                    <AvatarStack people={people} ids={ids} size={32} />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{ color: colors.ink, fontWeight: "600" }}
                        numberOfLines={1}
                      >
                        {it.name}
                      </Text>
                      <Text style={styles.muted} numberOfLines={1}>
                        {names.length ? names.join(", ") : "Всички"}
                      </Text>
                    </View>
                    <Text style={{ fontWeight: "700", color: colors.ink }}>
                      {money(lineTotal(it))}
                    </Text>
                  </Pressable>
                  {openItem === it.id ? (
                    <LinePeople
                      people={people}
                      selected={selected}
                      value={ids}
                      onChange={(v) => setAssign((a) => ({ ...a, [it.id]: v }))}
                    />
                  ) : null}
                </View>
              );
            })}
            {receipt.receipt_items.length === 0 ? (
              <Text style={[styles.muted, { padding: 12 }]}>
                Бележката няма артикули – сумата се дели поравно.
              </Text>
            ) : null}
          </Card>

          <SectionTitle>Кой колко дължи</SectionTitle>
          <Card style={{ paddingVertical: 4 }}>
            {selected.map((pid, i) => {
              const amt = receipt.receipt_items.length
                ? shares[pid]
                : Math.round((receipt.total / selected.length) * 100) / 100;
              return (
                <View
                  key={pid}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                    paddingVertical: 12,
                    borderTopWidth: i ? 1 : 0,
                    borderTopColor: colors.line,
                  }}
                >
                  <Avatar person={byId[pid]} size={36} />
                  <Text
                    style={{ flex: 1, fontWeight: "700", color: colors.ink }}
                  >
                    {byId[pid]?.name}
                  </Text>
                  <Text
                    style={{
                      fontWeight: "800",
                      fontSize: 17,
                      color: colors.primary,
                    }}
                  >
                    {money(amt)}
                  </Text>
                </View>
              );
            })}
          </Card>
        </>
      ) : null}

      <Button
        title="Запази разделянето"
        onPress={save}
        loading={saving}
        style={{ marginTop: 22 }}
      />
    </KeyboardAwareScrollView>
  );
}
