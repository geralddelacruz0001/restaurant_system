
import { Tabs } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import LogoutButton from "../../../components/LogoutButton";

export default function AdminTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerTitle: "GeraldZone Admin",
        headerStyle: {
          backgroundColor: "#080D0B",
        },
        headerTintColor: "#FFD700",
        headerTitleStyle: {
          fontWeight: "bold",
        },
        headerRight: () => <LogoutButton />,

        tabBarActiveTintColor: "#FFD700",
        tabBarInactiveTintColor: "#888888",
        tabBarStyle: {
          backgroundColor: "#101914",
          borderTopColor: "#263329",
          height: 65,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "bold",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Dashboard",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="grid-outline"
              size={size}
              color={focused ? "#FFD700" : "#888888"}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="add-meal"
        options={{
          title: "Add Meal",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="add-circle-outline"
              size={size}
              color={focused ? "#FFD700" : "#888888"}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="meals"
        options={{
          title: "Meals",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="restaurant-outline"
              size={size}
              color={focused ? "#FFD700" : "#888888"}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="inventory"
        options={{
          title: "Inventory",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="cube-outline"
              size={size}
              color={focused ? "#FFD700" : "#888888"}
            />
          ),
        }}
      />
    </Tabs>
  );
}
