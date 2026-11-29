// Almacenamiento local. Los secretos (clave de la cuenta, punto exacto, sal) van al
// almacén seguro del sistema en Android/iOS. En web no existe: quedan en el navegador.
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const native = Platform.OS !== "web";

export const secure = {
  async get(key: string): Promise<string | null> {
    return native ? SecureStore.getItemAsync(key) : AsyncStorage.getItem("s:" + key);
  },
  async set(key: string, value: string) {
    if (native) await SecureStore.setItemAsync(key, value);
    else await AsyncStorage.setItem("s:" + key, value);
  },
  async del(key: string) {
    if (native) await SecureStore.deleteItemAsync(key);
    else await AsyncStorage.removeItem("s:" + key);
  },
};

export const kv = {
  async get<T>(key: string, fallback: T): Promise<T> {
    const raw = await AsyncStorage.getItem(key);
    if (raw == null) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  },
  async set(key: string, value: unknown) {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  },
  async del(key: string) {
    await AsyncStorage.removeItem(key);
  },
  async clearAll() {
    await AsyncStorage.clear();
  },
};
