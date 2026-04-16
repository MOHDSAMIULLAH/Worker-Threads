#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const examples = [
  {
    name: 'Basic Message Passing',
    description: 'Learn how to send and receive messages between threads',
    command: '00-basics/hello-worker.js'
  },
  {
    name: 'Calculator with Workers',
    description: 'Parallel arithmetic operations using worker threads',
    command: '01-simple-example/calculator-worker.js'
  },
  {
    name: 'CPU-Intensive Task (Fibonacci)',
    description: 'Compare single-threaded vs multi-threaded performance',
    command: '02-cpu-intensive/fibonacci.js'
  },
  {
    name: 'Data Transfer (Transferable Objects)',
    description: 'Efficient data transfer using zero-copy technique',
    command: '03-data-transfer/transferable-objects.js'
  },
  {
    name: 'Worker Pool Management',
    description: 'Manage multiple workers with a task queue',
    command: '04-pool-management/worker-pool.js'
  },
  {
    name: 'Performance Benchmark',
    description: 'Comprehensive single vs multi-threaded benchmark',
    command: '05-performance-comparison/benchmark.js'
  }
];

function showMenu() {
  console.clear();
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║          NODE.JS WORKER THREADS LEARNING PROJECT          ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');

  console.log('Select an example to run:\n');

  examples.forEach((ex, index) => {
    console.log(`${index + 1}. ${ex.name}`);
    console.log(`   → ${ex.description}\n`);
  });

  console.log(`${examples.length + 1}. Run ALL examples`);
  console.log(`${examples.length + 2}. View Complete Guide`);
  console.log(`${examples.length + 3}. Exit\n`);

  rl.question('Enter your choice (1-' + (examples.length + 3) + '): ', (answer) => {
    const choice = parseInt(answer);

    if (choice >= 1 && choice <= examples.length) {
      runExample(examples[choice - 1]);
    } else if (choice === examples.length + 1) {
      runAllExamples();
    } else if (choice === examples.length + 2) {
      viewGuide();
    } else if (choice === examples.length + 3) {
      console.log('\n👋 Thanks for learning! Happy coding!\n');
      process.exit(0);
    } else {
      console.log('❌ Invalid choice. Please try again.');
      setTimeout(showMenu, 1000);
    }
  });
}

function runExample(example) {
  console.clear();
  console.log(`\n▶️  Running: ${example.name}`);
  console.log('─'.repeat(60) + '\n');

  const script = path.join(__dirname, example.command);
  const child = spawn('node', [script], { stdio: 'inherit' });

  child.on('exit', (code) => {
    console.log('\n' + '─'.repeat(60));
    if (code === 0) {
      console.log('✅ Example completed successfully!\n');
    } else {
      console.log(`❌ Example exited with code ${code}\n`);
    }

    setTimeout(() => {
      rl.question('Press Enter to return to menu...', () => {
        showMenu();
      });
    }, 500);
  });
}

function runAllExamples() {
  console.clear();
  console.log('▶️  Running ALL examples...\n');

  let current = 0;

  function runNext() {
    if (current >= examples.length) {
      console.log('\n✅ All examples completed!\n');
      setTimeout(() => {
        rl.question('Press Enter to return to menu...', () => {
          showMenu();
        });
      }, 500);
      return;
    }

    const example = examples[current];
    console.log(`\n${'═'.repeat(60)}`);
    console.log(`[${current + 1}/${examples.length}] ${example.name}`);
    console.log('═'.repeat(60) + '\n');

    const script = path.join(__dirname, example.command);
    const child = spawn('node', [script], { stdio: 'inherit' });

    child.on('exit', () => {
      current++;
      setTimeout(runNext, 1000);
    });
  }

  runNext();
}

function viewGuide() {
  const fs = require('fs');
  const guide = fs.readFileSync(path.join(__dirname, 'GUIDE.md'), 'utf8');

  console.clear();
  console.log(guide);
  console.log('\n');

  rl.question('Press Enter to return to menu...', () => {
    showMenu();
  });
}

// Start the menu
showMenu();

// Handle exit gracefully
process.on('SIGINT', () => {
  console.log('\n\n👋 Goodbye!\n');
  process.exit(0);
});
