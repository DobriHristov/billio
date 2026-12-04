import { decode } from "base64-arraybuffer";
import { readStoredSession, supabase } from "./supabase";
import { withCache, cacheGet } from "./cache";
import {
  flushQueue,
  offlineable,
  patchCache,
  uuid,
  isNetworkError,
} from "./offline";

export { flushQueue };

const check = ({ data, error }) => {
  if (error) throw new Error(error.message);
  return data;
};

const userId = async () => {
  const { data } = await supabase.auth.getSession().catch(() => ({ data: {} }));
  const u = data?.session?.user ?? (await readStoredSession())?.user;
  if (!u) throw new Error("Не сте влезли в профила си.");
  return u.id;
};

export const toNum = (v) => {
  const n = Number(String(v ?? "").replace(",", "."));

  return Number.isFinite(n) ? n : 0;
};

const round2 = (n) => Math.round(n * 100) / 100;

/* ---------- Loyalty cards ---------- */
export const listCards = withCache(
  async () => `cards:${await userId()}`,
  async () =>
    check(
      await supabase
        .from("loyalty_cards")
        .select("*")
        .order("created_at", { ascending: false }),
    ),
);

export const getCard = withCache(
  (id) => `card:${id}`,
  async (id) =>
    check(
      await supabase.from("loyalty_cards").select("*").eq("id", id).single(),
    ),
);

const saveCardOp = offlineable(
  "saveCard",
  async (row) =>
    check(await supabase.from("loyalty_cards").upsert(row).select().single()),
  async (row) => {
    const local = {
      created_at: new Date().toISOString(),
      ...row,
      _pending: true,
    };
    await patchCache(`card:${row.id}`, () => local);
    await patchCache(`cards:${row.user_id}`, (l) => [
      local,
      ...(l ?? []).filter((x) => x.id !== row.id),
    ]);
    return local;
  },
);

export async function saveCard(id, card) {
  return saveCardOp({ ...card, id: id ?? uuid(), user_id: await userId() });
}

export const deleteCard = offlineable(
  "deleteCard",
  async (id) =>
    check(await supabase.from("loyalty_cards").delete().eq("id", id)),
  async (id) =>
    patchCache(`cards:${await userId()}`, (l) =>
      (l ?? []).filter((x) => x.id !== id),
    ),
);

/* ---------- People and Split ---------- */
export const listPeople = withCache(
  async () => `people:${await userId()}`,
  async () =>
    check(await supabase.from("split_people").select("*").order("created_at")),
);

const addPersonOp = offlineable(
  "addPerson",
  async (row) =>
    check(await supabase.from("split_people").upsert(row).select().single()),
  async (row) => {
    await patchCache(`people:${row.user_id}`, (l) => [...(l ?? []), row]);
    return row;
  },
);

export async function addPerson(name, color) {
  return addPersonOp({
    id: uuid(),
    name: name.trim(),
    color,
    user_id: await userId(),
    created_at: new Date().toISOString(),
  });
}

export const deletePerson = offlineable(
  "deletePerson",
  async (id) =>
    check(await supabase.from("split_people").delete().eq("id", id)),
  async (id) =>
    patchCache(`people:${await userId()}`, (l) =>
      (l ?? []).filter((x) => x.id !== id),
    ),
);

export const listGroups = withCache(
  async () => `groups:${await userId()}`,
  async () =>
    check(
      await supabase
        .from("split_groups")
        .select("*, split_group_members(person_id)")
        .order("created_at"),
    ),
);

const saveGroupOp = offlineable(
  "saveGroup",
  async (g, personIds) => {
    check(
      await supabase
        .from("split_groups")
        .upsert({ id: g.id, name: g.name, user_id: g.user_id })
        .select()
        .single(),
    );
    check(
      await supabase.from("split_group_members").delete().eq("group_id", g.id),
    );
    if (personIds.length)
      check(
        await supabase.from("split_group_members").insert(
          personIds.map((person_id) => ({
            group_id: g.id,
            person_id,
            user_id: g.user_id,
          })),
        ),
      );
    return g;
  },
  async (g, personIds) => {
    const local = {
      created_at: new Date().toISOString(),
      ...g,
      split_group_members: personIds.map((person_id) => ({ person_id })),
    };
    await patchCache(`groups:${g.user_id}`, (l) => {
      const list = l ?? [];
      return list.some((x) => x.id === g.id)
        ? list.map((x) =>
            x.id === g.id ? { ...x, ...local, created_at: x.created_at } : x,
          )
        : [...list, local];
    });
    return local;
  },
);

export async function saveGroup(id, name, personIds) {
  return saveGroupOp(
    { id: id ?? uuid(), name: name.trim(), user_id: await userId() },
    personIds,
  );
}

