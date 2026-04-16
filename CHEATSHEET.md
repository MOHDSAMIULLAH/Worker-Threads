# Worker Threads Quick Reference

## Quick Start

```javascript
const { Worker } = require('worker_threads');

// Create worker
const worker = new Worker('./worker.js');

// Send data
worker.postMessage({ data: 'hello' });

// Receive result
worker.on('message', (result) => console.log(result));

// Clean up
worker.terminate();
```

## Worker Script Template

```javascript
const { parentPort } = require('worker_threads');

parentPort.on('message', (message) => {
  const result = doWork(message);
  parentPort.postMessage(result);
});

function doWork(data) { /* ... */ }
```

## Core API Reference

### Main Thread

| API | Purpose |
|-----|---------|
| `new Worker(filename)` | Create new worker thread |
| `worker.postMessage(data, [transferList])` | Send message to worker |
| `worker.on('message', callback)` | Listen for worker messages |
| `worker.on('error', callback)` | Handle worker errors |
| `worker.on('exit', callback)` | Handle worker termination |
| `worker.terminate()` | Force terminate worker |
| `worker.ref()` | Keep process alive while running |
| `worker.unref()` | Allow process to exit while running |

### Worker Thread

| API | Purpose |
|-----|---------|
| `parentPort.postMessage(data, [transferList])` | Send to main thread |
| `parentPort.on('message', callback)` | Listen from main thread |
| `worker_threads.isMainThread` | Check if in main thread |
| `worker_threads.threadId` | Get current thread ID |
| `worker_threads.ResourceLimits` | Set memory limits |

## Communication Patterns

### Request-Response

```javascript
// Main
function askWorker(data) {
  return new Promise(resolve => {
    worker.once('message', resolve);
    worker.postMessage(data);
  });
}

const result = await askWorker(data);

// Worker
parentPort.on('message', msg => {
  const result = process(msg);
  parentPort.postMessage(result);
});
```

### Multiple Messages

```javascript
// Main
worker.on('message', (message) => {
  if (message.type === 'progress') {
    console.log(`Progress: ${message.percent}%`);
  } else if (message.type === 'complete') {
    console.log('Done!');
  }
});

// Worker
parentPort.postMessage({ type: 'progress', percent: 50 });
parentPort.postMessage({ type: 'complete', result: data });
```

### Data Transfer (Zero-Copy)

```javascript
// Transfer ArrayBuffer
const buffer = Buffer.allocUnsafe(1024 * 1024);
worker.postMessage({ buffer }, [buffer]);
// buffer is now unusable in main thread!

// Or with Uint8Array
const typed = new Uint8Array(buffer);
worker.postMessage({ typed }, [typed.buffer]);
```

## Error Handling Patterns

### Basic Error Handling

```javascript
worker.on('error', (error) => {
  console.error('Worker error:', error.message);
});

worker.on('exit', (code) => {
  if (code !== 0) console.error(`Exit code: ${code}`);
});
```

### With Timeout

```javascript
function executeWithTimeout(task, timeout = 5000) {
  return Promise.race([
    executeWorkerTask(task),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Timeout')), timeout)
    )
  ]);
}

try {
  await executeWithTimeout(task, 3000);
} catch (error) {
  console.error('Failed:', error.message);
}
```

### Graceful Shutdown

```javascript
async function cleanup(worker) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      worker.terminate();
      reject(new Error('Termination timeout'));
    }, 5000);

    worker.on('exit', () => {
      clearTimeout(timeout);
      resolve();
    });

    worker.postMessage({ command: 'shutdown' });
  });
}
```

## Performance Snippets

### Simple Parallel Execution

```javascript
async function parallel(tasks) {
  const results = await Promise.all(
    tasks.map(task =>
      new Promise(resolve => {
        const worker = new Worker('./worker.js');
        worker.once('message', resolve);
        worker.postMessage(task);
      })
    )
  );
  return results;
}
```

### Worker Pool Class

```javascript
class WorkerPool {
  constructor(size) {
    this.workers = Array(size)
      .fill(null)
      .map(() => ({ worker: new Worker('./task.js'), busy: false }));
    this.queue = [];
  }

  async run(task) {
    const slot = this.workers.find(w => !w.busy);
    if (!slot) {
      await new Promise(r => this.queue.push(r));
      return this.run(task);
    }

    slot.busy = true;
    return new Promise(resolve => {
      slot.worker.once('message', msg => {
        slot.busy = false;
        this.queue.shift()?.();
        resolve(msg);
      });
      slot.worker.postMessage(task);
    });
  }

  destroy() {
    this.workers.forEach(w => w.worker.terminate());
  }
}
```

