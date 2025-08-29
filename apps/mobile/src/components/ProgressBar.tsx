import React from 'react';
import { View, Text } from 'react-native';

interface ProgressBarProps {
  value: number; // 0-100
  size?: number;
  height?: number;
  color?: string;
  backgroundColor?: string;
  showValue?: boolean;
  label?: string;
}

export default function ProgressBar({
  value,
  size = 60,
  height = 8,
  color = '#3b82f6',
  backgroundColor = '#e2e8f0',
  showValue = true,
  label
}: ProgressBarProps) {
  const normalizedValue = Math.max(0, Math.min(100, value));
  
  const getColor = (val: number) => {
    if (val >= 75) return '#16a34a'; // Green
    if (val >= 60) return '#65a30d'; // Light green  
    if (val >= 45) return '#eab308'; // Yellow
    if (val >= 30) return '#f97316'; // Orange
    return '#dc2626'; // Red
  };

  const dynamicColor = color === '#3b82f6' ? getColor(normalizedValue) : color;

  return (
    <View style={{ alignItems: 'center', width: size }}>
      {showValue && (
        <Text style={{
          fontSize: size * 0.35,
          fontWeight: 'bold',
          color: dynamicColor,
          marginBottom: 4
        }}>
          {Math.round(normalizedValue)}
        </Text>
      )}
      
      <View style={{
        width: size,
        height: height,
        backgroundColor: backgroundColor,
        borderRadius: height / 2,
        overflow: 'hidden'
      }}>
        <View style={{
          width: `${normalizedValue}%`,
          height: '100%',
          backgroundColor: dynamicColor,
          borderRadius: height / 2
        }} />
      </View>
      
      {label && (
        <Text style={{
          fontSize: 10,
          color: '#64748b',
          marginTop: 4,
          textAlign: 'center'
        }}>
          {label}
        </Text>
      )}
    </View>
  );
}