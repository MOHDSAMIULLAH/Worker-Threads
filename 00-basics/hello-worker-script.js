const { parentPort } = require('worker_threads');

console.log('🔵 Worker Thread: Started');

// Listen for messages from the main thread
parentPort.on('message', (message) => {
  console.log('🔵 Worker received:', message);

  // Process the message
  const response = {
    status: 'processed',
    originalMessage: message.greeting,
    workerResponse: 'Hello from Worker Thread! 👋',
    timestamp: new Date().toISOString()
  };

  // Send result back to main thread
  console.log('🔵 Worker: Sending response back...\n');
  parentPort.postMessage(response);
});

console.log('🔵 Worker Thread: Ready and waiting for messages...\n');
