/* Chargement des différents sons du jeu */
const wall_hit = new Audio('sounds/wall.mp3')
const paddle_hit = new Audio('sounds/paddle_hit.mp3')
const brick_hit = new Audio('sounds/brick_hit.mp3')
const win = new Audio('sounds/wwin.mp3')
const life_lost = new Audio('sounds/life_lost.mp3')

/* Chargement des images */
const level_img = new Image();
level_img.src = 'img/level.png';
const life_img = new Image();
life_img.src = 'img/life.png';
const score_img = new Image();
score_img.src = 'img/score.png';