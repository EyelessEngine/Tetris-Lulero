import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '@/utils/tetrisConstants';
import type { Tetromino } from '@/utils/tetrisConstants';

interface NextPieceProps {
  piece: Tetromino | null;
  size?: 'small' | 'default';
}

export function NextPiece({ piece, size = 'default' }: NextPieceProps) {
  const PREVIEW_CELL_SIZE = size === 'small' ? 12 : 20;

  const renderPreview = () => {
    if (!piece) return null;

    return piece.shape.map((row, y) => (
      <View key={y} style={styles.previewRow}>
        {row.map((cell, x) => (
          <View
            key={x}
            style={[
              styles.previewCell,
              {
                width: PREVIEW_CELL_SIZE,
                height: PREVIEW_CELL_SIZE,
                backgroundColor: cell ? COLORS[piece.color] : 'transparent',
                borderColor: cell ? COLORS[piece.color] : 'transparent',
              },
            ]}
          />
        ))}
      </View>
    ));
  };

  return (
    <View style={[styles.container, size === 'small' && styles.containerSmall]}>
      <Text style={styles.title}>NEXT</Text>
      <View style={styles.preview}>{renderPreview()}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1a1a2e',
    borderRadius: 8,
    padding: 12,
    minWidth: 100,
  },
  containerSmall: {
    padding: 6,
    minWidth: 80,
    paddingLeft: 16,
    paddingRight: 16,
    minHeight: 60,
  },
  title: {
    color: '#00d4ff',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  preview: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 60,
    flexDirection: 'column',
    display: 'flex',
  },
  previewRow: {
    flexDirection: 'row',
  },
  previewCell: {
    borderWidth: 1,
  },
});