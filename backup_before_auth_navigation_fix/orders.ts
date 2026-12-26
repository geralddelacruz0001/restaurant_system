
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { CartItem } from "./cart";

const ORDERS_STORAGE_KEY = "@geraldzone_orders";

export interface CustomerDetails {
  fullName: string;
  phone: string;
  address: string;
}

export type PaymentMethod = "gcash" | "card";

export interface Order {
  orderNumber: string;
  customer: CustomerDetails;
  paymentMethod: PaymentMethod;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: string;
  createdAt: string;
}

export const getOrders = async (): Promise<Order[]> => {
  try {
    const data = await AsyncStorage.getItem(ORDERS_STORAGE_KEY);

    if (!data) {
      return [];
    }

    const parsed: unknown = JSON.parse(data);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed as Order[];
  } catch (error) {
    console.error("Error getting orders:", error);
    return [];
  }
};

export const saveOrder = async (
  order: Order
): Promise<void> => {
  try {
    const orders = await getOrders();

    const updatedOrders = [order, ...orders];

    await AsyncStorage.setItem(
      ORDERS_STORAGE_KEY,
      JSON.stringify(updatedOrders)
    );
  } catch (error) {
    console.error("Error saving order:", error);
    throw error;
  }
};
