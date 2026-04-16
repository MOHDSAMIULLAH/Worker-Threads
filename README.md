# Node.js Worker Threads Learning Project

## What are Worker Threads?

Worker Threads allow you to run JavaScript code in parallel threads within the same Node.js process. This is useful for:
- **CPU-intensive tasks**: Heavy calculations that would block the event loop
- **Parallel processing**: Running multiple operations simultaneously
- **Background tasks**: Offloading work from the main thread

## Key Concepts

### Single-threaded vs Multi-threaded

```
Single Thread (Default):
┌─────────────────────────────────────┐
│ Main Thread (Event Loop)            │
│ ├─ Task 1 (blocks)                  │
│ ├─ Task 2 (waits for Task 1)        │
│ └─ Task 3 (waits for Task 1 & 2)    │
└─────────────────────────────────────┘
Result: Sequential, slow for CPU work

Multi-threaded (Worker Threads):
┌─────────────────────┐
│ Main Thread         │
│ (non-blocking)      │
└─────────────────────┘
    ↓ delegates
┌──────────┬──────────┬──────────┐
│ Worker 1 │ Worker 2 │ Worker 3 │
│ Task 1   │ Task 2   │ Task 3   │
└──────────┴──────────┴──────────┘
Result: Parallel, fast for CPU work
```

## Communication Pattern

```
Main Thread                          Worker Thread
    │                                    │
    ├─── port.postMessage(data) ───────>│
    │                                    │
    │ (performs calculation)             │
    │<─── port.postMessage(result) ─────┤
    │                                    │
```

## Project Structure

- `00-basics/` - Fundamental concepts
- `01-simple-example/` - Basic worker creation
- `02-cpu-intensive/` - Heavy computation examples
- `03-data-transfer/` - Transferable objects
- `04-pool-management/` - Managing multiple workers
- `05-performance-comparison/` - Single vs multi-threaded benchmarks

## Running Examples

```bash
node 00-basics/hello-worker.js
node 01-simple-example/calculator-worker.js
node 02-cpu-intensive/fibonacci.js
node 03-data-transfer/transferable-objects.js
node 04-pool-management/worker-pool.js
node 05-performance-comparison/benchmark.js
```

## Key Learning Outcomes

✓ Understand when to use Worker Threads
✓ Create and communicate with workers
✓ Transfer data efficiently between threads
✓ Manage worker lifecycle
✓ Implement worker pools
✓ Benchmark performance improvements
