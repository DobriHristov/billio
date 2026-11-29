import { Text, View } from "react-native";
import { styles, Logo } from "../../components/ui";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

export default function RegisterScreen({ navigation }) {
  return (
    <KeyboardAwareScrollView
      bottomOffset={40}
      style={styles.screen}
      contentContainerStyle={{ padding: 24, paddingBottom: 80, flexGrow: 1 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={{ alignItems: "center", marginBottom: 20 }}>
        <Logo size={72} />
      </View>
      <Text style={[styles.h1, { marginBottom: 24 }]}>Нов профил</Text>
    </KeyboardAwareScrollView>
  );
}
