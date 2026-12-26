
import AsyncStorage from "@react-native-async-storage/async-storage";

const CART_STORAGE_KEY = "@geraldzone_cart_v2";

export interface SupabaseMealForCart {
  id: number;
  name: string;
  category: string;
  price: number;
  rating: number | null;
  image_url: string | null;
}

export interface CartItem {
  id: number;
  name: string;
  category: string;
  price: string;
  rating?: string;
  image: string;
  quantity: number;
}

export const getCart = async (): Promise<CartItem[]> => {
  try {
    const data = await AsyncStorage.getItem(CART_STORAGE_KEY);

    if (!data) {
      return [];
    }

    const parsed: unknown = JSON.parse(data);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed as CartItem[];
  } catch (error) {
    console.error("Error getting cart:", error);
    throw error;
  }
};

const saveCart = async (items: CartItem[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify(items)
    );
  } catch (error) {
    console.error("Error saving cart:", error);
    throw error;
  }
};

export const addToCart = async (
  meal: SupabaseMealForCart
): Promise<CartItem[]> => {
  try {
    const cart = await getCart();

    const existingItem = cart.find(
      (item) => item.id === meal.id
    );

    let updatedCart: CartItem[];

    if (existingItem) {
      updatedCart = cart.map((item) =>
        item.id === meal.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      );
    } else {
      const newItem: CartItem = {
        id: meal.id,
        name: meal.name,
        category: meal.category,
        price: `₱${Number(meal.price).toFixed(2)}`,
        rating:
          meal.rating === null
            ? undefined
            : Number(meal.rating).toFixed(1),
        image: meal.image_url ?? "",
        quantity: 1,
      };

      updatedCart = [...cart, newItem];
    }

    await saveCart(updatedCart);

    return updatedCart;
  } catch (error) {
    console.error("Error adding to cart:", error);
    throw error;
  }
};

export const updateCartQuantity = async (
  id: number,
  quantity: number
): Promise<CartItem[]> => {
  try {
    const cart = await getCart();

    const updatedCart =
      quantity <= 0
        ? cart.filter((item) => item.id !== id)
        : cart.map((item) =>
            item.id === id
              ? { ...item, quantity }
              : item
          );

    await saveCart(updatedCart);

    return updatedCart;
  } catch (error) {
    console.error("Error updating cart quantity:", error);
    throw error;
  }
};

export const removeFromCart = async (
  id: number
): Promise<CartItem[]> => {
  try {
    const cart = await getCart();

    const updatedCart = cart.filter(
      (item) => item.id !== id
    );

    await saveCart(updatedCart);

    return updatedCart;
  } catch (error) {
    console.error("Error removing cart item:", error);
    throw error;
  }
};

export const clearCart = async (): Promise<void> => {
  try {
    await saveCart([]);
  } catch (error) {
    console.error("Error clearing cart:", error);
    throw error;
  }
};
