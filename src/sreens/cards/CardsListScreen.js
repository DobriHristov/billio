import { View, Text, StyleSheet } from "react-native";

export default function CardsListScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Cards page</Text>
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
    color: "#c4532d",
  },
});
