const { Worker } = require('worker_threads');
const path = require('path');

console.log('=== Calculator Worker Example ===\n');

// Create multiple workers for different operations
const workers = [];
const workerScript = path.join(__dirname, 'calculator-worker-script.js');

function createCalculatorWorker(id) {
  const worker = new Worker(workerScript);

  worker.on('error', (error) => {
    console.error(`❌ Worker ${id} Error:`, error);
  });

  worker.on('exit', (code) => {
    if (code !== 0) {
      console.error(`⚠️  Worker ${id} exited with code ${code}`);
    }
  });

  return worker;
}

async function calculate(workerId, operation, a, b) {
  return new Promise((resolve) => {
    const worker = createCalculatorWorker(workerId);

    worker.on('message', (result) => {
      console.log(`📨 Main Thread received from Worker ${workerId}:`, result);
      worker.terminate();
      resolve(result);
    });

    console.log(`📤 Sending to Worker ${workerId}: ${operation}(${a}, ${b})`);
    worker.postMessage({ operation, a, b });
  });
}

async function main() {
  console.log('Starting calculations in parallel...\n');

  // Run multiple calculations in parallel
  const results = await Promise.all([
    calculate(1, 'add', 10, 5),
    calculate(2, 'subtract', 10, 5),
    calculate(3, 'multiply', 10, 5),
    calculate(4, 'divide', 10, 5),
  ]);

  console.log('\n=== All Results ===');
  results.forEach((result, index) => {
    console.log(`Worker ${index + 1}: ${result.operation}(${result.a}, ${result.b}) = ${result.result}`);
  });
}

main().catch(console.error);
