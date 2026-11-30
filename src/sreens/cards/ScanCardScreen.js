import { useRef } from "react";
import { Text, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Button, Loading, styles } from "../../components/ui";
import { colors } from "../../theme";

export default function ScanCardScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  const locked = useRef(false);

  if (!permission) return <Loading />;

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={[styles.h2, { textAlign: "center" }]}>
          Нужен е достъп до камерата
        </Text>
        <Button
          title="Разреши"
          onPress={requestPermission}
          style={{ marginTop: 16 }}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <CameraView
        style={{ flex: 1 }}
        barcodeScannerSettings={{
          barcodeTypes: [
            "ean13",
            "ean8",
            "code128",
            "code39",
            "upc_a",
            "qr",
            "pdf417",
            "datamatrix",
          ],
        }}
        onBarcodeScanned={({ data, type }) => {
          if (locked.current) return;
          locked.current = true;
          navigation.replace("CardForm", { scanned: { code: data, type } });
        }}
      />
      <View
        style={{
          position: "absolute",
          top: "35%",
          alignSelf: "center",
          width: 300,
          height: 140,
          borderWidth: 3,
          borderColor: colors.accent,
          borderRadius: 16,
        }}
      />
      <View style={{ padding: 20, backgroundColor: colors.bg, gap: 12 }}>
        <Text style={{ textAlign: "center", color: colors.ink }}>
          Насочете камерата към баркода на картата.
        </Text>
        <Button
          title="Въведи ръчно"
          variant="secondary"
          onPress={() => navigation.replace("CardForm")}
        />
      </View>
    </View>
  );
}
