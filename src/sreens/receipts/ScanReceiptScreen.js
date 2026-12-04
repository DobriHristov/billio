import { useRef, useState } from "react";
import { Alert, Image, ScrollView, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { CameraView, useCameraPermissions } from "expo-camera";
import { scanReceiptPhoto } from "../../lib/api";
import { Button, Card, styles } from "../../components/ui";
import { parseFiscalQR } from "../../utils/fiscal";
import { colors } from "../../theme";

const STEPS = [
  "Качвам снимката…",
  "Разчитам редовете…",
  "Откривам цени и отстъпки…",
  "Подреждам по категории…",
];

export default function ScanReceiptScreen({ navigation }) {
  const [mode, setMode] = useState("photo"); // photo | qr
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [permission, requestPermission] = useCameraPermissions();
  const locked = useRef(false);

  const take = async (fromCamera) => {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!perm.granted)
      return Alert.alert(
        "Няма разрешение",
        "Разрешете достъпа от настройките на телефона.",
      );

    const opts = {
      quality: 0.6,
      base64: true,
      mediaTypes: ["images"],
      allowsEditing: true,
    };
    const res = fromCamera
      ? await ImagePicker.launchCameraAsync(opts)
      : await ImagePicker.launchImageLibraryAsync(opts);

    if (res.canceled) return;

    const asset = res.assets[0];
    setPhoto(asset);
    read(asset);
  };

  const read = async (asset) => {
    setBusy(true);
    setStep(0);
    const timer = setInterval(
      () => setStep((s) => Math.min(s + 1, STEPS.length - 1)),
      1800,
    );
    try {
      const data = await scanReceiptPhoto(asset.base64);
      navigation.replace("ReceiptForm", {
        scanned: data,
        photo: { uri: asset.uri, base64: asset.base64 },
      });
    } catch (e) {
      Alert.alert(
        "Не успях да разчета бележката",
        `${e.message}\n\nМожеш да опиташ с по-ясна снимка или да въведеш данните ръчно.`,
        [
          {
            text: "Ръчно",
            onPress: () =>
              navigation.replace("ReceiptForm", {
                photo: { uri: asset.uri, base64: asset.base64 },
              }),
          },
          { text: "Нова снимка", style: "cancel" },
        ],
      );
    } finally {
      clearInterval(timer);
      setBusy(false);
    }
  };

  if (mode === "qr") {
    if (!permission?.granted) {
      return (
        <View style={styles.center}>
          <Text style={[styles.h2, { textAlign: "center" }]}>
            Нужен е достъп до камерата
          </Text>
          <Button
            title="Разреши"
            onPress={requestPermission}
            style={{ marginTop: 16, alignSelf: "stretch" }}
          />
          <Button
            title="Назад"
            variant="ghost"
            onPress={() => setMode("photo")}
            style={{ marginTop: 10, alignSelf: "stretch" }}
          />
        </View>
      );
    }
    return (
      <View style={{ flex: 1, backgroundColor: colors.ink }}>
        <CameraView
          style={{ flex: 1 }}
          barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
          onBarcodeScanned={({ data }) => {
            if (locked.current) return;
            const parsed = parseFiscalQR(data);
            if (!parsed) return;
            locked.current = true;
            navigation.replace("ReceiptForm", { prefill: parsed });
          }}
        />
        <View
          style={{
            position: "absolute",
            top: "28%",
            alignSelf: "center",
            width: 240,
            height: 240,
            borderWidth: 3,
            borderColor: colors.accent,
            borderRadius: 24,
          }}
        />
        <View style={{ padding: 20, backgroundColor: colors.bg, gap: 10 }}>
          <Text style={{ textAlign: "center", color: colors.ink }}>
            Насочи камерата към QR кода в долната част на бележката.
          </Text>
          <Button
            title="Обратно към снимка"
            variant="ghost"
            onPress={() => setMode("photo")}
          />
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
    >
      {photo ? (
        <Image
          source={{ uri: photo.uri }}
          style={{
            height: 320,
            borderRadius: 20,
            marginBottom: 18,
            backgroundColor: colors.line,
          }}
          resizeMode="cover"
        />
      ) : (
        <View
          style={{
            height: 260,
            borderRadius: 24,
            borderWidth: 2,
            borderStyle: "dashed",
            borderColor: colors.primary,
            backgroundColor: colors.primarySoft,
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 18,
            padding: 20,
          }}
        >
          <Text style={{ fontSize: 56 }}>🧾</Text>
          <Text style={[styles.h2, { marginTop: 8, textAlign: "center" }]}>
            Снимай цялата бележка
          </Text>
          <Text style={[styles.muted, { textAlign: "center", marginTop: 4 }]}>
            Ще извлечем магазина, датата, всеки артикул, цените и отстъпките.
          </Text>
        </View>
      )}

      {busy ? (
        <Card style={{ alignItems: "center", paddingVertical: 22 }}>
          <Text style={{ fontSize: 30 }}>🐷</Text>
          <Text style={[styles.h2, { marginTop: 6 }]}>{STEPS[step]}</Text>
          <Text style={styles.muted}>Обикновено отнема 5–15 секунди</Text>
        </Card>
      ) : (
        <View style={{ gap: 10 }}>
          <Button title="Снимай бележка" icon="📸" onPress={() => take(true)} />
          <Button
            title="Избери от галерията"
            icon="🖼"
            variant="secondary"
            onPress={() => take(false)}
          />
          <Button
            title="Сканирай само QR кода"
            icon="🔳"
            variant="ghost"
            onPress={() => setMode("qr")}
          />
        </View>
      )}

      <Card
        style={{
          marginTop: 22,
          backgroundColor: colors.accentSoft,
          shadowOpacity: 0,
        }}
      >
        <Text style={{ fontWeight: "800", color: colors.ink, marginBottom: 6 }}>
          Съвети за добро разчитане
        </Text>
        <Text style={styles.muted}>
          • Постави бележката на тъмна, равна повърхност{"\n"}• Хвани я цялата в
          кадъра, без сенки{"\n"}• При дълги бележки снимай по-отблизо и изрежи
        </Text>
      </Card>
    </ScrollView>
  );
}
