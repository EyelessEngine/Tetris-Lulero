import React, { useMemo, useRef, useEffect, useState } from 'react';
import { Animated } from 'react-native';
import { View, StyleSheet, useWindowDimensions, TouchableOpacity, Platform } from 'react-native';
import { BOARD_WIDTH, BOARD_HEIGHT, COLORS } from '@/utils/tetrisConstants';
import type { Board, Tetromino } from '@/utils/tetrisConstants';

interface TetrisBoardProps {
  board: Board;
  currentPiece: Tetromino | null;
  onRotatePiece?: () => void;
  onDropPiece?: () => void;
  explodingLines?: number[];
}

export function TetrisBoard({ board, currentPiece, onRotatePiece, onDropPiece, explodingLines = [] }: TetrisBoardProps) {
  // Mapa de valores animados por celda: { 'y,x': Animated.Value }
  const [cellAnimations, setCellAnimations] = useState<{ [key: string]: Animated.Value }>({});

  // Lanzar animación cuando cambian las líneas a explotar
  useEffect(() => {
    if (explodingLines.length === 0) return;
    // Crear Animated.Value para cada celda de la línea
    const newAnims: { [key: string]: Animated.Value } = {};
    for (const y of explodingLines) {
      for (let x = 0; x < BOARD_WIDTH; x++) {
        newAnims[`${y},${x}`] = new Animated.Value(0);
      }
    }
    setCellAnimations(newAnims);
    // Lanzar animación: vibración (0-0.7), luego explosión (0.7-1)
    Object.entries(newAnims).forEach(([key, anim]) => {
      Animated.sequence([
        Animated.timing(anim, {
          toValue: 0.7,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(anim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    });
  }, [explodingLines]);

  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const BORDER_SIZE = 5;
  const horizontalMargin = Platform.OS === 'ios' ? 20 : 40;
  const maxBoardHeight = windowHeight * 0.7;
  const maxCellHeight = Math.floor((maxBoardHeight - BORDER_SIZE * 2) / BOARD_HEIGHT);
  // Calcula el tamaño de celda responsivo, restando el borde a ambos lados
  const cellSize = useMemo(() => {
    const byWidth = Math.floor((windowWidth - horizontalMargin - BORDER_SIZE * 2) / BOARD_WIDTH);
    return Math.min(byWidth, maxCellHeight);
  }, [windowWidth, maxCellHeight]);

  // refs para swipe
  const touchStartY = useRef<number | null>(null);

  const handlePressIn = (e: any) => {
    touchStartY.current = e.nativeEvent.pageY;
  };
  const handlePressOut = (e: any, isActive: boolean) => {
    if (!isActive) return;
    const endY = e.nativeEvent.pageY;
    if (touchStartY.current !== null) {
      const deltaY = endY - touchStartY.current;
      if (deltaY > 30) {
        onDropPiece && onDropPiece();
      } else {
        onRotatePiece && onRotatePiece();
      }
    }
    touchStartY.current = null;
  };

  // Paleta vibrante tipo caramelo
  const CANDY_COLORS: { [key: string]: string } = {
    I: '#00e6ff', // cyan vibrante
    O: '#ffe600', // amarillo vibrante
    T: '#c800ff', // púrpura vibrante
    S: '#00ff6a', // verde vibrante
    Z: '#ff0059', // rojo vibrante
    J: '#0055ff', // azul vibrante
    L: '#ff9900', // naranja vibrante
  };

  const renderBoard = () => {
    const displayBoard = board.map(row => [...row]);
    let activeCells: { [key: string]: boolean } = {};
    if (currentPiece) {
      currentPiece.shape.forEach((row, y) => {
        row.forEach((cell, x) => {
          if (cell) {
            const boardY = currentPiece.y + y;
            const boardX = currentPiece.x + x;
            if (
              boardY >= 0 &&
              boardY < BOARD_HEIGHT &&
              boardX >= 0 &&
              boardX < BOARD_WIDTH
            ) {
              displayBoard[boardY][boardX] = currentPiece.color;
              activeCells[`${boardY},${boardX}`] = true;
            }
          }
        });
      });
    }
    return displayBoard.map((row, y) => (
      <View key={y} style={styles.row}>
        {row.map((cell, x) => {
          const isActive = activeCells[`${y},${x}`];
          const isPieceCell = !!cell;
          const color = isPieceCell ? CANDY_COLORS[cell] || COLORS[cell] : '#1a1a2e';
          const cellStyle = [
            styles.cell,
            {
              width: cellSize,
              height: cellSize,
              backgroundColor: color,
              borderColor: isPieceCell ? '#fff' : '#2a2a3e',
              borderRadius: isPieceCell ? 10 : 0,
              ...(isPieceCell
                ? { boxShadow: `0px 2px 8px 0px ${color}99` }
                : {}),
            },
          ];
          // Si la celda está en una línea a explotar, animar
          if (explodingLines.includes(y) && isPieceCell) {
            const anim = cellAnimations[`${y},${x}`] || new Animated.Value(0);
            return (
              <Animated.View
                key={x}
                style={[
                  ...cellStyle,
                  {
                    transform: [
                      {
                        translateX: anim.interpolate({
                          inputRange: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 1],
                          outputRange: [0, -4, 4, -4, 4, -4, 4, 0, 0],
                        }),
                      },
                      {
                        scale: anim.interpolate({
                          inputRange: [0, 0.7, 1],
                          outputRange: [1, 1.2, 2.2],
                        }),
                      },
                    ],
                    opacity: anim.interpolate({
                      inputRange: [0, 0.7, 1],
                      outputRange: [1, 1, 0],
                    }),
                  },
                ]}
              />
            );
          }
          if (isActive) {
            return (
              <TouchableOpacity
                key={x}
                style={cellStyle}
                activeOpacity={0.7}
                onPressIn={handlePressIn}
                onPressOut={e => handlePressOut(e, isActive)}
              >
                {isPieceCell && (
                  <View style={{
                    position: 'absolute',
                    top: 2,
                    left: 2,
                    right: 2,
                    height: '40%',
                    borderTopLeftRadius: 10,
                    borderTopRightRadius: 10,
                    backgroundColor: 'rgba(255,255,255,0.35)',
                    opacity: 0.7,
                  }} />
                )}
              </TouchableOpacity>
            );
          } else {
            return (
              <View key={x} style={cellStyle}>
                {isPieceCell && (
                  <View style={{
                    position: 'absolute',
                    top: 2,
                    left: 2,
                    right: 2,
                    height: '40%',
                    borderTopLeftRadius: 10,
                    borderTopRightRadius: 10,
                    backgroundColor: 'rgba(255,255,255,0.35)',
                    opacity: 0.7,
                  }} />
                )}
              </View>
            );
          }
        })}
      </View>
    ));
  };

  // Handler para distinguir zona de toque
  const handleTouch = (event: any) => {
    const { locationY } = event.nativeEvent;
    const boardHeight = cellSize * BOARD_HEIGHT;
    if (locationY > boardHeight * 0.75) {
      onDropPiece && onDropPiece();
    } else {
      onRotatePiece && onRotatePiece();
    }
  };

  return (
    <View
      style={[
        styles.board,
        {
          width: cellSize * BOARD_WIDTH + BORDER_SIZE * 2,
          height: cellSize * BOARD_HEIGHT + BORDER_SIZE * 2,
          marginHorizontal: 'auto',
          alignSelf: 'center',
          marginBottom: Platform.OS === 'ios' ? 0 : 24,
        },
      ]}
      // onTouchEnd eliminado
    >
      {renderBoard()}
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 5,
    borderBottomWidth: 5,
    borderColor: '#00d4ff',
    backgroundColor: '#0f0f23',
    alignSelf: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    shadowColor: '#00d4ff',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 2 },
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    borderWidth: 1,
  },
});