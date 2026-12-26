
import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";

export default function UserTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#FFD700",
        tabBarInactiveTintColor: "#888888",
        tabBarStyle: {
          backgroundColor: "#101914",
          borderTopColor: "#26352C",
          height: 72,
          paddingTop: 7,
          paddingBottom: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "700",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="home"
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
            name="restaurant"
            size={size}
            color={focused ? "#FFD700" : "#888888"}
          />
        ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="person"
              size={size}
              color={focused ? "#FFD700" : "#888888"}
            />
          ),
        }}
      />
    </Tabs>
  );
}
