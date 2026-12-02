import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { addPerson } from "../lib/api";
import { Button, styles } from "./ui";
import Avatar from "./Avatar";
import { colors, personColors } from "../theme";

export function ParticipantsPicker({
  people,
  setPeople,
  groups,
  selected,
  setSelected,
}) {
  const [newName, setNewName] = useState("");

  const toggle = (pid) =>
    setSelected(
      selected.includes(pid)
        ? selected.filter((x) => x !== pid)
        : [...selected, pid],
    );

  const applyGroup = (g) =>
    setSelected([
      ...new Set([
        ...selected,
        ...g.split_group_members.map((m) => m.person_id),
      ]),
    ]);

  const add = async () => {
    if (!newName.trim()) return;
    try {
      const p = await addPerson(
        newName,
        personColors[people.length % personColors.length],
      );
      setPeople([...people, p]);
      setSelected([...selected, p.id]);
      setNewName("");
    } catch (e) {
      Alert.alert("Грешка", e.message);
    }
  };

  return (
    <View>
      {groups.length ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 12 }}
        >
          {groups.map((g) => (
            <Pressable
              key={g.id}
              onPress={() => applyGroup(g)}
              style={styles.chip}
            >
              <Text style={styles.chipText}>
                👥 {g.name} · {g.split_group_members.length}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
        {people.map((p) => (
          <Pressable
            key={p.id}
            onPress={() => toggle(p.id)}
            style={{ alignItems: "center", width: 64 }}
          >
            <Avatar person={p} size={46} active={selected.includes(p.id)} />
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
      <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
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
    </View>
  );
}

export function LinePeople({ people, selected, value = [], onChange }) {
  const byId = Object.fromEntries(people.map((p) => [p.id, p]));
  const toggle = (pid) =>
    onChange(
      value.includes(pid) ? value.filter((x) => x !== pid) : [...value, pid],
    );

  return (
    <View
      style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }}
    >
      <Pressable
        onPress={() => onChange([])}
        style={[
          styles.chip,
          !value.length && { backgroundColor: colors.primary },
        ]}
      >
        <Text
          style={[styles.chipText, !value.length && { color: colors.white }]}
        >
          👥 Всички
        </Text>
      </Pressable>
      {selected.map((pid) =>
        byId[pid] ? (
          <Pressable
            key={pid}
            onPress={() => toggle(pid)}
            style={[
              styles.chip,
              value.includes(pid) && {
                backgroundColor: byId[pid].color || colors.primary,
              },
            ]}
          >
            <Text
              style={[
                styles.chipText,
                value.includes(pid) && { color: colors.white },
              ]}
            >
              {byId[pid].name}
            </Text>
          </Pressable>
        ) : null,
      )}
    </View>
  );
}

export function AvatarStack({ people, ids, size = 30 }) {
  const byId = Object.fromEntries(people.map((p) => [p.id, p]));
  const list = ids.filter((i) => byId[i]);

  if (!list.length)
    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.primarySoft,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text>👥</Text>
      </View>
    );

  return (
    <View style={{ flexDirection: "row" }}>
      {list.slice(0, 3).map((pid, i) => (
        <View key={pid} style={{ marginLeft: i ? -size / 3 : 0 }}>
          <Avatar person={byId[pid]} size={size} />
        </View>
      ))}
    </View>
  );
}
