import { Text, View } from "react-native";
import { brandOf } from "../utils/constants";
import { shadow } from "../theme";

export default function LoyaltyCard({ card, height = 190, compact }) {
  const b = brandOf(card.brand);
  const bg = card.color || b.color;
  const fg = card.color && card.color !== b.color ? "#FFFFFF" : b.text;

  return (
    <View
      style={{
        height,
        borderRadius: 22,
        padding: compact ? 16 : 22,
        backgroundColor: bg,
        justifyContent: "space-between",
        overflow: "hidden",
        ...shadow,
      }}
    >
      <View
        style={{
          position: "absolute",
          right: -40,
          top: -40,
          width: 170,
          height: 170,
          borderRadius: 85,
          backgroundColor: "#FFFFFF22",
        }}
      />
      <View
        style={{
          position: "absolute",
          right: 30,
          bottom: -70,
          width: 140,
          height: 140,
          borderRadius: 70,
          backgroundColor: "#00000014",
        }}
      />
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <Text
          style={{
            color: fg,
            fontSize: compact ? 20 : 28,
            fontWeight: "900",
            letterSpacing: -0.5,
          }}
        >
          {card.brand}
        </Text>
        <Text style={{ color: fg, opacity: 0.8, fontSize: compact ? 16 : 20 }}>
          ◉◉
        </Text>
      </View>
      <View>
        <Text
          style={{
            color: fg,
            opacity: 0.9,
            fontSize: compact ? 14 : 16,
            fontWeight: "600",
          }}
          numberOfLines={1}
        >
          {card.name}
        </Text>
        <Text
          style={{
            color: fg,
            opacity: 0.7,
            fontSize: 13,
            letterSpacing: 2,
            marginTop: 2,
          }}
        >
          •••• {String(card.code || "").slice(-4)}
        </Text>
      </View>
    </View>
  );
}
