
import {
    StyleSheet,
    View,
} from "react-native";

import type { Meal } from "../storage/meals";

import GeeCard from "./GeeCard";

// =====================================
// PROPS
// =====================================

interface GeeGridProps {
  data: Meal[];
  onMealPress?: (meal: Meal) => void;
  onDeleteMeal?: (meal: Meal) => void;
}

// =====================================
// GEE GRID COMPONENT
// =====================================

export default function GeeGrid({
  data,
  onMealPress,
  onDeleteMeal,
}: GeeGridProps) {

  return (
    <View style={styles.grid}>

      {data.map((meal) => (

        <GeeCard
          key={meal.id}
          meal={meal}
          onPress={onMealPress}
          onDelete={onDeleteMeal}
        />

      ))}

    </View>
  );
}

// =====================================
// STYLES
// =====================================

const styles = StyleSheet.create({

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    width: "100%",
  },

});
