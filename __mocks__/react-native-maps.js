import React from 'react';
import { View } from 'react-native';

const MapView = ({ children, testID, ...props }) =>
  React.createElement(View, { testID: testID || 'map-view', ...props }, children);

MapView.Animated = MapView;

const Marker = ({ children, testID, ...props }) =>
  React.createElement(View, { testID: testID || 'map-marker', ...props }, children);

const Callout = ({ children, testID, ...props }) =>
  React.createElement(View, { testID: testID || 'map-callout', ...props }, children);

const UrlTile = (props) => React.createElement(View, { testID: 'url-tile', ...props });

export default MapView;
export { Marker, Callout, UrlTile };