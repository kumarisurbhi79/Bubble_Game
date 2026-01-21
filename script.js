  // Game variables
        const canvas = document.getElementById('gameCanvas');
        const ctx = canvas.getContext('2d');
        let gameRunning = false;
        let gamePaused = false;
        let score = 0;
        let timeLeft = 60;
        let level = 1;
        let balloonsPopped = 0;
        let balloons = [];
        let gameLoopId;
        let countdownId;
        let lastBalloonTime = 0;
        let balloonInterval = 1000; // Start with 1 balloon per second
        
        // DOM elements
        const scoreElement = document.getElementById('score');
        const timeLeftElement = document.getElementById('timeLeft');
        const levelElement = document.getElementById('level');
        const balloonsPoppedElement = document.getElementById('balloonsPopped');
        const startBtn = document.getElementById('startBtn');
        const pauseBtn = document.getElementById('pauseBtn');
        const resetBtn = document.getElementById('resetBtn');
        const playAgainBtn = document.getElementById('playAgainBtn');
        const gameOverScreen = document.getElementById('gameOverScreen');
        const finalScoreElement = document.getElementById('finalScore');
        const levelUpText = document.getElementById('levelUpText');
        
        // Set canvas size
        function resizeCanvas() {
            canvas.width = canvas.parentElement.clientWidth;
            canvas.height = canvas.parentElement.clientHeight;
        }
        
        // Initialize canvas size
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);
        
        // Balloon class
        class Balloon {
            constructor() {
                this.radius = 20 + Math.random() * 25;
                this.x = Math.random() * (canvas.width - this.radius * 2) + this.radius;
                this.y = canvas.height + this.radius;
                this.speed = 1 + Math.random() * 1.5 + (level * 0.3);
                this.color = this.getRandomColor();
                this.points = this.getPointsByColor();
                this.stringLength = 30 + Math.random() * 40;
                this.popAnimation = 0;
                this.popping = false;
            }
            
            getRandomColor() {
                const colors = ['red', 'blue', 'green', 'yellow', 'purple'];
                // Make purple balloons rarer
                const weights = [0.25, 0.25, 0.25, 0.2, 0.05];
                let random = Math.random();
                let sum = 0;
                
                for (let i = 0; i < colors.length; i++) {
                    sum += weights[i];
                    if (random <= sum) return colors[i];
                }
                
                return 'red';
            }
            
            getPointsByColor() {
                switch(this.color) {
                    case 'red': return 10;
                    case 'blue': return 15;
                    case 'green': return 20;
                    case 'yellow': return 25;
                    case 'purple': return 50;
                    default: return 10;
                }
            }
            
            update() {
                if (this.popping) {
                    this.popAnimation += 0.2;
                    if (this.popAnimation > 5) {
                        return false; // Remove balloon
                    }
                } else {
                    this.y -= this.speed;
                    
                    // Slight horizontal movement
                    this.x += Math.sin(this.y * 0.02) * 0.5;
                    
                    // Check if balloon is off screen
                    if (this.y < -this.radius - this.stringLength) {
                        return false; // Remove balloon
                    }
                }
                return true; // Keep balloon
            }
            
            draw() {
                if (this.popping) {
                    // Draw pop effect
                    ctx.save();
                    ctx.translate(this.x, this.y);
                    
                    // Draw explosion particles
                    for (let i = 0; i < 10; i++) {
                        const angle = (i / 10) * Math.PI * 2;
                        const distance = this.popAnimation * 5;
                        const particleX = Math.cos(angle) * distance;
                        const particleY = Math.sin(angle) * distance;
                        
                        ctx.fillStyle = this.color;
                        ctx.beginPath();
                        ctx.arc(particleX, particleY, 3, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    
                    ctx.restore();
                } else {
                    // Draw balloon string
                    ctx.beginPath();
                    ctx.moveTo(this.x, this.y + this.radius);
                    ctx.lineTo(this.x, this.y + this.radius + this.stringLength);
                    ctx.strokeStyle = '#333';
                    ctx.lineWidth = 1.5;
                    ctx.stroke();
                    
                    // Draw balloon body
                    ctx.save();
                    
                    // Add highlight effect
                    const gradient = ctx.createRadialGradient(
                        this.x - this.radius/3, 
                        this.y - this.radius/3, 
                        0,
                        this.x, 
                        this.y, 
                        this.radius
                    );
                    
                    // Set gradient colors based on balloon color
                    let mainColor, highlightColor;
                    switch(this.color) {
                        case 'red':
                            mainColor = '#d32f2f';
                            highlightColor = '#ff5252';
                            break;
                        case 'blue':
                            mainColor = '#2962ff';
                            highlightColor = '#448aff';
                            break;
                        case 'green':
                            mainColor = '#00c853';
                            highlightColor = '#69f0ae';
                            break;
                        case 'yellow':
                            mainColor = '#ffd600';
                            highlightColor = '#ffff00';
                            break;
                        case 'purple':
                            mainColor = '#aa00ff';
                            highlightColor = '#e040fb';
                            break;
                    }
                    
                    gradient.addColorStop(0, highlightColor);
                    gradient.addColorStop(1, mainColor);
                    
                    ctx.fillStyle = gradient;
                    ctx.beginPath();
                    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // Draw balloon knot
                    ctx.fillStyle = '#333';
                    ctx.beginPath();
                    ctx.arc(this.x, this.y + this.radius, 3, 0, Math.PI * 2);
                    ctx.fill();
                    
                    ctx.restore();
                }
            }
            
            isClicked(mouseX, mouseY) {
                if (this.popping) return false;
                
                const distance = Math.sqrt(
                    Math.pow(mouseX - this.x, 2) + Math.pow(mouseY - this.y, 2)
                );
                return distance <= this.radius;
            }
            
            pop() {
                this.popping = true;
                balloonsPopped++;
                score += this.points;
                
                // Update UI
                scoreElement.textContent = score;
                balloonsPoppedElement.textContent = balloonsPopped;
                
                // Play pop sound (simulated with beep)
                playPopSound();
                
                return this.points;
            }
        }
        
        // Game functions
        function startGame() {
            if (gameRunning) return;
            
            gameRunning = true;
            gamePaused = false;
            startBtn.disabled = true;
            pauseBtn.innerHTML = '<i class="fas fa-pause"></i> PAUSE';
            
            // Start game loop
            gameLoopId = requestAnimationFrame(gameLoop);
            
            // Start countdown timer
            timeLeft = 60;
            timeLeftElement.textContent = timeLeft;
            countdownId = setInterval(updateTimer, 1000);
            
            // Start generating balloons
            lastBalloonTime = Date.now();
        }
        
        function pauseGame() {
            if (!gameRunning) return;
            
            if (gamePaused) {
                // Resume game
                gamePaused = false;
                pauseBtn.innerHTML = '<i class="fas fa-pause"></i> PAUSE';
                gameLoopId = requestAnimationFrame(gameLoop);
            } else {
                // Pause game
                gamePaused = true;
                pauseBtn.innerHTML = '<i class="fas fa-play"></i> RESUME';
                cancelAnimationFrame(gameLoopId);
            }
        }
        
        function resetGame() {
            // Stop game loops
            cancelAnimationFrame(gameLoopId);
            clearInterval(countdownId);
            
            // Reset variables
            gameRunning = false;
            gamePaused = false;
            score = 0;
            timeLeft = 60;
            level = 1;
            balloonsPopped = 0;
            balloons = [];
            balloonInterval = 1000;
            
            // Update UI
            scoreElement.textContent = score;
            timeLeftElement.textContent = timeLeft;
            levelElement.textContent = level;
            balloonsPoppedElement.textContent = balloonsPopped;
            startBtn.disabled = false;
            pauseBtn.innerHTML = '<i class="fas fa-pause"></i> PAUSE';
            
            // Hide game over screen
            gameOverScreen.style.display = 'none';
            
            // Clear canvas
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        
        function updateTimer() {
            if (!gameRunning || gamePaused) return;
            
            timeLeft--;
            timeLeftElement.textContent = timeLeft;
            
            if (timeLeft <= 0) {
                endGame();
            }
        }
        
        function endGame() {
            gameRunning = false;
            clearInterval(countdownId);
            cancelAnimationFrame(gameLoopId);
            
            // Show game over screen
            finalScoreElement.textContent = score;
            gameOverScreen.style.display = 'flex';
            
            startBtn.disabled = false;
        }
        
        function gameLoop() {
            if (!gameRunning || gamePaused) return;
            
            // Clear canvas with a sky background
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            // Draw clouds in background
            drawBackground();
            
            // Generate new balloons
            const currentTime = Date.now();
            if (currentTime - lastBalloonTime > balloonInterval) {
                balloons.push(new Balloon());
                lastBalloonTime = currentTime;
                
                // Gradually increase balloon frequency based on level
                balloonInterval = Math.max(200, 1000 - (level * 100));
            }
            
            // Update and draw balloons
            for (let i = balloons.length - 1; i >= 0; i--) {
                const balloon = balloons[i];
                
                if (!balloon.update()) {
                    balloons.splice(i, 1);
                } else {
                    balloon.draw();
                }
            }
            
            // Check for level up
            if (score >= level * 500) {
                levelUp();
            }
            
            // Continue game loop
            gameLoopId = requestAnimationFrame(gameLoop);
        }
        
        function levelUp() {
            level++;
            levelElement.textContent = level;
            
            // Show level up animation
            levelUpText.style.display = 'block';
            setTimeout(() => {
                levelUpText.style.display = 'none';
            }, 1500);
            
            // Increase balloon speed with each level
            // This happens automatically in the Balloon constructor
        }
        
        function drawBackground() {
            // Draw sky gradient
            const skyGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
            skyGradient.addColorStop(0, '#87CEEB');
            skyGradient.addColorStop(1, '#E0F7FF');
            ctx.fillStyle = skyGradient;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            // Draw some clouds
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            
            // Cloud 1
            drawCloud(100, 80, 30);
            drawCloud(300, 150, 40);
            drawCloud(500, 100, 35);
            drawCloud(700, 180, 25);
        }
        
        function drawCloud(x, y, size) {
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.arc(x + size * 0.8, y - size * 0.3, size * 0.7, 0, Math.PI * 2);
            ctx.arc(x + size * 1.5, y, size * 0.8, 0, Math.PI * 2);
            ctx.arc(x + size * 1.2, y + size * 0.4, size * 0.6, 0, Math.PI * 2);
            ctx.closePath();
            ctx.fill();
        }
        
        function playPopSound() {
            // Create a simple pop sound using the Web Audio API
            try {
                const audioContext = new (window.AudioContext || window.webkitAudioContext)();
                const oscillator = audioContext.createOscillator();
                const gainNode = audioContext.createGain();
                
                oscillator.connect(gainNode);
                gainNode.connect(audioContext.destination);
                
                oscillator.frequency.setValueAtTime(200, audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(50, audioContext.currentTime + 0.1);
                
                gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
                
                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.1);
            } catch (e) {
                // Fallback if Web Audio API is not supported
                console.log("Pop!");
            }
        }
        
        // Event listeners
        startBtn.addEventListener('click', startGame);
        pauseBtn.addEventListener('click', pauseGame);
        resetBtn.addEventListener('click', resetGame);
        playAgainBtn.addEventListener('click', resetGame);
        
        canvas.addEventListener('click', (e) => {
            if (!gameRunning || gamePaused) return;
            
            const rect = canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;
            
            // Check if any balloon was clicked
            for (let i = balloons.length - 1; i >= 0; i--) {
                if (balloons[i].isClicked(mouseX, mouseY)) {
                    balloons[i].pop();
                    break;
                }
            }
        });
        
        // Add mouse move effect (balloons wobble when mouse is near)
        canvas.addEventListener('mousemove', (e) => {
            if (!gameRunning || gamePaused) return;
            
            const rect = canvas.getBoundingClientRect();
            const mouseX = e.clientX - rect.left;
            const mouseY = e.clientY - rect.top;
            
            // Make nearby balloons wobble slightly
            balloons.forEach(balloon => {
                if (!balloon.popping) {
                    const distance = Math.sqrt(
                        Math.pow(mouseX - balloon.x, 2) + Math.pow(mouseY - balloon.y, 2)
                    );
                    
                    if (distance < 100) {
                        // Add slight horizontal movement based on mouse position
                        balloon.x += (mouseX > balloon.x ? 0.3 : -0.3);
                    }
                }
            });
        });
        
        // Initialize the game
        resetGame();
        
        // Add some initial instructions
        setTimeout(() => {
            alert("Welcome to Balloon Pop Frenzy!\n\nClick START to begin popping balloons. Try to pop as many as you can in 60 seconds!\n\nDifferent colored balloons are worth different points. Purple balloons are rare but worth 50 points!");
        }, 500);