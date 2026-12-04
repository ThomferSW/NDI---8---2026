//Initialisation du canvas et définition du context
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

canvas.style.border = '1px solid #6198d8';
ctx.lineWidth = 1;

//Constante nécessaire
const paddle_width = 100;
const paddle_margin_botton = 20;
const paddle_height = 10;
const ball_radius = 5;
const score_unit = 10;

// Mode « site » : si le musée a fourni une capture de l'écran, les briques en sont des morceaux
const siteImg = new Image();
let siteMode = false;
try {
    if (parent !== window && parent.siteSnapshot) { siteImg.src = parent.siteSnapshot; siteMode = true; }
} catch (e) {}
const siteGrid = { cols: 10, rows: 5 };
const max_level = siteMode ? 1 : 3;

//Variables nécessaires
let leftArrow = false;
let rightArrow = false;
let gameOver = false;
let isPaused = false;
let life = 3;
let score = 0;
let level = 1;

//Propriété de la planche
const paddle = {
    x: (canvas.width/2)-(paddle_width/2),
    y: canvas.height - paddle_margin_botton - paddle_height,
    w: paddle_width,
    h: paddle_height,
    dx: 8
};

//Dessiner la planche
function drawPaddle() {
    ctx.beginPath();
    ctx.fillStyle = '#fff';
    ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h);
    ctx.strokeStyle = '#6198d8';
    ctx.strokeRect(paddle.x, paddle.y, paddle.w, paddle.h);
    ctx.closePath();
}

drawPaddle();

//Mise en place des touches de controles de la planche
document.addEventListener('keydown', (e) => {
    if(e.key === 'left' || e.key === 'ArrowLeft'){
        leftArrow = true;

    } else if (e.key === 'right' || e.key === 'ArrowRight'){
        rightArrow = true;
    }
});

document.addEventListener('keyup', (e) => {
    if(e.key === 'left' || e.key === 'ArrowLeft'){
        leftArrow = false;

    } else if (e.key === 'right' || e.key === 'ArrowRight'){
        rightArrow = false;
    }
});

//Animer la planche
function movePaddle() {
    if (leftArrow && paddle.x > 0){
        paddle.x -= paddle.dx;
    } else if (rightArrow && paddle.x + paddle.w < canvas.width){
        paddle.x += paddle.dx;
    }
}

function resetPaddle() {
    paddle.x = (canvas.width/2)-(paddle_width/2);
    paddle.y = canvas.height - paddle_margin_botton - paddle_height;
}

//Propriétés de la balle
const ball = {
    x: canvas.width / 2,
    y: paddle.y - ball_radius,
    radius: ball_radius,
    speed: 7,
    dx: 3 * (Math.random() * 2 - 1),
    dy: -3
}

//Dessiner la balle
function drawball() {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI *2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = '#6198d8';
    ctx.stroke();
    ctx.closePath();
}

function moveBall() {
    ball.x += ball.dx;
    ball.y += ball.dy;

}

//Interaction ball - murs
function bwCollision() {
    //Collision sur les axes des x
    if (ball.x + ball_radius > canvas.width || ball.x - ball.radius < 0) {
        wall_hit.play();
        ball.dx *= -1;
    }

    //Collision sur l'axe supérieur
    if (ball.y - ball_radius < 0){
        wall_hit.play();
        ball.dy *= -1;
    }

    //Collision qui entraine une perte de vie
    if (ball.y + ball_radius > canvas.height){
        life_lost.play();
        life--;
        resetBall();
        resetPaddle();
    }
}

//Interraction ball - planche
function bpCollision() {
    if (ball.x + ball_radius > paddle.x &&
        ball.x - ball_radius < paddle.x + paddle.w &&
        ball.y + ball_radius > paddle.y){

        paddle_hit.play();

        let collidePoint = ball.x - (paddle.x + paddle.w / 2);
        collidePoint = collidePoint / (paddle.w / 2);

        let angle = collidePoint * Math.PI/3;

        ball.dx = ball.speed * Math.sin(angle);
        ball.dy = -ball.speed * Math.cos(angle);
    }
}

function resetBall() {
    ball.x = canvas.width / 2;
    ball.y = paddle.y - ball_radius;
    ball.dx = 3 * (Math.random() * 2 - 1);
    ball.dy = -3;
};

//Propriétés des briques
const brickProp = {
    row: 2,
    column: 13,
    w: 35,
    h: 10,
    padding: 3,
    offsetX: (canvas.width - 491) / 2,
    offsetY: 40,
    fillColor: '#fff',
    visible: true
};

//Créationi de toutes les briques
let bricks = [];
function createBricks() {
    if (siteMode) {
        const tw = canvas.width / siteGrid.cols;
        const th = (canvas.width / 1.6) / siteGrid.rows;   // la capture fait 1024x640 (ratio 1,6)
        for (let r = 0; r < siteGrid.rows; r++) {
            bricks[r] = [];
            for (let c = 0; c < siteGrid.cols; c++) {
                bricks[r][c] = { r, c, x: c * tw, y: r * th, w: tw, h: th, status: true };
            }
        }
        return;
    }
    for (let r = 0; r < brickProp.row; r++) {
        bricks[r] = [];
        for (let c = 0; c < brickProp.column; c++) {
            bricks[r][c] = {
                x: c * (brickProp.w + brickProp.padding) + brickProp.offsetX,
                y: r * (brickProp.h + brickProp.padding) + brickProp.offsetY,
                status: true,
                ...brickProp
            }
        }
    }
}
createBricks();

