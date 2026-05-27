/**
 * Game Engine: Dino, Obstacle, Particles, and Game Loop
 */

class Particle {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 4 - 2; // Move left/right
    this.vy = (Math.random() - 0.5) * 4 - 2; // Move up/down
    this.size = Math.random() * 4 + 2;
    this.alpha = 1;
    this.decay = Math.random() * 0.03 + 0.015;
    this.color = color;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.alpha -= this.decay;
  }

  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class Dino {
  constructor(brain, groundY) {
    this.groundY = groundY;
    
    // Physical state
    this.width = 40;
    this.height = 44;
    this.x = 100;
    this.y = this.groundY - this.height;
    this.vy = 0;
    this.gravity = 0.8;
    this.jumpForce = -13.5;
    
    // Status states
    this.ducking = false;
    this.onGround = true;
    this.alive = true;
    this.score = 0;
    this.fitness = 0;

    // Brain allocation
    this.brain = brain ? brain : new NeuralNetwork();

    // Assign a beautiful neon color with alpha for visual distinction
    const hue = Math.floor(Math.random() * 360);
    this.color = `hsla(${hue}, 85%, 60%, 0.3)`;
    this.bestColor = `hsl(${hue}, 95%, 60%)`;
  }

  jump() {
    if (this.onGround) {
      if (this.ducking) {
        this.duck(false);
      }
      this.vy = this.jumpForce;
      this.onGround = false;
    }
  }

  duck(isDucking) {
    if (isDucking) {
      if (this.onGround) {
        this.ducking = true;
        this.height = 26;
        this.y = this.groundY - this.height;
      } else {
        // Fast drop: pull down faster if ducking in mid-air
        this.vy += 1.5;
      }
    } else {
      this.ducking = false;
      this.height = 44;
      this.y = this.groundY - this.height;
    }
  }

  update(gameSpeed) {
    // Increase score based on movement
    this.score++;

    // Apply gravity
    this.vy += this.gravity;
    this.y += this.vy;

    // Check collision with ground
    const standingHeight = this.ducking ? 26 : 44;
    if (this.y >= this.groundY - standingHeight) {
      this.y = this.groundY - standingHeight;
      this.vy = 0;
      this.onGround = true;
    }
  }

  // Think function using Neural Network
  think(obstacles, gameSpeed, canvasWidth, canvasHeight) {
    // 1. Find the closest obstacle in front of the Dino
    let closest = null;
    let record = Infinity;

    for (let obs of obstacles) {
      let diff = obs.x + obs.width - this.x; // Distance from Dino to obstacle right edge
      if (diff > 0 && diff < record) {
        record = diff;
        closest = obs;
      }
    }

    let inputs = [];
    if (closest) {
      // 2. Normalizing 5 inputs for the neural network
      inputs[0] = (closest.x - this.x) / canvasWidth;            // Distance (0 to 1)
      inputs[1] = closest.height / canvasHeight;                  // Height (0 to 1)
      inputs[2] = closest.width / canvasWidth;                    // Width (0 to 1)
      inputs[3] = gameSpeed / 30;                                 // Game Speed normalized
      inputs[4] = closest.y / canvasHeight;                       // Y position (0 to 1)
    } else {
      // Inputs if no obstacle on screen
      inputs[0] = 1.0;
      inputs[1] = 0.0;
      inputs[2] = 0.0;
      inputs[3] = gameSpeed / 30;
      inputs[4] = 0.0;
    }

    // 3. Pass through neural network
    let outputs = this.brain.feedforward(inputs);

    // 4. Decide action based on argmax (highest output)
    let decision = outputs.indexOf(Math.max(...outputs));

    if (decision === 0) {
      this.jump();
    } else if (decision === 1) {
      this.duck(true);
    } else {
      this.duck(false); // Stand / do nothing
    }
  }

  // Dynamic aesthetic draw
  draw(ctx, isBest = false) {
    ctx.save();
    
    // Styles
    ctx.fillStyle = isBest ? this.bestColor : this.color;
    
    if (isBest) {
      // Draw glow around the best dino
      ctx.shadowBlur = 10;
      ctx.shadowColor = this.bestColor;
    }

    // Draw the Dino body (geometric, futuristic styling)
    ctx.beginPath();
    
    // Standing vs ducking coordinates
    if (this.ducking) {
      // Ducking Dino
      ctx.roundRect(this.x, this.y, this.width, this.height, 6);
      ctx.fill();
      
      // Eye (neon color visual cue)
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(this.x + 30, this.y + 8, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Standing Dino
      ctx.roundRect(this.x, this.y, this.width, this.height, 8);
      ctx.fill();
      
      // Eye
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(this.x + 28, this.y + 10, 3, 0, Math.PI * 2);
      ctx.fill();

      // Tail & details
      ctx.fillStyle = isBest ? "rgba(255, 255, 255, 0.4)" : "rgba(255, 255, 255, 0.15)";
      ctx.beginPath();
      ctx.moveTo(this.x, this.y + 25);
      ctx.lineTo(this.x - 8, this.y + 32);
      ctx.lineTo(this.x, this.y + 35);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  // Dynamic bounding box for collisions
  getBounds() {
    return {
      left: this.x,
      right: this.x + this.width,
      top: this.y,
      bottom: this.y + this.height
    };
  }
}

class Obstacle {
  constructor(canvasWidth, groundY, type) {
    this.canvasWidth = canvasWidth;
    this.groundY = groundY;
    this.type = type; // 'cactus_s', 'cactus_l', 'cactus_double', 'bird'
    this.x = this.canvasWidth;
    
    // Color definitions
    this.color = "#f43f5e"; // Rose neon color
    this.glowColor = "rgba(244, 63, 94, 0.5)";

    // Set properties based on obstacle type
    if (type === 'cactus_s') {
      this.width = 18;
      this.height = 36;
      this.y = this.groundY - this.height;
    } else if (type === 'cactus_l') {
      this.width = 24;
      this.height = 52;
      this.y = this.groundY - this.height;
    } else if (type === 'cactus_double') {
      this.width = 42;
      this.height = 44;
      this.y = this.groundY - this.height;
    } else if (type === 'bird') {
      this.width = 34;
      this.height = 24;
      
      // Three distinct Y heights for pterodactyl:
      // 1. High (fly over - do nothing)
      // 2. Mid (must duck)
      // 3. Low (must jump)
      let rand = Math.random();
      if (rand < 0.33) {
        this.y = this.groundY - 75; // Mid flight (duck height)
      } else if (rand < 0.66) {
        this.y = this.groundY - 105; // High flight (head level)
      } else {
        this.y = this.groundY - 35; // Low flight (jump height)
      }
      
      this.color = "#38bdf8"; // Blue neon
      this.glowColor = "rgba(56, 189, 248, 0.5)";
      this.wingCycle = 0;
    }
  }

  update(speed) {
    this.x -= speed;
    if (this.type === 'bird') {
      this.wingCycle += 0.15;
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.fillStyle = this.color;
    ctx.shadowBlur = 8;
    ctx.shadowColor = this.glowColor;

    if (this.type === 'bird') {
      // Draw flying bird
      ctx.beginPath();
      // Body
      ctx.roundRect(this.x, this.y + 4, this.width, 10, 4);
      ctx.fill();

      // Wing flapping animation
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      let wingY = Math.sin(this.wingCycle) > 0 ? -10 : 10;
      ctx.moveTo(this.x + 14, this.y + 8);
      ctx.lineTo(this.x + 20, this.y + 8 + wingY);
      ctx.lineTo(this.x + 24, this.y + 8);
      ctx.closePath();
      ctx.fill();
    } else {
      // Cactus drawing - futuristic blocky cactus with branch extensions
      ctx.beginPath();
      ctx.roundRect(this.x, this.y, this.width, this.height, 4);
      ctx.fill();

      // Side branches for double or large cactus
      if (this.type === 'cactus_l' || this.type === 'cactus_double') {
        ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
        ctx.beginPath();
        // Left arm
        ctx.roundRect(this.x - 4, this.y + 12, 4, 12, 1);
        // Right arm
        ctx.roundRect(this.x + this.width, this.y + 8, 4, 12, 1);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  isOffscreen() {
    return this.x + this.width < 0;
  }

  getBounds() {
    return {
      left: this.x,
      right: this.x + this.width,
      top: this.y,
      bottom: this.y + this.height
    };
  }
}

class GameEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    
    this.width = this.canvas.width;
    this.height = this.canvas.height;
    this.groundY = 245;

    // Simulation states
    this.mode = 'ai'; // 'manual' or 'ai'
    this.paused = false;
    this.generation = 1;
    this.currentScore = 0;
    this.highScore = 0;
    
    // Speed configs
    this.initialSpeed = 6.0;
    this.gameSpeed = this.initialSpeed;
    this.maxSpeed = 22.0;

    // Entities lists
    this.dinosaurs = [];
    this.deadDinosaurs = [];
    this.obstacles = [];
    this.particles = [];

    // Spawning metrics
    this.spawnTimer = 0;
    this.minDistanceBetweenObstacles = 280; // Distance gap
    
    // Keyboard handlers (For Manual Mode)
    this.keys = {};
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.code === 'ArrowUp' || e.code === 'Space') {
        e.preventDefault(); // Stop page scrolling
      }
      if (e.code === 'ArrowDown') {
        e.preventDefault();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    // Run particles on grounds
    this.groundParticleTimer = 0;
  }

  setupAI(brains, populationSize) {
    this.dinosaurs = [];
    this.deadDinosaurs = [];
    this.obstacles = [];
    this.particles = [];
    this.gameSpeed = this.initialSpeed;
    this.currentScore = 0;
    this.spawnTimer = 0;

    for (let i = 0; i < populationSize; i++) {
      let brain = brains && brains[i] ? brains[i] : new NeuralNetwork();
      let dino = new Dino(brain, this.groundY);
      this.dinosaurs.push(dino);
    }
  }

  setupManual() {
    this.dinosaurs = [];
    this.deadDinosaurs = [];
    this.obstacles = [];
    this.particles = [];
    this.gameSpeed = this.initialSpeed;
    this.currentScore = 0;
    this.spawnTimer = 0;

    // Single dinosaur managed by user inputs
    let manualDino = new Dino(null, this.groundY);
    manualDino.color = "hsl(142, 70%, 50%)"; // Unique bright green for manual dino
    manualDino.bestColor = "hsl(142, 90%, 50%)";
    this.dinosaurs.push(manualDino);
  }

  // Spawns obstacles procedurally
  spawnObstacle() {
    let types = ['cactus_s', 'cactus_l', 'cactus_double'];
    // Birds only spawn if current score is above 350 to ease startup
    if (this.currentScore > 350) {
      types.push('bird');
    }

    let type = types[Math.floor(Math.random() * types.length)];
    let obs = new Obstacle(this.width, this.groundY, type);
    this.obstacles.push(obs);

    // Set a random spacing scaled based on game speed
    // The faster the game, the wider the spacing needs to be to make obstacles dodgeable
    let speedBonus = this.gameSpeed * 15;
    this.spawnTimer = this.minDistanceBetweenObstacles + speedBonus + Math.random() * 200;
  }

  // Detect rectangular AABB overlaps
  checkCollision(dino, obstacle) {
    let d = dino.getBounds();
    let o = obstacle.getBounds();

    // Shrink obstacle collision box slightly for fairer/smoother gameplay
    let paddingX = obstacle.type === 'bird' ? 3 : 4;
    let paddingY = 4;

    return (
      d.left < o.right - paddingX &&
      d.right > o.left + paddingX &&
      d.top < o.bottom - paddingY &&
      d.bottom > o.top + paddingY
    );
  }

  // Create death explosion particles
  spawnExplosion(x, y, color) {
    for (let i = 0; i < 15; i++) {
      this.particles.push(new Particle(x, y, color));
    }
  }

  // Core physics tick updates
  update(timeSteps = 1) {
    if (this.paused) return;

    // We can run the physics update multiple times per frame for fast forwarding (Speed Multiplier)
    for (let step = 0; step < timeSteps; step++) {
      if (this.dinosaurs.length === 0) return; // All crashed!
      
      this.currentScore++;

      // Increase game speed very slowly over time
      if (this.gameSpeed < this.maxSpeed) {
        this.gameSpeed += 0.001;
      }

      // Spawner logic
      this.spawnTimer--;
      if (this.spawnTimer <= 0) {
        this.spawnObstacle();
      }

      // Update obstacles
      for (let i = this.obstacles.length - 1; i >= 0; i--) {
        let obs = this.obstacles[i];
        obs.update(this.gameSpeed);

        if (obs.isOffscreen()) {
          this.obstacles.splice(i, 1);
        }
      }

      // Particle system update
      for (let i = this.particles.length - 1; i >= 0; i--) {
        let p = this.particles[i];
        p.update();
        if (p.alpha <= 0) {
          this.particles.splice(i, 1);
        }
      }

      // Spawning trail dust under running dinosaurs
      this.groundParticleTimer++;
      if (this.groundParticleTimer % 5 === 0) {
        for (let dino of this.dinosaurs) {
          if (dino.onGround && !dino.ducking) {
            // Spawn tiny dust particle at dino back foot
            this.particles.push(new Particle(dino.x, dino.groundY, "rgba(255,255,255,0.08)"));
          }
        }
      }

      // Update dinosaurs
      if (this.mode === 'manual') {
        // Manual mode input handling
        let manualDino = this.dinosaurs[0];
        if (manualDino) {
          if (this.keys['ArrowUp'] || this.keys['Space']) {
            manualDino.jump();
          }
          if (this.keys['ArrowDown']) {
            manualDino.duck(true);
          } else {
            manualDino.duck(false);
          }

          manualDino.update(this.gameSpeed);

          // Check manual dino collision
          for (let obs of this.obstacles) {
            if (this.checkCollision(manualDino, obs)) {
              manualDino.alive = false;
              this.spawnExplosion(manualDino.x + 20, manualDino.y + 20, "#f43f5e");
              
              // End game
              this.deadDinosaurs.push(this.dinosaurs.pop());
              break;
            }
          }
        }
      } else {
        // AI mode thinking and physics
        for (let i = this.dinosaurs.length - 1; i >= 0; i--) {
          let dino = this.dinosaurs[i];
          
          // Think!
          dino.think(this.obstacles, this.gameSpeed, this.width, this.height);
          dino.update(this.gameSpeed);

          // Collisions checking
          for (let obs of this.obstacles) {
            if (this.checkCollision(dino, obs)) {
              dino.alive = false;
              dino.score = this.currentScore; // Record exact death tick score
              this.spawnExplosion(dino.x + 20, dino.y + 20, dino.color);
              
              // Move from alive to dead list
              this.deadDinosaurs.push(dino);
              this.dinosaurs.splice(i, 1);
              break;
            }
          }
        }
      }

      // High Score update
      if (this.currentScore > this.highScore) {
        this.highScore = this.currentScore;
      }
    }
  }

  // Draw the entire game scene
  draw() {
    this.ctx.clearRect(0, 0, this.width, this.height);

    // Draw Grid Lines (Aesthetic futuristic neon background grid)
    this.ctx.save();
    this.ctx.strokeStyle = "rgba(99, 102, 241, 0.03)";
    this.ctx.lineWidth = 1;
    const gridSize = 40;
    for (let x = 0; x < this.width; x += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, this.height);
      this.ctx.stroke();
    }
    for (let y = 0; y < this.height; y += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(this.width, y);
      this.ctx.stroke();
    }
    this.ctx.restore();

    // Draw Ground
    this.ctx.save();
    this.ctx.strokeStyle = "rgba(99, 102, 241, 0.4)";
    this.ctx.lineWidth = 2;
    this.ctx.shadowBlur = 6;
    this.ctx.shadowColor = "rgba(99, 102, 241, 0.3)";
    this.ctx.beginPath();
    this.ctx.moveTo(0, this.groundY);
    this.ctx.lineTo(this.width, this.groundY);
    this.ctx.stroke();
    this.ctx.restore();

    // Draw Ground Details (Aesthetic lines moving left to show speed)
    this.ctx.save();
    this.ctx.strokeStyle = "rgba(99, 102, 241, 0.15)";
    this.ctx.lineWidth = 1;
    let dashOffset = (this.currentScore * this.gameSpeed) % 80;
    for (let x = -dashOffset; x < this.width; x += 80) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, this.groundY + 4);
      this.ctx.lineTo(x + 20, this.groundY + 4);
      this.ctx.stroke();
      
      this.ctx.beginPath();
      this.ctx.moveTo(x + 40, this.groundY + 12);
      this.ctx.lineTo(x + 55, this.groundY + 12);
      this.ctx.stroke();
    }
    this.ctx.restore();

    // Draw Obstacles
    for (let obs of this.obstacles) {
      obs.draw(this.ctx);
    }

    // Draw Particles
    for (let p of this.particles) {
      p.draw(this.ctx);
    }

    // Draw Dinosaurs
    if (this.mode === 'manual') {
      let manualDino = this.dinosaurs[0];
      if (manualDino) {
        manualDino.draw(this.ctx, true);
      }
    } else {
      // Find the dino currently in front (highest X, or if all at same X, choose highest score/alive)
      // Since all alive dinos are at X=100, we just need to identify the one with best NN visualization
      // In practice, we can just say index 0 is best, or highlight the elite.
      // Dinosaurs are rendered backwards so that the best dino (highlighted) is drawn on top.
      for (let i = this.dinosaurs.length - 1; i >= 0; i--) {
        let isBest = (i === 0); // Dino at index 0 is our reference dino (Elite is pushed first in breeding)
        this.dinosaurs[i].draw(this.ctx, isBest);
      }
    }
  }

  // Helper to fetch reference dino for NN visualization
  getBestDino() {
    if (this.mode === 'manual') {
      return this.dinosaurs[0] || this.deadDinosaurs[this.deadDinosaurs.length - 1] || null;
    }
    
    // In AI Mode, get the first alive dinosaur (which contains the elite brain of the generation)
    // If all are dead, get the last dead dinosaur (best performer of the batch)
    if (this.dinosaurs.length > 0) {
      return this.dinosaurs[0];
    }
    return this.deadDinosaurs[this.deadDinosaurs.length - 1] || null;
  }
}
