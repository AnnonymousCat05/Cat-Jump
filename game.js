// Canvas Setup
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// === SPIELVARIABLEN ===
let gameOver = false;             // Spielstatus
let lastPlatform = null;          // Letzte berührte Plattform
let started = false;              // Spiel gestartet?
let score = 0;                    // Punktestand
let scrollSpeedBoost = 0;         // Plattform-Scroll-Beschleunigung
let jumpBoost = 0;                // Verringerter Sprung über Zeit

let boardWidth = canvas.width;
let boardHeight = canvas.height;

// === MUSIK ===
let musicOn = false;              // Musik an/aus
let musicPlaying = false;
const music = document.getElementById("bgMusic");

// === RESTART-BUTTON ===
let mouseX = 0;
let mouseY = 0;
let isHoveringRestart = false;    // Hovereffekt für Restart

// === BILDER LADEN ===
let jumperStartImg = new Image(); jumperStartImg.src = "./Jumper.png";
let jumperRightImg = new Image(); jumperRightImg.src = "./JumperRight.png";
let jumperLeftImg = new Image(); jumperLeftImg.src = "./JumperLeft.png";
let jumperDeadImg = new Image(); jumperDeadImg.src = "JumperTod.png";

let platformImg = new Image(); platformImg.src = "./Plattform.png";
let brokenPlatformImg = new Image(); brokenPlatformImg.src = "./Kaputt.png";

let cloudImg = new Image(); cloudImg.src = "./Wolke.png";
let dogImg = new Image(); dogImg.src = "./Hund.png";

let toggleMusicImgOn = new Image(); toggleMusicImgOn.src = "MusikAn.png";
let toggleMusicImgOff = new Image(); toggleMusicImgOff.src = "MusikAus.png";

// === JUMPER-OBJEKT ===
let jumper = {
  img: jumperStartImg,
  x: boardWidth / 2 - 30,
  y: boardHeight / 2,
  width: 50,
  height: 100,
  velocityY: 0,
  gravity: 0.5,
  jumpStrength: -16,

  update() {
    this.velocityY += this.gravity;
    this.y += this.velocityY;
    if (this.y > boardHeight) gameOver = true;
  },

  jump() {
    this.velocityY = this.jumpStrength + jumpBoost;
  },

  draw(ctx) {
    if (this.img.complete) {
      ctx.drawImage(this.img, this.x, this.y, this.width, this.height);
    }
  }
};

// === PLATTFORMEN ===
let platforms = [];
const platformGap = 130;
const brokenGap = 80;
const platformWidth = 100;
const platformHeight = 20;

function initPlatforms() {
  let y = boardHeight - 60;
  for (let i = 0; i < 6; i++) {
    let x = i === 0 ? boardWidth / 2 - platformWidth / 2 : Math.random() * (boardWidth - platformWidth);
    let type = i === 0 ? "normal" : (Math.random() < 0.2 ? "broken" : "normal");
    if (i > 0 && platforms[i - 1].type === "broken" && type === "broken") {
      type = "normal"; // Keine zwei kaputten Plattformen hintereinander
    }
    platforms.push({ x, y, width: platformWidth, height: platformHeight, type, used: false });
    y -= type === "broken" ? brokenGap : platformGap;
  }

  jumper.y = platforms[0].y - jumper.height;
  jumper.x = platforms[0].x + platformWidth / 2 - jumper.width / 2;
}

function drawPlatforms() {
  platforms.forEach(p => {
    let img = p.type === "broken" ? brokenPlatformImg : platformImg;
    if (img.complete) {
      ctx.drawImage(img, p.x, p.y, p.width, p.height);
    } else {
      ctx.fillStyle = p.type === "broken" ? "brown" : "black";
      ctx.fillRect(p.x, p.y, p.width, p.height);
    }
  });
}

// === WOLKEN ===
let clouds = [
  { x: 30, y: 30, dx: 0.3, dy: 0.1 },
  { x: boardWidth - 130, y: boardHeight - 100, dx: -0.2, dy: 0.05 }
];

function updateClouds() {
  clouds.forEach(cloud => {
    cloud.x += cloud.dx;
    cloud.y += cloud.dy;
    if (cloud.x < 20 || cloud.x > boardWidth - 120) cloud.dx *= -1;
    if (cloud.y < 20 || cloud.y > boardHeight - 80) cloud.dy *= -1;
  });
}

function drawClouds() {
  ctx.save();
  ctx.globalAlpha = 0.6;
  clouds.forEach(cloud => {
    if (cloudImg.complete) {
      ctx.drawImage(cloudImg, cloud.x, cloud.y, 100, 60);
    }
  });
  ctx.restore();
}

