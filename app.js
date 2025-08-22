document.addEventListener('DOMContentLoaded', () => {
    const state = {
        currentQuestions: [],
        currentQuestionIndex: 0,
        currentFlashcards: [],
        currentFlashcardIndex: 0,
        score: 0,
        stats: loadStats()
    };
    const charts = { results: null, performance: null };

    // --- INICIALIZAÇÃO ---
    function init() {
        setupNavigation();
        renderScreen('initial-screen');
    }

    // --- NAVEGAÇÃO E RENDERIZAÇÃO DE TELAS ---
    function setupNavigation() {
        document.querySelectorAll('.nav-button').forEach(button => {
            button.addEventListener('click', () => {
                const screenId = button.dataset.screen;
                document.querySelector('.nav-button.active')?.classList.remove('active');
                button.classList.add('active');
                renderScreen(screenId);
            });
        });
    }

    function renderScreen(screenId) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        const screenContainer = document.getElementById(screenId);
        if (screenContainer) {
            screenContainer.classList.add('active');
            // Chama a função de renderização de conteúdo específica para cada tela
            switch (screenId) {
                case 'initial-screen': renderInitialScreen(); break;
                case 'dashboard-screen': renderDashboardScreen(); break;
                case 'summary-screen': renderSummaryScreen(); break;
                case 'flashcard-screen-start': renderFlashcardStartScreen(); break;
            }
        }
    }

    function renderInitialScreen() {
        const screen = document.getElementById('initial-screen');
        screen.innerHTML = `
            <div class="card">
                <h1>Crie seu Simulado Personalizado</h1>
                <p>Selecione as matérias, o número de questões e comece a praticar!</p>
                <div class="form-group">
                    <h3>1. Selecione as Matérias</h3>
                    <div id="subject-checkboxes-container" class="checkbox-grid"></div>
                </div>
                <div class="form-group">
                    <h3>2. Número de Questões</h3>
                    <select id="practice-questions">
                        <option value="10">10</option>
                        <option value="20" selected>20</option>
                        <option value="30">30</option>
                    </select>
                </div>
                <button id="start-practice-btn" class="btn-primary">Iniciar Simulado</button>
                <button id="start-review-btn" class="btn-secondary">Revisar Questões Erradas (${state.stats.wrongQuestionIds.length})</button>
            </div>
        `;

        const container = document.getElementById('subject-checkboxes-container');
        Object.keys(appData.subjects).forEach(key => {
            const label = document.createElement('label');
            label.className = 'custom-checkbox';
            label.innerHTML = `${appData.subjects[key]}<input type="checkbox" name="subject-checkbox" value="${key}"><span class="checkmark"></span>`;
            container.appendChild(label);
        });

        document.getElementById('start-practice-btn').addEventListener('click', handleStartPractice);
        document.getElementById('start-review-btn').addEventListener('click', handleStartReview);
    }

    // --- LÓGICA DO SIMULADO ---
    function handleStartPractice() {
        const selectedSubjects = Array.from(document.querySelectorAll('input[name="subject-checkbox"]:checked')).map(cb => cb.value);
        if (selectedSubjects.length === 0) { alert('Por favor, selecione pelo menos uma matéria.'); return; }
        const numQuestions = parseInt(document.getElementById('practice-questions').value);
        const questions = appData.questions.filter(q => selectedSubjects.includes(q.subject)).sort(() => 0.5 - Math.random()).slice(0, numQuestions);
        if (questions.length === 0) { alert('Não há questões disponíveis para a(s) matéria(s) selecionada(s).'); return; }
        startQuiz(questions);
    }

    function handleStartReview() {
        const questionsToReview = appData.questions.filter(q => state.stats.wrongQuestionIds.includes(q.id)).sort(() => 0.5 - Math.random());
        if (questionsToReview.length === 0) { alert('Você não tem questões erradas para revisar. Parabéns!'); return; }
        startQuiz(questionsToReview);
    }
    
    function startQuiz(questions) {
        state.currentQuestions = questions;
        state.currentQuestionIndex = 0;
        state.score = 0;
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById('question-screen').classList.add('active');
        displayQuestion();
    }
    
    function displayQuestion() {
        const screen = document.getElementById('question-screen');
        const question = state.currentQuestions[state.currentQuestionIndex];
        screen.innerHTML = `
            <div id="quiz-header">
                <span id="question-counter">Questão ${state.currentQuestionIndex + 1} de ${state.currentQuestions.length}</span>
            </div>
            <div class="card">
                <p class="badge">${appData.subjects[question.subject]}</p>
                <p id="question-text">${question.text}</p>
                <div id="options-container"></div>
            </div>
            <div id="feedback-container" class="card hidden">
                <h3 id="feedback-title"></h3>
                <div id="commentary-container">
                    <h4>Gabarito Comentado</h4>
                    <p id="commentary-text"></p>
                </div>
            </div>
            <button id="next-question-btn" class="btn-primary hidden">Próxima Questão</button>
        `;
        const optionsContainer = document.getElementById('options-container');
        question.options.forEach((option, index) => {
            const button = document.createElement('button');
            button.className = 'option';
            button.innerHTML = option;
            button.dataset.index = index;
            button.addEventListener('click', selectAnswer);
            optionsContainer.appendChild(button);
        });
        document.getElementById('next-question-btn').addEventListener('click', nextQuestion);
    }

    function selectAnswer(e) {
        const selectedButton = e.target.closest('.option');
        const selectedIndex = parseInt(selectedButton.dataset.index);
        const question = state.currentQuestions[state.currentQuestionIndex];
        const isCorrect = selectedIndex === question.correct;
        updateStats(question.subject, isCorrect, question.id);

        Array.from(document.querySelectorAll('.option')).forEach(btn => {
            btn.classList.add('disabled');
            if (parseInt(btn.dataset.index) === question.correct) btn.classList.add('correct');
        });

        const feedbackContainer = document.getElementById('feedback-container');
        feedbackContainer.classList.remove('hidden', 'correct', 'incorrect');
        if (isCorrect) {
            state.score++;
            selectedButton.classList.add('correct');
            feedbackContainer.classList.add('correct');
            document.getElementById('feedback-title').textContent = 'Resposta Correta!';
        } else {
            selectedButton.classList.add('incorrect');
            feedbackContainer.classList.add('incorrect');
            document.getElementById('feedback-title').textContent = 'Resposta Incorreta!';
        }
        document.getElementById('commentary-text').textContent = question.commentary;
        document.getElementById('next-question-btn').classList.remove('hidden');
    }

    function nextQuestion() {
        state.currentQuestionIndex++;
        if (state.currentQuestionIndex < state.currentQuestions.length) {
            displayQuestion();
        } else {
            renderResultsScreen();
        }
    }

    // --- RENDERIZAÇÃO DAS OUTRAS TELAS ---
    function renderResultsScreen() {
        const screen = document.getElementById('results-screen');
        const total = state.currentQuestions.length;
        const percentage = total > 0 ? (state.score / total * 100).toFixed(1) : 0;
        screen.innerHTML = `
            <div class="card text-center">
                <h1>Simulado Concluído!</h1>
                <p style="font-size: 1.5rem;">Você acertou ${state.score} de ${total} questões.</p>
                <p style="font-size: 2.5rem; color: var(--accent-color); font-weight: 700;">${percentage}% de acerto</p>
                <div class="chart-container"><canvas id="results-chart"></canvas></div>
                <button id="back-to-home-btn" class="btn-secondary">Voltar ao Início</button>
            </div>
        `;
        document.getElementById('back-to-home-btn').addEventListener('click', () => renderScreen('initial-screen'));

        const ctx = document.getElementById('results-chart').getContext('2d');
        if (charts.results) charts.results.destroy();
        charts.results = new Chart(ctx, { type: 'doughnut', data: { labels: ['Acertos', 'Erros'], datasets: [{ data: [state.score, total - state.score], backgroundColor: ['var(--correct-color)', 'var(--incorrect-color)'], borderColor: 'var(--surface-color)', borderWidth: 4 }] }, options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: 'var(--text-primary)' } } } } });
        screen.classList.add('active');
    }

    function renderDashboardScreen() {
        const screen = document.getElementById('dashboard-screen');
        const accuracy = state.stats.totalQuestionsAnswered > 0 ? (state.stats.totalCorrect / state.stats.totalQuestionsAnswered * 100).toFixed(1) : 0;
        screen.innerHTML = `
            <div class="card">
                <h1>Seu Desempenho</h1>
                <div class="dashboard-grid">
                    <div class="stat-card"><h3>Acerto Geral</h3><p>${accuracy}%</p></div>
                    <div class="stat-card"><h3>Questões Resolvidas</h3><p>${state.stats.totalQuestionsAnswered}</p></div>
                </div>
            </div>
            <div class="card">
                <h2>Desempenho por Matéria</h2>
                <div style="height: 400px;"><canvas id="subject-performance-chart"></canvas></div>
            </div>
        `;
        const subjectLabels = Object.values(appData.subjects);
        const subjectData = Object.keys(appData.subjects).map(key => {
            const s = state.stats.subjects[key];
            return s.answered > 0 ? (s.correct / s.answered * 100) : 0;
        });
        const ctx = document.getElementById('subject-performance-chart').getContext('2d');
        if (charts.performance) charts.performance.destroy();
        charts.performance = new Chart(ctx, { type: 'bar', data: { labels: subjectLabels, datasets: [{ label: '% de Acerto', data: subjectData, backgroundColor: 'var(--accent-color)' }] }, options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, scales: { x: { beginAtZero: true, max: 100, ticks: { color: 'var(--text-secondary)' } }, y: { ticks: { color: 'var(--text-secondary)' } } }, plugins: { legend: { display: false } } } });
    }

    function renderSummaryScreen() {
        const screen = document.getElementById('summary-screen');
        let subjectButtonsHTML = '';
        Object.keys(appData.subjects).forEach(key => {
            subjectButtonsHTML += `<button class="subject-button" data-key="${key}">${appData.subjects[key]}</button>`;
        });
        screen.innerHTML = `
            <div class="card">
                <h1>Resumos por Matéria</h1>
                <p>Selecione uma matéria para ver os pontos principais.</p>
                <div class="subject-grid">${subjectButtonsHTML}</div>
            </div>
            <div id="summary-content" class="card hidden"></div>
        `;
        document.querySelectorAll('.subject-button').forEach(button => {
            button.addEventListener('click', e => {
                const key = e.target.dataset.key;
                const summaryDiv = document.getElementById('summary-content');
                summaryDiv.innerHTML = `<h2>${appData.subjects[key]}</h2><p>${appData.summaries[key] || "Resumo não disponível."}</p>`;
                summaryDiv.classList.remove('hidden');
            });
        });
    }

    function renderFlashcardStartScreen() {
        const screen = document.getElementById('flashcard-screen-start');
        let subjectButtonsHTML = '';
        Object.keys(appData.subjects).forEach(key => {
            subjectButtonsHTML += `<button class="subject-button" data-key="${key}">${appData.subjects[key]}</button>`;
        });
        screen.innerHTML = `
            <div class="card">
                <h1>Flashcards</h1>
                <p>Selecione uma matéria para revisar conceitos chave de forma rápida.</p>
                <div class="subject-grid">${subjectButtonsHTML}</div>
            </div>
        `;
        document.querySelectorAll('.subject-button').forEach(button => {
            button.addEventListener('click', () => startFlashcards(button.dataset.key));
        });
    }

    // --- LÓGICA DOS FLASHCARDS ---
    function startFlashcards(subject) {
        state.currentFlashcards = appData.flashcards.filter(f => f.subject === subject).sort(() => 0.5 - Math.random());
        if (state.currentFlashcards.length === 0) { alert('Não há flashcards para esta matéria.'); return; }
        state.currentFlashcardIndex = 0;
        renderScreen('flashcard-screen-main');
        displayFlashcard();
    }
    
    function displayFlashcard() {
        const screen = document.getElementById('flashcard-screen-main');
        if (state.currentFlashcardIndex >= state.currentFlashcards.length) {
            screen.innerHTML = `<div class="card text-center"><h2>Fim dos flashcards!</h2><p>Você revisou todos os cards desta matéria.</p><button id="flash-back-btn" class="btn-secondary">Voltar</button></div>`;
            document.getElementById('flash-back-btn').addEventListener('click', () => renderScreen('flashcard-screen-start'));
            return;
        }
        const flashcardData = state.currentFlashcards[state.currentFlashcardIndex];
        screen.innerHTML = `
            <div class="flashcard-container">
                <div class="flashcard" id="flashcard">
                    <div class="card-face card-front">${flashcardData.front}</div>
                    <div class="card-face card-back">${flashcardData.back}</div>
                </div>
            </div>
            <div id="flashcard-controls">
                <button id="next-card-btn" class="btn-primary">Próximo Card</button>
            </div>
        `;
        const flashcard = document.getElementById('flashcard');
        flashcard.addEventListener('click', () => flashcard.classList.toggle('is-flipped'));
        document.getElementById('next-card-btn').addEventListener('click', () => {
            state.currentFlashcardIndex++;
            displayFlashcard();
        });
    }

    // --- FUNÇÕES DE STATS ---
    function loadStats() {
        const stats = localStorage.getItem('inssProStats');
        if (stats) return JSON.parse(stats);
        const initialStats = { totalQuestionsAnswered: 0, totalCorrect: 0, wrongQuestionIds: [], subjects: {} };
        Object.keys(appData.subjects).forEach(key => {
            initialStats.subjects[key] = { answered: 0, correct: 0 };
        });
        return initialStats;
    }

    function saveStats() {
        localStorage.setItem('inssProStats', JSON.stringify(state.stats));
    }

    function updateStats(subjectKey, isCorrect, questionId) {
        const stats = state.stats;
        stats.totalQuestionsAnswered++;
        stats.subjects[subjectKey].answered++;
        if (isCorrect) {
            stats.totalCorrect++;
            stats.subjects[subjectKey].correct++;
            stats.wrongQuestionIds = stats.wrongQuestionIds.filter(id => id !== questionId);
        } else {
            if (!stats.wrongQuestionIds.includes(questionId)) {
                stats.wrongQuestionIds.push(questionId);
            }
        }
        saveStats();
    }

    init();
});