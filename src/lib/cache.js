import AsyncStorage from "@react-native-async-storage/async-storage";

const PREFIX = "billio_cache:";

export const cacheGet = async (key) => {
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);

    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const cacheSet = async (key, value) => {
  try {
    await AsyncStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage full or unavailable*/
  }
};

export const withCache =
  (keyFn, fetcher) =>
  async (...args) => {
    const key = await keyFn(...args);

    try {
      const { flushQueue } = require("./offline");

      await flushQueue().catch(() => {});

      const data = await fetcher(...args);

      cacheSet(key, data);

      return data;
    } catch (e) {
      const fallback = await cacheGet(key);

      if (fallback !== null) return fallback;

      throw e;
    }
  };
