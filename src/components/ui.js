import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  ScrollView,
} from "react-native";
import { colors, radius, shadow } from "../theme";
import { CATEGORIES } from "../utils/constants";

export const styles = StyleSheet.create({
  btn: {
    borderRadius: 16,
    paddingVertical: 15,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  btn_primary: { backgroundColor: colors.primary, ...shadow },
  btn_secondary: { backgroundColor: colors.primarySoft },
  btn_accent: { backgroundColor: colors.accent },
  btn_ghost: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: colors.line,
  },
  btn_danger: { backgroundColor: colors.dangerSoft },
  btnText: { fontSize: 16, fontWeight: "700" },
  btnText_primary: { color: colors.white },
  btnText_secondary: { color: colors.primary },
  btnText_accent: { color: colors.ink },
  btnText_ghost: { color: colors.ink },
  btnText_danger: { color: colors.danger },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.muted,
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 16,
    color: colors.ink,
  },
  error: { color: colors.danger, fontSize: 13, marginTop: 4 },
  hint: { color: colors.muted, fontSize: 12, marginTop: 4 },
  errorBig: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: "800",
    marginVertical: 6,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  muted: { color: colors.muted, fontSize: 14 },
  h1: {
    fontSize: 30,
    fontWeight: "800",
    color: colors.ink,
    letterSpacing: -0.5,
  },
  h2: {
    fontSize: 19,
    fontWeight: "800",
    color: colors.ink,
    letterSpacing: -0.2,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    marginRight: 8,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.ink, fontWeight: "600" },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius,
    padding: 16,
    ...shadow,
  },
  screen: { flex: 1, backgroundColor: colors.bg },
  emptyIcon: {
    width: 76,
    height: 76,
    borderRadius: 38,
    // backgroundColor: colors.accentSoft,
    alignItems: "center",
    justifyContent: "center",
    // marginBottom: 14,
  },
  stat: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
  },
  statValue: { fontSize: 20, fontWeight: "800", color: colors.ink },
  statLabel: { fontSize: 12, color: colors.muted, marginTop: 2 },
});

export function Button({
  title,
  onPress,
  variant = "primary",
  loading,
  disabled,
  style,
  icon,
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.btn,
        styles[`btn_${variant}`],
        (pressed || disabled) && {
          opacity: 0.75,
          transform: [{ scale: 0.99 }],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === "primary" ? colors.white : colors.primary}
        />
      ) : (
        <Text style={[styles.btnText, styles[`btnText_${variant}`]]}>
          {icon ? `${icon}  ` : ""}
          {title}
        </Text>
      )}
    </Pressable>
  );
}

export const Logo = ({ size = 64 }) => (
  <Image
    source={require("../../assets/logo.png")}
    style={{ width: size, height: size, borderRadius: size * 0.24 }}
  />
);

export function Loading({ label }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.primary} />
      {label ? (
        <Text style={[styles.muted, { marginTop: 12 }]}>{label}</Text>
      ) : null}
    </View>
  );
}

export function Field({ label, error, style, hint, ...props }) {
  return (
    <View style={[{ marginBottom: 14 }, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.muted}
        style={[
          styles.input,
          props.multiline && { minHeight: 80, textAlignVertical: "top" },
          error && { borderColor: colors.danger },
        ]}
        {...props}
      />
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : hint ? (
        <Text style={styles.hint}>{hint}</Text>
      ) : null}
    </View>
  );
}

export const Card = ({ children, style }) => (
  <View style={[styles.card, style]}>{children}</View>
);

export function ErrorView({ message, onRetry }) {
  return (
    <View style={styles.center}>
      <Text style={{ fontSize: 40 }}>😕</Text>
      <Text style={styles.errorBig}>Възникна грешка</Text>
      <Text style={[styles.muted, { textAlign: "center" }]}>{message}</Text>
      {onRetry ? (
        <Button
          title="Опитай отново"
          onPress={onRetry}
          style={{ marginTop: 16 }}
        />
      ) : null}
    </View>
  );
}

export function Chips({ options, value, onChange, style }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[{ marginBottom: 14, flexGrow: 0 }, style]}
    >
      {options.map((o) => {
        const key = o.key ?? o;
        const active = key === value;
        return (
          <Pressable
            key={key}
            onPress={() => onChange(key)}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.chipText, active && { color: colors.white }]}>
              {o.icon ? `${o.icon} ` : ""}
              {o.label ?? o}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Empty({ icon = "🧾", title, subtitle, action }) {
  return (
    <View style={[styles.center, { paddingVertical: 48 }]}>
      <View style={styles.emptyIcon}>
        <Text style={{ fontSize: 34 }}>{icon}</Text>
      </View>
      <Text style={[styles.h2, { textAlign: "center" }]}>{title}</Text>
      {subtitle ? (
        <Text style={[styles.muted, { textAlign: "center", marginTop: 6 }]}>
          {subtitle}
        </Text>
      ) : null}
      {action ? (
        <View style={{ marginTop: 18, alignSelf: "stretch" }}>{action}</View>
      ) : null}
    </View>
  );
}

export const SectionTitle = ({ children, right }) => (
  <View
    style={{
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginTop: 22,
      marginBottom: 10,
    }}
  >
    <Text style={styles.h2}>{children}</Text>
    {right}
  </View>
);

export function Progress({ value, color = colors.primary, height = 8 }) {
  const pct = Math.max(0, Math.min(1, value || 0));

  return (
    <View
      style={{
        height,
        borderRadius: height,
        backgroundColor: colors.line,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          width: `${pct * 100}%`,
          height,
          backgroundColor: color,
          borderRadius: height,
        }}
      />
    </View>
  );
}

export const CategoryPicker = ({ value, onChange }) => (
  <Chips options={CATEGORIES} value={value} onChange={onChange} />
);

export const Stat = ({ label, value, icon, tone = "card" }) => (
  <View
    style={[
      styles.stat,
      tone === "soft" && {
        backgroundColor: colors.primarySoft,
        borderColor: colors.primarySoft,
      },
    ]}
  >
    {icon ? (
      <Text style={{ fontSize: 18, marginBottom: 6 }}>{icon}</Text>
    ) : null}
    <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);
