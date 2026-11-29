import { useState } from "react";
import { Alert, Text, View } from "react-native";
import { useForm, Controller } from "react-hook-form";
import { useAuth } from "../../context/AuthContext";
import { Button, Field, styles, Logo } from "../../components/ui";
import { colors } from "../../theme";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterScreen({ navigation }) {
  const { signUp } = useAuth();
  const [serverError, setServerError] = useState("");
  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: { fullName: "", email: "", password: "", confirm: "" },
  });

  const onSubmit = async ({ fullName, email, password }) => {
    setServerError("");
    const { data, error } = await signUp(
      email.trim(),
      password,
      fullName.trim(),
    );
    if (error) return setServerError(error.message);
    if (!data.session) {
      navigation.replace("Login");
    }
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
      <Text style={[styles.h1, { marginBottom: 24 }]}>Нов профил</Text>
      <Controller
        control={control}
        name="fullName"
        rules={{
          required: "Въведете име",
          minLength: { value: 2, message: "Минимум 2 символа" },
        }}
        render={({ field }) => (
          <Field
            label="Име"
            value={field.value}
            onChangeText={field.onChange}
            error={errors.fullName?.message}
          />
        )}
      />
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
          validate: {
            digit: (v) => /\d/.test(v) || "Трябва да съдържа поне една цифра",
            letter: (v) =>
              /[a-zA-Zа-яА-Я]/.test(v) || "Трябва да съдържа поне една буква",
          },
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
      <Controller
        control={control}
        name="confirm"
        rules={{
          required: "Повторете паролата",
          validate: (v) => v === watch("password") || "Паролите не съвпадат",
        }}
        render={({ field }) => (
          <Field
            label="Повтори паролата"
            value={field.value}
            onChangeText={field.onChange}
            secureTextEntry
            error={errors.confirm?.message}
          />
        )}
      />
      {serverError ? (
        <Text style={[styles.error, { marginBottom: 12 }]}>{serverError}</Text>
      ) : null}
      <Button
        title="Регистрация"
        onPress={handleSubmit(onSubmit)}
        loading={isSubmitting}
      />
      <Text
        style={{ marginTop: 20, textAlign: "center", color: colors.muted }}
        onPress={() => navigation.replace("Login")}
      >
        Имате профил?{" "}
        <Text style={{ color: colors.primary, fontWeight: "700" }}>Вход</Text>
      </Text>
    </KeyboardAwareScrollView>
  );
}
