const { Worker } = require('worker_threads');
const path = require('path');
const os = require('os');

console.log('╔' + '═'.repeat(58) + '╗');
console.log('║' + ' Performance Benchmark: Single vs Multi-threaded'.padEnd(59) + '║');
console.log('╚' + '═'.repeat(58) + '╝\n');

console.log('System Info:');
console.log(`  CPU Cores: ${os.cpus().length}`);
console.log(`  CPU Model: ${os.cpus()[0].model}\n`);

// Heavy computation function
function heavyCompute(n) {
  let sum = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      sum += Math.sqrt(i * j);
    }
  }
  return sum;
}

// Single-threaded benchmark
function benchmarkSingleThread(iterations, computeSize) {
  return new Promise((resolve) => {
    console.log(`\n1️⃣  Single-Threaded Benchmark:`);
    console.log('─'.repeat(60));

    const start = process.hrtime.bigint();
    let results = [];

    for (let i = 0; i < iterations; i++) {
      results.push(heavyCompute(computeSize));
    }

    const end = process.hrtime.bigint();
    const time = Number(end - start) / 1_000_000;

    console.log(`  Tasks: ${iterations}`);
    console.log(`  Compute size: ${computeSize}x${computeSize}`);
    console.log(`  Total time: ${time.toFixed(2)}ms`);
    console.log(`  Status: 🔴 Main thread BLOCKED during execution`);
    console.log(`  Results computed: ${results.length}`);

    resolve(time);
  });
}

// Multi-threaded benchmark
function benchmarkMultiThreaded(iterations, computeSize) {
  return new Promise((resolve) => {
    console.log(`\n2️⃣  Multi-Threaded Benchmark:`);
    console.log('─'.repeat(60));

    const numWorkers = Math.min(os.cpus().length, iterations);
    const workers = [];

    for (let i = 0; i < numWorkers; i++) {
      const worker = new Worker(path.join(__dirname, 'benchmark-worker-script.js'));
      workers.push(worker);
    }

    const start = process.hrtime.bigint();
    let completed = 0;
    let results = [];

    const taskQueue = Array.from({ length: iterations }, (_, i) => i);

    function processNext() {
      if (taskQueue.length === 0 && completed === iterations) {
        const end = process.hrtime.bigint();
        const time = Number(end - start) / 1_000_000;

        console.log(`  Tasks: ${iterations}`);
        console.log(`  Workers: ${numWorkers}`);
        console.log(`  Compute size: ${computeSize}x${computeSize}`);
        console.log(`  Total time: ${time.toFixed(2)}ms`);
        console.log(`  Status: 🟢 Main thread RESPONSIVE during execution`);
        console.log(`  Results computed: ${results.length}`);

        workers.forEach(w => w.terminate());
        resolve(time);
        return;
      }

      if (taskQueue.length > 0) {
        const workerIndex = completed % numWorkers;
        const taskId = taskQueue.shift();

        workers[workerIndex].once('message', (result) => {
          results.push(result);
          completed++;
          processNext();
        });

        workers[workerIndex].postMessage({ computeSize, taskId });
      }
    }

    // Start processing
    for (let i = 0; i < Math.min(numWorkers, iterations); i++) {
      processNext();
    }
  });
}

async function main() {
  const iterations = 4;
  const computeSize = 400;

  console.log(`Test Configuration:`);
  console.log(`  Iterations: ${iterations}`);
  console.log(`  Compute complexity: ${computeSize}x${computeSize} matrix\n`);

  const singleTime = await benchmarkSingleThread(iterations, computeSize);
  const multiTime = await benchmarkMultiThreaded(iterations, computeSize);

  console.log('\n' + '═'.repeat(60));
  console.log('📊 Comparison Results:');
  console.log('═'.repeat(60));

  const improvement = ((singleTime - multiTime) / singleTime * 100).toFixed(1);
  const ratio = (singleTime / multiTime).toFixed(2);

  console.log(`  Single-threaded: ${singleTime.toFixed(2)}ms`);
  console.log(`  Multi-threaded:  ${multiTime.toFixed(2)}ms`);
  console.log(`  Speed improvement: ${improvement}% faster`);
  console.log(`  Performance ratio: ${ratio}x faster\n`);

  if (improvement > 0) {
    console.log(`✅ Multi-threaded approach is FASTER`);
    console.log(`   Use Worker Threads for CPU-intensive tasks!\n`);
  } else {
    console.log(`⚠️  Overhead makes single-threaded faster for this task`);
    console.log(`   Worker creation has overhead; use for longer computations!\n`);
  }

  console.log('Key Insights:');
  console.log('  ✓ Worker Threads shine with heavy CPU work');
  console.log('  ✓ Main thread stays responsive for user input');
  console.log('  ✓ Parallel execution on multi-core systems');
  console.log('  ✓ Small tasks may have overhead overhead');
}

main().catch(console.error);
