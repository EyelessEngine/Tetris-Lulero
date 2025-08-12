import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { ChevronLeft, ChevronRight, RotateCw, ChevronDown } from 'lucide-react-native';

interface GameControlsProps {
  onMoveLeft: () => void;
  onMoveRight: () => void;
  disabled: boolean;
  onlyLeft?: boolean;
  onlyRight?: boolean;
}

export function GameControls({ onMoveLeft, onMoveRight, disabled, onlyLeft, onlyRight }: GameControlsProps) {
  return (
    <View style={styles.container}>
      <View style={styles.bottomRow}>
        {!onlyRight && (
          <TouchableOpacity
            style={[styles.controlButton, styles.moveButton, disabled && styles.disabled]}
            onPress={onMoveLeft}
            disabled={disabled}
          >
            <ChevronLeft size={32} color={disabled ? '#444' : 'white'} />
          </TouchableOpacity>
        )}
        {!onlyLeft && (
          <TouchableOpacity
            style={[styles.controlButton, styles.moveButton, disabled && styles.disabled]}
            onPress={onMoveRight}
            disabled={disabled}
          >
            <ChevronRight size={32} color={disabled ? '#444' : 'white'} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 20,
    paddingHorizontal: 20,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  controlButton: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 80,
    minHeight: 80,
    borderWidth: 2,
    borderColor: '#00d4ff',
  },
  moveButton: {
    minWidth: 60,
    paddingHorizontal: 8,
    backgroundColor: '#2a2a3e',
  },
  rotateButton: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  dropButton: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
  },
  disabled: {
    backgroundColor: '#333',
    borderColor: '#444',
  },
  buttonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 4,
  },
  disabledText: {
    color: '#444',
  },
});