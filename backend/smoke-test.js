const path = require('path');
const { fork } = require('child_process');
const { io } = require('socket.io-client');

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  const serverProcess = fork(path.join(__dirname, 'server.js'), [], {
    stdio: 'ignore',
  });

  let clientA;
  let clientB;

  try {
    await delay(800);

    clientA = io('http://localhost:4000', {
      transports: ['websocket'],
      timeout: 3000,
    });

    const createResponse = await new Promise((resolve) => {
      clientA.emit('createRoom', { username: 'Alice' }, resolve);
    });

    if (!createResponse || !createResponse.ok) {
      throw new Error(`createRoom failed: ${createResponse && createResponse.error}`);
    }

    const roomId = createResponse.roomId;
    clientB = io('http://localhost:4000', {
      transports: ['websocket'],
      timeout: 3000,
    });

    const joinResponse = await new Promise((resolve) => {
      clientB.emit('joinRoom', { roomId, username: 'Bob' }, resolve);
    });

    if (!joinResponse || !joinResponse.ok) {
      throw new Error(`joinRoom failed: ${joinResponse && joinResponse.error}`);
    }

    let documentUpdated = false;
    let logUpdated = false;

    clientB.on('documentUpdate', (payload) => {
      if (payload.document && payload.document.content.includes('Smoke test update')) {
        documentUpdated = true;
      }
    });

    clientB.on('logUpdate', (payload) => {
      if ((payload.logs || []).some((entry) => entry.index >= 2)) {
        logUpdated = true;
      }
    });

    const editResponse = await new Promise((resolve) => {
      clientA.emit('edit', {
        roomId,
        username: 'Alice',
        document: {
          title: 'Raft-OT Project Report',
          content: 'Smoke test update from Alice',
        },
      }, resolve);
    });

    if (!editResponse || !editResponse.ok) {
      throw new Error(`edit failed: ${editResponse && editResponse.error}`);
    }

    await delay(1800);

    if (!documentUpdated || !logUpdated) {
      throw new Error('Did not observe replicated document/log updates.');
    }

    console.log('smoke-test:ok');
  } finally {
    if (clientA) {
      clientA.disconnect();
    }

    if (clientB) {
      clientB.disconnect();
    }

    if (serverProcess) {
      serverProcess.kill();
    }
  }
}

run().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
