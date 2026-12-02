import { readStoredSession, supabase } from "./supabase";
import { withCache } from "./cache";
import { flushQueue, offlineable, patchCache, uuid } from "./offline";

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
