const { Worker } = require('worker_threads');
const path = require('path');

console.log('=== Hello Worker Example ===\n');

// Create a new worker thread
const worker = new Worker(path.join(__dirname, 'hello-worker-script.js'));

console.log('📍 Main Thread: Starting worker...');

// Listen for messages from the worker
worker.on('message', (message) => {
  console.log('📨 Main Thread received:', message);
});

// Handle worker errors
worker.on('error', (error) => {
  console.error('❌ Worker Error:', error);
});

// Handle worker exit
worker.on('exit', (code) => {
  if (code !== 0) {
    console.error(`⚠️  Worker stopped with exit code ${code}`);
  } else {
    console.log('✅ Worker completed successfully');
  }
});

// Send message to worker
console.log('📤 Main Thread: Sending message to worker...\n');
worker.postMessage({ greeting: 'Hello from Main Thread!' });
