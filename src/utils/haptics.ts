
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

// Haptics are skipped on web.
const isWeb = Platform.OS === "web";

// LIGHT FEEDBACK
export const lightHaptic = async (): Promise<void> => {
  if (isWeb) return;

  try {
    await Haptics.impactAsync(
      Haptics.ImpactFeedbackStyle.Light
    );
  } catch (error) {
    console.warn("Light haptic failed:", error);
  }
};

// MEDIUM FEEDBACK
export const mediumHaptic = async (): Promise<void> => {
  if (isWeb) return;

  try {
    await Haptics.impactAsync(
      Haptics.ImpactFeedbackStyle.Medium
    );
  } catch (error) {
    console.warn("Medium haptic failed:", error);
  }
};

// HEAVY FEEDBACK
export const heavyHaptic = async (): Promise<void> => {
  if (isWeb) return;

  try {
    await Haptics.impactAsync(
      Haptics.ImpactFeedbackStyle.Heavy
    );
  } catch (error) {
    console.warn("Heavy haptic failed:", error);
  }
};

// SUCCESS FEEDBACK
export const successHaptic = async (): Promise<void> => {
  if (isWeb) return;

  try {
    await Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success
    );
  } catch (error) {
    console.warn("Success haptic failed:", error);
  }
};

// ERROR FEEDBACK
export const errorHaptic = async (): Promise<void> => {
  if (isWeb) return;

  try {
    await Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Error
    );
  } catch (error) {
    console.warn("Error haptic failed:", error);
  }
};

// WARNING FEEDBACK
export const warningHaptic = async (): Promise<void> => {
  if (isWeb) return;

  try {
    await Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Warning
    );
  } catch (error) {
    console.warn("Warning haptic failed:", error);
  }
};

// SELECTION FEEDBACK
export const selectionHaptic = async (): Promise<void> => {
  if (isWeb) return;

  try {
    await Haptics.selectionAsync();
  } catch (error) {
    console.warn("Selection haptic failed:", error);
  }
};
