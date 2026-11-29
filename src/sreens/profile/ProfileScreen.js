
import { Alert, View, Text, StyleSheet } from "react-native";
import { useAuth } from "../../context/AuthContext";

export default function ProfileScreen() {
  const { signOut } = useAuth();

  const logout = () =>
    Alert.alert("Изход", "Сигурни ли сте?", [
      {
        text: "Отказ",
        style: "cancel",
      },
      {
        text: "Изход",
        style: "destructive",
        onPress: () => signOut(),
      },
    ]);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profile page</Text>

      <Text style={styles.logout} onPress={logout}>
        Изход от профила
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F4F5F7",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#322dc4",
  },
  logout: {
    marginTop: 20,
    color: "#DC2626",
    fontSize: 16,
    fontWeight: "600",
  },
});
