const { parentPort } = require('worker_threads');

parentPort.on('message', (message) => {
  const { operation, a, b } = message;

  let result;
  switch (operation) {
    case 'add':
      result = a + b;
      break;
    case 'subtract':
      result = a - b;
      break;
    case 'multiply':
      result = a * b;
      break;
    case 'divide':
      result = a / b;
      break;
    default:
      result = null;
  }

  parentPort.postMessage({
    operation,
    a,
    b,
    result,
    processedAt: new Date().toISOString()
  });
});
