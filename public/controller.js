document.addEventListener('DOMContentLoaded', () => {
    const joinScreen = document.getElementById('join-screen');
    const gameScreen = document.getElementById('game-screen');
    const nameInput = document.getElementById('name-input');
    const joinButton = document.getElementById('join-button');
    const questionDisplay = document.getElementById('question-display');
    const answerOptions = document.getElementById('answer-options');

    const urlParams = new URLSearchParams(window.location.search);
    const gameId = urlParams.get('gameId');

    let ws;

    joinButton.addEventListener('click', () => {
        const name = nameInput.value;
        if (name && gameId) {
            ws = new WebSocket(`ws://${location.host}?gameId=${gameId}`);

            ws.onopen = () => {
                console.log('Connected to WebSocket server');
                ws.send(JSON.stringify({ type: 'join', name }));
                joinScreen.style.display = 'none';
                gameScreen.style.display = 'block';
            };

            ws.onmessage = (event) => {
                const message = JSON.parse(event.data);
                if (message.type === 'question') {
                    displayQuestion(message);
                }
            };
        }
    });

    function displayQuestion(question) {
        questionDisplay.textContent = question.question;
        answerOptions.innerHTML = '';
        question.options.forEach(option => {
            const button = document.createElement('button');
            button.textContent = option;
            button.addEventListener('click', () => {
                ws.send(JSON.stringify({ type: 'answer', answer: option }));
                answerOptions.innerHTML = '<p>Waiting for next question...</p>';
            });
            answerOptions.appendChild(button);
        });
    }
});
