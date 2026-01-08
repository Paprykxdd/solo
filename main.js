// ==========================================
// 1. POWIADOMIENIA PUSH
// ==========================================
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js'));
}

function requestNotify() {
    if ('Notification' in window && Notification.permission !== 'granted') {
        Notification.requestPermission();
    }
}

function sendPush(title, body) {
    if (Notification.permission === 'granted') {
        if (navigator.serviceWorker.controller) {
            navigator.serviceWorker.ready.then(reg => {
                reg.showNotification(title, {
                    body: body,
                    icon: 'https://via.placeholder.com/128/ff0055/ffffff?text=777',
                    vibrate: [100, 50, 100]
                });
            });
        } else {
            new Notification(title, { body });
        }
    }
}

// ==========================================
// 2. SILNIK SLOTÓW (CANVAS)
// ==========================================

const canvas = document.getElementById('slotCanvas');
const ctx = canvas.getContext('2d');
const btn = document.getElementById('spinBtn');
const creditsEl = document.getElementById('credits');
const winEl = document.getElementById('lastWin');
const statusEl = document.getElementById('statusText');

// Symbole i ich wartości (im wyżej, tym rzadsze/droższe)
// Używamy EMOJI, żeby nie ładować plików graficznych!
const SYMBOLS = ['🍒', '🍋', '🍇', '🍉', '🔔', '💎', '7️⃣'];
const REEL_COUNT = 3;
const SYMBOL_HEIGHT = 100; // Wysokość jednego symbolu na bębnie
const SYMBOL_WIDTH = canvas.width / REEL_COUNT;

// Stan gry
let credits = 1000;
let gameCount = 0;
let isSpinning = false;

// Konfiguracja bębnów
// Każdy bęben ma swoją pozycję Y i prędkość
const reels = [
    { x: 0, y: 0, speed: 0, stopping: false, symbols: [] },
    { x: SYMBOL_WIDTH, y: 0, speed: 0, stopping: false, symbols: [] },
    { x: SYMBOL_WIDTH * 2, y: 0, speed: 0, stopping: false, symbols: [] }
];

// Generowanie losowych symboli dla bębna
function generateReelSymbols() {
    // Tworzymy długi pasek symboli (np. 100), żeby było co przewijać
    let arr = [];
    for(let i=0; i<100; i++) {
        arr.push(SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)]);
    }
    return arr;
}

// Inicjalizacja bębnów
reels.forEach(reel => {
    reel.symbols = generateReelSymbols();
    // Ustawiamy losową pozycję startową (wyrównaną do siatki)
    reel.y = Math.floor(Math.random() * 50) * SYMBOL_HEIGHT; 
});

function draw() {
    // 1. Tło bębnów
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 2. Rysowanie linii podziału
    ctx.strokeStyle = '#ccc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(SYMBOL_WIDTH, 0);
    ctx.lineTo(SYMBOL_WIDTH, canvas.height);
    ctx.moveTo(SYMBOL_WIDTH*2, 0);
    ctx.lineTo(SYMBOL_WIDTH*2, canvas.height);
    ctx.stroke();

    // 3. Rysowanie Symboli
    ctx.font = "60px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    reels.forEach(reel => {
        // Logika przewijania
        if (reel.speed > 0) {
            reel.y += reel.speed;
            
            // Efekt "hamowania" - dociąganie do idealnej pozycji
            if (reel.stopping) {
                // Obliczamy najbliższą idealną pozycję (wielokrotność SYMBOL_HEIGHT)
                const targetY = Math.ceil(reel.y / SYMBOL_HEIGHT) * SYMBOL_HEIGHT;
                const distance = targetY - reel.y;
                
                if (distance < 5) { // Jeśli jesteśmy bardzo blisko
                    reel.y = targetY;
                    reel.speed = 0; // ZATRZYMAJ
                    reel.stopping = false;
                    checkAllStopped();
                } else {
                    // Zwolnij
                    reel.speed *= 0.95; 
                    if(reel.speed < 2) reel.speed = 2; // Minimalna prędkość dociągania
                }
            }
        }

        // Renderowanie widocznych symboli
        // Żeby uzyskać efekt nieskończoności, używamy modulo (%)
        // Ale dla uproszczenia tutaj po prostu renderujemy wycinek długiej tablicy
        
        // Indeks symbolu, który jest na samej górze widoku
        const index = Math.floor(reel.y / SYMBOL_HEIGHT);
        const offsetY = reel.y % SYMBOL_HEIGHT;

        for (let i = -1; i < 4; i++) { // Rysujemy 1 nad i 1 pod ekranem dla płynności
            const symbolIndex = (index + i) % reel.symbols.length; // Zapętlenie
            const symbol = reel.symbols[symbolIndex >= 0 ? symbolIndex : 0];
            
            const drawY = (i * SYMBOL_HEIGHT) - offsetY + (SYMBOL_HEIGHT/2);
            
            // Efekt rozmycia w ruchu (Motion Blur - prosty)
            if (reel.speed > 20) {
                ctx.filter = 'blur(4px)';
                ctx.globalAlpha = 0.7;
            } else {
                ctx.filter = 'none';
                ctx.globalAlpha = 1.0;
            }

            if (symbol) {
                ctx.fillText(symbol, reel.x + SYMBOL_WIDTH/2, drawY);
            }
        }
        ctx.filter = 'none';
        ctx.globalAlpha = 1.0;
    });

    requestAnimationFrame(draw);
}

