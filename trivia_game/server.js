const games = {};

function generateGameId() {
    return Math.random().toString(36).substring(2, 7);
}

const sampleQuestions = [
    {
        question: "What is the capital of France?",
        options: ["Paris", "London", "Berlin", "Madrid"],
        answer: "Paris",
    },
    {
        question: "What is 2 + 2?",
        options: ["3", "4", "5", "6"],
        answer: "4",
    },
];

function createGame() {
    const gameId = generateGameId();
    games[gameId] = {
        players: {},
        questions: sampleQuestions,
        currentQuestion: 0,
    };
    return gameId;
}

function sendQuestion(gameId, server) {
    const game = games[gameId];
    if (game && game.questions[game.currentQuestion]) {
        const question = game.questions[game.currentQuestion];
        const message = {
            type: 'question',
            question: question.question,
            options: question.options,
        };
        server.publish(gameId, JSON.stringify(message));
    }
}

const server = Bun.serve({
    port: 3000,
    async fetch(req, server) {
        const url = new URL(req.url);
        const filePath = './public' + (url.pathname === '/' ? '/index.html' : url.pathname);
        const file = Bun.file(filePath);

        if (await file.exists()) {
            return new Response(file);
        }

        if (url.pathname === '/game' && req.method === 'POST') {
            const gameId = createGame();
            return new Response(JSON.stringify({ gameId }), {
                headers: { 'Content-Type': 'application/json' },
            });
        }

        const gameId = url.searchParams.get('gameId');
        if (gameId && games[gameId]) {
            const success = server.upgrade(req, {
                data: { gameId },
            });
            return success ? undefined : new Response("WebSocket upgrade error", { status: 400 });
        }

        return new Response("Not Found", { status: 404 });
    },
    websocket: {
        open(ws) {
            const { gameId } = ws.data;
            ws.subscribe(gameId);
            console.log(`Player connected to game ${gameId}`);
        },
        message(ws, message) {
            const { gameId } = ws.data;
            const game = games[gameId];
            const data = JSON.parse(message);

            if (data.type === 'join') {
                const playerId = generateGameId();
                game.players[playerId] = {
                    name: data.name,
                    score: 0,
                };
                ws.data.playerId = playerId;

                const response = { type: 'players', players: game.players };
                server.publish(gameId, JSON.stringify(response));

            } else if (data.type === 'start') {
                sendQuestion(gameId, server);

            } else if (data.type === 'answer') {
                const { playerId } = ws.data;
                const question = game.questions[game.currentQuestion];
                if (data.answer === question.answer) {
                    game.players[playerId].score += 10;
                    const response = { type: 'players', players: game.players };
                    server.publish(gameId, JSON.stringify(response));
                }

                if (game.currentQuestion < game.questions.length - 1) {
                    game.currentQuestion++;
                    setTimeout(() => sendQuestion(gameId, server), 3000);
                } else {
                    server.publish(gameId, JSON.stringify({ type: 'gameOver' }));
                }
            }
        },
        close(ws) {
            const { gameId, playerId } = ws.data;
            if (gameId && playerId && games[gameId]) {
                const game = games[gameId];
                delete game.players[playerId];

                const response = { type: 'players', players: game.players };
                server.publish(gameId, JSON.stringify(response));
                console.log(`Player disconnected from game ${gameId}`);
            }
        },
    },
});

console.log(`Listening on http://localhost:${server.port}`);
