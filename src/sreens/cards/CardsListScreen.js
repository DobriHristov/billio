import { useCallback, useState } from "react";
import { FlatList, Pressable, RefreshControl, Text, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { listCards } from "../../lib/api";
import { Button, Empty, ErrorView, Loading, styles } from "../../components/ui";
import LoyaltyCard from "../../components/LoyaltyCard";

export default function CardsListScreen({ navigation }) {
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      setCards(await listCards());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (loading) return <Loading />;

  if (error) return <ErrorView message={error} onRetry={load} />;

  return (
    <View style={styles.screen}>
      <FlatList
        data={cards}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        ListHeaderComponent={
          <View style={{ marginBottom: 16 }}>
            <Text style={[styles.muted, { marginBottom: 12 }]}>
              Всичките ти карти за отстъпки на едно място. Докосни карта, за да
              покажеш баркода на касата.
            </Text>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Button
                title="Сканирай"
                icon="📷"
                variant="secondary"
                style={{ flex: 1 }}
                onPress={() => navigation.navigate("ScanCard")}
              />
              <Button
                title="Ръчно"
                icon="＋"
                variant="secondary"
                style={{ flex: 1 }}
                onPress={() => navigation.navigate("CardForm")}
              />
            </View>
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
          />
        }
        ListEmptyComponent={
          <Empty
            icon="💳"
            title="Портфейлът е празен"
            subtitle="Добави Lidl Plus, Kaufland Card, Billa, карти от бензиностанции и други."
          />
        }
        renderItem={({ item, index }) => (
          <Pressable
            onPress={() => navigation.navigate("CardDetails", { id: item.id })}
            style={({ pressed }) => [
              { marginTop: index === 0 ? 0 : -70 },
              pressed && { transform: [{ translateY: -6 }] },
            ]}
          >
            <LoyaltyCard card={item} height={170} compact />
          </Pressable>
        )}
      />
    </View>
  );
}
