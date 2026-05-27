/**
 * Main Controller: UI Bindings, Visualizers, and Evolution Coordinator
 */

document.addEventListener('DOMContentLoaded', () => {
  // Initialize game engine
  const game = new GameEngine('game-canvas');

  // DOM Elements
  const btnManual = document.getElementById('btn-manual');
  const btnAI = document.getElementById('btn-ai');
  const btnPause = document.getElementById('btn-pause');
  const btnRestart = document.getElementById('btn-restart');
  const btnSkip = document.getElementById('btn-skip');
  const btnOverlayAction = document.getElementById('btn-overlay-action');
  
  const speedSlider = document.getElementById('speed-slider');
  const speedVal = document.getElementById('speed-val');
  const mutationSlider = document.getElementById('mutation-slider');
  const mutationVal = document.getElementById('mutation-val');
  const popSlider = document.getElementById('pop-slider');
  const popVal = document.getElementById('pop-val');

  const statGen = document.getElementById('stat-gen');
  const statAlive = document.getElementById('stat-alive');
  const statScore = document.getElementById('stat-score');
  const statHighScore = document.getElementById('stat-highscore');
  const statGameSpeed = document.getElementById('stat-gamespeed');

  const gameOverlay = document.getElementById('game-overlay');
  const overlayTitle = document.getElementById('overlay-title');
  const overlaySubtitle = document.getElementById('overlay-subtitle');

  const manualInstruct = document.querySelector('.manual-instruct');
  const aiInstruct = document.querySelector('.ai-instruct');

  // Visualizer Canvases
  const nnCanvas = document.getElementById('nn-canvas');
  const nnCtx = nnCanvas.getContext('2d');
  const chartCanvas = document.getElementById('chart-canvas');
  const chartCtx = chartCanvas.getContext('2d');

  // Configuration States
  let populationSize = parseInt(popSlider.value);
  let mutationRate = parseFloat(mutationSlider.value) / 100;
  let simulationSpeed = parseInt(speedSlider.value);
  let isGameOver = false;

  // History tracking for charts
  let generationHistory = []; // { generation, bestScore, avgScore }

  // Initialize Game Mode
  function initSimulation() {
    isGameOver = false;
    gameOverlay.classList.add('hidden');
    btnPause.innerHTML = '<i class="fa-solid fa-pause"></i> Pausar';
    game.paused = false;

    if (game.mode === 'manual') {
      game.setupManual();
      manualInstruct.classList.remove('hidden');
      aiInstruct.classList.add('hidden');
      btnSkip.disabled = true;
    } else {
      // Setup first AI generation
      game.generation = 1;
      generationHistory = [];
      game.setupAI(null, populationSize);
      manualInstruct.classList.add('hidden');
      aiInstruct.classList.remove('hidden');
      btnSkip.disabled = false;
    }
  }

  // --- UI Click Listeners ---

  btnManual.addEventListener('click', () => {
    if (game.mode !== 'manual') {
      btnManual.classList.add('active');
      btnAI.classList.remove('active');
      game.mode = 'manual';
      initSimulation();
    }
  });

  btnAI.addEventListener('click', () => {
    if (game.mode !== 'ai') {
      btnAI.classList.add('active');
      btnManual.classList.remove('active');
      game.mode = 'ai';
      initSimulation();
    }
  });

  btnPause.addEventListener('click', () => {
    togglePause();
  });

  btnRestart.addEventListener('click', () => {
    initSimulation();
  });

  btnSkip.addEventListener('click', () => {
    if (game.mode === 'ai' && game.dinosaurs.length > 0) {
      // Kill all dinosaurs to instantly trigger breeding of next generation
      game.dinosaurs.forEach(dino => {
        dino.alive = false;
        dino.score = game.currentScore;
        game.deadDinosaurs.push(dino);
      });
      game.dinosaurs = [];
    }
  });

  btnOverlayAction.addEventListener('click', () => {
    if (isGameOver) {
      initSimulation();
    } else {
      togglePause();
    }
  });

  // --- Sliders Listeners ---

  speedSlider.addEventListener('input', () => {
    simulationSpeed = parseInt(speedSlider.value);
    speedVal.innerText = `${simulationSpeed}x`;
  });

  mutationSlider.addEventListener('input', () => {
    mutationRate = parseFloat(mutationSlider.value) / 100;
    mutationVal.innerText = `${mutationSlider.value}%`;
  });

  popSlider.addEventListener('input', () => {
    populationSize = parseInt(popSlider.value);
    popVal.innerText = populationSize;
  });

  // --- Pause Manager ---

  function togglePause() {
    game.paused = !game.paused;
    if (game.paused) {
      btnPause.innerHTML = '<i class="fa-solid fa-play"></i> Continuar';
      overlayTitle.innerText = "Simulação Pausada";
      overlaySubtitle.innerText = "Ajuste os parâmetros ou clique para continuar.";
      btnOverlayAction.innerText = "Continuar";
      gameOverlay.classList.remove('hidden');
    } else {
      btnPause.innerHTML = '<i class="fa-solid fa-pause"></i> Pausar';
      gameOverlay.classList.add('hidden');
    }
  }

  function triggerGameOver() {
    isGameOver = true;
    overlayTitle.innerText = "Fim de Jogo!";
    overlaySubtitle.innerText = `Você marcou ${game.currentScore} pontos no modo Manual.`;
    btnOverlayAction.innerText = "Jogar Novamente";
    gameOverlay.classList.remove('hidden');
  }

  // --- Neural Network Visualizer ---

  function drawNeuralNetwork(ctx, dino) {
    ctx.clearRect(0, 0, nnCanvas.width, nnCanvas.height);
    
    if (!dino || !dino.brain) {
      ctx.fillStyle = "#64748b";
      ctx.font = "14px Outfit";
      ctx.textAlign = "center";
      ctx.fillText("Nenhum dinossauro selecionado", nnCanvas.width / 2, nnCanvas.height / 2);
      return;
    }

    const brain = dino.brain;
    const paddingX = 60;
    const paddingY = 30;
    
    // Set layer positions
    const layerX = [
      paddingX,                            // Inputs
      nnCanvas.width / 2,                  // Hidden
      nnCanvas.width - paddingX            // Outputs
    ];

    // Compute node coordinates
    const inputNodesCount = brain.inputNodes;
    const hiddenNodesCount = brain.hiddenNodes;
    const outputNodesCount = brain.outputNodes;

    const inputY = [];
    const hiddenY = [];
    const outputY = [];

    const canvasHeight = nnCanvas.height;

    // Distribute inputs vertically
    for (let i = 0; i < inputNodesCount; i++) {
      inputY.push(paddingY + (canvasHeight - 2 * paddingY) * (i / (inputNodesCount - 1)));
    }
    
    // Distribute hidden nodes vertically
    for (let i = 0; i < hiddenNodesCount; i++) {
      hiddenY.push(paddingY + (canvasHeight - 2 * paddingY) * (i / (hiddenNodesCount - 1)));
    }

    // Distribute outputs vertically
    for (let i = 0; i < outputNodesCount; i++) {
      outputY.push(paddingY + (canvasHeight - 2 * paddingY) * (i / (outputNodesCount - 1)));
    }

    // Node details labels
    const inputLabels = ["Dist.", "Alt.", "Larg.", "Vel.", "Y Obs."];
    const outputLabels = ["Pular", "Agachar", "Manter"];

    // 1. Draw connections first (Input -> Hidden)
    for (let i = 0; i < inputNodesCount; i++) {
      for (let j = 0; j < hiddenNodesCount; j++) {
        let weight = brain.weights_ih[j][i];
        let val = brain.lastInputs ? brain.lastInputs[i] : 0;
        
        ctx.beginPath();
        ctx.moveTo(layerX[0], inputY[i]);
        ctx.lineTo(layerX[1], hiddenY[j]);

        // Connections glowing state based on input activation and weight
        let strokeAlpha = Math.abs(weight) * 0.45;
        let strokeColor = weight > 0 ? `rgba(99, 102, 241, ${strokeAlpha})` : `rgba(244, 63, 94, ${strokeAlpha})`;

        if (dino.alive && val > 0.1) {
          // Highlight active signal connections
          strokeAlpha = Math.abs(weight) * 0.95;
          strokeColor = weight > 0 ? `rgba(16, 185, 129, ${strokeAlpha})` : `rgba(244, 63, 94, ${strokeAlpha})`;
          ctx.lineWidth = Math.abs(weight) * 3 + 1;
        } else {
          ctx.lineWidth = Math.abs(weight) * 1.5 + 0.5;
        }

        ctx.strokeStyle = strokeColor;
        ctx.stroke();
      }
    }

    // 2. Draw connections (Hidden -> Output)
    for (let j = 0; j < hiddenNodesCount; j++) {
      for (let k = 0; k < outputNodesCount; k++) {
        let weight = brain.weights_ho[k][j];
        let hOutput = brain.lastHiddenOutputs ? brain.lastHiddenOutputs[j] : 0;
        
        ctx.beginPath();
        ctx.moveTo(layerX[1], hiddenY[j]);
        ctx.lineTo(layerX[2], outputY[k]);

        let strokeAlpha = Math.abs(weight) * 0.45;
        let strokeColor = weight > 0 ? `rgba(99, 102, 241, ${strokeAlpha})` : `rgba(244, 63, 94, ${strokeAlpha})`;

        if (dino.alive && Math.abs(hOutput) > 0.2) {
          // Glow positive activations emerald, negative rose
          strokeAlpha = Math.abs(weight) * 0.95;
          strokeColor = weight > 0 ? `rgba(16, 185, 129, ${strokeAlpha})` : `rgba(244, 63, 94, ${strokeAlpha})`;
          ctx.lineWidth = Math.abs(weight) * 3 + 1;
        } else {
          ctx.lineWidth = Math.abs(weight) * 1.5 + 0.5;
        }

        ctx.strokeStyle = strokeColor;
        ctx.stroke();
      }
    }

    // 3. Draw Input Nodes
    for (let i = 0; i < inputNodesCount; i++) {
      let x = layerX[0];
      let y = inputY[i];
      let val = brain.lastInputs ? brain.lastInputs[i] : 0;
      
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, Math.PI * 2);
      
      // Node lighting color
      ctx.fillStyle = `rgba(15, 23, 42, 0.9)`;
      ctx.strokeStyle = "rgba(99, 102, 241, 0.6)";
      ctx.lineWidth = 2;
      
      if (dino.alive && val > 0.05) {
        ctx.shadowBlur = 8;
        ctx.shadowColor = "#6366f1";
        ctx.strokeStyle = "#6366f1";
      }
      ctx.fill();
      ctx.stroke();

      // Display internal activation
      if (dino.alive && val > 0.05) {
        ctx.fillStyle = "rgba(99, 102, 241, 0.4)";
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Labels left side of inputs
      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 10px Outfit";
      ctx.textAlign = "right";
      ctx.fillText(inputLabels[i], x - 18, y + 3.5);
      
      // Numerical value
      ctx.fillStyle = "#64748b";
      ctx.font = "8px Outfit";
      ctx.textAlign = "right";
      ctx.fillText(val.toFixed(2), x - 18, y + 13);
    }

    // 4. Draw Hidden Nodes
    for (let j = 0; j < hiddenNodesCount; j++) {
      let x = layerX[1];
      let y = hiddenY[j];
      let hOutput = brain.lastHiddenOutputs ? brain.lastHiddenOutputs[j] : 0;

      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(15, 23, 42, 0.9)`;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
      ctx.lineWidth = 1.5;

      if (dino.alive && Math.abs(hOutput) > 0.1) {
        const intensity = Math.min(1, Math.abs(hOutput));
        ctx.strokeStyle = hOutput > 0 ? `rgba(16, 185, 129, ${intensity})` : `rgba(244, 63, 94, ${intensity})`;
        ctx.shadowBlur = 6;
        ctx.shadowColor = hOutput > 0 ? "#10b981" : "#f43f5e";
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 5. Draw Output Nodes
    let outputs = brain.lastOutputs || [0, 0, 0];
    let maxIdx = outputs.indexOf(Math.max(...outputs));

    for (let k = 0; k < outputNodesCount; k++) {
      let x = layerX[2];
      let y = outputY[k];
      let val = outputs[k];
      let isActionSelected = (k === maxIdx && dino.alive);

      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(15, 23, 42, 0.9)`;
      
      if (isActionSelected) {
        ctx.strokeStyle = "#10b981"; // Emerald for current action decision
        ctx.lineWidth = 2.5;
        ctx.shadowBlur = 10;
        ctx.shadowColor = "#10b981";
      } else {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
        ctx.lineWidth = 1.5;
      }
      ctx.fill();
      ctx.stroke();

      if (isActionSelected) {
        ctx.fillStyle = "rgba(16, 185, 129, 0.35)";
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Label output
      ctx.fillStyle = isActionSelected ? "#10b981" : "#94a3b8";
      ctx.font = "bold 10px Outfit";
      ctx.textAlign = "left";
      ctx.fillText(outputLabels[k], x + 18, y + 3.5);

      // Value
      ctx.fillStyle = "#64748b";
      ctx.font = "8px Outfit";
      ctx.textAlign = "left";
      ctx.fillText(val.toFixed(2), x + 18, y + 13);
    }
  }

  // --- Real-Time Evolution Performance Chart ---

  function drawEvolutionChart(ctx) {
    ctx.clearRect(0, 0, chartCanvas.width, chartCanvas.height);
    
    const w = chartCanvas.width;
    const h = chartCanvas.height;
    const padL = 45;
    const padR = 20;
    const padT = 20;
    const padB = 30;

    // Draw grid bounds
    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctx.lineWidth = 1;
    ctx.strokeRect(padL, padT, w - padL - padR, h - padT - padB);

    if (generationHistory.length === 0) {
      ctx.fillStyle = "#64748b";
      ctx.font = "12px Outfit";
      ctx.textAlign = "center";
      ctx.fillText("Gere dados treinando a IA...", w / 2, h / 2);
      return;
    }

    // Grid ticks
    const graphW = w - padL - padR;
    const graphH = h - padT - padB;

    // Find max score for Y scale
    let maxVal = 100; // base minimum scale
    for (let data of generationHistory) {
      if (data.bestScore > maxVal) maxVal = data.bestScore;
    }
    
    // Y-axis grid lines and labels
    ctx.fillStyle = "#64748b";
    ctx.font = "9px Outfit";
    ctx.textAlign = "right";
    const ticksCount = 4;
    for (let i = 0; i <= ticksCount; i++) {
      let tickVal = Math.floor(maxVal * (i / ticksCount));
      let y = padT + graphH - (graphH * (i / ticksCount));
      
      // Draw grid line
      ctx.strokeStyle = "rgba(255, 255, 255, 0.03)";
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();

      // Draw label
      ctx.fillText(tickVal, padL - 8, y + 3);
    }

    // X-axis label ticks (Generations)
    ctx.textAlign = "center";
    const totalGens = generationHistory.length;
    
    // Choose how many X labels to draw to prevent overcrowding
    const xInterval = Math.max(1, Math.ceil(totalGens / 8));
    for (let i = 0; i < totalGens; i += xInterval) {
      let x = padL + (graphW * (i / Math.max(1, totalGens - 1)));
      ctx.fillText(`G${generationHistory[i].generation}`, x, h - padB + 16);
      
      ctx.strokeStyle = "rgba(255, 255, 255, 0.03)";
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, h - padB);
      ctx.stroke();
    }

    // Helper to get coordinates
    const getCoords = (index, score) => {
      let x = padL;
      if (totalGens > 1) {
        x += graphW * (index / (totalGens - 1));
      } else {
        x += graphW / 2; // Center single dot
      }
      let y = padT + graphH - (graphH * (score / maxVal));
      return { x, y };
    };

    // Plot Best Score line (Emerald green)
    ctx.beginPath();
    for (let i = 0; i < totalGens; i++) {
      let pt = getCoords(i, generationHistory[i].bestScore);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 2.5;
    ctx.shadowBlur = 4;
    ctx.shadowColor = "rgba(16, 185, 129, 0.4)";
    ctx.stroke();
    ctx.shadowBlur = 0; // Reset glow

    // Plot Average Score line (Indigo)
    ctx.beginPath();
    for (let i = 0; i < totalGens; i++) {
      let pt = getCoords(i, generationHistory[i].avgScore);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.strokeStyle = "#6366f1";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Draw little circles for latest generation point
    if (totalGens > 0) {
      let lastBest = generationHistory[totalGens - 1].bestScore;
      let lastAvg = generationHistory[totalGens - 1].avgScore;

      let pBest = getCoords(totalGens - 1, lastBest);
      let pAvg = getCoords(totalGens - 1, lastAvg);

      ctx.fillStyle = "#10b981";
      ctx.beginPath();
      ctx.arc(pBest.x, pBest.y, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#6366f1";
      ctx.beginPath();
      ctx.arc(pAvg.x, pAvg.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // --- Main Simulation Loop ---

  function loop() {
    // 1. Update Game Loop logic (scaled by simulationSpeed multiplier)
    if (!game.paused && !isGameOver) {
      game.update(simulationSpeed);
    }

    // 2. Render scenes
    game.draw();

    const currentBestDino = game.getBestDino();
    drawNeuralNetwork(nnCtx, currentBestDino);
    drawEvolutionChart(chartCtx);

    // 3. Update Status Dashboard Texts
    statGen.innerText = game.mode === 'ai' ? game.generation : 'N/A';
    statScore.innerText = game.currentScore;
    statHighScore.innerText = game.highScore;
    statGameSpeed.innerText = `${game.gameSpeed.toFixed(1)} px`;

    if (game.mode === 'manual') {
      statAlive.innerText = game.dinosaurs.length > 0 ? "1/1" : "0/1";
      
      // Check for Manual Mode death triggering Game Over Screen
      if (game.dinosaurs.length === 0 && !isGameOver) {
        triggerGameOver();
      }
    } else {
      statAlive.innerText = `${game.dinosaurs.length}/${populationSize}`;

      // Check if all AI died to BREED the next generation
      if (game.dinosaurs.length === 0) {
        const evolutionData = GeneticAlgorithm.nextGeneration(
          game.deadDinosaurs, 
          populationSize, 
          mutationRate
        );

        // Record metrics
        generationHistory.push({
          generation: game.generation,
          bestScore: evolutionData.bestScore,
          avgScore: evolutionData.avgScore
        });

        // Breed and spawn next gen
        game.generation++;
        game.setupAI(evolutionData.brains, populationSize);
      }
    }

    requestAnimationFrame(loop);
  }

  // Fire up simulation
  initSimulation();
  loop();
});
