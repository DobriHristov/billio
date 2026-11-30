import { Text, View } from "react-native";
import Svg, { Rect } from "react-native-svg";
import QRCode from "react-native-qrcode-svg";

const C128 =
  "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232".split(
    " ",
  );
const STOP = "2331112";

export function code128(text) {
  if (
    !text ||
    [...text].some((c) => c.charCodeAt(0) < 32 || c.charCodeAt(0) > 126)
  )
    return null;
  const allDigits =
    /^\d+$/.test(text) && text.length % 2 === 0 && text.length >= 4;
  const values = [];
  if (allDigits) {
    values.push(105);
    for (let i = 0; i < text.length; i += 2)
      values.push(Number(text.slice(i, i + 2)));
  } else {
    values.push(104);
    for (const c of text) values.push(c.charCodeAt(0) - 32);
  }
  const check = values.reduce((s, v, i) => s + (i === 0 ? v : v * i), 0) % 103;
  const widths = [...values, check].map((v) => C128[v]).join("") + STOP;
  return [...widths].map((w, i) => [i % 2 === 0, Number(w)]);
}

const L = [
  "0001101",
  "0011001",
  "0010011",
  "0111101",
  "0100011",
  "0110001",
  "0101111",
  "0111011",
  "0110111",
  "0001011",
];
const R = L.map((p) => [...p].map((b) => (b === "0" ? "1" : "0")).join(""));
const G = R.map((p) => [...p].reverse().join(""));
const PARITY = [
  "LLLLLL",
  "LLGLGG",
  "LLGGLG",
  "LLGGGL",
  "LGLLGG",
  "LGGLLG",
  "LGGGLL",
  "LGLGLG",
  "LGLGGL",
  "LGGLGL",
];

export function ean13(text) {
  if (!/^\d{13}$/.test(text)) return null;
  const d = [...text].map(Number);
  const sum = d.slice(0, 12).reduce((s, n, i) => s + n * (i % 2 ? 3 : 1), 0);
  if ((10 - (sum % 10)) % 10 !== d[12]) return null;
  let bits = "101";
  for (let i = 1; i <= 6; i++)
    bits += (PARITY[d[0]][i - 1] === "L" ? L : G)[d[i]];
  bits += "01010";
  for (let i = 7; i <= 12; i++) bits += R[d[i]];
  bits += "101";
  return [...bits].map((b) => [b === "1", 1]);
}

export const isQrType = (type) =>
  /qr|pdf417|datamatrix|aztec/i.test(type || "");

export default function Barcode({
  value,
  type,
  width = 300,
  height = 110,
  showText = true,
}) {
  if (!value) return null;
  const mods = isQrType(type)
    ? null
    : (/ean/i.test(type || "") || /^\d{13}$/.test(value)
        ? ean13(value)
        : null) || code128(value);

  if (!mods) {
    return (
      <View style={{ alignItems: "center" }}>
        <QRCode value={value} size={Math.min(width, 220)} quietZone={8} />
        {showText ? <Text style={codeText}>{value}</Text> : null}
      </View>
    );
  }
  const total = mods.reduce((s, [, w]) => s + w, 0) + 20;
  const unit = width / total;
  let x = 10 * unit;
  const rects = [];

  mods.forEach(([bar, w], i) => {
    if (bar)
      rects.push(
        <Rect
          key={i}
          x={x}
          y={0}
          width={w * unit + 0.05}
          height={height}
          fill="#000"
        />,
      );
    x += w * unit;
  });
  return (
    <View style={{ alignItems: "center" }}>
      <Svg width={width} height={height}>
        <Rect x={0} y={0} width={width} height={height} fill="#fff" />
        {rects}
      </Svg>
      {showText ? <Text style={codeText}>{value}</Text> : null}
    </View>
  );
}

const codeText = {
  marginTop: 10,
  fontSize: 18,
  letterSpacing: 3,
  fontWeight: "600",
  color: "#111",
  fontVariant: ["tabular-nums"],
};
