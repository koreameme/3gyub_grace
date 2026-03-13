document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const minNumInput = document.getElementById('min-num');
    const maxNumInput = document.getElementById('max-num');
    const setRangeBtn = document.getElementById('set-range-btn');
    const currentNumDisplay = document.getElementById('current-number');
    const drawBtn = document.getElementById('draw-btn');
    const drawnCountDisplay = document.getElementById('drawn-count');
    const historyList = document.getElementById('history-list');
    const resetBtn = document.getElementById('reset-btn');
    const soundRoll = document.getElementById('sound-roll');
    const soundWin = document.getElementById('sound-win');
    const shareBtn = document.getElementById('share-btn');
    const speedRadios = document.getElementsByName('draw-speed');

    // App State
    let minNum = 1;
    let maxNum = 50;
    let availableNumbers = [];
    let drawnNumbers = [];
    let isDrawing = false;
    let audioInitialized = false;
    let isRangeLocked = false;

    // Initialize
    function init() {
        console.log('App Initializing...');
        loadFromStorage();
        updateUI();
    }

    // Load data from localStorage
    function loadFromStorage() {
        const savedMin = localStorage.getItem('3gyub_minNum');
        const savedMax = localStorage.getItem('3gyub_maxNum');
        const savedDrawn = localStorage.getItem('3gyub_drawnNumbers');
        const savedLocked = localStorage.getItem('3gyub_isRangeLocked');

        if (savedMin) minNum = parseInt(savedMin);
        if (savedMax) maxNum = parseInt(savedMax);
        if (savedDrawn) drawnNumbers = JSON.parse(savedDrawn);
        if (savedLocked) isRangeLocked = (savedLocked === 'true');

        console.log('Loaded State:', { minNum, maxNum, drawnNumbers, isRangeLocked });

        minNumInput.value = minNum;
        maxNumInput.value = maxNum;

        generateAvailableNumbers();
    }

    // Save data to localStorage
    function saveToStorage() {
        localStorage.setItem('3gyub_minNum', minNum);
        localStorage.setItem('3gyub_maxNum', maxNum);
        localStorage.setItem('3gyub_drawnNumbers', JSON.stringify(drawnNumbers));
        localStorage.setItem('3gyub_isRangeLocked', isRangeLocked);
        console.log('State Saved to Storage');
    }

    // Generate pool of available numbers
    function generateAvailableNumbers() {
        // Ensure inputs match the current state
        minNumInput.value = minNum;
        maxNumInput.value = maxNum;
        
        availableNumbers = [];
        for (let i = minNum; i <= maxNum; i++) {
            if (!drawnNumbers.includes(i)) {
                availableNumbers.push(i);
            }
        }
    }

    // Update UI elements
    function updateUI() {
        const totalPossible = maxNum - minNum + 1;
        drawnCountDisplay.textContent = `${drawnNumbers.length} / ${totalPossible}`;
        
        // Update Range Button Text
        if (isRangeLocked) {
            setRangeBtn.textContent = '설정 완료';
            setRangeBtn.classList.add('locked');
            minNumInput.disabled = true;
            maxNumInput.disabled = true;
        } else {
            setRangeBtn.textContent = '범위 설정';
            setRangeBtn.classList.remove('locked');
            minNumInput.disabled = false;
            maxNumInput.disabled = false;
        }

        historyList.innerHTML = '';
        drawnNumbers.slice().reverse().forEach(num => {
            const item = document.createElement('div');
            item.className = 'history-item';
            item.textContent = num;
            historyList.appendChild(item);
        });

        if (availableNumbers.length === 0 && (maxNum - minNum + 1) > 0 && drawnNumbers.length > 0) {
            drawBtn.textContent = '모든 번호 추첨 완료';
            drawBtn.disabled = true;
            drawBtn.style.opacity = '0.5';
        } else {
            drawBtn.textContent = '번호 추첨하기';
            drawBtn.disabled = false;
            drawBtn.style.opacity = '1';
        }
    }

    // Initialize Audio Context on first interaction
    function initAudio() {
        if (!audioInitialized) {
            // Play and pause immediately to unlock audio context in mobile/browsers
            soundRoll.play().then(() => {
                soundRoll.pause();
                soundRoll.currentTime = 0;
            }).catch(e => console.log('Audio init skipped: ', e));
            
            soundWin.play().then(() => {
                soundWin.pause();
                soundWin.currentTime = 0;
            }).catch(e => console.log('Audio init skipped: ', e));
            
            audioInitialized = true;
        }
    }

    // Range Setting
    setRangeBtn.addEventListener('click', () => {
        if (isRangeLocked) {
            alert('범위를 다시 설정하려면 하단의 "전체 초기화"를 먼저 눌러주세요.');
            return;
        }

        initAudio();
        const newMin = parseInt(minNumInput.value);
        const newMax = parseInt(maxNumInput.value);

        if (isNaN(newMin) || isNaN(newMax) || newMin >= newMax || newMin < 1 || newMax > 2000) {
            alert('유효한 범위를 입력해주세요 (1~2000, 시작 < 끝)');
            return;
        }

        minNum = newMin;
        maxNum = newMax;
        drawnNumbers = [];
        isRangeLocked = true;
        
        generateAvailableNumbers();
        saveToStorage();
        updateUI();
        currentNumDisplay.textContent = '?';
    });

    // Draw Function
    drawBtn.addEventListener('click', () => {
        initAudio();
        if (isDrawing || availableNumbers.length === 0) return;

        isDrawing = true;
        drawBtn.disabled = true;
        drawBtn.style.transform = 'scale(0.95)';
        
        // Play Rolling Sound
        soundRoll.currentTime = 0;
        soundRoll.loop = true;
        soundRoll.play().catch(e => console.log('Audio play blocked: ' + e));

        let rollCount = 0;
        // Determine duration based on speed
        const speed = Array.from(speedRadios).find(r => r.checked)?.value || 'normal';
        const rollDuration = speed === 'turbo' ? 800 : 4500; // Even more tension (4.5s)
        const rollInterval = setInterval(() => {
            const tempNum = Math.floor(Math.random() * (maxNum - minNum + 1)) + minNum;
            currentNumDisplay.textContent = tempNum;
            rollCount += 50;

            if (rollCount >= rollDuration) {
                clearInterval(rollInterval);
                finishDraw();
            }
        }, 60); // Slightly slower tick for better visibility

        function finishDraw() {
            soundRoll.pause();
            soundRoll.loop = false;

            const randomIndex = Math.floor(Math.random() * availableNumbers.length);
            const winner = availableNumbers.splice(randomIndex, 1)[0];
            
            drawnNumbers.push(winner);
            currentNumDisplay.textContent = winner;
            currentNumDisplay.classList.add('winner');
            
            // Celebration Confetti
            if (window.confetti) {
                confetti({
                    particleCount: 150,
                    spread: 70,
                    origin: { y: 0.6 },
                    colors: ['#ff6b6b', '#ffd93d', '#6c5ce7']
                });
            }
            
            // Play Win Sound
            soundWin.currentTime = 0;
            soundWin.play().catch(e => console.log('Audio play blocked: ' + e));

            saveToStorage();
            updateUI();
            
            isDrawing = false;
            drawBtn.style.transform = '';
            if (availableNumbers.length > 0) {
                drawBtn.disabled = false;
            }
            
            // Remove winner class after some time
            setTimeout(() => {
                currentNumDisplay.classList.remove('winner');
            }, 3000);
        }
    });

    // Share Function
    shareBtn.addEventListener('click', () => {
        if (drawnNumbers.length === 0) {
            alert('먼저 번호를 추첨해주세요!');
            return;
        }

        const historyStr = [...drawnNumbers].reverse().join(', ');
        const lastWinner = drawnNumbers[drawnNumbers.length - 1];
        const textToCopy = `[은혜로 삼겹살 파티] 추첨 결과\n최근 당첨: ${lastWinner}\n전체 기록: ${historyStr}\n추첨기 바로가기: ${window.location.href}`;

        navigator.clipboard.writeText(textToCopy).then(() => {
            const originalText = shareBtn.title;
            shareBtn.title = '복사 완료!';
            alert('추첨 결과가 클립보드에 복사되었습니다!');
            setTimeout(() => {
                shareBtn.title = originalText;
            }, 2000);
        }).catch(err => {
            console.error('Copy failed: ', err);
            alert('복사에 실패했습니다.');
        });
    });

    // Robust Two-Step Reset Functionality
    let resetTimer = null;
    if (resetBtn) {
        resetBtn.addEventListener('click', (e) => {
            if (e) e.preventDefault();
            
            if (!resetBtn.classList.contains('confirming')) {
                // First step: change button state
                resetBtn.classList.add('confirming');
                resetBtn.textContent = '정말 초기화할까요? 클릭!';
                resetBtn.style.backgroundColor = '#ff4757';
                
                // Clear state after 3 seconds if not clicked again
                if (resetTimer) clearTimeout(resetTimer);
                resetTimer = setTimeout(() => {
                    resetBtn.classList.remove('confirming');
                    resetBtn.textContent = '전체 초기화';
                    resetBtn.style.backgroundColor = '';
                }, 3000);
                
                console.log('Reset Step 1: Waiting for confirmation');
            } else {
                // Second step: actually reset
                console.log('Reset Step 2: Confirmed');
                if (resetTimer) clearTimeout(resetTimer);
                
                initAudio();
                
                // Reset state
                drawnNumbers = [];
                isRangeLocked = false;
                minNum = 1;
                maxNum = 50;
                currentNumDisplay.textContent = '?';
                currentNumDisplay.classList.remove('winner');
                
                // Clear storage
                localStorage.removeItem('3gyub_minNum');
                localStorage.removeItem('3gyub_maxNum');
                localStorage.removeItem('3gyub_drawnNumbers');
                localStorage.removeItem('3gyub_isRangeLocked');
                
                generateAvailableNumbers();
                saveToStorage();
                updateUI();
                
                // Reset button appearance
                resetBtn.classList.remove('confirming');
                resetBtn.textContent = '초기화 완료!';
                resetBtn.style.backgroundColor = '#2ed573';
                
                setTimeout(() => {
                    resetBtn.textContent = '전체 초기화';
                    resetBtn.style.backgroundColor = '';
                }, 2000);
                
                console.log('Reset Complete');
            }
        });
    }

    // Initial Start
    init();
});
