import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface GameStatsProps {
  score: number;
  level: number;
  lines: number;
}

export function GameStats({ score, level, lines }: GameStatsProps) {
  return (
    <View style={styles.container}>
      <View style={styles.statItem}>
        <Text style={styles.statLabel}>SCORE</Text>
        <Text style={styles.statValue}>{score.toLocaleString()}</Text>
      </View>
      <View style={styles.statItem}>
        <Text style={styles.statLabel}>LEVEL</Text>
        <Text style={styles.statValue}>{level}</Text>
      </View>
      <View style={styles.statItem}>
        <Text style={styles.statLabel}>LINES</Text>
        <Text style={styles.statValue}>{lines}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 16,
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    color: '#666',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  statValue: {
    color: '#00d4ff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});