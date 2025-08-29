import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';

interface GaugeChartProps {
  value: number; // 0-100
  size?: number;
  strokeWidth?: number;
  color?: string;
  backgroundColor?: string;
  showValue?: boolean;
  label?: string;
}

export default function GaugeChart({
  value,
  size = 60,
  strokeWidth = 6,
  color = '#3b82f6',
  backgroundColor = '#e2e8f0',
  showValue = true,
  label
}: GaugeChartProps) {
  const normalizedValue = Math.max(0, Math.min(100, value));
  
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius; // Full circle circumference
  const halfCircumference = circumference / 2; // Half circle
  const strokeDashoffset = halfCircumference - (normalizedValue / 100) * halfCircumference;
  
  const getColor = (val: number) => {
    if (val >= 75) return '#16a34a'; // Green
    if (val >= 60) return '#65a30d'; // Light green  
    if (val >= 45) return '#eab308'; // Yellow
    if (val >= 30) return '#f97316'; // Orange
    return '#dc2626'; // Red
  };

  const dynamicColor = color === '#3b82f6' ? getColor(normalizedValue) : color;

  // Height is half the size plus stroke width
  const svgHeight = size / 2 + strokeWidth;

  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: size, height: svgHeight, overflow: 'hidden' }}>
        <Svg width={size} height={size} style={{ position: 'absolute', top: 0 }}>
          <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
            {/* Background half-circle */}
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={backgroundColor}
              strokeWidth={strokeWidth}
              fill="none"
              strokeDasharray={`${halfCircumference} ${halfCircumference}`}
              strokeLinecap="round"
            />
            
            {/* Value arc */}
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={dynamicColor}
              strokeWidth={strokeWidth}
              fill="none"
              strokeDasharray={`${halfCircumference} ${halfCircumference}`}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
            />
          </G>
        </Svg>
        
        {showValue && (
          <View style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            alignItems: 'center',
            height: svgHeight,
            justifyContent: 'flex-end',
            paddingBottom: strokeWidth / 2
          }}>
            <Text style={{
              fontSize: size * 0.28,
              fontWeight: 'bold',
              color: dynamicColor
            }}>
              {Math.round(normalizedValue)}
            </Text>
          </View>
        )}
      </View>
      
      {label && (
        <Text style={{
          fontSize: 12,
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