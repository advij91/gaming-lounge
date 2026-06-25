import { NextRequest, NextResponse } from "next/server";

// Helper to shuffle an array
function shuffle(arr: number[]): number[] {
  const newArr = [...arr];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
}

// Check if placing num at grid[row][col] is valid
function isValid(grid: number[][], row: number, col: number, num: number): boolean {
  // Check row
  for (let x = 0; x < 9; x++) {
    if (grid[row][x] === num) return false;
  }

  // Check col
  for (let x = 0; x < 9; x++) {
    if (grid[x][col] === num) return false;
  }

  // Check 3x3 box
  const startRow = row - (row % 3);
  const startCol = col - (col % 3);
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (grid[r + startRow][c + startCol] === num) return false;
    }
  }

  return true;
}

// Backtracking solver to fill grid
function solveSudoku(grid: number[][]): boolean {
  for (let row = 0; row < 9; row++) {
    for (let col = 0; col < 9; col++) {
      if (grid[row][col] === 0) {
        const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
        for (const num of nums) {
          if (isValid(grid, row, col, num)) {
            grid[row][col] = num;
            if (solveSudoku(grid)) {
              return true;
            }
            grid[row][col] = 0;
          }
        }
        return false; // Backtrack
      }
    }
  }
  return true;
}

// Fill a 3x3 box in the grid
function fillBox(grid: number[][], row: number, col: number) {
  const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  let idx = 0;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      grid[row + r][col + c] = nums[idx++];
    }
  }
}

// Generate a fully solved Sudoku board
function generateFullSudoku(): number[][] {
  const grid: number[][] = Array.from({ length: 9 }, () => Array(9).fill(0));

  // Fill diagonal 3x3 boxes (independent, safe to fill first)
  for (let i = 0; i < 9; i += 3) {
    fillBox(grid, i, i);
  }

  // Solve the rest
  solveSudoku(grid);
  return grid;
}

// Create a puzzle from a solution by removing cells depending on difficulty
function generatePuzzle(solution: number[][], difficulty: string): number[][] {
  const puzzle = solution.map((row) => [...row]);

  // Determine cells to remove
  let cellsToRemove = 40; // Easy
  if (difficulty === "medium") {
    cellsToRemove = 48;
  } else if (difficulty === "hard") {
    cellsToRemove = 54;
  }

  // List of all 81 coordinates
  const cells: [number, number][] = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      cells.push([r, c]);
    }
  }

  // Shuffle cells and clear them
  const shuffledCells = shuffle(cells as any) as unknown as [number, number][];

  for (let i = 0; i < cellsToRemove; i++) {
    const [r, c] = shuffledCells[i];
    puzzle[r][c] = 0;
  }

  return puzzle;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const difficultyParam = searchParams.get("difficulty") || "easy";
    const difficulty = ["easy", "medium", "hard"].includes(difficultyParam)
      ? difficultyParam
      : "easy";

    const solution = generateFullSudoku();
    const puzzle = generatePuzzle(solution, difficulty);

    return NextResponse.json({
      puzzle,
      solution,
      difficulty,
    });
  } catch (error) {
    console.error("[SUDOKU API] Error generating puzzle:", error);
    return NextResponse.json(
      { error: "Failed to generate Sudoku puzzle" },
      { status: 500 }
    );
  }
}
