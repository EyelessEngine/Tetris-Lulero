import { BOARD_WIDTH, BOARD_HEIGHT } from './tetrisConstants';
import type { Tetromino, Board, TetrominoShape, ColorKey } from './tetrisConstants';

export function createEmptyBoard(): Board {
  return Array(BOARD_HEIGHT).fill(null).map(() => Array(BOARD_WIDTH).fill(0));
}

export function isValidMove(piece: Tetromino, board: Board): boolean {
  for (let y = 0; y < piece.shape.length; y++) {
    for (let x = 0; x < piece.shape[y].length; x++) {
      if (piece.shape[y][x]) {
        const newX = piece.x + x;
        const newY = piece.y + y;
        
        // Check boundaries
        if (newX < 0 || newX >= BOARD_WIDTH || newY >= BOARD_HEIGHT) {
          return false;
        }
        
        // Check collision with existing pieces (but allow negative Y for spawning)
        if (newY >= 0 && board[newY][newX]) {
          return false;
        }
      }
    }
  }
  return true;
}

export function clearLines(board: Board): { clearedBoard: Board; linesCleared: number } {
  const newBoard: Board = [];
  let linesCleared = 0;
  
  for (let y = BOARD_HEIGHT - 1; y >= 0; y--) {
    const row = board[y];
    if (row.every((cell: ColorKey | 0) => cell !== 0)) {
      // Line is complete, don't add it to new board
      linesCleared++;
    } else {
      newBoard.unshift(row);
    }
  }
  
  // Add empty rows at the top
  while (newBoard.length < BOARD_HEIGHT) {
    newBoard.unshift(Array(BOARD_WIDTH).fill(0));
  }
  
  return { clearedBoard: newBoard, linesCleared };
}

export function rotatePiece(shape: TetrominoShape): TetrominoShape {
  const rotated: TetrominoShape = [];
  const size = shape.length;
  
  for (let i = 0; i < size; i++) {
    rotated[i] = [];
    for (let j = 0; j < size; j++) {
      rotated[i][j] = shape[size - 1 - j][i];
    }
  }
  
  return rotated;
}