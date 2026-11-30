import AsyncStorage from "@react-native-async-storage/async-storage";
import { cacheGet, cacheSet } from "./cache";

const QUEUE = "billio_queue";
const runners = {};
let flushing = null;

export const uuid = () =>
  "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });

export const isNetworkError = (e) =>
  /network|fetch|timeout|timed out|offline|connection|abort/i.test(
    String(e?.message ?? e),
  );

const readQueue = async () =>
  JSON.parse((await AsyncStorage.getItem(QUEUE)) ?? "[]");
const writeQueue = (q) => AsyncStorage.setItem(QUEUE, JSON.stringify(q));
export const pendingCount = async () => (await readQueue()).length;

export function flushQueue() {
  if (flushing) return flushing;
  flushing = (async () => {
    let q = await readQueue();
    while (q.length) {
      const op = q[0];
      try {
        await runners[op.type]?.(...op.args);
      } catch (e) {
        if (isNetworkError(e)) break;
        console.warn("Offline change dropped:", op.type, e?.message);
      }
      q = q.slice(1);
      await writeQueue(q);
    }
  })().finally(() => {
    flushing = null;
  });
  return flushing;
}

export function offlineable(type, run, optimistic) {
  runners[type] = run;
  return async (...args) => {
    await flushQueue().catch(() => {});
    try {
      return await run(...args);
    } catch (e) {
      if (!isNetworkError(e)) throw e;
      await writeQueue([...(await readQueue()), { type, args }]);
      return optimistic ? optimistic(...args) : null;
    }
  };
}

export async function patchCache(key, fn) {
  const cur = await cacheGet(key);
  const next = fn(cur);
  if (next !== undefined) await cacheSet(key, next);
}
