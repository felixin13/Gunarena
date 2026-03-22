const express = require("express");
const http = require("http");
const WebSocket = require("ws");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.static("public"));

let players = {};
let bullets = {};
let bots = [];

let idCounter = 0;

function spawnBot() {
    return {
        x: Math.random() * 800,
        y: Math.random() * 600,
        hp: 50
    };
}

// créer bots
for (let i = 0; i < 3; i++) {
    bots.push(spawnBot());
}

wss.on("connection", (ws) => {
    const id = idCounter++;

    players[id] = {
        x: 100,
        y: 100,
        hp: 100,
        score: 0
    };

    ws.on("message", (message) => {
        let data;

        try {
            data = JSON.parse(message);
        } catch {
            return;
        }

        if (data.type === "move") {
            players[id].x += data.dx;
            players[id].y += data.dy;
        }

        if (data.type === "shoot") {
            bullets[id + "_" + Date.now()] = {
                x: players[id].x,
                y: players[id].y,
                dx: data.dx,
                dy: data.dy,
                owner: id
            };
        }
    });

    ws.on("close", () => {
        delete players[id];
    });
});

setInterval(() => {

    // bouger balles
    for (let b in bullets) {
        bullets[b].x += bullets[b].dx;
        bullets[b].y += bullets[b].dy;
    }

    // bouger bots
    bots.forEach(bot => {
        bot.x += Math.random() * 4 - 2;
        bot.y += Math.random() * 4 - 2;
    });

    // collisions
    for (let b in bullets) {
        let bullet = bullets[b];
        if (!bullet) continue;

        for (let i = 0; i < bots.length; i++) {
            let bot = bots[i];

            let dx = bullet.x - bot.x;
            let dy = bullet.y - bot.y;
            let dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < 20) {
                bot.hp -= 10;

                if (bot.hp <= 0 && players[bullet.owner]) {
                    players[bullet.owner].score += 1;
                }

                delete bullets[b];
                break;
            }
        }
    }

    // supprimer morts
    bots = bots.filter(bot => bot.hp > 0);

    // respawn bots
    while (bots.length < 3) {
        bots.push(spawnBot());
    }

    // envoyer données
    const data = JSON.stringify({
        players: players,
        bullets: Object.values(bullets),
        bots: bots
    });

    wss.clients.forEach(client => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(data);
        }
    });

}, 50);

server.listen(3000, () => {
    console.log("Server running on 3000");
});