export const deleteGroup = offlineable(
  "deleteGroup",
  async (id) =>
    check(await supabase.from("split_groups").delete().eq("id", id)),
  async (id) =>
    patchCache(`groups:${await userId()}`, (l) =>
      (l ?? []).filter((x) => x.id !== id),
    ),
);

export const saveSplit = offlineable(
  "saveSplit",
  async (receiptId, personIds, assignments, uid) => {
    uid = uid ?? (await userId());
    check(
      await supabase
        .from("receipt_participants")
        .delete()
        .eq("receipt_id", receiptId),
    );
    if (personIds.length)
      check(
        await supabase.from("receipt_participants").insert(
          personIds.map((person_id) => ({
            receipt_id: receiptId,
            person_id,
            user_id: uid,
          })),
        ),
      );
    for (const [itemId, ids] of Object.entries(assignments)) {
      const clean = (ids ?? []).filter((p) => personIds.includes(p));
      check(
        await supabase
          .from("receipt_items")
          .update({
            assigned_person_ids: clean,
            assigned_person_id: clean[0] ?? null,
          })
          .eq("id", itemId),
      );
    }
  },
  async (receiptId, personIds, assignments) => {
    await patchCache(`participants:${receiptId}`, () => personIds);
    await patchCache(
      `receipt:${receiptId}`,
      (r) =>
        r && {
          ...r,
          receipt_items: r.receipt_items.map((it) =>
            assignments[it.id]
              ? { ...it, assigned_person_ids: assignments[it.id] }
              : it,
          ),
        },
    );
  },
);

export const getParticipants = withCache(
  (rid) => `participants:${rid}`,
  async (rid) =>
    check(
      await supabase
        .from("receipt_participants")
        .select("person_id")
        .eq("receipt_id", rid),
    ).map((r) => r.person_id),
);

export const splitReceipts = withCache(
  async () => `splits:${await userId()}`,

  async () =>
    check(
      await supabase
        .from("receipts")
        .select(
          "id, store, purchase_date, total, receipt_items(*), receipt_participants!inner(person_id)",
        )
        .order("purchase_date", { ascending: false }),
    ),
);

/* ---------- Receipts ---------- */
export const listReceipts = withCache(
  async () => `receipts:${await userId()}`,

  async () =>
    check(
      await supabase
        .from("receipts")
        .select("*, receipt_items(count)")
        .order("purchase_date", { ascending: false })
        .order("created_at", { ascending: false }),
    ),
);

export const getReceipt = withCache(
  (id) => `receipt:${id}`,

  async (id) =>
    check(
      await supabase
        .from("receipts")
        .select("*, receipt_items(*)")
        .eq("id", id)
        .order("created_at", { referencedTable: "receipt_items" })
        .single(),
    ),
);

const runSaveReceipt = async ({
  isNew,
  row,
  items,
  participants,
  photoBase64,
}) => {
  const r = { ...row };

  if (photoBase64)
    r.photo_path = await uploadReceiptPhoto(photoBase64, r.user_id);

  const saved = check(
    await supabase.from("receipts").upsert(r).select().single(),
  );

  await patchCache(`offlineFull:${r.user_id}`, (l) =>
    (l ?? []).filter((x) => x.id !== r.id),
  );

  check(
    await supabase.from("receipt_items").delete().eq("receipt_id", saved.id),
  );

  if (items.length) check(await supabase.from("receipt_items").insert(items));

  if (participants) {
    check(
      await supabase
        .from("receipt_participants")
        .delete()
        .eq("receipt_id", saved.id),
    );

    if (participants.length)
      check(
        await supabase.from("receipt_participants").insert(
          participants.map((person_id) => ({
            receipt_id: saved.id,
            person_id,
            user_id: r.user_id,
          })),
        ),
      );
  }

  return saved;
};

const saveReceiptOp = offlineable(
  "saveReceipt",
  runSaveReceipt,

  async ({ row, items, participants }) => {
    const local = {
      ...row,
      _pending: true,
      created_at: new Date().toISOString(),
    };

    await patchCache(`receipt:${row.id}`, () => ({
      ...local,
      receipt_items: items,
    }));

    await patchCache(`receipts:${row.user_id}`, (list) =>
      [
        { ...local, receipt_items: [{ count: items.length }] },
        ...(list ?? []).filter((x) => x.id !== row.id),
      ].sort((x, y) =>
        y.purchase_date > x.purchase_date
          ? 1
          : y.purchase_date < x.purchase_date
            ? -1
            : 0,
      ),
    );

    if (participants)
      await patchCache(`participants:${row.id}`, () => participants);

    await patchCache(`offlineFull:${row.user_id}`, (l) => [
      ...(l ?? []).filter((x) => x.id !== row.id),
      { ...local, receipt_items: items },
    ]);

    return local;
  },
);