// === HUNDE-GEGNER ===
let dogs = [];

function spawnDog() {
  const randomX = Math.random() * (boardWidth - 60);
  const randomY = Math.random() * (boardHeight - 100);
  const dx = (Math.random() < 0.5 ? 1 : -1) * (Math.random() * 0.3 + 0.2);
  const dy = (Math.random() < 0.5 ? 1 : -1) * (Math.random() * 0.2 + 0.1);

  dogs.push({ x: randomX, y: randomY, width: 20, height: 20, dx, dy, lifetime: 180 });
}

function startDogSpawning() {
  setInterval(() => {
    if (Math.random() < 0.5) spawnDog(); // 50% Chance alle 5 Sekunden
  }, 5000);
}

function updateDogs() {
  dogs.forEach(dog => {
    dog.x += dog.dx;
    dog.y += dog.dy;
    if (dog.x < 0 || dog.x > boardWidth - dog.width) dog.dx *= -1;
    if (dog.y < 0 || dog.y > boardHeight - dog.height) dog.dy *= -1;
  });
}

function drawDogs() {
  dogs.forEach(dog => {
    if (dogImg.complete) {
      ctx.drawImage(dogImg, dog.x, dog.y, dog.width, dog.height);
    }
  });
}

// === KOLLISIONSPRÜFUNG ===
function checkCollision() {
  platforms.forEach(p => {
    const collides =
      jumper.x < p.x + p.width &&
      jumper.x + jumper.width > p.x &&
      jumper.y + jumper.height <= p.y + p.height &&
      jumper.y + jumper.height >= p.y &&
      jumper.velocityY > 0;

    if (collides && lastPlatform !== p) {
      lastPlatform = p;
      if (p.type === "normal") {
        jumper.jump();
        if (!p.used) {
          score++;
          p.used = true;
        }
      } else if (p.type === "broken") {
        platforms = platforms.filter(pl => pl !== p);
      }
    }
  });

  dogs.forEach(dog => {
    const hitsDog =
      jumper.x < dog.x + dog.width &&
      jumper.x + jumper.width > dog.x &&
      jumper.y < dog.y + dog.height &&
      jumper.y + jumper.height > dog.y;
    if (hitsDog) gameOver = true;
  });
}

// === SPIEL-UPDATE ===
const scrollThreshold = boardHeight / 1.5;

function updateGame() {
  jumper.update();

  // Nach oben scrollen
  if (jumper.velocityY < 0 && jumper.y < scrollThreshold) {
    const dy = (scrollThreshold - jumper.y) + scrollSpeedBoost;
    jumper.y = scrollThreshold;
    platforms.forEach(p => p.y += dy);
    dogs.forEach(dog => dog.y += dy);
  }

  // Neue Plattform generieren
  const last = platforms[platforms.length - 1];
  const gap = last.type === "broken" ? brokenGap : platformGap;

  if (last.y > gap) {
    let newX = Math.random() * (boardWidth - platformWidth);
    let newY = last.y - gap;
    let type = Math.random() < 0.2 ? "broken" : "normal";
    if (last.type === "broken" && type === "broken") type = "normal";

    platforms.push({ x: newX, y: newY, width: platformWidth, height: platformHeight, type, used: false });
  }

  platforms = platforms.filter(p => p.y < boardHeight + p.height);
}

// === MUSIK ICON ===
const iconWidth = 30;
const iconHeight = 30;
const iconX = canvas.width - iconWidth - 10;
const iconY = 10;

function drawMusicIcon() {
  const currentIcon = musicOn ? toggleMusicImgOn : toggleMusicImgOff;
  if (currentIcon.complete) {
    ctx.drawImage(currentIcon, iconX, iconY, iconWidth, iconHeight);
  }
}

