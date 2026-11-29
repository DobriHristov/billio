import { Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { styles, Logo } from "../../components/ui";

export default function LoginScreen({ navigation }) {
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
      <Text style={[styles.h1, { marginBottom: 24 }]}>Добре дошли отново</Text>
    </KeyboardAwareScrollView>
  );
}
