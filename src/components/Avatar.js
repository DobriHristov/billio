import { Text, View } from "react-native";
import { initials } from "../utils/split";
import { colors, personColors } from "../theme";

export default function Avatar({ person, size = 40, active = true }) {
  const bg = person?.color || personColors[0];
  
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: active ? bg : colors.line,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        style={{
          color: active ? colors.white : colors.muted,
          fontWeight: "800",
          fontSize: size * 0.38,
        }}
      >
        {initials(person?.name)}
      </Text>
    </View>
  );
}
