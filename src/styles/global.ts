
import { Platform, StyleSheet } from "react-native";

const globalStyles = StyleSheet.create({

  // MAIN BACKGROUND
  container: {
    flex: 1,
    backgroundColor: "#080D0B",
    padding: 20,
  },

  // HEADER
  header: {
    marginTop: 40,
    marginBottom: 25,
  },

  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#9CFFB5",
    letterSpacing: 1,
  },

  subtitle: {
    fontSize: 14,
    color: "#8A9B90",
    marginTop: 6,
  },

  // CARD
  card: {
    backgroundColor: "#101914",
    borderRadius: 20,
    padding: 20,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "rgba(156,255,181,0.25)",

    ...Platform.select({
      android: {
        elevation: 8,
      },
      ios: {
        shadowColor: "#9CFFB5",
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
    }),
  },

  cardTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFFFFF",
    marginBottom: 10,
  },

  cardDescription: {
    fontSize: 14,
    color: "#A0B5A7",
    lineHeight: 22,
  },

  // BUTTON
  button: {
    backgroundColor: "#9CFFB5",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 15,
  },

  buttonText: {
    color: "#080D0B",
    fontSize: 15,
    fontWeight: "bold",
  },

  // SECONDARY CARD
  secondaryCard: {
    backgroundColor: "#171F29",
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: "#8B5CF6",
    marginBottom: 18,
  },

  // INPUT
  input: {
    backgroundColor: "#101914",
    borderWidth: 1,
    borderColor: "#35483B",
    borderRadius: 12,
    padding: 15,
    color: "#FFFFFF",
    fontSize: 15,
  },

});

export default globalStyles;
