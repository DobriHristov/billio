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
