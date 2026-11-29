import { View, Text, StyleSheet } from "react-native";

export default function ReceiptsListScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Receipt page</Text>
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
    color: "#30c42d",
  },
});
