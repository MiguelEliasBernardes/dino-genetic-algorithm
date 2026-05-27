/**
 * AI Brain Logic: Neural Network & Genetic Algorithm
 */

// Helper to generate Gaussian random numbers (Box-Muller transform)
function randomGaussian(mean = 0, sd = 1) {
  let u = 0, v = 0;
  while(u === 0) u = Math.random(); // Converting [0,1) to (0,1)
  while(v === 0) v = Math.random();
  let num = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return num * sd + mean;
}

// Matrix helper or standard array operations for simplicity and speed
class NeuralNetwork {
  constructor(inputNodes = 5, hiddenNodes = 6, outputNodes = 3) {
    this.inputNodes = inputNodes;
    this.hiddenNodes = hiddenNodes;
    this.outputNodes = outputNodes;

    // Weight matrices
    // weights_ih: inputs -> hidden (hiddenNodes x inputNodes)
    this.weights_ih = [];
    for (let i = 0; i < this.hiddenNodes; i++) {
      this.weights_ih[i] = [];
      for (let j = 0; j < this.inputNodes; j++) {
        this.weights_ih[i][j] = Math.random() * 2 - 1; // Initialized between -1 and 1
      }
    }

    // weights_ho: hidden -> outputs (outputNodes x hiddenNodes)
    this.weights_ho = [];
    for (let i = 0; i < this.outputNodes; i++) {
      this.weights_ho[i] = [];
      for (let j = 0; j < this.hiddenNodes; j++) {
        this.weights_ho[i][j] = Math.random() * 2 - 1;
      }
    }

    // Biases
    this.bias_h = [];
    for (let i = 0; i < this.hiddenNodes; i++) {
      this.bias_h[i] = Math.random() * 2 - 1;
    }

    this.bias_o = [];
    for (let i = 0; i < this.outputNodes; i++) {
      this.bias_o[i] = Math.random() * 2 - 1;
    }
  }

  // Tanh Activation Function (outputs between -1 and 1)
  activation(x) {
    return Math.tanh(x);
  }

  // Feedforward calculation
  feedforward(inputArray) {
    // 1. Calculate inputs -> hidden
    let hidden = [];
    for (let i = 0; i < this.hiddenNodes; i++) {
      let sum = 0;
      for (let j = 0; j < this.inputNodes; j++) {
        sum += inputArray[j] * this.weights_ih[i][j];
      }
      sum += this.bias_h[i];
      hidden[i] = this.activation(sum);
    }

    // Save hidden outputs for visualization later if needed
    this.lastHiddenOutputs = [...hidden];

    // 2. Calculate hidden -> outputs
    let output = [];
    for (let i = 0; i < this.outputNodes; i++) {
      let sum = 0;
      for (let j = 0; j < this.hiddenNodes; j++) {
        sum += hidden[j] * this.weights_ho[i][j];
      }
      sum += this.bias_o[i];
      output[i] = this.activation(sum);
    }

    this.lastOutputs = [...output];
    this.lastInputs = [...inputArray];

    return output;
  }

  // Deep copy of the neural network
  copy() {
    let clone = new NeuralNetwork(this.inputNodes, this.hiddenNodes, this.outputNodes);
    
    // Copy weights_ih
    for (let i = 0; i < this.hiddenNodes; i++) {
      clone.weights_ih[i] = [...this.weights_ih[i]];
    }

    // Copy weights_ho
    for (let i = 0; i < this.outputNodes; i++) {
      clone.weights_ho[i] = [...this.weights_ho[i]];
    }

    // Copy biases
    clone.bias_h = [...this.bias_h];
    clone.bias_o = [...this.bias_o];

    return clone;
  }

  // Mutate weights and biases with Gaussian noise
  mutate(rate) {
    // Mutate weights_ih
    for (let i = 0; i < this.hiddenNodes; i++) {
      for (let j = 0; j < this.inputNodes; j++) {
        if (Math.random() < rate) {
          // Add random Gaussian noise
          this.weights_ih[i][j] += randomGaussian(0, 0.15);
          // Clamp weights between -1 and 1
          if (this.weights_ih[i][j] > 1) this.weights_ih[i][j] = 1;
          if (this.weights_ih[i][j] < -1) this.weights_ih[i][j] = -1;
        }
      }
    }

    // Mutate weights_ho
    for (let i = 0; i < this.outputNodes; i++) {
      for (let j = 0; j < this.hiddenNodes; j++) {
        if (Math.random() < rate) {
          this.weights_ho[i][j] += randomGaussian(0, 0.15);
          if (this.weights_ho[i][j] > 1) this.weights_ho[i][j] = 1;
          if (this.weights_ho[i][j] < -1) this.weights_ho[i][j] = -1;
        }
      }
    }

    // Mutate hidden biases
    for (let i = 0; i < this.hiddenNodes; i++) {
      if (Math.random() < rate) {
        this.bias_h[i] += randomGaussian(0, 0.15);
        if (this.bias_h[i] > 1) this.bias_h[i] = 1;
        if (this.bias_h[i] < -1) this.bias_h[i] = -1;
      }
    }

    // Mutate output biases
    for (let i = 0; i < this.outputNodes; i++) {
      if (Math.random() < rate) {
        this.bias_o[i] += randomGaussian(0, 0.15);
        if (this.bias_o[i] > 1) this.bias_o[i] = 1;
        if (this.bias_o[i] < -1) this.bias_o[i] = -1;
      }
    }
  }

