const { parentPort } = require('worker_threads');

function heavyCompute(n) {
  let sum = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      sum += Math.sqrt(i * j);
    }
  }
  return sum;
}

parentPort.on('message', (message) => {
  const { computeSize, taskId } = message;
  const result = heavyCompute(computeSize);
  parentPort.postMessage({ taskId, result });
});
