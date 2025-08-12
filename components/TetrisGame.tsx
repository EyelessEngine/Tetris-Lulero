// Componente principal de la lógica del juego Tetris
// Conecta con: TetrisBoard (renderiza el tablero), index.tsx (controla el estado global), GameStats, NextPiece
// Expone métodos vía ref para controlar el juego desde el padre (pausa, reanuda, mueve, rota, inicia)

import React, { forwardRef, useImperativeHandle, useRef, useEffect, useState } from 'react';
import { View, StyleSheet, Dimensions, Platform, Text } from 'react-native';
import { TetrisBoard } from './TetrisBoard'; // Renderiza el tablero y maneja interacción táctil
import { NextPiece } from './NextPiece'; // (No se usa aquí, solo en el header)
import { TETROMINOS, BOARD_WIDTH, BOARD_HEIGHT } from '@/utils/tetrisConstants';
import { createEmptyBoard, isValidMove, clearLines, rotatePiece } from '@/utils/tetrisUtils';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Board, Tetromino } from '@/utils/tetrisConstants';
import { createAudioPlayer } from 'expo-audio';
import { Audio } from 'expo-av';

// Props que recibe desde el padre (index.tsx)
interface TetrisGameProps {
  gameState: 'menu' | 'playing' | 'paused' | 'gameOver' | 'reset';
  onGameOver: (finalScore: number) => void;
  onScoreUpdate: (newScore: number, newLines: number, newLevel: number) => void;
  level: number;
  setLevel: (l: number) => void;
  onNextPieceChange?: (nextPiece: Tetromino | null) => void;
  board: Board;
  setBoard: (b: Board) => void;
  currentPiece: Tetromino | null;
  setCurrentPiece: (p: Tetromino | null) => void;
  nextPiece: Tetromino | null;
  setNextPiece: (p: Tetromino | null) => void;
  score: number;
  setScore: (s: number) => void;
  lines: number;
  setLines: (l: number) => void;
}

// Métodos expuestos vía ref para control externo
export interface TetrisGameRef {
  startGame: () => void;
  pauseGame: () => void;
  resumeGame: () => void;
  moveLeft: () => void;
  moveRight: () => void;
  rotate: () => void;
  drop: () => void;
  hardDrop: () => void;
  softDrop: () => void; // Nuevo método para bajar una fila
}

const { width } = Dimensions.get('window');

