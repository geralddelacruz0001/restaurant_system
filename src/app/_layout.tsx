
// import { Stack } from "expo-router";
// import { AuthProvider, useAuth } from "../contexts/AuthContext";
// import {
//   ActivityIndicator,
//   View,
// } from "react-native";

// function RootNavigator() {
//   const { loading } = useAuth();

//   if (loading) {
//     return (
//       <View
//         style={{
//           flex: 1,
//           backgroundColor: "#080D0B",
//           justifyContent: "center",
//           alignItems: "center",
//         }}
//       >
//         <ActivityIndicator size="large" color="#FFD700" />
//       </View>
//     );
//   }

//   return (
//     <Stack screenOptions={{ headerShown: false }}>
//       <Stack.Screen name="index" />
//       <Stack.Screen name="(auth)" />

//       <Stack.Screen name="user" />
//       <Stack.Screen name="admin" />
//       <Stack.Screen name="super-admin" />

//       <Stack.Screen name="cart" />
//       <Stack.Screen name="checkout" />
//       <Stack.Screen name="order-confirmation" />
//       <Stack.Screen name="order-history" />

//       <Stack.Screen name="all-meals" />
//       <Stack.Screen name="payment-success" />
//     </Stack>
//   );
// }

// export default function RootLayout() {
//   return (
//     <AuthProvider>
//       <RootNavigator />
//     </AuthProvider>
//   );
// }



import { Stack } from "expo-router";
import {
  ActivityIndicator,
  View,
} from "react-native";
import { AuthProvider, useAuth } from "../contexts/AuthContext";

function RootNavigator() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#080D0B",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator size="large" color="#FFD700" />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: "#080D0B",
        },
      }}
    />
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootNavigator />
    </AuthProvider>
  );
}


