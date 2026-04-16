const { Worker } = require('worker_threads');
const path = require('path');

console.log('=== Data Transfer Between Threads ===\n');

function processLargeBuffer() {
  return new Promise((resolve) => {
    const worker = new Worker(path.join(__dirname, 'transfer-worker-script.js'));

    // Create a large buffer (10MB)
    const largeBuffer = Buffer.alloc(10 * 1024 * 1024);

    // Fill with some data
    for (let i = 0; i < largeBuffer.length; i++) {
      largeBuffer[i] = Math.random() * 256;
    }

    console.log(`📤 Main Thread: Transferring ${(largeBuffer.length / 1024 / 1024).toFixed(2)}MB buffer to worker`);
    console.log('   Using: Transferable Object (moves ownership, zero-copy)\n');

    const start = process.hrtime.bigint();

    worker.on('message', (result) => {
      const end = process.hrtime.bigint();
      const time = Number(end - start) / 1_000_000;

      console.log(`📨 Main Thread received result:`);
      console.log(`   Sum: ${result.sum}`);
      console.log(`   Average: ${result.average.toFixed(2)}`);
      console.log(`   Processing time: ${time.toFixed(2)}ms`);
      console.log(`   ✅ Main thread remained responsive during transfer!`);

      worker.terminate();
      resolve();
    });

    // Transfer the buffer (not copy)
    // After this, the buffer is no longer accessible in the main thread
    worker.postMessage(
      { buffer: largeBuffer },
      [largeBuffer]  // Transferable objects list
    );
  });
}

async function main() {
  console.log('Demonstrating efficient data transfer patterns:\n');

  console.log('1️⃣  Regular Object Copy:');
  console.log('   ─ Creates a deep copy of data');
  console.log('   ─ Memory overhead (data duplicated)');
  console.log('   ─ Slower for large objects\n');

  console.log('2️⃣  Transferable Objects:');
  console.log('   ─ Moves ownership to worker (zero-copy)');
  console.log('   ─ No memory duplication');
  console.log('   ─ Faster for large buffers');
  console.log('   ─ Original reference becomes unusable\n');

  console.log('─'.repeat(60));
  console.log('Example: Processing 10MB Buffer');
  console.log('─'.repeat(60) + '\n');

  await processLargeBuffer();
}

main().catch(console.error);