export const TetrisGame = React.forwardRef<TetrisGameRef, TetrisGameProps>(
  ({ gameState, onGameOver, onScoreUpdate, level, setLevel, onNextPieceChange, board, setBoard, currentPiece, setCurrentPiece, nextPiece, setNextPiece, score, setScore, lines, setLines }, ref) => {
    const [dropTime, setDropTime] = useState(1000); // Velocidad de caída
    // Refs para controlar el loop y sincronizar estado
    const gameLoopRef = useRef<number | null>(null);
    const lastDropTimeRef = useRef(0);
    const levelRef = useRef(level);
    const gameStateRef = useRef(gameState);
    useEffect(() => { levelRef.current = level; }, [level]);
    useEffect(() => { gameStateRef.current = gameState; }, [gameState]);

    // Expone los métodos al padre vía ref
    useImperativeHandle(ref, () => ({
      startGame,
      pauseGame,
      resumeGame,
      moveLeft,
      moveRight,
      rotate,
      drop: dropPiece,
      hardDrop,
      softDrop,
      cancelDrop,
    }));

    // Detiene el loop al pausar o salir de playing
    useEffect(() => {
      if (gameState !== 'playing') {
        stopGameLoop();
      }
      return () => stopGameLoop();
    }, [gameState]);

    // Inicia el loop solo cuando hay pieza y el juego está en playing
    useEffect(() => {
      if (gameState === 'playing' && currentPiece) {
        startGameLoop();
      }
    }, [gameState, currentPiece]);

    // Ajusta la velocidad de caída según el nivel
    useEffect(() => {
      setDropTime(Math.max(50, 1000 - (level - 1) * 100));
    }, [level]);

    // Notifica al padre la próxima pieza para el header
    useEffect(() => {
      if (onNextPieceChange) {
        onNextPieceChange(nextPiece);
      }
    }, [nextPiece]);

    // Genera una pieza aleatoria
    const getRandomPiece = (): Tetromino => {
      const pieces = Object.keys(TETROMINOS) as (keyof typeof TETROMINOS)[];
      const randomPiece = pieces[Math.floor(Math.random() * pieces.length)];
      return {
        shape: TETROMINOS[randomPiece],
        color: randomPiece,
        x: Math.floor(BOARD_WIDTH / 2) - 1,
        y: 0,
      };
    };

    // Inicializa el tablero y las piezas (solo al iniciar partida)
    const startGame = () => {
      const newBoard = createEmptyBoard();
      const firstPiece = getRandomPiece();
      const secondPiece = getRandomPiece();
      setBoard(newBoard);
      setCurrentPiece(firstPiece);
      setNextPiece(secondPiece);
      setScore(0);
      setLines(0);
      lastDropTimeRef.current = Date.now();
      // Reinicializar contadores para el nivel 1
      levelStartTime.current = Date.now();
      levelStartScore.current = 0;
      levelStartLines.current = 0;
      // Reinicializar estado del overlay
      setIsLevelUpShown(false);
    };

    // Loop de caída automática de piezas
    const startGameLoop = () => {
    stopGameLoop();
    // Evita iniciar el loop si el overlay de nivel está activo
    if (showLevelUp || isLevelUpShown) {
      console.log('No se inicia el loop: overlay de nivel activo');
      return;
    }
    const loop = () => {
      // Solo avanza si el juego está en playing y no hay overlay de nivel
      if (gameStateRef.current !== 'playing' || showLevelUp || isLevelUpShown) return;
      dropPiece();
      const speed = Math.max(80, 1000 - (levelRef.current - 1) * 100);
      gameLoopRef.current = setTimeout(loop, speed);
    };
    gameLoopRef.current = setTimeout(loop, Math.max(80, 1000 - (levelRef.current - 1) * 100));
  };

    // Detiene el loop de caída
    const stopGameLoop = () => {
      if (gameLoopRef.current) {
        clearTimeout(gameLoopRef.current);
        gameLoopRef.current = null;
      }
    };

    // Pausa el juego (detiene el loop)
    const pauseGame = () => {
      stopGameLoop();
    };

    // Reanuda el juego (reinicia el loop)
    const resumeGame = () => {
      lastDropTimeRef.current = Date.now();
      startGameLoop();
    };

    // Coloca la pieza en el tablero
    const placePiece = (piece: Tetromino, board: Board) => {
      const newBoard = board.map(row => [...row]);
      piece.shape.forEach((row, y) => {
        row.forEach((cell, x) => {
          if (cell) {
            const boardY = piece.y + y;
            const boardX = piece.x + x;
            if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH) {
              newBoard[boardY][boardX] = piece.color;
            }
          }
        });
      });
      return newBoard;
    };

    // Función para reproducir el sonido de acople usando expo-av
    const playAcopleSound = async () => {
      try {
        console.log('Intentando cargar y reproducir sonido de acople...');
        const { sound } = await Audio.Sound.createAsync(
          require('../assets/audio/retro-explode.mp3'),
          { shouldPlay: true, volume: 1.0 }
        );
        console.log('Sonido cargado, esperando reproducción...');
        sound.setOnPlaybackStatusUpdate((status) => {
          if (status.isLoaded) {
            console.log('Status update:', status);
            if (!status.isPlaying && status.positionMillis > 0) {
              setTimeout(() => {
                sound.unloadAsync();
                console.log('Sonido descargado tras reproducción (con delay).');
              }, 200);
            }
          }
        });
      } catch (e) {
        console.error('Error reproduciendo sonido de acople (expo-av):', e);
      }
    };

    // Función para reproducir el sonido de acople
    const playPieceLandSound = async () => {
      console.log('Intentando reproducir sonido de acople...');
      playAcopleSound();
    };

    // Estado para animación de líneas a explotar
    const [explodingLines, setExplodingLines] = useState<number[]>([]);
    // Estado para bloquear múltiples explosiones simultáneas
    const [isExploding, setIsExploding] = useState(false);
    // Estado para overlay de subida de nivel
    const [showLevelUp, setShowLevelUp] = useState(false);
    // Estado para bloquear múltiples overlays de nivel
    const [isLevelUpShown, setIsLevelUpShown] = useState(false);
    const [levelUpData, setLevelUpData] = useState({
      level: 1,
      score: 0,
      time: 0,
      lines: 0
    });
    // Ref para capturar tiempo de inicio del nivel 1
    const levelStartTime = useRef<number>(Date.now());
    const levelStartScore = useRef<number>(0);
    const levelStartLines = useRef<number>(0);

    // Función para mostrar overlay de subida de nivel
    const showLevelUpOverlay = (level: number, score: number, time: number, lines: number) => {
      console.log('=== SHOW LEVEL UP OVERLAY ===');
      console.log('Level:', level, 'Score:', score, 'Time:', time, 'Lines:', lines);
      console.log('Is level up shown:', isLevelUpShown);
      
      if (isLevelUpShown) return; // Evita múltiples overlays
      console.log('SHOWING OVERLAY NOW');
      setIsLevelUpShown(true);
      setLevelUpData({ level, score, time, lines });
      setShowLevelUp(true);
      // Detener el loop de caída mientras se muestra el overlay
      stopGameLoop();
      // Ocultar después de 3 segundos
      setTimeout(() => {
        console.log('HIDING OVERLAY NOW');
        setShowLevelUp(false);
        setIsLevelUpShown(false);
        // Reiniciar el loop de caída cuando se oculte el overlay
        if (gameStateRef.current === 'playing') {
          console.log('Restarting game loop after overlay');
          startGameLoop();
        }
      }, 3000);
    };

    const checkLevelUp = (newScore: number, newLines: number) => {
    // Calcular el nivel basado en líneas (cada 10 líneas = 1 nivel)
    const linesBasedLevel = Math.floor(newLines / 10) + 1;

    console.log('=== CHECK LEVEL UP ===');
    console.log('Current level:', level);
    console.log('New lines:', newLines);
    console.log('Lines based level:', linesBasedLevel);
    console.log('Should level up:', linesBasedLevel > level);

    // Si el nivel basado en líneas es mayor al actual, subir de nivel
    if (linesBasedLevel > level) {
      console.log('LEVEL UP TRIGGERED!');
      console.log('Old level:', level);
      console.log('New level will be:', linesBasedLevel);
      // Mostrar overlay de subida de nivel
      const levelTime = Math.floor((Date.now() - levelStartTime.current) / 1000);
      const levelScore = levelStartScore.current + (newScore - levelStartScore.current);
      const levelLines = newLines - levelStartLines.current;
      showLevelUpOverlay(level, levelScore, levelTime, levelLines);
      // Reiniciar contadores para el nuevo nivel
      levelStartTime.current = Date.now();
      levelStartScore.current = 0;
      levelStartLines.current = newLines;
      setLevel(linesBasedLevel);
      console.log('Level updated to:', linesBasedLevel);
      return true;
  }
  return false;
};

    // Lógica centralizada para acoplar la pieza y animar líneas
    const handlePieceLanding = (pieceToLand: Tetromino, boardToUse: Board) => {
      console.log('=== HANDLE PIECE LANDING ===');
      console.log('Current level:', level);
      console.log('Current score:', score);
      console.log('Is exploding:', isExploding);
      console.log('Show level up:', showLevelUp);
      
      if (isExploding || showLevelUp) return; // Evita múltiples explosiones y overlays simultáneos
      playPieceLandSound();
      const newBoard = placePiece(pieceToLand, boardToUse);
      // Detectar líneas completas para animación
      const linesToExplode: number[] = [];
      for (let y = 0; y < newBoard.length; y++) {
        if (newBoard[y].every(cell => cell !== 0)) {
          linesToExplode.push(y);
        }
      }
      console.log('Lines to explode:', linesToExplode.length);
      
      if (linesToExplode.length > 0) {
        console.log('EXPLOSION ANIMATION STARTED');
        setIsExploding(true);
        setBoard(newBoard); // Mostrar el tablero con las líneas llenas
        setExplodingLines(linesToExplode);
        stopGameLoop();
        setTimeout(() => {
          setTimeout(() => {
            console.log('EXPLOSION ANIMATION ENDED');
            setExplodingLines([]);
            setIsExploding(false); // Permite nuevas explosiones
            const { clearedBoard: finalBoard, linesCleared: finalLines } = clearLines(newBoard);
            const lineScores = [0, 40, 100, 300, 1200];
            // Calcular puntaje sin multiplicador de nivel
            let newScore = score + lineScores[finalLines];
            let newLines = lines + finalLines;
            console.log('After explosion - New score:', newScore, 'New lines:', newLines);
            // Verificar si debe subir de nivel
            const shouldLevelUp = checkLevelUp(newScore, newLines);
            // Calcular el nivel final
            let newLevel = shouldLevelUp ? level + 1 : Math.max(Math.floor(newLines / 10) + 1, level);
            console.log('Final level calculation:', newLevel, 'Should level up:', shouldLevelUp);
            setBoard(finalBoard);
            // Si subió de nivel, resetear el score, sino mantener el nuevo score
            const finalScore = shouldLevelUp ? 0 : newScore;
            console.log('Final score:', finalScore);
            setScore(finalScore);
            setLines(newLines);
            onScoreUpdate(finalScore, newLines, newLevel);
            saveHighScore(newScore, newLevel, newLines);
            const isTopRowOccupied = finalBoard[0].some(cell => cell !== 0);
            if (pieceToLand.y <= 1 || isTopRowOccupied) {
              onGameOver(newScore);
              return;
            }
            setCurrentPiece(nextPiece);
            setNextPiece(getRandomPiece());
            // Solo reiniciar el loop si no se mostró el overlay de nivel Y el overlay no está activo
            if (!shouldLevelUp && !showLevelUp && !isLevelUpShown) {
              console.log('Normal flow - Restarting game loop (no level up)');
              startGameLoop();
            } else {
              console.log('Normal flow - NOT restarting game loop (level up detected or overlay active)');
            }
          }, 600);
        }, 0);
        return;
      }
      // Si no hay líneas a limpiar, flujo normal
      console.log('NO EXPLOSION - Normal flow');
      const { clearedBoard, linesCleared } = clearLines(newBoard);
      const lineScores = [0, 40, 100, 300, 1200];
      // Calcular puntaje sin multiplicador de nivel
      let newScore = score + lineScores[linesCleared];
      let newLines = lines + linesCleared;
      console.log('Normal flow - New score:', newScore, 'New lines:', newLines);
      // Verificar si debe subir de nivel
      const shouldLevelUp = checkLevelUp(newScore, newLines);
      // Calcular el nivel final
      let newLevel = shouldLevelUp ? level + 1 : Math.max(Math.floor(newLines / 10) + 1, level);
      console.log('Normal flow - Final level:', newLevel, 'Should level up:', shouldLevelUp);
      setBoard(clearedBoard);
      // Si subió de nivel, resetear el score, sino mantener el nuevo score
      const finalScore = shouldLevelUp ? 0 : newScore;
      console.log('Normal flow - Final score:', finalScore);
      setScore(finalScore);
      setLines(newLines);
      onScoreUpdate(finalScore, newLines, newLevel);
      saveHighScore(newScore, newLevel, newLines);
      const isTopRowOccupied = clearedBoard[0].some(cell => cell !== 0);
      if (pieceToLand.y <= 1 || isTopRowOccupied) {
        onGameOver(newScore);
        return;
      }
      setCurrentPiece(nextPiece);
      setNextPiece(getRandomPiece());
      // Solo reiniciar el loop si no se mostró el overlay de nivel
      if (!shouldLevelUp) {
        console.log('Normal flow - Restarting game loop (no level up)');
        startGameLoop();
      } else {
        console.log('Normal flow - NOT restarting game loop (level up detected)');
      }
    };

    // Guarda el high score en AsyncStorage
    const saveHighScore = async (finalScore: number, finalLevel: number, finalLines: number) => {
      try {
        const existingScores = await AsyncStorage.getItem('tetris_high_scores');
        let scores = existingScores ? JSON.parse(existingScores) : [];
        scores.push({
          score: finalScore,
          level: finalLevel,
          lines: finalLines,
          date: new Date().toISOString(),
        });
        // Solo top 10
        scores.sort((a: { score: number }, b: { score: number }) => b.score - a.score);
        scores = scores.slice(0, 10);
        await AsyncStorage.setItem('tetris_high_scores', JSON.stringify(scores));
      } catch (error) {
        console.error('Error saving high score:', error);
      }
    };

    // Mueve la pieza a la izquierda
    const moveLeft = () => {
      if (!currentPiece) return;
      const newPiece = { ...currentPiece, x: currentPiece.x - 1 };
      if (isValidMove(newPiece, board)) {
        setCurrentPiece(newPiece);
      }
    };

    // Mueve la pieza a la derecha
    const moveRight = () => {
      if (!currentPiece) return;
      const newPiece = { ...currentPiece, x: currentPiece.x + 1 };
      if (isValidMove(newPiece, board)) {
        setCurrentPiece(newPiece);
      }
    };

    // Rota la pieza
    const rotate = () => {
      if (!currentPiece) return;
      const rotatedShape = rotatePiece(currentPiece.shape);
      const newPiece = { ...currentPiece, shape: rotatedShape };
      if (isValidMove(newPiece, board)) {
        setCurrentPiece(newPiece);
      }
    };

    // Ref para controlar si el usuario sigue presionando el drop
    const isDropPressed = useRef(false);

    // Soft drop: baja una fila
    const dropPiece = async () => {
      if (!currentPiece) return;
      const newPiece = { ...currentPiece, y: currentPiece.y + 1 };
      if (isValidMove(newPiece, board)) {
        setCurrentPiece(newPiece);
      } else {
        handlePieceLanding(currentPiece, board);
      }
    };

    // Función para cancelar el drop paulatino cuando el usuario suelta el botón/zona
    const cancelDrop = () => {
      isDropPressed.current = false;
    };

    // Implementa softDrop
    const softDrop = () => {
      if (!currentPiece) return;
      const newPiece = { ...currentPiece, y: currentPiece.y + 1 };
      if (isValidMove(newPiece, board)) {
        setCurrentPiece(newPiece);
      } else {
        handlePieceLanding(currentPiece, board);
      }
    };

    // Hard drop paulatino: baja la pieza fila por fila mientras el usuario mantenga presionado
    const hardDrop = async () => {
      if (!currentPiece) return;
      isDropPressed.current = true;
      let newPiece = { ...currentPiece };
      while (isDropPressed.current && isValidMove({ ...newPiece, y: newPiece.y + 1 }, board)) {
        newPiece.y += 1;
        setCurrentPiece({ ...newPiece });
        await new Promise(res => setTimeout(res, 30));
      }
      // Si el ciclo terminó porque ya no puede bajar más, acopla la pieza y anima
      if (!isValidMove({ ...newPiece, y: newPiece.y + 1 }, board)) {
        handlePieceLanding(newPiece, board);
      }
      // Si el usuario soltó antes de llegar al fondo, NO acoplar la pieza (dejarla caer normalmente)
    };

    // Rota la pieza solo si el juego está activo
    const safeRotate = () => {
      if (gameState === 'playing' && currentPiece) {
        rotate();
      }
    };

    return (
      <View style={styles.container}>
        <View style={styles.gameArea}>
          {/* Renderiza el tablero y maneja interacción táctil */}
          <TetrisBoard board={board} currentPiece={currentPiece} onRotatePiece={safeRotate} onDropPiece={dropPiece} explodingLines={explodingLines} />
        </View>
        {/* Overlay de subida de nivel */}
        {showLevelUp && (
          <View style={styles.levelUpOverlay}>
            <View style={styles.levelUpContent}>
              <Text style={styles.levelUpTitle}>¡NIVEL {levelUpData.level + 1}!</Text>
              <Text style={styles.levelUpSubtitle}>Nivel {levelUpData.level} Completado</Text>
              <View style={styles.levelUpStats}>
                <Text style={styles.levelUpStat}>Puntuación: {levelUpData.score.toLocaleString()}</Text>
                <Text style={styles.levelUpStat}>Tiempo: {levelUpData.time}s</Text>
                <Text style={styles.levelUpStat}>Líneas: {levelUpData.lines}</Text>
              </View>
            </View>
          </View>
        )}
      </View>
    );
  }
);

// Estilos del contenedor principal
const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
  },
  gameArea: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 20,
  },
  levelUpOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  levelUpContent: {
    backgroundColor: '#0f0f23',
    padding: 30,
    borderRadius: 15,
    alignItems: 'center',
    width: '85%',
    maxWidth: 320,
    borderWidth: 3,
    borderColor: '#00d4ff',
    shadowColor: '#00d4ff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
  },
  levelUpTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#00d4ff',
    marginBottom: 8,
    textShadowColor: '#000',
    textShadowOffset: { width: 2, height: 2 },
    textShadowRadius: 4,
  },
  levelUpSubtitle: {
    fontSize: 18,
    color: '#888',
    marginBottom: 20,
    textAlign: 'center',
  },
  levelUpStats: {
    width: '100%',
    alignItems: 'center',
  },
  levelUpStat: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 8,
    fontWeight: '600',
  },
});