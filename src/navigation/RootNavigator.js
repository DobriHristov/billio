import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useAuth } from "../context/AuthContext";
import { Loading } from "../components/ui";
import { colors } from "../theme";
import { Text, View } from "react-native";

import WelcomeScreen from "../sreens/auth/WelcomeScreen";
import LoginScreen from "../sreens/auth/LoginScreen";
import RegisterScreen from "../sreens/auth/RegisterScreen";

import ReceiptsListScreen from "../sreens/receipts/ReceiptsListScreen";
import ReceiptFormScreen from "../sreens/receipts/ReceiptFormScreen";
import ReceiptDetailsScreen from "../sreens/receipts/ReceiptDetailsScreen";
import ScanReceiptScreen from "../sreens/receipts/ScanReceiptScreen";

import StatsScreen from "../sreens/stats/StatsScreen";

import PeopleScreen from "../sreens/split/PeopleScreen";
import SplitBillScreen from "../sreens/split/SplitBillScreen";

import CardsListScreen from "../sreens/cards/CardsListScreen";
import CardDetailsScreen from "../sreens/cards/CardDetailsScreen";
import CardFormScreen from "../sreens/cards/CardFormScreen";
import ScanCardScreen from "../sreens/cards/ScanCardScreen";

import ProfileScreen from "../sreens/profile/ProfileScreen";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const ReceiptsStack = createNativeStackNavigator();
const CardsStack = createNativeStackNavigator();

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: colors.bg,
    primary: colors.primary,
  },
};
const stackOpts = {
  headerTintColor: colors.ink,
  headerStyle: { backgroundColor: colors.bg },
  headerShadowVisible: false,
  headerTitleStyle: { fontWeight: "800" },
};

export default function RootNavigator() {
  const { session, initializing } = useAuth();

  if (initializing) return <Loading />;

  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator screenOptions={stackOpts}>
        {session ? (
          <Stack.Screen
            name="Main"
            component={MainTabs}
            options={{ headerShown: false }}
          />
        ) : (
          <>
            <Stack.Screen
              name="Welcome"
              component={WelcomeScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Login"
              component={LoginScreen}
              options={{ title: "Вход" }}
            />
            <Stack.Screen
              name="Register"
              component={RegisterScreen}
              options={{ title: "Регистрация" }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

function MainTabs() {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontWeight: "700", fontSize: 11 },
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.line,
          height: 62 + bottom,
          paddingTop: 6,
          paddingBottom: bottom,
        },
      }}
    >
      <Tab.Screen
        name="ReceiptsTab"
        component={ReceiptsNavigator}
        options={{ title: "Начало", tabBarIcon: icon("🏠") }}
      />
      <Tab.Screen
        name="StatsTab"
        component={StatsScreen}
        options={{
          title: "Статистика",
          tabBarIcon: icon("📊"),
          headerShown: true,
          ...stackOpts,
        }}
      />
      <Tab.Screen
        name="PeopleTab"
        component={PeopleScreen}
        options={{
          title: "Хора",
          tabBarIcon: icon("👥"),
          headerShown: true,
          headerTitle: "Хора и групи",
          ...stackOpts,
        }}
      />
      <Tab.Screen
        name="CardsTab"
        component={CardsNavigator}
        options={{
          title: "Карти",
          tabBarIcon: icon("💳"),
          headerShown: true,
          headerTitle: "Карти за отстъпки",
          ...stackOpts,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{
          title: "Профил",
          tabBarIcon: icon("👤"),
          headerShown: true,
          ...stackOpts,
        }}
      />
    </Tab.Navigator>
  );
}

function ReceiptsNavigator() {
  return (
    <ReceiptsStack.Navigator screenOptions={stackOpts}>
      <ReceiptsStack.Screen
        name="ReceiptsList"
        component={ReceiptsListScreen}
        options={{ headerShown: false }}
      />
      <ReceiptsStack.Screen
        name="ReceiptForm"
        component={ReceiptFormScreen}
        options={({ route }) => ({
          title: route.params?.id
            ? "Редакция"
            : route.params?.scanned
              ? "Провери данните"
              : "Нова покупка",
        })}
      />
      <ReceiptsStack.Screen
        name="ReceiptDetails"
        component={ReceiptDetailsScreen}
        options={{ title: "Бележка" }}
      />
      <ReceiptsStack.Screen
        name="SplitBill"
        component={SplitBillScreen}
        options={{ title: "Раздели сметката" }}
      />
      <ReceiptsStack.Screen
        name="People"
        component={PeopleScreen}
        options={{ title: "Хора и групи" }}
      />
      <ReceiptsStack.Screen
        name="ScanReceipt"
        component={ScanReceiptScreen}
        options={{ title: "Сканирай бележка" }}
      />
    </ReceiptsStack.Navigator>
  );
}

function CardsNavigator() {
  return (
    <CardsStack.Navigator screenOptions={stackOpts}>
      <CardsStack.Screen
        name="CardsList"
        component={CardsListScreen}
        options={{ headerShown: false }}
      />
      <CardsStack.Screen
        name="CardDetails"
        component={CardDetailsScreen}
        options={{ title: "Карта" }}
      />
      <CardsStack.Screen
        name="CardForm"
        component={CardFormScreen}
        options={({ route }) => ({
          title: route.params?.id ? "Редакция на карта" : "Нова карта",
        })}
      />
      <CardsStack.Screen
        name="ScanCard"
        component={ScanCardScreen}
        options={{ title: "Сканирай карта" }}
      />
    </CardsStack.Navigator>
  );
}
const icon =
  (glyph) =>
  ({ focused }) => (
    <View
      style={{
        width: 46,
        height: 30,
        borderRadius: 15,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: focused ? colors.primarySoft : "transparent",
      }}
    >
      <Text style={{ fontSize: 19, opacity: focused ? 1 : 0.55 }}>{glyph}</Text>
    </View>
  );
