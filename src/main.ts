import { MinesweeperGame, GameStatus, Cell, Difficulty } from './game';

class MinesweeperUI {
    private game: MinesweeperGame;
    private boardElement: HTMLElement;
    private minesLeftElement: HTMLElement;
    private timerElement: HTMLElement;
    private gameOverElement: HTMLElement;
    private gameResultElement: HTMLElement;
    private newGameButton: HTMLElement;
    private restartButton: HTMLElement;
    private hintButton: HTMLElement;
    private difficultySelect: HTMLSelectElement;
    private rowsInput: HTMLInputElement;
    private colsInput: HTMLInputElement;
    private scoresListElement: HTMLElement;
    
    constructor() {
        this.boardElement = document.getElementById('board')!;
        this.minesLeftElement = document.getElementById('mines-left')!;
        this.timerElement = document.getElementById('timer')!;
        this.gameOverElement = document.getElementById('game-over')!;
        this.gameResultElement = document.getElementById('game-result')!;
        this.newGameButton = document.getElementById('new-game')!;
        this.restartButton = document.getElementById('restart')!;
        this.hintButton = document.getElementById('hint')!;
        this.difficultySelect = document.getElementById('difficulty') as HTMLSelectElement;
        this.rowsInput = document.getElementById('rows') as HTMLInputElement;
        this.colsInput = document.getElementById('cols') as HTMLInputElement;
        this.scoresListElement = document.getElementById('scores-list')!;
        
        const { rows, cols, mines } = this.getDifficultyParams();
        this.game = new MinesweeperGame(rows, cols, mines, this.difficultySelect.value as Difficulty);
        
        this.initEventListeners();
        this.renderBoard();
        this.updateUI();
        this.renderScores();
    }
    
