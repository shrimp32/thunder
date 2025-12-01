export enum GameStatus {
    NOT_STARTED,
    PLAYING,
    WON,
    LOST
}

export interface Score {
    time: number;
    date: string;
}

export interface Cell {
    row: number;
    col: number;
    isMine: boolean;
    isRevealed: boolean;
    isFlagged: boolean;
    adjacentMines: number;
}

export type Difficulty = 'easy' | 'medium' | 'hard';

export class MinesweeperGame {
    private rows: number;
    private cols: number;
    private mines: number;
    private difficulty: Difficulty;
    private board: Cell[][];
    private status: GameStatus;
    private revealedCount: number;
    private flaggedCount: number;
    private startTime: number | null;
    private timer: number | null;
    
    constructor(rows: number, cols: number, mines: number, difficulty: Difficulty = 'medium') {
        this.rows = Math.min(Math.max(5, rows), 16);
        this.cols = Math.min(Math.max(5, cols), 16);
        this.mines = Math.min(Math.max(1, mines), this.rows * this.cols - 1);
        this.difficulty = difficulty;
        this.board = [];
        this.status = GameStatus.NOT_STARTED;
        this.revealedCount = 0;
        this.flaggedCount = 0;
        this.startTime = null;
        this.timer = null;
        
        this.initBoard();
    }
    
    private initBoard(): void {
        this.board = [];
        for (let row = 0; row < this.rows; row++) {
            this.board[row] = [];
            for (let col = 0; col < this.cols; col++) {
                this.board[row][col] = {
                    row,
                    col,
                    isMine: false,
                    isRevealed: false,
                    isFlagged: false,
                    adjacentMines: 0
                };
            }
        }
    }
    
    private placeMines(firstClickRow: number, firstClickCol: number): void {
        let minesPlaced = 0;
        
        while (minesPlaced < this.mines) {
            const row = Math.floor(Math.random() * this.rows);
            const col = Math.floor(Math.random() * this.cols);
            
            // 确保第一个点击的位置不是雷，并且周围也不是雷
            const isFirstClickArea = Math.abs(row - firstClickRow) <= 1 && Math.abs(col - firstClickCol) <= 1;
            
            if (!this.board[row][col].isMine && !isFirstClickArea) {
                this.board[row][col].isMine = true;
                minesPlaced++;
            }
        }
        
        this.calculateAdjacentMines();
    }
    
