import { useCallback, useState } from "react";
import {
  Alert,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import * as Brightness from "expo-brightness";
import { deleteCard, getCard } from "../../lib/api";
import { Button, Card, ErrorView, Loading, styles } from "../../components/ui";
import Barcode from "../../components/Barcode";
import LoyaltyCard from "../../components/LoyaltyCard";
import { colors, shadow } from "../../theme";

export default function CardDetailsScreen({ route, navigation }) {
  const { id } = route.params;
  const { width } = useWindowDimensions();
  const [card, setCard] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const c = await getCard(id);
      setCard(c);
      navigation.setOptions({ title: c.brand });
    } catch (e) {
      setError(e.message);
    }
  }, [id, navigation]);

  useFocusEffect(
    useCallback(() => {
      load();
      let previous = null;
      (async () => {
        try {
          previous = await Brightness.getBrightnessAsync();
          await Brightness.setBrightnessAsync(1);
        } catch {
          /* not available*/
        }
      })();
      return () => {
        if (previous != null)
          Brightness.setBrightnessAsync(previous).catch(() => {});
      };
    }, [load]),
  );

  if (error) return <ErrorView message={error} onRetry={load} />;

  if (!card) return <Loading />;

  const remove = () =>
    Alert.alert("Изтриване", `Да изтрия ли картата ${card.brand}?`, [
      { text: "Отказ", style: "cancel" },
      {
        text: "Изтрий",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteCard(id);
            navigation.goBack();
          } catch (e) {
            Alert.alert("Грешка", e.message);
          }
        },
      },
    ]);

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ padding: 16, gap: 16 }}
    >
      <LoyaltyCard card={card} />
      <View
        style={{
          backgroundColor: colors.white,
          borderRadius: 22,
          paddingVertical: 28,
          paddingHorizontal: 12,
          alignItems: "center",
          ...shadow,
        }}
      >
        <Text style={[styles.label, { marginBottom: 16 }]}>
          Покажи на касата за сканиране
        </Text>
        <Barcode
          value={card.code}
          type={card.code_type}
          width={Math.min(width - 72, 360)}
          height={120}
        />
        <Text style={[styles.muted, { marginTop: 14, fontSize: 12 }]}>
          ☀️ Яркостта на екрана е увеличена
        </Text>
      </View>
      {card.notes ? (
        <Card>
          <Text style={{ color: colors.ink }}>{card.notes}</Text>
        </Card>
      ) : null}
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Button
          title="Редактирай"
          icon="✏️"
          variant="secondary"
          style={{ flex: 1 }}
          onPress={() => navigation.navigate("CardForm", { id })}
        />
        <Button
          title="Изтрий"
          icon="🗑"
          variant="danger"
          style={{ flex: 1 }}
          onPress={remove}
        />
      </View>
    </ScrollView>
  );
}