    private initEventListeners(): void {
        this.newGameButton.addEventListener('click', () => this.startNewGame());
        this.restartButton.addEventListener('click', () => this.startNewGame());
        this.hintButton.addEventListener('click', () => this.giveHint());
        
        // 难度选择器事件监听
        this.difficultySelect.addEventListener('change', () => {
            // 当难度变化时，更新UI显示
            this.updateUI();
        });
        
        // 棋盘大小变化事件监听
        this.rowsInput.addEventListener('input', () => {
            this.updateUI();
        });
        
        this.colsInput.addEventListener('input', () => {
            this.updateUI();
        });
        
        // 键盘事件支持
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.gameOverElement.classList.add('hidden');
            }
        });
    }
    
    private getDifficultyParams(): { rows: number; cols: number; mines: number } {
        const difficulty = this.difficultySelect.value;
        const rows = parseInt(this.rowsInput.value) || 10;
        const cols = parseInt(this.colsInput.value) || 10;
        const totalCells = rows * cols;
        
        // 根据难度级别设置不同的雷密度
        let mineDensity: number;
        switch (difficulty) {
            case 'easy':
                mineDensity = 0.10; // 10% 雷密度
                break;
            case 'medium':
                mineDensity = 0.15; // 15% 雷密度
                break;
            case 'hard':
                mineDensity = 0.20; // 20% 雷密度
                break;
            default:
                mineDensity = 0.15; // 默认15% 雷密度
        }
        
        // 计算雷数量，确保至少1个雷，且不超过棋盘容量（留9个安全格子）
        const maxMines = totalCells - 9;
        const mines = Math.max(1, Math.min(maxMines, Math.floor(totalCells * mineDensity)));
        
        return { rows, cols, mines };
    }
    
    private startNewGame(): void {
        const { rows, cols, mines } = this.getDifficultyParams();
        
        this.game = new MinesweeperGame(rows, cols, mines, this.difficultySelect.value as Difficulty);
        this.game.setTimerCallback(() => this.updateUI());
        this.renderBoard();
        this.updateUI();
        this.renderScores();
        this.gameOverElement.classList.add('hidden');
    }
    
    private renderBoard(): void {
        this.boardElement.innerHTML = '';
        this.boardElement.style.gridTemplateColumns = `repeat(${this.game.getCols()}, 1fr)`;
        this.boardElement.style.gridTemplateRows = `repeat(${this.game.getRows()}, 1fr)`;
        
        const board = this.game.getBoard();
        
        for (let row = 0; row < this.game.getRows(); row++) {
            for (let col = 0; col < this.game.getCols(); col++) {
                const cell = board[row][col];
                const cellElement = this.createCellElement(cell);
                this.boardElement.appendChild(cellElement);
            }
        }
    }
    
    private createCellElement(cell: Cell): HTMLElement {
        const cellElement = document.createElement('div');
        cellElement.className = 'cell';
        cellElement.dataset.row = cell.row.toString();
        cellElement.dataset.col = cell.col.toString();
        
        this.updateCellElement(cellElement, cell);
        
        // 鼠标事件
        cellElement.addEventListener('click', (e) => {
            e.preventDefault();
            this.handleCellClick(cell.row, cell.col);
        });
        
        cellElement.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            this.handleCellRightClick(cell.row, cell.col);
        });
        
        // 触摸事件支持
        let touchStartX = 0;
        let touchStartY = 0;
        
        cellElement.addEventListener('touchstart', (e) => {
            touchStartX = e.touches[0].clientX;
            touchStartY = e.touches[0].clientY;
        });
        
        cellElement.addEventListener('touchend', (e) => {
            const touchEndX = e.changedTouches[0].clientX;
            const touchEndY = e.changedTouches[0].clientY;
            
            const deltaX = Math.abs(touchEndX - touchStartX);
            const deltaY = Math.abs(touchEndY - touchStartY);
            
            // 点击事件
            if (deltaX < 10 && deltaY < 10) {
                this.handleCellClick(cell.row, cell.col);
            }
        });
        
        // 长按事件（模拟右键）
        let longPressTimer: number | null = null;
        
        cellElement.addEventListener('touchstart', () => {
            longPressTimer = setTimeout(() => {
                this.handleCellRightClick(cell.row, cell.col);
            }, 500) as unknown as number;
        });
        
        cellElement.addEventListener('touchend', () => {
            if (longPressTimer) {
                clearTimeout(longPressTimer);
                longPressTimer = null;
            }
        });
        
        cellElement.addEventListener('touchmove', () => {
            if (longPressTimer) {
                clearTimeout(longPressTimer);
                longPressTimer = null;
            }
        });
        
        return cellElement;
    }
    
    private updateCellElement(cellElement: HTMLElement, cell: Cell): void {
        cellElement.className = 'cell';
        
        if (cell.isRevealed) {
            cellElement.classList.add('revealed');
            
            if (cell.isMine) {
                cellElement.classList.add('mine');
                if (this.game.getStatus() === GameStatus.LOST) {
                    cellElement.classList.add('boom');
                }
            } else if (cell.adjacentMines > 0) {
                cellElement.classList.add(`number-${cell.adjacentMines}`);
                cellElement.textContent = cell.adjacentMines.toString();
            }
        } else if (cell.isFlagged) {
            cellElement.classList.add('flagged');
            cellElement.textContent = '🚩';
        }
    }
    
    private handleCellClick(row: number, col: number): void {
        if (this.game.revealCell(row, col)) {
            this.renderBoard();
            this.updateUI();
            this.checkGameStatus();
        }
    }
    
    private handleCellRightClick(row: number, col: number): void {
        if (this.game.toggleFlag(row, col)) {
            this.renderBoard();
            this.updateUI();
            this.checkGameStatus();
        }
    }
    
    private giveHint(): void {
        const hintCell = this.game.getHint();
        if (hintCell) {
            // 高亮提示单元格
            const cellElement = this.boardElement.querySelector(`[data-row="${hintCell.row}"][data-col="${hintCell.col}"]`) as HTMLElement;
            if (cellElement) {
                cellElement.style.backgroundColor = '#ffff99';
                setTimeout(() => {
                    this.renderBoard();
                }, 1000);
            }
        }
    }
    
    private updateUI(): void {
        // 如果游戏未开始，显示根据当前难度和棋盘大小计算的雷数
        if (this.game.getStatus() === GameStatus.NOT_STARTED) {
            const { mines } = this.getDifficultyParams();
            this.minesLeftElement.textContent = mines.toString();
        } else {
            // 游戏进行中，显示剩余雷数
            this.minesLeftElement.textContent = this.game.getRemainingMines().toString();
        }
        this.timerElement.textContent = this.game.getTimeElapsed().toString();
    }
    
    private checkGameStatus(): void {
        const status = this.game.getStatus();
        
        if (status === GameStatus.WON || status === GameStatus.LOST) {
            this.showGameOver(status === GameStatus.WON);
        }
    }
    
    private renderScores(): void {
        const scores = this.game.getScores();
        const scoresTitle = document.querySelector('.scores-section h3')!;
        const difficultyText = this.difficultySelect.value === 'easy' ? '简单' : 
                              this.difficultySelect.value === 'medium' ? '中等' : '困难';
        scoresTitle.textContent = `最佳成绩 (${this.game.getRows()}x${this.game.getCols()}, ${difficultyText})`;
        
        if (scores.length === 0) {
            this.scoresListElement.innerHTML = '<div class="no-scores">暂无成绩记录</div>';
            return;
        }
        
        this.scoresListElement.innerHTML = scores.map((score, index) => `
            <div class="score-item">
                <div class="score-rank">第${index + 1}名</div>
                <div class="score-time">${score.time}秒</div>
                <div class="score-date">${score.date}</div>
            </div>
        `).join('');
    }
    
    private showGameOver(won: boolean): void {
        let resultText = won ? '恭喜你赢了！' : '很遗憾，你输了！';
        const timeElapsed = this.game.getTimeElapsed();
        
        if (won) {
            const isNewRecord = this.game.isNewRecord(timeElapsed);
            const isFirstPlace = this.game.isFirstPlace(timeElapsed);
            
            if (isFirstPlace) {
                resultText += ' 🎉 新纪录！';
            } else if (isNewRecord) {
                resultText += ' 🎊 恭喜进了前三！';
            }
        }
        
        this.gameResultElement.textContent = resultText;
        this.gameResultElement.className = won ? 'win' : 'lose';
        if (won && this.game.isFirstPlace(timeElapsed)) {
            this.gameResultElement.classList.add('new-record');
        }
        this.gameOverElement.classList.remove('hidden');
        this.renderScores(); // 更新成绩列表
    }
}

// 初始化游戏
document.addEventListener('DOMContentLoaded', () => {
    new MinesweeperUI();
});