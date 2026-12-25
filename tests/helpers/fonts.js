/** Instead of expo-font: all the fonts are already here */
module.exports = {
  isLoaded: () => true,
  isLoading: () => false,
  loadAsync: async () => undefined,
  useFonts: () => [true, null],
};
