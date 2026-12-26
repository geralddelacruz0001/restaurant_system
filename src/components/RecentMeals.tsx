
import {
    StyleSheet,
    Text,
    View,
} from "react-native";

import type { Meal } from "../storage/meals";

import RecentMealsItem from "./RecentMealsItem";

// =====================================
// PROPS
// =====================================

interface RecentMealsProps {
  meals: Meal[];
}

// =====================================
// RECENT MEALS COMPONENT
// =====================================

export default function RecentMeals({
  meals,
}: RecentMealsProps) {

  return (

    <View style={styles.container}>

      {meals.length === 0 ? (

        <Text style={styles.empty}>
          No meals logged yet.
        </Text>

      ) : (

        meals.map((meal) => (

          <RecentMealsItem
            key={meal.id}
            name={meal.name}
            category={meal.category}
            price={meal.price}
            image={meal.image}
            date={
              meal.createdAt
                ? new Date(
                    meal.createdAt
                  ).toLocaleDateString()
                : "Recently added"
            }
            onPress={() => {
              console.log(
                "Selected meal:",
                meal.name
              );
            }}
          />

        ))

      )}

    </View>

  );

}

// =====================================
// STYLES
// =====================================

const styles = StyleSheet.create({

  container: {
    width: "100%",
  },

  empty: {
    color: "#A0A0A0",
    textAlign: "center",
    marginTop: 20,
    padding: 15,
  },

});