function startSpin() {
    if (credits < 10) {
        alert("Brak kredytów! (Odśwież stronę by zresetować)");
        return;
    }

    requestNotify();
    credits -= 10;
    creditsEl.innerText = credits;
    winEl.innerText = "0";
    statusEl.innerText = "Powodzenia...";
    btn.disabled = true;
    isSpinning = true;

    // Nadaj prędkość bębnom
    reels.forEach(reel => {
        reel.speed = 40 + Math.random() * 10; // Szybki start
        reel.stopping = false;
        // Regeneruj losowe symbole, żeby wynik był zawsze nieprzewidywalny
        reel.symbols = generateReelSymbols(); 
    });

    // Sekwencja zatrzymywania (1. po 1s, 2. po 1.5s, 3. po 2s)
    setTimeout(() => { reels[0].stopping = true; }, 1000);
    setTimeout(() => { reels[1].stopping = true; }, 1500);
    setTimeout(() => { reels[2].stopping = true; }, 2000);
}

function checkAllStopped() {
    // Sprawdź czy wszystkie stoją (speed === 0)
    if (reels.every(r => r.speed === 0) && isSpinning) {
        isSpinning = false;
        checkWin();
        btn.disabled = false;
    }
}

function checkWin() {
    // Obliczamy, który symbol jest na środkowej linii (Linia indeksu 1 w naszym widoku 3 rzędowym)
    // Ponieważ canvas ma wysokość 300, a symbol 100 -> środek to y=150
    // W naszej logice rysowania, "środkowy" symbol to ten o indeksie: Math.floor(y / h) + 1
    
    const results = reels.map(reel => {
        const index = Math.floor(reel.y / SYMBOL_HEIGHT) + 1;
        return reel.symbols[index % reel.symbols.length];
    });

    console.log("Wynik:", results);
    statusEl.innerText = `Wynik: ${results.join(" ")}`;

    // Logika wygranej
    let winAmount = 0;
    const [s1, s2, s3] = results;

    // 3 takie same
    if (s1 === s2 && s2 === s3) {
        if (s1 === '7️⃣') winAmount = 500; // JACKPOT
        else if (s1 === '💎') winAmount = 200;
        else if (s1 === '🔔') winAmount = 100;
        else winAmount = 50;
    } 
    // 2 takie same (np. pierwsze dwa)
    else if (s1 === s2) {
        winAmount = 20;
    }

    if (winAmount > 0) {
        credits += winAmount;
        creditsEl.innerText = credits;
        winEl.innerText = winAmount;
        statusEl.innerText = `WYGRANA! +${winAmount}`;
        
        // Powiadomienie o wygranej
        if (winAmount >= 100) sendPush("WIELKA WYGRANA! 🎰", `Wygrałeś ${winAmount} kredytów!`);
        else sendPush("Wygrana!", `Brawo! +${winAmount}`);
    }

    // Odpowiedzialna gra
    gameCount++;
    if (gameCount % 10 === 0) {
        sendPush("🛑 Przerwa?", "To już 10 spinów. Graj z głową!");
    }
}

btn.addEventListener('click', startSpin);

// Spacja uruchamia grę
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' && !btn.disabled) startSpin();
});

// Start pętli
draw();