// === GAME OVER POPUP ===
function drawGameOverPopup() {
  const x = 40, y = boardHeight / 2 - 70;
  const width = boardWidth - 80, height = 160, radius = 20;

  // Hintergrund
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#333";
  ctx.font = "bold 32px Arial";
  ctx.textAlign = "center";
  ctx.fillText("Game Over", boardWidth / 2, boardHeight / 2 - 15);

  // Bilder links/rechts
  const imgWidth = 20, imgHeight = 40;
  if (jumperDeadImg.complete) {
    ctx.drawImage(jumperDeadImg, boardWidth / 2 - 120, boardHeight / 2 - 55, imgWidth, imgHeight);
    ctx.drawImage(jumperDeadImg, boardWidth / 2 + 100, boardHeight / 2 - 55, imgWidth, imgHeight);
  }

  // Restart Button
  const btnX = boardWidth / 2 - 60;
  const btnY = boardHeight / 2 + 10;
  const btnWidth = 120;
  const btnHeight = 40;
  const btnRadius = 12;

  ctx.fillStyle = isHoveringRestart ? "#ff8ec9" : "#ff66b2";
  ctx.beginPath();
  ctx.moveTo(btnX + btnRadius, btnY);
  ctx.lineTo(btnX + btnWidth - btnRadius, btnY);
  ctx.quadraticCurveTo(btnX + btnWidth, btnY, btnX + btnWidth, btnY + btnRadius);
  ctx.lineTo(btnX + btnWidth, btnY + btnHeight - btnRadius);
  ctx.quadraticCurveTo(btnX + btnWidth, btnY + btnHeight, btnX + btnWidth - btnRadius, btnY + btnHeight);
  ctx.lineTo(btnX + btnRadius, btnY + btnHeight);
  ctx.quadraticCurveTo(btnX, btnY + btnHeight, btnX, btnY + btnHeight - btnRadius);
  ctx.lineTo(btnX, btnY + btnRadius);
  ctx.quadraticCurveTo(btnX, btnY, btnX + btnRadius, btnY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#fff";
  ctx.font = "20px Arial";
  ctx.fillText("Restart", boardWidth / 2, btnY + 26);
  ctx.fillStyle = "#444";
  ctx.font = "18px Arial";
  ctx.fillText("Punkte: " + score, boardWidth / 2, btnY + 70);
}

// === STEUERUNG ===
let moveLeft = false;
let moveRight = false;

document.addEventListener("keydown", e => {
  if (!started) started = true;
  if (e.key === "ArrowLeft") {
    moveLeft = true;
    jumper.img = jumperLeftImg;
  }
  if (e.key === "ArrowRight") {
    moveRight = true;
    jumper.img = jumperRightImg;
  }
});

document.addEventListener("keyup", e => {
  if (e.key === "ArrowLeft") moveLeft = false;
  if (e.key === "ArrowRight") moveRight = false;
});

canvas.addEventListener("mousemove", function (e) {
  const rect = canvas.getBoundingClientRect();
  mouseX = e.clientX - rect.left;
  mouseY = e.clientY - rect.top;

  const btnX = boardWidth / 2 - 60;
  const btnY = boardHeight / 2 + 20;
  const btnWidth = 120;
  const btnHeight = 40;

  isHoveringRestart = mouseX >= btnX && mouseX <= btnX + btnWidth &&
    mouseY >= btnY && mouseY <= btnY + btnHeight;
});

canvas.addEventListener("click", function (e) {
  const rect = canvas.getBoundingClientRect();
  const clickX = e.clientX - rect.left;
  const clickY = e.clientY - rect.top;

  // Musik umschalten
  if (clickX >= iconX && clickX <= iconX + iconWidth &&
    clickY >= iconY && clickY <= iconY + iconHeight) {
    musicOn = !musicOn;
    musicOn ? music.play() : music.pause();
  }

  // Spiel neu starten
  const btnX = boardWidth / 2 - 60;
  const btnY = boardHeight / 2 + 20;
  const btnWidth = 120;
  const btnHeight = 40;

  if (clickX >= btnX && clickX <= btnX + btnWidth &&
    clickY >= btnY && clickY <= btnY + btnHeight && gameOver) {
    document.location.reload();
  }
});

// === BEWEGUNG ===
function updateMovement() {
  if (moveLeft) jumper.x -= 5;
  if (moveRight) jumper.x += 5;
}

// === SPIELLOOP ===
function gameLoop() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  updateClouds();
  drawClouds();
  updateDogs();
  drawDogs();

  if (gameOver) {
    drawPlatforms();
    jumper.draw(ctx);
    drawGameOverPopup();
    drawMusicIcon();
    return;
  }

  if (started) {
    updateMovement();
    updateGame();
    drawPlatforms();
    jumper.draw(ctx);
    checkCollision();

    ctx.fillStyle = "#000";
    ctx.font = "18px Arial";
    ctx.fillText("Punkte: " + score, 20, 30);
  } else {
    drawPlatforms();
    jumper.draw(ctx);
    ctx.fillStyle = "black";
    ctx.font = "20px Arial";
    ctx.fillText("Drücke eine Taste zum Start 🐾", 60, 590);
  }

  drawMusicIcon();
  requestAnimationFrame(gameLoop);
}

// === SPIELÄNDERUNGEN ÜBER ZEIT ===
setInterval(() => {
  scrollSpeedBoost += 0.1;
  jumpBoost -= 0.2;
}, 20000);

// === START ===
jumperStartImg.onload = () => {
  initPlatforms();
  jumper.img = jumperStartImg;
  startDogSpawning();
  gameLoop();
};