  // Uniform Crossover between this network and a partner
  crossover(partner) {
    let child = new NeuralNetwork(this.inputNodes, this.hiddenNodes, this.outputNodes);

    // Crossover weights_ih
    for (let i = 0; i < this.hiddenNodes; i++) {
      for (let j = 0; j < this.inputNodes; j++) {
        child.weights_ih[i][j] = Math.random() < 0.5 ? this.weights_ih[i][j] : partner.weights_ih[i][j];
      }
    }

    // Crossover weights_ho
    for (let i = 0; i < this.outputNodes; i++) {
      for (let j = 0; j < this.hiddenNodes; j++) {
        child.weights_ho[i][j] = Math.random() < 0.5 ? this.weights_ho[i][j] : partner.weights_ho[i][j];
      }
    }

    // Crossover hidden biases
    for (let i = 0; i < this.hiddenNodes; i++) {
      child.bias_h[i] = Math.random() < 0.5 ? this.bias_h[i] : partner.bias_h[i];
    }

    // Crossover output biases
    for (let i = 0; i < this.outputNodes; i++) {
      child.bias_o[i] = Math.random() < 0.5 ? this.bias_o[i] : partner.bias_o[i];
    }

    return child;
  }
}

class GeneticAlgorithm {
  // Select a dinosaur using Tournament Selection
  static selectDino(dinos, tournamentSize = 5) {
    let pool = [];
    for (let i = 0; i < tournamentSize; i++) {
      let randomIndex = Math.floor(Math.random() * dinos.length);
      pool.push(dinos[randomIndex]);
    }
    // Return the dino in tournament pool with highest fitness
    return pool.reduce((best, current) => current.fitness > best.fitness ? current : best, pool[0]);
  }

  // Create the next generation
  static nextGeneration(oldDinos, populationSize, mutationRate) {
    let nextGenerationBrains = [];

    // 1. Calculate fitness (normalize score/distance squared to emphasize high performers)
    let totalScore = 0;
    let bestDino = oldDinos[0];
    
    for (let dino of oldDinos) {
      // Exponential fitness scaling makes the highly fit individuals have a much higher selection weight
      dino.fitness = Math.pow(dino.score, 2);
      totalScore += dino.score;
      if (dino.score > bestDino.score) {
        bestDino = dino;
      }
    }

    // 2. Elitism: Directly clone the single best performer (keep its exact weights)
    let eliteBrain = bestDino.brain.copy();
    nextGenerationBrains.push(eliteBrain); // Index 0 is always the absolute best brain from last gen

    // Also add a couple mutated versions of the elite to search nearby space
    for (let i = 0; i < Math.floor(populationSize * 0.05); i++) { // 5% elite mutations
      let eliteMutated = bestDino.brain.copy();
      eliteMutated.mutate(mutationRate * 1.5); // Slightly higher mutation rate for exploration
      nextGenerationBrains.push(eliteMutated);
    }

    // 3. Breed the rest of the new generation
    while (nextGenerationBrains.length < populationSize) {
      let parentA = this.selectDino(oldDinos);
      let parentB = this.selectDino(oldDinos);

      let childBrain;
      if (Math.random() < 0.7) { // 70% Crossover rate
        childBrain = parentA.brain.crossover(parentB.brain);
      } else {
        childBrain = parentA.brain.copy(); // 30% clone parent directly
      }

      // Mutate
      childBrain.mutate(mutationRate);
      
      nextGenerationBrains.push(childBrain);
    }

    // Return the list of brains for the next generation
    return {
      brains: nextGenerationBrains,
      bestScore: bestDino.score,
      avgScore: Math.floor(totalScore / oldDinos.length)
    };
  }
}
