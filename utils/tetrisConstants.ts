export const BOARD_WIDTH = 10;
export const BOARD_HEIGHT = 20;

export const TETROMINOS = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

export const COLORS = {
  I: '#00d4ff',  // Cyan
  O: '#ffff00',  // Yellow
  T: '#800080',  // Purple
  S: '#00ff00',  // Green
  Z: '#ff0000',  // Red
  J: '#0000ff',  // Blue
  L: '#ff8000',  // Orange
};

export type TetrominoShape = number[][];
export type ColorKey = keyof typeof COLORS;
export interface Tetromino {
  shape: TetrominoShape;
  color: ColorKey;
  x: number;
  y: number;
}
export type Board = (ColorKey | 0)[][];