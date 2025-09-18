document.addEventListener('DOMContentLoaded', () => {
    const qrCodeCanvas = document.getElementById('qr-code');
    const gameLobby = document.getElementById('game-lobby');
    const gameScreen = document.getElementById('game-screen');
    const questionEl = document.getElementById('question');
    const optionsEl = document.getElementById('options');
    const playersEl = document.getElementById('players');
    const startButton = document.getElementById('start-button');

    let ws;

    startButton.addEventListener('click', () => {
        if (ws) {
            ws.send(JSON.stringify({ type: 'start' }));
            startButton.style.display = 'none';
        }
    });

    fetch('/game', { method: 'POST' })
        .then(res => res.json())
        .then(data => {
            const { gameId } = data;
            const joinUrl = `${location.origin}/controller.html?gameId=${gameId}`;

            QRCode.toCanvas(qrCodeCanvas, joinUrl, (error) => {
                if (error) console.error(error);
                console.log('QR code generated!');
            });

            ws = new WebSocket(`ws://${location.host}?gameId=${gameId}`);

            ws.onopen = () => {
                console.log('Connected to WebSocket server');
            };

            ws.onmessage = (event) => {
                const message = JSON.parse(event.data);
                handleServerMessage(message);
            };
        });

    function handleServerMessage(message) {
        if (message.type === 'players') {
            updatePlayerList(message.players);
        } else if (message.type === 'question') {
            displayQuestion(message);
        } else if (message.type === 'gameOver') {
            displayGameOver();
        }
    }

    function updatePlayerList(players) {
        playersEl.innerHTML = '';
        for (const id in players) {
            const player = players[id];
            const li = document.createElement('li');
            li.textContent = `${player.name}: ${player.score}`;
            playersEl.appendChild(li);
        }
    }

    function displayQuestion(question) {
        gameLobby.style.display = 'none';
        gameScreen.style.display = 'block';

        questionEl.textContent = question.question;
        optionsEl.innerHTML = '';
        question.options.forEach(option => {
            const button = document.createElement('button');
            button.textContent = option;
            button.disabled = true; // Main screen only displays
            optionsEl.appendChild(button);
        });
    }

    function displayGameOver() {
        questionEl.textContent = 'Game Over!';
        optionsEl.innerHTML = '';
    }
});
