
import AsyncStorage from "@react-native-async-storage/async-storage";

// =====================================
// STORAGE KEYS
// =====================================

const MEALS_STORAGE_KEY = "@geraldzone_meals";
const SAMPLE_SEED_KEY = "@geraldzone_sample_meals_seeded";

// =====================================
// MEAL INTERFACES
// =====================================

export interface Meal {
  id: number;
  name: string;
  category: string;
  price: string;
  rating?: string;
  image: string;
  createdAt: string;
}

export type NewMeal = Omit<Meal, "id" | "createdAt">;

// =====================================
// GET ALL MEALS
// =====================================

export const getMeals = async (): Promise<Meal[]> => {
  try {
    const storedData = await AsyncStorage.getItem(
      MEALS_STORAGE_KEY
    );

    if (!storedData) {
      return [];
    }

    const parsedData: unknown = JSON.parse(storedData);

    if (!Array.isArray(parsedData)) {
      return [];
    }

    return parsedData as Meal[];
  } catch (error) {
    console.error("Error retrieving meals:", error);
    throw error;
  }
};

// =====================================
// SAVE MEALS
// =====================================

const saveMeals = async (
  meals: Meal[]
): Promise<void> => {
  try {
    await AsyncStorage.setItem(
      MEALS_STORAGE_KEY,
      JSON.stringify(meals)
    );
  } catch (error) {
    console.error("Error saving meals:", error);
    throw error;
  }
};

// =====================================
// ADD NEW MEAL
// =====================================

export const addMeal = async (
  meal: NewMeal
): Promise<Meal> => {
  try {
    const existingMeals = await getMeals();

    let newId = Date.now();

    while (
      existingMeals.some((item) => item.id === newId)
    ) {
      newId++;
    }

    const newMeal: Meal = {
      ...meal,
      id: newId,
      createdAt: new Date().toISOString(),
    };

    const updatedMeals = [
      newMeal,
      ...existingMeals,
    ];

    await saveMeals(updatedMeals);

    return newMeal;
  } catch (error) {
    console.error("Error adding meal:", error);
    throw error;
  }
};

// =====================================
// DELETE ONE MEAL
// =====================================

export const deleteMeal = async (
  id: number
): Promise<void> => {
  try {
    const existingMeals = await getMeals();

    const updatedMeals = existingMeals.filter(
      (meal) => meal.id !== id
    );

    await saveMeals(updatedMeals);

    console.log("Meal deleted:", id);
  } catch (error) {
    console.error("Error deleting meal:", error);
    throw error;
  }
};

// =====================================
// CLEAR ALL MEALS
// =====================================

export const clearAllMeals = async (): Promise<void> => {
  try {
    await saveMeals([]);

    console.log("All meals cleared successfully.");
  } catch (error) {
    console.error("Error clearing all meals:", error);
    throw error;
  }
};

// =====================================
// SEED SAMPLE MEALS
// =====================================

export const seedSampleMeals = async (): Promise<Meal[]> => {
  try {
    // Get existing meals.
    const existingMeals = await getMeals();

    // Check if sample data was already seeded.
    const alreadySeeded = await AsyncStorage.getItem(
      SAMPLE_SEED_KEY
    );

    if (alreadySeeded === "true") {
      return existingMeals;
    }

    // =================================
    // SAMPLE DATA
    // =================================

    const sampleMeals: NewMeal[] = [
      {
        name: "Chicken Adobo",
        category: "Filipino",
        price: "₱180",
        rating: "4.9",
        image: "https://images.unsplash.com/photo-1547592180-85f173990554?w=500",
      },
      {
        name: "Pork Sinigang",
        category: "Filipino",
        price: "₱220",
        rating: "4.8",
        image: "https://images.unsplash.com/photo-1547592180-85f173990554?w=500",
      },
      {
        name: "Sushi Platter",
        category: "Japanese",
        price: "₱350",
        rating: "4.9",
        image: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=500",
      },
      {
        name: "Chicken Ramen",
        category: "Japanese",
        price: "₱280",
        rating: "4.7",
        image: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500",
      },
      {
        name: "Beef Burger",
        category: "American",
        price: "₱199",
        rating: "4.8",
        image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=500",
      },
      {
        name: "French Fries",
        category: "American",
        price: "₱99",
        rating: "4.5",
        image: "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500",
      },
      {
        name: "Pepperoni Pizza",
        category: "Italian",
        price: "₱399",
        rating: "4.9",
        image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=500",
      },
      {
        name: "Spaghetti Carbonara",
        category: "Italian",
        price: "₱250",
        rating: "4.8",
        image: "https://images.unsplash.com/photo-1612874742237-6526221588e3?w=500",
      },
      {
        name: "Pancit Canton",
        category: "Filipino",
        price: "₱150",
        rating: "4.6",
        image: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=500",
      },
      {
        name: "California Maki",
        category: "Japanese",
        price: "₱230",
        rating: "4.7",
        image: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?w=500",
      },
      {
        name: "Cheese Sandwich",
        category: "American",
        price: "₱120",
        rating: "4.5",
        image: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=500",
      },
      {
        name: "Lasagna",
        category: "Italian",
        price: "₱320",
        rating: "4.9",
        image: "https://images.unsplash.com/photo-1574894709920-11b28e7367e3?w=500",
      },
    ];

    // =================================
    // FIND MISSING SAMPLE MEALS
    // =================================

    const existingNames = new Set(
      existingMeals.map((meal) =>
        meal.name.toLowerCase()
      )
    );

    const missingSamples = sampleMeals.filter(
      (meal) =>
        !existingNames.has(meal.name.toLowerCase())
    );

    // If all samples already exist, mark as seeded.
    if (missingSamples.length === 0) {
      await AsyncStorage.setItem(
        SAMPLE_SEED_KEY,
        "true"
      );

      return existingMeals;
    }

    // =================================
    // CREATE SAMPLE MEAL RECORDS
    // =================================

    const now = new Date().toISOString();

    let nextId = Date.now();

    const newSamples: Meal[] = missingSamples.map(
      (meal) => {
        while (
          existingMeals.some(
            (item) => item.id === nextId
          )
        ) {
          nextId++;
        }

        const newMeal: Meal = {
          ...meal,
          id: nextId,
          createdAt: now,
        };

        nextId++;

        return newMeal;
      }
    );

    // =================================
    // SAVE SAMPLE MEALS
    // =================================

    const updatedMeals = [
      ...newSamples,
      ...existingMeals,
    ];

    await saveMeals(updatedMeals);

    // Mark samples as seeded only after saving.
    await AsyncStorage.setItem(
      SAMPLE_SEED_KEY,
      "true"
    );

    console.log(
      "Sample meals saved:",
      newSamples.length
    );

    return updatedMeals;

  } catch (error) {
    console.error(
      "Error seeding sample meals:",
      error
    );

    throw error;
  }
};
