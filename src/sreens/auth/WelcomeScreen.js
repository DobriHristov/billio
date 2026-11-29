import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Logo, styles } from "../../components/ui";
import { colors } from "../../theme";

const FEATURES = [
  ["📸", "Снимаш бележката", "Billio разчита всеки артикул, цена и отстъпка"],
  [
    "📊",
    "Виждаш къде отиват парите",
    "Статистика по категории, магазини и период",
  ],
  [
    "👥",
    "Делиш сметката с приятели",
    "Разпредели артикулите и виж кой колко дължи",
  ],
  [
    "💳",
    "Всички карти в телефона",
    "Lidl, Kaufland, Billa, бензиностанции – с баркод",
  ],
];

export default function WelcomeScreen({ navigation }) {
  return (
    <SafeAreaView
      style={[styles.screen, { padding: 24, justifyContent: "space-between" }]}
    >
      <View style={{ marginTop: 36 }}>
        <Logo size={88} />
        <Text style={[styles.h1, { fontSize: 40, marginTop: 20 }]}>Billio</Text>
        <Text
          style={[styles.muted, { fontSize: 17, marginTop: 8, lineHeight: 24 }]}
        >
          Бележки, разходи и споделени сметки – на едно място.
        </Text>
        <View style={{ marginTop: 32, gap: 18 }}>
          {FEATURES.map(([icon, title, sub]) => (
            <View
              key={title}
              style={{ flexDirection: "row", gap: 14, alignItems: "center" }}
            >
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 16,
                  backgroundColor: colors.accentSoft,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ fontSize: 22 }}>{icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{ fontSize: 16, fontWeight: "800", color: colors.ink }}
                >
                  {title}
                </Text>
                <Text style={styles.muted}>{sub}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>
      <View style={{ gap: 12 }}>
        <Button
          title="Създай безплатен профил"
          onPress={() => navigation.navigate("Register")}
        />
        <Button
          title="Вече имам профил"
          variant="ghost"
          onPress={() => navigation.navigate("Login")}
        />
      </View>
    </SafeAreaView>
  );
}
