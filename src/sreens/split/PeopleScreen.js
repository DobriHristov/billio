import { useCallback, useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  addPerson,
  deleteGroup,
  deletePerson,
  listGroups,
  listPeople,
  saveGroup,
  splitReceipts,
} from "../../lib/api";
import { Button, Card, Empty, SectionTitle, styles } from "../../components/ui";
import Avatar from "../../components/Avatar";
import { splitReceipt } from "../../utils/split";
import { formatDate, money } from "../../utils/constants";
import { colors, personColors } from "../../theme";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

export default function PeopleScreen() {
  const insets = useSafeAreaInsets();
  const [people, setPeople] = useState([]);
  const [groups, setGroups] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [name, setName] = useState("");
  const [groupName, setGroupName] = useState("");
  const [groupSel, setGroupSel] = useState([]);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, g, r] = await Promise.all([
        listPeople(),
        listGroups(),
        splitReceipts(),
      ]);
      setPeople(p);
      setGroups(g);
      setReceipts(r);
    } catch (e) {
      Alert.alert("Грешка", e.message);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const totals = useMemo(() => {
    const t = {};

    for (const r of receipts) {
      const ids = r.receipt_participants.map((x) => x.person_id);
      const s = r.receipt_items.length
        ? splitReceipt(r.receipt_items, ids)
        : Object.fromEntries(ids.map((id) => [id, r.total / ids.length]));
      for (const [pid, amt] of Object.entries(s)) {
        t[pid] ??= { sum: 0, list: [] };
        t[pid].sum += amt;
        t[pid].list.push({ r, amt });
      }
    }
    return t;
  }, [receipts]);

  const add = async () => {
    if (!name.trim()) return;

    try {
      await addPerson(name, personColors[people.length % personColors.length]);
      setName("");
      load();
    } catch (e) {
      Alert.alert("Грешка", e.message);
    }
  };

  const removePerson = (p) =>
    Alert.alert("Изтриване", `Да изтрия ли ${p.name}?`, [
      { text: "Отказ", style: "cancel" },
      {
        text: "Изтрий",
        style: "destructive",
        onPress: async () => {
          await deletePerson(p.id);
          load();
        },
      },
    ]);

  const submitGroup = async () => {
    if (!groupName.trim() || !groupSel.length)
      return Alert.alert("Група", "Въведи име и избери поне един човек.");

    try {
      await saveGroup(editing, groupName, groupSel);
      setGroupName("");
      setGroupSel([]);
      setEditing(null);
      load();
    } catch (e) {
      Alert.alert("Грешка", e.message);
    }
  };

  const editGroup = (g) => {
    setEditing(g.id);
    setGroupName(g.name);
    setGroupSel(g.split_group_members.map((m) => m.person_id));
  };

  const removeGroup = (g) =>
    Alert.alert("Изтриване", `Да изтрия ли групата „${g.name}“?`, [
      { text: "Отказ", style: "cancel" },
      {
        text: "Изтрий",
        style: "destructive",
        onPress: async () => {
          await deleteGroup(g.id);
          load();
        },
      },
    ]);

  return (
    <KeyboardAwareScrollView
      bottomOffset={40}
      style={styles.screen}
      contentContainerStyle={{ padding: 16, paddingBottom: 40 + insets.bottom }}
      keyboardShouldPersistTaps="handled"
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
      <View style={{ marginTop: -22 }}>
        <SectionTitle>Хора</SectionTitle>
      </View>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Име на човек"
          placeholderTextColor={colors.muted}
          onSubmitEditing={add}
          style={[styles.input, { flex: 1 }]}
        />
        <Button title="Добави" onPress={add} />
      </View>
      {people.length === 0 ? (
        <Empty
          icon="👥"
          title="Още няма хора"
          subtitle="Добави приятели, за да делите сметки и да виждате кой колко е похарчил."
        />
      ) : (
        <Card style={{ paddingVertical: 4 }}>
          {people.map((p, i) => {
            const t = totals[p.id];
            return (
              <View
                key={p.id}
                style={{
                  borderTopWidth: i ? 1 : 0,
                  borderTopColor: colors.line,
                }}
              >
                <Pressable
                  onPress={() => setOpen(open === p.id ? null : p.id)}
                  onLongPress={() => removePerson(p)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                    paddingVertical: 12,
                  }}
                >
                  <Avatar person={p} size={42} />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontWeight: "700",
                        color: colors.ink,
                        fontSize: 16,
                      }}
                    >
                      {p.name}
                    </Text>
                    <Text style={styles.muted}>
                      {t ? `${t.list.length} сметки` : "Няма сметки"}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontWeight: "800",
                      fontSize: 17,
                      color: colors.primary,
                    }}
                  >
                    {money(t?.sum ?? 0)}
                  </Text>
                </Pressable>
                {open === p.id && t
                  ? t.list.map(({ r, amt }) => (
                      <View
                        key={r.id}
                        style={{
                          flexDirection: "row",
                          paddingLeft: 54,
                          paddingBottom: 8,
                        }}
                      >
                        <Text style={[styles.muted, { flex: 1 }]}>
                          {r.store} · {formatDate(r.purchase_date)}
                        </Text>
                        <Text style={{ color: colors.ink, fontWeight: "600" }}>
                          {money(amt)}
                        </Text>
                      </View>
                    ))
                  : null}
              </View>
            );
          })}
        </Card>
      )}

      {people.length ? (
        <Text
          style={[
            styles.muted,
            {
              fontSize: 12,
              marginTop: 6,
              paddingBottom: groups.length ? 0 : 22,
            },
          ]}
        >
          Задръж върху човек, за да го изтриеш.
        </Text>
      ) : null}

      {groups.length ? (
        <>
          <SectionTitle>Групи</SectionTitle>
          {groups.map((g) => (
            <Card
              key={g.id}
              style={{
                marginBottom: 10,
                flexDirection: "row",
                alignItems: "center",
              }}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={{ fontWeight: "800", color: colors.ink, fontSize: 16 }}
                >
                  👥 {g.name}
                </Text>
                <Text style={styles.muted} numberOfLines={1}>
                  {g.split_group_members
                    .map((m) => people.find((p) => p.id === m.person_id)?.name)
                    .filter(Boolean)
                    .join(", ")}
                </Text>
              </View>
              <Pressable onPress={() => editGroup(g)} hitSlop={10}>
                <Text style={{ fontSize: 18, marginHorizontal: 8 }}>✏️</Text>
              </Pressable>
              <Pressable onPress={() => removeGroup(g)} hitSlop={10}>
                <Text style={{ fontSize: 18 }}>🗑</Text>
              </Pressable>
            </Card>
          ))}
        </>
      ) : null}

      {people.length ? (
        <Card>
          <Text style={[styles.h2, { marginBottom: 10 }]}>
            {editing ? "Редакция на група" : "Нова група"}
          </Text>
          <TextInput
            value={groupName}
            onChangeText={setGroupName}
            placeholder="напр. Съквартиранти"
            placeholderTextColor={colors.muted}
            style={[styles.input, { marginBottom: 12 }]}
          />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {people.map((p) => {
              const on = groupSel.includes(p.id);
              return (
                <Pressable
                  key={p.id}
                  onPress={() =>
                    setGroupSel((s) =>
                      on ? s.filter((x) => x !== p.id) : [...s, p.id],
                    )
                  }
                  style={[styles.chip, on && styles.chipActive]}
                >
                  <Text
                    style={[styles.chipText, on && { color: colors.white }]}
                  >
                    {p.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Button
            title={editing ? "Запази групата" : "Създай група"}
            onPress={submitGroup}
            style={{ marginTop: 14 }}
          />
        </Card>
      ) : null}
    </KeyboardAwareScrollView>
  );
}
