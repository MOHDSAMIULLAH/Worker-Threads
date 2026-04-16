const { Worker } = require('worker_threads');
const path = require('path');

console.log('=== CPU-Intensive Task: Fibonacci ===\n');
console.log('Comparing single-threaded vs multi-threaded performance\n');

// Single-threaded fibonacci
function fibonacciSync(n) {
  if (n <= 1) return n;
  return fibonacciSync(n - 1) + fibonacciSync(n - 2);
}

// Multi-threaded fibonacci using Worker
function fibonacciWorker(n) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(path.join(__dirname, 'fibonacci-worker-script.js'));

    worker.on('message', (result) => {
      worker.terminate();
      resolve(result);
    });

    worker.on('error', reject);
    worker.on('exit', (code) => {
      if (code !== 0) reject(new Error(`Worker stopped with exit code ${code}`));
    });

    worker.postMessage(n);
  });
}

async function main() {
  const testNumbers = [35, 36, 37];

  for (const num of testNumbers) {
    console.log(`\n📊 Testing Fibonacci(${num}):`);
    console.log('─'.repeat(50));

    // Single-threaded
    console.log(`\n1️⃣  Single-threaded (blocking main thread):`);
    const start1 = process.hrtime.bigint();
    const result1 = fibonacciSync(num);
    const end1 = process.hrtime.bigint();
    const time1 = Number(end1 - start1) / 1_000_000; // Convert to ms
    console.log(`   Result: ${result1}`);
    console.log(`   Time: ${time1.toFixed(2)}ms`);
    console.log(`   Status: 🔴 Blocks entire application`);

    // Multi-threaded
    console.log(`\n2️⃣  Multi-threaded (separate worker thread):`);
    const start2 = process.hrtime.bigint();
    const result2 = await fibonacciWorker(num);
    const end2 = process.hrtime.bigint();
    const time2 = Number(end2 - start2) / 1_000_000;
    console.log(`   Result: ${result2}`);
    console.log(`   Time: ${time2.toFixed(2)}ms`);
    console.log(`   Status: 🟢 Non-blocking (main thread is free)`);

    // Comparison
    const overhead = ((time2 - time1) / time1 * 100).toFixed(1);
    console.log(`\n📈 Analysis:`);
    console.log(`   Difference: ${Math.abs(time2 - time1).toFixed(2)}ms (${overhead}% ${time2 > time1 ? 'slower' : 'faster'})`);
    console.log(`   Note: Small overhead for worker creation, but main thread stays responsive!`);
  }

  console.log('\n' + '═'.repeat(50));
  console.log('✅ Comparison Complete!');
  console.log('═'.repeat(50));
}

main().catch(console.error);
