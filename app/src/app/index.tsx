import { Redirect } from "expo-router";
import { View } from "react-native";
import { useAccount } from "@/lib/account";
import { C } from "@/ui/theme";

export default function Gate() {
  const { ready, account } = useAccount();
  if (!ready) return <View style={{ flex: 1, backgroundColor: C.water }} />;
  return <Redirect href={account ? "/mapa" : "/bienvenida"} />;
}