//Dessiner un morceau du site
function drawSiteTile(b) {
    if (siteImg.complete && siteImg.naturalWidth) {
        const sw = siteImg.naturalWidth / siteGrid.cols, sh = siteImg.naturalHeight / siteGrid.rows;
        ctx.drawImage(siteImg, b.c * sw, b.r * sh, sw, sh, b.x, b.y, b.w, b.h);
    } else {
        ctx.fillStyle = '#1d2347';
        ctx.fillRect(b.x, b.y, b.w, b.h);
    }
    ctx.strokeStyle = 'rgba(255,255,255,.2)';
    ctx.strokeRect(b.x + .5, b.y + .5, b.w - 1, b.h - 1);
}

//Dessiner les briques
function drawBricks(){
    bricks.forEach(column => {
        column.forEach(brick => {
            if (brick.status){
                if (siteMode) {
                    drawSiteTile(brick);
                } else {
                    ctx.beginPath();
                    ctx.rect(brick.x, brick.y, brick.w, brick.h);
                    ctx.fillStyle = brick.fillColor;
                    ctx.fill();
                    ctx.closePath();
                }
            }
        })
    });

};

//Collision ball - brique
function bbCollision() {
    bricks.forEach(column => {
        column.forEach(brick => {
            if (brick.status){
                if (ball.x + ball_radius > brick.x &&
                    ball.x - ball.radius < brick.x + brick.w && 
                    ball.y + ball_radius > brick.y && 
                    ball.y - ball.radius < brick.y + brick.h){

                        brick_hit.play();
                        ball.dy *= -1;
                        brick.status = false;
                        score += score_unit;
                }
            }
        })
    })
}

//Afficher les statistiques du jeu
function showStats(img, iPosX, iPosY, text = '' , tPosX = null, tPosY = null) {
    ctx.fillStyle = '#fff';
    ctx.font = '20px sans-serif';
    ctx.fillText(text, tPosX, tPosY)
    ctx.drawImage(img, iPosX, iPosY, 20, 20);
}

function gameover() {
    if (life <= 0) {
        showEndInfo('lose');
        gameOver = true;
    }
};

function nextLevel() {
    const isLevelUp = bricks.every(row => row.every(b => !b.status));

    if (isLevelUp) {
        win.play();
        if (level >= max_level) {
            showEndInfo();
            gameOver = true;
            return;
        };

        brickProp.row += 2;
        createBricks();
        ball.speed += 0.5;
        resetBall();
        resetPaddle();
        level++;


    }
};

//Relatif à tout ce qui concerne l'affichage
function draw() {
    drawPaddle();
    drawball();
    drawBricks();
    const sy = siteMode ? 515 : 5;   // en mode site, les stats passent sous l'image
    showStats(score_img, canvas.width -100, sy, score, canvas.width -65, sy + 17);
    showStats(life_img, 35, sy, life, 70, sy + 17);
    showStats(level_img, canvas.width/2 - 25, sy, level, canvas.width/2, sy + 17);
};

//Relatif à tout ce qui concerne l'interraction et les animations
function update() {
    movePaddle();
    moveBall();
    bwCollision();
    bpCollision();
    bbCollision();
    gameover();
    nextLevel();
};

function loop() {
    if (!isPaused) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);   // en pause, on garde la dernière image
        draw();

        update();
    }

    if (!gameOver){
        requestAnimationFrame(loop);
    }
    
}

loop();

//Gestiondes évènements audio
const sound = document.getElementById('sound');
sound.addEventListener('click', audioManager);

function audioManager() {
    //Changer l'image
    let imgSrc = sound.getAttribute('src');
    let sound_img = imgSrc === 'img/sound_on.png' ? 'img/mute.png' : 'img/sound_on.png';
    sound.setAttribute('src', sound_img);

    wall_hit.muted = !wall_hit.muted;
    paddle_hit.muted = !paddle_hit.muted;
    brick_hit.muted = !brick_hit.muted;
    win.muted = !win.muted;
    life_lost.muted = !life_lost.muted;
}

//Importation des éléments du DOM
const rules = document.getElementById('rules');
const rulesBtn = document.getElementById('rules-btn');
const closeBtn = document.getElementById('close-btn');
const game_over = document.getElementById('game-over');
const youWon = document.getElementById('you-won');
const youLose = document.getElementById('you-lose');
const restart = document.getElementById('restart');

//Affichage des règles du jeu
rulesBtn.addEventListener('click', () => {
    rules.classList.add('show');
    isPaused = true;

});
closeBtn.addEventListener('click', () => {
    rules.classList.remove('show');
    isPaused = false;

});

//Affichage des infso de fin de partie
function showEndInfo(type = 'win') {
    parent.postMessage({ type: type === 'win' ? 'breakout-win' : 'breakout-lose' }, '*');
    game_over.style.visibility ='visible';
    game_over.style.opacity = '1';

    if (type === 'win') {
        youWon.style.visibility = 'visible';
        youLose.style.visibility = 'hidden';
        youLose.style.opacity = '0';
    } else {
        youWon.style.visibility = 'hidden';
        youWon.style.opacity = '0';
        youLose.style.visibility = 'visible';
    }
};

//Relancer le jeu
restart.addEventListener('click', () =>{
    location.reload();
});