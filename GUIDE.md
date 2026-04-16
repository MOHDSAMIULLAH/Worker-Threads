# Worker Threads Complete Guide

## Table of Contents
1. [Overview](#overview)
2. [When to Use Worker Threads](#when-to-use)
3. [Creating Workers](#creating-workers)
4. [Communication](#communication)
5. [Best Practices](#best-practices)
6. [Common Patterns](#common-patterns)

---

## Overview

Worker Threads allow you to execute JavaScript code in separate threads within the same Node.js process. This enables:
- **Parallel execution** of multiple tasks
- **Non-blocking operations** for CPU-intensive work
- **Better resource utilization** on multi-core systems

### Single Thread vs Multi-Thread Comparison

```javascript
// ❌ BAD: Single-threaded (blocks event loop)
const result = expensiveCalculation(largeNumber);  // 5 seconds - app frozen!

// ✅ GOOD: Multi-threaded (non-blocking)
const result = await workerComputation(largeNumber);  // 5 seconds but app responsive!
```

---

## When to Use Worker Threads

### ✅ Good Use Cases
- **Long computations**: Fibonacci, prime finding, sorting large datasets
- **Data processing**: Image processing, PDF generation, data transformation
- **Crypto operations**: Hashing, encryption, key generation
- **Scientific computing**: Complex calculations
- **Parallel I/O operations**: Multiple file operations simultaneously

### ❌ Avoid For
- **Simple tasks**: Worker creation overhead isn't worth it
- **I/O operations**: Use async/await instead
- **Tasks taking < 50ms**: Overhead exceeds benefit
- **Memory-critical apps**: Each worker has separate memory space

---

## Creating Workers

### Basic Setup

```javascript
const { Worker } = require('worker_threads');
const path = require('path');

// Create worker
const worker = new Worker(path.join(__dirname, 'worker-script.js'));

// Send message
worker.postMessage({ data: 'hello' });

// Receive message
worker.on('message', (result) => {
  console.log('Result:', result);
  worker.terminate();  // Clean up
});

// Error handling
worker.on('error', (error) => console.error('Error:', error));
worker.on('exit', (code) => {
  if (code !== 0) console.error('Worker exited with code', code);
});
```

### Worker Script

```javascript
// worker-script.js
const { parentPort } = require('worker_threads');

parentPort.on('message', (message) => {
  const result = expensiveOperation(message.data);
  parentPort.postMessage(result);
});
```

---

## Communication

### Message Passing

Worker Threads use **message-based communication**:

```javascript
// Main thread → Worker
worker.postMessage({ id: 1, value: 100 });

// Worker → Main thread
parentPort.postMessage({ result: 50 });
```

### Transferable Objects (Zero-Copy)

For large objects, use transferable objects to avoid copying:

```javascript
// ❌ Copied (slow for large buffers)
worker.postMessage({ buffer: largeBuffer });

// ✅ Transferred (fast, zero-copy)
worker.postMessage({ buffer: largeBuffer }, [largeBuffer]);
// After transfer, largeBuffer is unusable in main thread!
```

### SharedArrayBuffer (Advanced)

For shared memory between threads:

```javascript
const shared = new SharedArrayBuffer(1024);
const view = new Int32Array(shared);

// Share with worker
worker.postMessage({ shared });

// Both threads can read/write to same memory
// ⚠️ Requires careful synchronization!
```

---

## Best Practices

### 1. Worker Pool Pattern
Instead of creating workers for each task, maintain a pool:

```javascript
class WorkerPool {
  constructor(numWorkers) {
    this.workers = [];
    this.queue = [];
    
    for (let i = 0; i < numWorkers; i++) {
      this.workers.push({
        worker: new Worker('worker.js'),
        busy: false
      });
    }
  }

  async execute(task) {
    const free = this.workers.find(w => !w.busy);
    if (free) return this.executeOn(free, task);
    
    return new Promise(resolve => {
      this.queue.push({ task, resolve });
    });
  }

  executeOn(slot, task) {
    slot.busy = true;
    return new Promise(resolve => {
      slot.worker.once('message', result => {
        slot.busy = false;
        resolve(result);
        
        if (this.queue.length) {
          const { task, resolve } = this.queue.shift();
          resolve(this.executeOn(slot, task));
        }
      });
      slot.worker.postMessage(task);
    });
  }
}
```

### 2. Error Handling
```javascript
worker.on('error', (error) => {
  console.error('Worker error:', error);
  // Implement retry logic or fallback
});

worker.on('exit', (code) => {
  if (code !== 0) {
    console.error('Worker crashed with code', code);
    // Create new worker if needed
  }
});
```

### 3. Resource Management
```javascript
// Always clean up workers
const timeout = setTimeout(() => {
  worker.terminate();  // Force kill after timeout
}, 30000);

worker.on('message', (result) => {
  clearTimeout(timeout);
  worker.terminate();  // Clean exit
});
```

### 4. Data Validation
```javascript
// Validate data in worker before processing
parentPort.on('message', (message) => {
  if (!message.data || typeof message.data !== 'number') {
    throw new Error('Invalid data');
  }
  const result = process(message.data);
  parentPort.postMessage(result);
});
```

---

## Common Patterns

### Pattern 1: Simple Worker Execution

```javascript
function executeWorkerTask(task) {
  return new Promise((resolve, reject) => {
    const worker = new Worker('task-worker.js');
    
    const timeout = setTimeout(() => {
      worker.terminate();
      reject(new Error('Worker timeout'));
    }, 5000);

    worker.on('message', (result) => {
      clearTimeout(timeout);
      worker.terminate();
      resolve(result);
    });

    worker.on('error', reject);
    worker.postMessage(task);
  });
}

// Usage
const result = await executeWorkerTask({ data: value });
```

### Pattern 2: Batch Processing

```javascript
async function processBatch(items, batchSize = 10) {
  const batches = [];
  
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    batches.push(executeWorkerTask(batch));
  }

  return Promise.all(batches);
}
```

### Pattern 3: Progress Tracking

```javascript
function processWithProgress(data, onProgress) {
  return new Promise((resolve) => {
    const worker = new Worker('progress-worker.js');

    worker.on('message', (message) => {
      if (message.type === 'progress') {
        onProgress(message.percent);
      } else if (message.type === 'complete') {
        worker.terminate();
        resolve(message.result);
      }
    });

    worker.postMessage(data);
  });
}

// Usage
await processWithProgress(data, (percent) => {
  console.log(`Progress: ${percent}%`);
});
```

### Pattern 4: Worker as Service

```javascript
class ComputeService {
  constructor() {
    this.worker = new Worker('compute-worker.js');
  }

  compute(data) {
    return new Promise((resolve) => {
      this.worker.once('message', resolve);
      this.worker.postMessage(data);
    });
  }

  destroy() {
    this.worker.terminate();
  }
}

// Usage
const service = new ComputeService();
const result = await service.compute(data);
service.destroy();
```

---

## Performance Considerations

### Overhead Sources
1. **Worker creation**: ~1-5ms
2. **Message serialization**: Depends on data size
3. **Context switching**: OS dependent

### Optimization Tips
```javascript
// ❌ Bad: Creating new worker for each task (high overhead)
for (const item of items) {
  const worker = new Worker('worker.js');
  await runTask(worker, item);
}

// ✅ Good: Reuse worker pool (low overhead)
const pool = new WorkerPool(4);
const results = await Promise.all(
  items.map(item => pool.execute(item))
);
```

---

## Debugging

### Logging in Workers
```javascript
// worker-script.js
const fs = require('fs');

function log(message) {
  fs.appendFileSync('worker.log', `${new Date().toISOString()}: ${message}\n`);
}

parentPort.on('message', (msg) => {
  log(`Received: ${JSON.stringify(msg)}`);
  const result = process(msg);
  log(`Sending: ${JSON.stringify(result)}`);
  parentPort.postMessage(result);
});
```

### Monitoring
```javascript
// Check worker memory usage
const v8 = require('v8');
const heapStats = v8.getHeapStatistics();
console.log('Heap used:', heapStats.total_heap_size);
```

---

## Summary

Worker Threads are powerful for:
- ✅ Heavy CPU-bound tasks
- ✅ Keeping UI/event loop responsive
- ✅ Parallel processing on multi-core systems

Avoid for:
- ❌ Simple or fast operations
- ❌ I/O operations (use async instead)
- ❌ Memory-constrained environments

Master these patterns and your Node.js app will handle heavy workloads efficiently!
