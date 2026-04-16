const { parentPort } = require('worker_threads');

parentPort.on('message', (message) => {
  const { buffer } = message;

  console.log(`   🔵 Worker: Received ${(buffer.length / 1024 / 1024).toFixed(2)}MB buffer`);
  console.log(`   🔵 Worker: Processing data...\n`);

  // Process the buffer
  let sum = 0;
  for (let i = 0; i < buffer.length; i++) {
    sum += buffer[i];
  }

  const average = sum / buffer.length;

  parentPort.postMessage({
    sum,
    average,
    bytesProcessed: buffer.length
  });
});
