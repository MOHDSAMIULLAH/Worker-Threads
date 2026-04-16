const { parentPort } = require('worker_threads');

parentPort.on('message', (task) => {
  const start = Date.now();

  // Simulate work
  setTimeout(() => {
    const duration = Date.now() - start;
    parentPort.postMessage({
      message: `Processed: ${task.name}`,
      duration
    });
  }, task.delay);
});
