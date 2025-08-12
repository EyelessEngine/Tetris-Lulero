import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Trophy, RotateCcw } from 'lucide-react-native';

type HighScore = {
  score: number;
  level: number;
  lines: number;
  date: string;
};

export default function ScoresScreen() {
  const [highScores, setHighScores] = useState<HighScore[]>([]);

  useEffect(() => {
    loadHighScores();
  }, []);

  const loadHighScores = async () => {
    try {
      const scores = await AsyncStorage.getItem('tetris_high_scores');
      if (scores) {
        setHighScores(JSON.parse(scores));
      }
    } catch (error) {
      console.error('Error loading high scores:', error);
    }
  };

  const clearScores = () => {
    Alert.alert(
      'Clear High Scores',
      'Are you sure you want to clear all high scores?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.removeItem('tetris_high_scores');
              setHighScores([]);
            } catch (error) {
              console.error('Error clearing scores:', error);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Trophy size={32} color="#00d4ff" />
        <Text style={styles.title}>HIGH SCORES</Text>
        <TouchableOpacity onPress={clearScores} style={styles.clearButton}>
          <RotateCcw size={24} color="#ff6b35" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scoresList}>
        {highScores.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No high scores yet!</Text>
            <Text style={styles.emptySubtext}>
              Play some games to see your best scores here.
            </Text>
          </View>
        ) : (
          highScores.map((score: HighScore, index) => (
            <View key={index} style={styles.scoreItem}>
              <View style={styles.scoreRank}>
                <Text style={styles.rankText}>#{index + 1}</Text>
              </View>
              <View style={styles.scoreDetails}>
                <Text style={styles.scoreValue}>{score.score.toLocaleString()}</Text>
                <Text style={styles.scoreInfo}>
                  Level {score.level} • {score.lines} lines
                </Text>
                <Text style={styles.scoreDate}>
                  {new Date(score.date).toLocaleDateString()}
                </Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Complete lines to increase your score!
        </Text>
        <Text style={styles.footerSubtext}>
          Single: 40pts • Double: 100pts • Triple: 300pts • Tetris: 1200pts
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f23',
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 30,
    paddingTop: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#00d4ff',
  },
  clearButton: {
    padding: 8,
  },
  scoresList: {
    flex: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 20,
    color: '#666',
    marginBottom: 10,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#444',
    textAlign: 'center',
  },
  scoreItem: {
    flexDirection: 'row',
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#00d4ff',
  },
  scoreRank: {
    justifyContent: 'center',
    marginRight: 16,
  },
  rankText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#00d4ff',
  },
  scoreDetails: {
    flex: 1,
  },
  scoreValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  scoreInfo: {
    fontSize: 14,
    color: '#888',
    marginBottom: 2,
  },
  scoreDate: {
    fontSize: 12,
    color: '#666',
  },
  footer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
  },
  footerText: {
    fontSize: 14,
    color: '#00d4ff',
    textAlign: 'center',
    marginBottom: 8,
  },
  footerSubtext: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
});