export async function saveReceipt(
  id,
  receipt,
  items,
  participants,
  photoBase64,
) {
  const uid = await userId();
  const rid = id ?? uuid();
  const row = { ...receipt, id: rid, user_id: uid };
  Object.keys(row).forEach((k) => row[k] === undefined && delete row[k]);
  const pids = participants ?? null;
  const rows = items.map((it) => {
    const ids = (it.assigned_person_ids ?? []).filter(
      (p) => !pids || pids.includes(p),
    );
    return {
      id: uuid(),
      receipt_id: rid,
      user_id: uid,
      name: it.name.trim(),
      quantity: toNum(it.quantity) || 1,
      price: round2(toNum(it.price)),
      discount: round2(Math.abs(toNum(it.discount))),
      category: it.category,
      assigned_person_ids: ids,
      assigned_person_id: ids[0] ?? null,
    };
  });

  return saveReceiptOp({
    isNew: !id,
    row,
    items: rows,
    participants: pids,
    photoBase64: photoBase64 ?? null,
  });
}

export const deleteReceipt = offlineable(
  "deleteReceipt",
  async (id) => check(await supabase.from("receipts").delete().eq("id", id)),

  async (id) => {
    const uid = await userId();

    await patchCache(`receipts:${uid}`, (l) =>
      (l ?? []).filter((x) => x.id !== id),
    );

    await patchCache(`offlineFull:${uid}`, (l) =>
      (l ?? []).filter((x) => x.id !== id),
    );
  },
);

export async function uploadReceiptPhoto(base64, owner) {
  const uid = owner ?? (await userId());
  const path = `${uid}/${Date.now()}.jpg`;

  check(
    await supabase.storage
      .from("receipts")
      .upload(path, decode(base64), { contentType: "image/jpeg" }),
  );

  return path;
}

export const photoUrl = async (path) => {
  if (!path) return null;

  try {
    const { data } = await supabase.storage
      .from("receipts")
      .createSignedUrl(path, 3600);

    return data?.signedUrl ?? null;
  } catch {
    return null;
  }
};

export async function scanReceiptPhoto(base64) {
  const base = process.env.EXPO_PUBLIC_API_URL;

  if (!base)
    throw new Error("Липсва EXPO_PUBLIC_API_URL във файла .env (виж README).");

  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  if (!token) throw new Error("Влезте отново в профила си.");

  const res = await fetch(
    `${base.replace(/\/$/, "")}/api/public/scan-receipt`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ image: base64 }),
    },
  );

  const body = await res.json().catch(() => ({}));

  if (!res.ok) throw new Error(body.error || `Грешка ${res.status}`);

  return body;
}

/* ---------- Profile ---------- */
export const getProfile = withCache(
  async () => `profile:${await userId()}`,

  async () => {
    const uid = await userId();

    const row = check(
      await supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
    );

    if (row) return row;

    return check(
      await supabase.from("profiles").insert({ id: uid }).select().single(),
    );
  },
);

const updateProfileOp = offlineable(
  "updateProfile",
  async (uid, row) =>
    check(
      await supabase
        .from("profiles")
        .update(row)
        .eq("id", uid)
        .select()
        .single(),
    ),

  async (uid, row) => {
    let out;
    await patchCache(
      `profile:${uid}`,
      (p) => (out = { ...(p ?? { id: uid }), ...row }),
    );

    return out;
  },
);

export async function updateProfile(patch) {
  return updateProfileOp(await userId(), {
    ...patch,
    updated_at: new Date().toISOString(),
  });
}

/* ---------- Stats ---------- */
const offlineReceipts = async () =>
  (await cacheGet(`offlineFull:${await userId()}`)) ?? [];

const periodBase = withCache(
  async (from, to) => `period:${await userId()}:${from}:${to}`,

  async (from, to) =>
    check(
      await supabase
        .from("receipts")
        .select("*, receipt_items(*)")
        .gte("purchase_date", from)
        .lte("purchase_date", to),
    ),
);

const mergeOffline = (rows, extra) => [
  ...rows.filter((r) => !extra.some((x) => x.id === r.id)),
  ...extra,
];

export async function receiptsInPeriod(from, to) {
  const extra = (await offlineReceipts()).filter(
    (r) => r.purchase_date >= from && r.purchase_date <= to,
  );

  const rows = await periodBase(from, to).catch((e) => {
    if (extra.length || isNetworkError(e)) return [];
    throw e;
  });

  return mergeOffline(rows, extra);
}

const summaryBase = withCache(
  async () => `summary:${await userId()}`,

  async () =>
    check(
      await supabase
        .from("receipts")
        .select("total, discount_total, store, purchase_date"),
    ),
);

export async function allTimeSummary() {
  const extra = await offlineReceipts();
  const rows = await summaryBase().catch((e) => {
    if (isNetworkError(e)) return [];
    throw e;
  });

  return mergeOffline(rows, extra);
}