    private calculateAdjacentMines(): void {
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                if (!this.board[row][col].isMine) {
                    let count = 0;
                    for (let dr = -1; dr <= 1; dr++) {
                        for (let dc = -1; dc <= 1; dc++) {
                            if (dr === 0 && dc === 0) continue;
                            const newRow = row + dr;
                            const newCol = col + dc;
                            if (this.isValidPosition(newRow, newCol) && this.board[newRow][newCol].isMine) {
                                count++;
                            }
                        }
                    }
                    this.board[row][col].adjacentMines = count;
                }
            }
        }
    }
    
    private isValidPosition(row: number, col: number): boolean {
        return row >= 0 && row < this.rows && col >= 0 && col < this.cols;
    }
    
    public revealCell(row: number, col: number): boolean {
        if (!this.isValidPosition(row, col)) return false;
        
        const cell = this.board[row][col];
        
        if (cell.isRevealed || cell.isFlagged) return false;
        
        if (this.status === GameStatus.NOT_STARTED) {
            this.startGame(row, col);
        }
        
        if (this.status !== GameStatus.PLAYING) return false;
        
        cell.isRevealed = true;
        this.revealedCount++;
        
        if (cell.isMine) {
            this.gameOver(false);
            return true;
        }
        
        if (cell.adjacentMines === 0) {
            this.revealAdjacentCells(row, col);
        }
        
        if (this.checkWinCondition()) {
            this.gameOver(true);
        }
        
        return true;
    }
    
    private revealAdjacentCells(row: number, col: number): void {
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;
                const newRow = row + dr;
                const newCol = col + dc;
                if (this.isValidPosition(newRow, newCol)) {
                    this.revealCell(newRow, newCol);
                }
            }
        }
    }
    
    public toggleFlag(row: number, col: number): boolean {
        if (!this.isValidPosition(row, col)) return false;
        
        const cell = this.board[row][col];
        
        if (cell.isRevealed) return false;
        
        if (this.status === GameStatus.NOT_STARTED) {
            this.startGame(row, col);
        }
        
        if (this.status !== GameStatus.PLAYING) return false;
        
        cell.isFlagged = !cell.isFlagged;
        this.flaggedCount += cell.isFlagged ? 1 : -1;
        
        if (this.checkWinCondition()) {
            this.gameOver(true);
        }
        
        return true;
    }
    
    private startGame(firstClickRow: number, firstClickCol: number): void {
        this.placeMines(firstClickRow, firstClickCol);
        this.status = GameStatus.PLAYING;
        this.startTime = Date.now();
    }
    
    private checkWinCondition(): boolean {
        const totalCells = this.rows * this.cols;
        const safeCells = totalCells - this.mines;
        return this.revealedCount === safeCells;
    }
    
    private gameOver(won: boolean): void {
        this.status = won ? GameStatus.WON : GameStatus.LOST;
        
        if (this.timer) {
            clearInterval(this.timer);
        }
        
        // 游戏结束时，显示所有雷
        if (!won) {
            for (let row = 0; row < this.rows; row++) {
                for (let col = 0; col < this.cols; col++) {
                    const cell = this.board[row][col];
                    if (cell.isMine) {
                        cell.isRevealed = true;
                    }
                }
            }
        } else {
            // 保存成绩
            this.saveScore(this.getTimeElapsed());
        }
    }
    
    public getHint(): Cell | null {
        if (this.status !== GameStatus.PLAYING) return null;
        
        const safeCells: Cell[] = [];
        
        for (let row = 0; row < this.rows; row++) {
            for (let col = 0; col < this.cols; col++) {
                const cell = this.board[row][col];
                if (!cell.isMine && !cell.isRevealed && !cell.isFlagged) {
                    safeCells.push(cell);
                }
            }
        }
        
        if (safeCells.length === 0) return null;
        
        const randomIndex = Math.floor(Math.random() * safeCells.length);
        return safeCells[randomIndex];
    }
    
    public getBoard(): Cell[][] {
        return this.board;
    }
    
    public getStatus(): GameStatus {
        return this.status;
    }
    
    public getRows(): number {
        return this.rows;
    }
    
    public getCols(): number {
        return this.cols;
    }
    
    public getMines(): number {
        return this.mines;
    }
    
    public getFlaggedCount(): number {
        return this.flaggedCount;
    }
    
    public getRemainingMines(): number {
        return this.mines - this.flaggedCount;
    }
    
    public getTimeElapsed(): number {
        if (!this.startTime) return 0;
        if (this.status === GameStatus.WON || this.status === GameStatus.LOST) {
            return Math.floor((Date.now() - this.startTime) / 1000);
        }
        return Math.floor((Date.now() - this.startTime) / 1000);
    }
    
    public reset(): void {
        this.initBoard();
        this.status = GameStatus.NOT_STARTED;
        this.revealedCount = 0;
        this.flaggedCount = 0;
        this.startTime = null;
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }
    
    public setTimerCallback(callback: () => void, interval: number = 1000): void {
        if (this.timer) {
            clearInterval(this.timer);
        }
        this.timer = setInterval(callback, interval) as unknown as number;
    }
    
    private getScoreKey(): string {
        return `minesweeper_${this.rows}x${this.cols}_${this.difficulty}_scores`;
    }
    
    public saveScore(time: number): { isTopThree: boolean; isFirstPlace: boolean } {
        const scores = this.getScores();
        const newScore: Score = {
            time,
            date: new Date().toISOString().split('T')[0]
        };
        
        scores.push(newScore);
        scores.sort((a, b) => a.time - b.time);
        
        // 只保留前三名
        const topScores = scores.slice(0, 3);
        
        localStorage.setItem(this.getScoreKey(), JSON.stringify(topScores));
        
        const isTopThree = scores.indexOf(newScore) < 3;
        const isFirstPlace = scores.indexOf(newScore) === 0;
        
        return { isTopThree, isFirstPlace };
    }
    
    public getScores(): Score[] {
        const scoresJson = localStorage.getItem(this.getScoreKey());
        return scoresJson ? JSON.parse(scoresJson) : [];
    }
    
    public isNewRecord(time: number): boolean {
        const scores = this.getScores();
        if (scores.length < 3) {
            return true;
        }
        return time < scores[2].time;
    }
    
    public isFirstPlace(time: number): boolean {
        const scores = this.getScores();
        if (scores.length === 0) {
            return true;
        }
        return time < scores[0].time;
    }
}