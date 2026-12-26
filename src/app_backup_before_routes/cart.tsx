
import { useCallback, useState } from "react";

import {
    ActivityIndicator,
    Alert,
    Image,
    Platform,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { useFocusEffect, useRouter } from "expo-router";

// const router = useRouter();

import {
    clearCart,
    getCart,
    removeFromCart,
    updateCartQuantity,
    type CartItem,
} from "../storage/cart";

const getNumericPrice = (price: string): number => {
  const numericPrice = Number(
    price.replace(/[^0-9.]/g, "")
  );

  return Number.isFinite(numericPrice)
    ? numericPrice
    : 0;
};

export default function CartScreen() {
  const router = useRouter();

  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadCart = useCallback(async () => {
    try {
      setLoading(true);

      const savedCart = await getCart();

      setCart(savedCart);
    } catch (error) {
      console.error("Failed to load cart:", error);

      Alert.alert(
        "Error",
        "Unable to load your cart."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCart();
    }, [loadCart])
  );

  const changeQuantity = async (
    item: CartItem,
    amount: number
  ) => {
    try {
      const newQuantity = item.quantity + amount;

      const updatedCart = await updateCartQuantity(
        item.id,
        newQuantity
      );

      setCart(updatedCart);
    } catch (error) {
      console.error("Quantity update failed:", error);

      Alert.alert("Error", "Unable to update quantity.");
    }
  };

  
    const handleRemove = (item: CartItem) => {
    const removeItem = async () => {
        try {
        const updatedCart = await removeFromCart(item.id);
        setCart(updatedCart);
        } catch (error) {
        console.error("Remove failed:", error);
        Alert.alert("Error", "Unable to remove this item.");
        }
    };

    if (Platform.OS === "web") {
        const confirmed = window.confirm(
        `Remove ${item.name} from your cart?`
        );

        if (confirmed) {
        void removeItem();
        }

        return;
    }

    Alert.alert(
        "Remove Item",
        `Remove ${item.name} from your cart?`,
        [
        { text: "Cancel", style: "cancel" },
        {
            text: "Remove",
            style: "destructive",
            onPress: () => void removeItem(),
        },
        ]
    );
    };


  const handleClearCart = () => {
    Alert.alert(
      "Clear Cart",
      "Are you sure you want to remove all items?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Clear All",
          style: "destructive",
          onPress: async () => {
            try {
              await clearCart();
              setCart([]);
            } catch (error) {
              console.error("Clear cart failed:", error);

              Alert.alert(
                "Error",
                "Unable to clear cart."
              );
            }
          },
        },
      ]
    );
  };

  const totalItems = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const totalPrice = cart.reduce(
    (total, item) =>
      total +
      getNumericPrice(item.price) * item.quantity,
    0
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>‹</Text>
        </TouchableOpacity>

        <View style={styles.headerTitle}>
          <Text style={styles.label}>YOUR COLLECTION</Text>
          <Text style={styles.title}>My Cart</Text>
        </View>

        <Text style={styles.cartIcon}>🛒</Text>
      </View>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#ffd700"
          style={styles.loader}
        />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {cart.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>🛒</Text>

              <Text style={styles.emptyTitle}>
                Your Cart is Empty
              </Text>

              <Text style={styles.emptySubtitle}>
                Add your favorite meals to get started.
              </Text>

              <TouchableOpacity
                style={styles.shopButton}
                onPress={() => router.push("/meals")}
              >
                <Text style={styles.shopButtonText}>
                  Explore Meals
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                  Cart Items
                </Text>

                <Text style={styles.itemCount}>
                  {totalItems} items
                </Text>
              </View>

              {cart.map((item) => (
                <View
                  key={item.id}
                  style={styles.itemCard}
                >
                  <Image
                    source={{ uri: item.image }}
                    style={styles.itemImage}
                  />

                  <View style={styles.itemDetails}>
                    <Text style={styles.itemName}>
                      {item.name}
                    </Text>

                    <Text style={styles.category}>
                      {item.category}
                    </Text>

                    <Text style={styles.itemPrice}>
                      {item.price}
                    </Text>

                    <View style={styles.quantityRow}>
                      <TouchableOpacity
                        style={styles.quantityButton}
                        onPress={() =>
                          changeQuantity(item, -1)
                        }
                      >
                        <Text style={styles.quantityText}>
                          −
                        </Text>
                      </TouchableOpacity>

                      <Text style={styles.quantityValue}>
                        {item.quantity}
                      </Text>

                      <TouchableOpacity
                        style={styles.quantityButton}
                        onPress={() =>
                          changeQuantity(item, 1)
                        }
                      >
                        <Text style={styles.quantityText}>
                          +
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.removeButton}
                        onPress={() => handleRemove(item)}
                      >
                        <Text style={styles.removeText}>
                          Remove
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              ))}

              <View style={styles.summary}>
                <Text style={styles.summaryTitle}>
                  Order Summary
                </Text>

                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>
                    Total Items
                  </Text>

                  <Text style={styles.summaryValue}>
                    {totalItems}
                  </Text>
                </View>

                <View style={styles.divider} />

                <View style={styles.summaryRow}>
                  <Text style={styles.totalLabel}>
                    Total Price
                  </Text>

                  <Text style={styles.totalPrice}>
                    ₱{totalPrice.toFixed(2)}
                  </Text>
                </View>

                
                <TouchableOpacity
                style={styles.checkoutButton}
                onPress={() => router.push("/checkout")}
                >
                <Text style={styles.checkoutButtonText}>
                    Proceed to Checkout
                </Text>
                </TouchableOpacity>

              </View>
            </>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#080D0B",
    paddingHorizontal: 18,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 55,
    marginBottom: 30,
  },

  backButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#17271D",
    justifyContent: "center",
    alignItems: "center",
  },

  backText: {
    color: "#ffd700",
    fontSize: 32,
    lineHeight: 36,
  },

  headerTitle: {
    flex: 1,
    marginLeft: 13,
  },

  label: {
    color: "#ffd700",
    fontSize: 10,
    letterSpacing: 2,
    fontWeight: "bold",
  },

  title: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "bold",
    marginTop: 3,
  },

  cartIcon: {
    fontSize: 27,
  },

  loader: {
    marginTop: 50,
  },

  scrollContent: {
    paddingBottom: 40,
  },

  emptyContainer: {
    alignItems: "center",
    marginTop: 100,
    paddingHorizontal: 20,
  },

  emptyIcon: {
    fontSize: 65,
    marginBottom: 20,
  },

  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "bold",
  },

  emptySubtitle: {
    color: "#8A9B90",
    fontSize: 13,
    textAlign: "center",
    marginTop: 10,
  },

  shopButton: {
    backgroundColor: "#ffd700",
    paddingHorizontal: 25,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 25,
  },

  shopButtonText: {
    color: "#080D0B",
    fontWeight: "bold",
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 17,
  },

  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "bold",
  },

  itemCount: {
    color: "#ffd700",
    fontSize: 13,
  },

  itemCard: {
    flexDirection: "row",
    backgroundColor: "#101914",
    padding: 12,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#665719",
    marginBottom: 14,
  },

  itemImage: {
    width: 95,
    height: 115,
    borderRadius: 10,
    backgroundColor: "#17221B",
  },

  itemDetails: {
    flex: 1,
    marginLeft: 12,
    justifyContent: "center",
  },

  itemName: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },

  category: {
    color: "#8A9B90",
    fontSize: 11,
    marginTop: 4,
  },

  itemPrice: {
    color: "#ffd700",
    fontSize: 14,
    fontWeight: "bold",
    marginTop: 8,
  },

  quantityRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
    gap: 9,
  },

  quantityButton: {
    width: 27,
    height: 27,
    backgroundColor: "#26372A",
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },

  quantityText: {
    color: "#ffd700",
    fontSize: 19,
    fontWeight: "bold",
  },

  quantityValue: {
    color: "#FFFFFF",
    fontWeight: "bold",
    minWidth: 14,
    textAlign: "center",
  },

  removeButton: {
    marginLeft: "auto",
  },

  removeText: {
    color: "#FF7777",
    fontSize: 11,
  },

  summary: {
    backgroundColor: "#101914",
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#665719",
    padding: 18,
    marginTop: 15,
  },

  summaryTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "bold",
    marginBottom: 20,
  },

  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 15,
  },

  summaryLabel: {
    color: "#8A9B90",
    fontSize: 13,
  },

  summaryValue: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },

  divider: {
    height: 1,
    backgroundColor: "#344137",
    marginBottom: 15,
  },

  totalLabel: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },

  totalPrice: {
    color: "#ffd700",
    fontSize: 19,
    fontWeight: "bold",
  },

  clearButton: {
    backgroundColor: "#351919",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 10,
  },

  clearButtonText: {
    color: "#FF7777",
    fontWeight: "bold",
  },


    checkoutButton: {
    backgroundColor: "#FFD700",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 15,
    },

    checkoutButtonText: {
    color: "#080D0B",
    fontSize: 16,
    fontWeight: "bold",
    },

});