### Batch Processing

```javascript
async function processBatch(items, workerCount = 4, batchSize = 100) {
  const pool = new WorkerPool(workerCount);
  const results = [];

  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchResults = await pool.run(batch);
    results.push(...batchResults);
  }

  pool.destroy();
  return results;
}
```

## Configuration

### Worker Options

```javascript
const worker = new Worker('./worker.js', {
  // Resource limits
  resourceLimits: {
    maxOldGenerationSizeMb: 512,
    maxYoungGenerationSizeMb: 128
  },
  
  // Environment variables
  env: { CUSTOM_VAR: 'value' },
  
  // Execution context
  eval: false,
  stdin: false,
  stdout: false,
  stderr: false
});
```

### Thread Limits

```javascript
const { ResourceLimits } = require('worker_threads');

const limits = {
  maxOldGenerationSizeMb: 512,    // Max heap size
  maxYoungGenerationSizeMb: 128    // Young gen size
};

const worker = new Worker('./worker.js', {
  resourceLimits: limits
});
```

## Debugging

### Get Thread Info

```javascript
const { threadId, isMainThread } = require('worker_threads');

if (isMainThread) {
  console.log('Running in main thread');
} else {
  console.log(`Running in worker thread: ${threadId}`);
}
```

### Monitor Heap

```javascript
const v8 = require('v8');

function getHeapUsage() {
  const stats = v8.getHeapStatistics();
  return {
    usedMb: stats.total_heap_size / 1024 / 1024,
    limitMb: stats.heap_size_limit / 1024 / 1024
  };
}

console.log(getHeapUsage());
```

### Log in Worker

```javascript
const fs = require('fs');

function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}\n`;
  fs.appendFileSync('worker.log', line);
}

log('Worker started');
```

## Common Gotchas

### ❌ Memory Overhead
Each worker has its own V8 instance and memory space.
```
// Bad: Worker per task
for (item of items) {
  new Worker('./worker.js');  // Creates 1000 workers!
}

// Good: Reuse pool
const pool = new WorkerPool(4);  // 4 workers handle all
```

### ❌ Shared State Issues
```javascript
// Bad: Workers don't share variables
let shared = 0;
worker.on('message', () => { shared++; });  // Race conditions!

// Good: Send explicit messages
worker.postMessage({ action: 'increment' });
```

### ❌ Large Messages
```javascript
// Bad: Deep copy of huge objects
worker.postMessage(largeObject);  // Serializes entire object

// Good: Transfer ArrayBuffer
worker.postMessage(buffer, [buffer]);  // Zero-copy
```

### ❌ Unclean Shutdown
```javascript
// Bad: Orphaned worker
worker.postMessage(task);

// Good: Clean exit
worker.on('message', () => worker.terminate());
```

## When to Use

| Scenario | Use Workers? | Alternative |
|----------|-------------|-------------|
| Heavy calculation (>100ms) | ✅ Yes | - |
| File I/O | ❌ No | `fs.promises` |
| HTTP request | ❌ No | `fetch/axios` |
| Database query | ❌ No | `async/await` |
| Image processing | ✅ Yes | - |
| Sorting large array | ✅ Yes | - |
| Regex matching | ❌ No | `async` generator |

## Useful Patterns

### Pattern: Worker as Service
```javascript
class Service {
  constructor() { this.worker = new Worker('./worker.js'); }
  execute(data) {
    return new Promise(resolve => {
      this.worker.once('message', resolve);
      this.worker.postMessage(data);
    });
  }
  destroy() { this.worker.terminate(); }
}
```

### Pattern: Timeout Wrapper
```javascript
function timeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, r) => setTimeout(() => r(new Error('Timeout')), ms))
  ]);
}
```

### Pattern: Retry Logic
```javascript
async function executeWithRetry(task, maxRetries = 3) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await executeWorkerTask(task);
    } catch (e) {
      if (i === maxRetries - 1) throw e;
    }
  }
}
```

---

## Resources

- MDN: https://developer.mozilla.org/en-US/docs/Web/API/Worker
- Node.js Docs: https://nodejs.org/api/worker_threads.html
- Performance Guide: See `GUIDE.md` and `VISUALIZATION.md`
