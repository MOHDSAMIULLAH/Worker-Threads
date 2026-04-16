const { Worker } = require('worker_threads');
const path = require('path');
const os = require('os');

console.log('=== Worker Pool Management ===\n');

class WorkerPool {
  constructor(workerScript, poolSize = os.cpus().length) {
    this.workerScript = workerScript;
    this.poolSize = poolSize;
    this.workers = [];
    this.taskQueue = [];
    this.activeWorkers = new Set();

    this.init();
  }

  init() {
    for (let i = 0; i < this.poolSize; i++) {
      this.workers.push({
        id: i,
        worker: null,
        busy: false
      });
    }
    console.log(`✅ Worker Pool initialized with ${this.poolSize} workers\n`);
  }

  async runTask(task) {
    return new Promise((resolve, reject) => {
      const handler = { task, resolve, reject };

      // Try to find an available worker
      const availableWorkerSlot = this.workers.find(w => !w.busy);

      if (availableWorkerSlot) {
        this.executeTask(availableWorkerSlot, handler);
      } else {
        // Queue the task if all workers are busy
        this.taskQueue.push(handler);
        console.log(`📋 Task queued (${this.taskQueue.length} in queue)`);
      }
    });
  }

  executeTask(workerSlot, handler) {
    const { task, resolve, reject } = handler;
    const { id } = workerSlot;

    workerSlot.busy = true;
    this.activeWorkers.add(id);

    const worker = new Worker(this.workerScript);

    worker.on('message', (result) => {
      console.log(`✅ Worker ${id}: Completed task "${task.name}"`);
      workerSlot.busy = false;
      this.activeWorkers.delete(id);
      worker.terminate();

      resolve(result);

      // Process next task in queue
      if (this.taskQueue.length > 0) {
        const nextHandler = this.taskQueue.shift();
        this.executeTask(workerSlot, nextHandler);
      }
    });

    worker.on('error', (error) => {
      console.error(`❌ Worker ${id}: Error:`, error);
      workerSlot.busy = false;
      this.activeWorkers.delete(id);
      worker.terminate();
      reject(error);
    });

    console.log(`🔵 Worker ${id}: Starting task "${task.name}"`);
    worker.postMessage(task);
  }

  getStatus() {
    const activeCount = this.activeWorkers.size;
    const queuedCount = this.taskQueue.length;
    console.log(`\n📊 Pool Status:`);
    console.log(`   Active workers: ${activeCount}/${this.poolSize}`);
    console.log(`   Queued tasks: ${queuedCount}`);
  }
}

async function main() {
  const pool = new WorkerPool(
    path.join(__dirname, 'pool-worker-script.js'),
    2  // Small pool for demo
  );

  console.log('Creating 5 tasks (pool size = 2):\n');

  const tasks = [
    { name: 'Task 1', delay: 1000 },
    { name: 'Task 2', delay: 800 },
    { name: 'Task 3', delay: 600 },
    { name: 'Task 4', delay: 1200 },
    { name: 'Task 5', delay: 700 },
  ];

  try {
    const results = await Promise.all(
      tasks.map(task => pool.runTask(task))
    );

    console.log('\n' + '═'.repeat(60));
    console.log('📈 Results:');
    console.log('═'.repeat(60));
    results.forEach((result, index) => {
      console.log(`Task ${index + 1}: ${result.message} (took ${result.duration}ms)`);
    });

    pool.getStatus();
  } catch (error) {
    console.error('Error:', error);
  }
}

main().catch(console.error);
