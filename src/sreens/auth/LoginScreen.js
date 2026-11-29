import { useState } from "react";
import { Text, View } from "react-native";
import { useForm, Controller } from "react-hook-form";
import { useAuth } from "../../context/AuthContext";
import { Button, Field, styles, Logo } from "../../components/ui";
import { colors } from "../../theme";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen({ navigation }) {
  const { signIn } = useAuth();
  const [serverError, setServerError] = useState("");
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { email: "", password: "" } });

  const onSubmit = async ({ email, password }) => {
    setServerError("");
    const { error } = await signIn(email.trim(), password);
    if (error)
      setServerError(
        error.message === "Invalid login credentials"
          ? "Грешен имейл или парола."
          : error.message,
      );
  };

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
      <Controller
        control={control}
        name="email"
        rules={{
          required: "Въведете имейл",
          pattern: { value: EMAIL, message: "Невалиден имейл" },
        }}
        render={({ field }) => (
          <Field
            label="Имейл"
            value={field.value}
            onChangeText={field.onChange}
            autoCapitalize="none"
            keyboardType="email-address"
            error={errors.email?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="password"
        rules={{
          required: "Въведете парола",
          minLength: { value: 6, message: "Минимум 6 символа" },
        }}
        render={({ field }) => (
          <Field
            label="Парола"
            value={field.value}
            onChangeText={field.onChange}
            secureTextEntry
            error={errors.password?.message}
          />
        )}
      />
      {serverError ? (
        <Text style={[styles.error, { marginBottom: 12 }]}>{serverError}</Text>
      ) : null}
      <Button
        title="Вход"
        onPress={handleSubmit(onSubmit)}
        loading={isSubmitting}
      />
      <Text
        style={{ marginTop: 20, textAlign: "center", color: colors.muted }}
        onPress={() => navigation.replace("Register")}
      >
        Нямате профил?{" "}
        <Text style={{ color: colors.primary, fontWeight: "700" }}>
          Регистрация
        </Text>
      </Text>
    </KeyboardAwareScrollView>
  );
}
