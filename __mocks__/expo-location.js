export const Accuracy = { Balanced: 3, High: 4, Low: 1 };

export const getForegroundPermissionsAsync = jest.fn().mockResolvedValue({ status: 'granted' });
export const requestForegroundPermissionsAsync = jest.fn().mockResolvedValue({ status: 'granted' });
export const getCurrentPositionAsync = jest.fn().mockResolvedValue({
  coords: { latitude: 51.505, longitude: -0.09, accuracy: 10 },
});