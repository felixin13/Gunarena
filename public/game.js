const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const ws = new WebSocket("ws://" + location.host);

let players = {};
let bullets = [];
let bots = [];

let keys = {};
let mouseX = 0;
let mouseY = 0;

// clavier
document.addEventListener("keydown", e => keys[e.key] = true);
document.addEventListener("keyup", e => keys[e.key] = false);

// souris
document.addEventListener("mousemove", (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
});

// tir
document.addEventListener("click", () => {
    let dx = mouseX - canvas.width / 2;
    let dy = mouseY - canvas.height / 2;

    let length = Math.sqrt(dx * dx + dy * dy);
    if (length === 0) return;

    ws.send(JSON.stringify({
        type: "shoot",
        dx: dx / length * 8,
        dy: dy / length * 8
    }));
});

// réception
ws.onmessage = (msg) => {
    const data = JSON.parse(msg.data);
    players = data.players || {};
    bullets = data.bullets || [];
    bots = data.bots || [];
};

// update
function update() {
    let dx = 0, dy = 0;

    if (keys["w"]) dy -= 5;
    if (keys["s"]) dy += 5;
    if (keys["a"]) dx -= 5;
    if (keys["d"]) dx += 5;

    if (ws.readyState === 1) {
        ws.send(JSON.stringify({ type: "move", dx, dy }));
    }
}

// draw
ctx.fillStyle = "black";
ctx.fillRect(0, 0, canvas.width, canvas.height);
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // joueurs
    for (let id in players) {
        let p = players[id];

        ctx.fillStyle = "red";
        ctx.fillRect(p.x, p.y, 20, 20);
    }

    // bots
    ctx.fillStyle = "green";
    bots.forEach(b => {
        ctx.fillRect(b.x, b.y, 20, 20);
    });

    // balles
    ctx.fillStyle = "yellow";
    bullets.forEach(b => {
        ctx.fillRect(b.x, b.y, 5, 5);
    });

    // score
    ctx.fillStyle = "red";
    let y = 20;

    for (let id in players) {
        ctx.fillText("Joueur " + id + " : " + players[id].score, 20, y);
        y += 20;
    }

    // viseur
    ctx.beginPath();
    ctx.arc(mouseX, mouseY, 5, 0, Math.PI * 2);
    ctx.fill();
}

// boucle
function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

loop();