import { Share } from "react-native";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import { getParticipants, listPeople } from "./api";
import { lineTotal, splitReceipt } from "../utils/split";
import { formatDate, money } from "../utils/constants";

export async function shares(receipt) {
  const [pids, people] = await Promise.all([
    getParticipants(receipt.id).catch(() => []),
    listPeople().catch(() => []),
  ]);
  const byId = Object.fromEntries(people.map((p) => [p.id, p]));
  const ids = pids.filter((p) => byId[p]);

  if (!ids.length) return [];

  const s = receipt.receipt_items.length
    ? splitReceipt(receipt.receipt_items, ids)
    : Object.fromEntries(ids.map((i) => [i, receipt.total / ids.length]));

  return ids.map((i) => ({ name: byId[i].name, amount: s[i] }));
}

export async function shareBillText(receipt) {
  const split = await shares(receipt);
  const lines = [
    `🧾 ${receipt.store} · ${formatDate(receipt.purchase_date)}`,
    "",
    ...receipt.receipt_items.map(
      (it) =>
        `• ${it.name} ${Number(it.quantity)} × ${money(it.price)} = ${money(lineTotal(it))}`,
    ),
    "",
    `Общо: ${money(receipt.total)}`,
    Number(receipt.discount_total) > 0
      ? `Спестени: ${money(receipt.discount_total)}`
      : null,
    ...(split.length
      ? [
          "",
          "👥 Кой колко дължи:",
          ...split.map((p) => `• ${p.name}: ${money(p.amount)}`),
        ]
      : []),
    "",
    "Изпратено от Billio",
  ].filter((l) => l !== null);

  await Share.share({ message: lines.join("\n"), title: receipt.store });
}

export async function shareBillImage(viewRef) {
  const uri = await captureRef(viewRef, {
    format: "png",
    quality: 1,
    result: "tmpfile",
  });

  await Sharing.shareAsync(uri, {
    mimeType: "image/png",
    dialogTitle: "Сподели сметката",
    UTI: "public.png",
  });
}
