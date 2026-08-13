const bgCanvas = document.getElementById('bg-canvas');
const bgCtx = bgCanvas.getContext('2d');
const fCanvas = document.getElementById('flower-canvas');
const fCtx = fCanvas.getContext('2d');

let width, height;
let time = 0;
let globalWindPhase = 0;

let settings = {
    particles: true,
    wind: true,
    sound: false
};

const palettes = [
    ['#ff6ec7', '#f472b6', '#fbcfe8'], // Neon Pink
    ['#d946ef', '#a855f7', '#e879f9'], // Magenta Violet
    ['#fcd34d', '#fb923c', '#fef08a'], // Warm Gold
    ['#ff8a65', '#ff5252', '#ffcdd2'], // Peach Red
    ['#b388ff', '#7c4dff', '#d1c4e9']  // Deep Purple
];

function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    bgCanvas.width = width;
    bgCanvas.height = height;
    fCanvas.width = width;
    fCanvas.height = height;
}
window.addEventListener('resize', resize);
resize();

const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
const easeOutElastic = t => {
    const c4 = (2 * Math.PI) / 3;
    return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
};

class Particle {
    constructor(isFirefly = false) {
        this.isFirefly = isFirefly;
        this.reset();
        this.y = Math.random() * height;
    }
    reset(x, y, color) {
        if (this.isFirefly) {
            this.x = Math.random() * width;
            this.y = height + Math.random() * 100;
            this.size = Math.random() * 1.5 + 0.5;
            this.speedX = (Math.random() - 0.5) * 0.5;
            this.speedY = -Math.random() * 0.5 - 0.2;
            this.opacity = Math.random() * 0.5 + 0.1;
            this.phase = Math.random() * Math.PI * 2;
            this.color = 'rgba(255, 255, 255, ';
            this.life = 1;
            this.decay = 0;
        } else {
            this.x = x;
            this.y = y;
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 2 + 1;
            this.vx = Math.cos(angle) * speed;
            this.vy = Math.sin(angle) * speed - 1;
            this.size = Math.random() * 2 + 1;
            this.colorStr = color;
            this.life = 1;
            this.decay = Math.random() * 0.02 + 0.015;
        }
    }
    update() {
        if (this.isFirefly) {
            this.phase += 0.02;
            this.x += this.speedX + (settings.wind ? Math.sin(globalWindPhase) * 0.5 : 0);
            this.y += this.speedY;
            if (this.y < -10) this.reset();
        } else {
            this.x += this.vx + (settings.wind ? Math.sin(globalWindPhase) * 0.5 : 0);
            this.y += this.vy;
            this.vy += 0.02; // gravity
            this.life -= this.decay;
        }
    }
    draw(ctx) {
        if (!settings.particles) return;
        
        ctx.beginPath();
        if (this.isFirefly) {
            const currentOpacity = this.opacity + Math.sin(this.phase) * 0.3;
            if (currentOpacity <= 0) return;
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fillStyle = this.color + Math.min(1, Math.max(0, currentOpacity)) + ')';
            ctx.shadowBlur = 15;
            ctx.shadowColor = 'rgba(255,255,255,0.8)';
        } else {
            if (this.life <= 0) return;
            ctx.arc(this.x, this.y, this.size * this.life, 0, Math.PI * 2);
            ctx.fillStyle = this.colorStr;
            ctx.shadowBlur = 10;
            ctx.shadowColor = this.colorStr;
            ctx.globalAlpha = Math.max(0, this.life);
        }
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
    }
}

const fireflies = Array.from({ length: 40 }, () => new Particle(true));
let sparkles = [];

class Flower {
    constructor(targetX, targetY, isSpecial = false) {
        this.targetX = targetX;
        this.targetY = targetY;
        this.isSpecial = isSpecial;
        
        this.startX = targetX + (Math.random() - 0.5) * 150;
        this.startY = height + 100; // start below the screen
        
        this.scale = isSpecial ? 2 : Math.random() * 0.5 + 0.6;
        this.palette = palettes[Math.floor(Math.random() * palettes.length)];
        
        // Bezier curve controls for organic stem
        this.cp1X = this.startX + (Math.random() - 0.5) * 200;
        this.cp1Y = this.startY - (this.startY - this.targetY) * 0.3;
        this.cp2X = this.targetX + (Math.random() - 0.5) * 200;
        this.cp2Y = this.targetY + (this.startY - this.targetY) * 0.3;
        
        this.stemProgress = 0;
        this.stemSpeed = Math.random() * 0.005 + 0.008;
        this.thickness = (Math.random() * 2 + 2) * this.scale;
        
        this.petalCount = isSpecial ? 16 : Math.floor(Math.random() * 7) + 6;
        this.petalProgress = 0;
        this.petalSpeed = Math.random() * 0.01 + 0.01;
        this.petals = [];
        
        for (let i = 0; i < this.petalCount; i++) {
            this.petals.push({
                angle: (i / this.petalCount) * Math.PI * 2 + Math.random() * 0.2,
                length: (Math.random() * 30 + 40) * this.scale,
                width: (Math.random() * 12 + 15) * this.scale,
                color: this.palette[Math.floor(Math.random() * this.palette.length)],
                delay: Math.random() * 0.4
            });
        }
        
        // Wind sway parameters
        this.swayPhase = Math.random() * Math.PI * 2;
        this.swayIntensity = Math.random() * 30 + 20;
        
        this.state = 'growing';
        this.glowIntensity = Math.random() * 0.5 + 0.5;
        this.breathingPhase = Math.random() * Math.PI * 2;
    }
    
    getPointOnBezier(t, p0, p1, p2, p3) {
        const u = 1 - t;
        const tt = t * t;
        const uu = u * u;
        const uuu = uu * u;
        const ttt = tt * t;
        
        let p = uuu * p0;
        p += 3 * uu * t * p1;
        p += 3 * u * tt * p2;
        p += ttt * p3;
        return p;
    }
    
    update() {
        if (this.state === 'growing') {
            this.stemProgress += this.stemSpeed;
            if (this.stemProgress >= 1) {
                this.stemProgress = 1;
                this.state = 'blooming';
                if (settings.particles) {
                    for (let i = 0; i < (this.isSpecial ? 40 : 15); i++) {
                        const p = new Particle();
                        p.reset(this.targetX, this.targetY, this.palette[0]);
                        sparkles.push(p);
                    }
                }
            }
        } else if (this.state === 'blooming') {
            this.petalProgress += this.petalSpeed;
            if (this.petalProgress >= 1.5) {
                this.petalProgress = 1.5;
                this.state = 'grown';
            }
        }
        this.breathingPhase += 0.02;
    }
    
    draw(ctx) {
        let windOffset = 0;
        if (settings.wind && this.state !== 'growing') {
            windOffset = Math.sin(globalWindPhase + this.swayPhase) * this.swayIntensity;
        } else if (settings.wind && this.state === 'growing') {
            windOffset = Math.sin(globalWindPhase + this.swayPhase) * this.swayIntensity * this.stemProgress;
        }

        const currentTargetX = this.targetX + windOffset;
        const currentCp2X = this.cp2X + windOffset * 0.8;
        
        // 1. Draw Stem
        ctx.beginPath();
        ctx.moveTo(this.startX, this.startY);
        
        const steps = 40;
        const drawLimit = Math.floor(steps * easeOutCubic(this.stemProgress));
        
        for (let i = 1; i <= drawLimit; i++) {
            const t = i / steps;
            const x = this.getPointOnBezier(t, this.startX, this.cp1X, currentCp2X, currentTargetX);
            const y = this.getPointOnBezier(t, this.startY, this.cp1Y, this.cp2Y, this.targetY);
            ctx.lineTo(x, y);
        }
        
        ctx.strokeStyle = 'rgba(74, 222, 128, 0.6)';
        ctx.lineWidth = this.thickness;
        ctx.lineCap = 'round';
        ctx.stroke();
        
        // 2. Draw Flower Head
        if (this.state === 'blooming' || this.state === 'grown') {
            ctx.save();
            ctx.translate(currentTargetX, this.targetY);
            
            const windRotation = windOffset * 0.005;
            const breatheScale = 1 + Math.sin(this.breathingPhase) * 0.03;
            ctx.scale(breatheScale, breatheScale);
            
            if (this.isSpecial || this.glowIntensity > 0.8) {
                ctx.shadowBlur = this.isSpecial ? 40 : 20;
                ctx.shadowColor = this.palette[0];
            }
            
            this.petals.forEach(petal => {
                let p = this.petalProgress - petal.delay;
                if (p < 0) p = 0;
                if (p > 1) p = 1;
                
                const petalEased = easeOutElastic(p);
                
                ctx.save();
                ctx.rotate(petal.angle + windRotation);
                ctx.scale(petalEased, petalEased);
                
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.quadraticCurveTo(petal.length * 0.5, petal.width, petal.length, 0);
                ctx.quadraticCurveTo(petal.length * 0.5, -petal.width, 0, 0);
                
                const grad = ctx.createRadialGradient(0, 0, 0, petal.length * 0.5, 0, petal.length);
                grad.addColorStop(0, 'rgba(255,255,255,0.9)');
                grad.addColorStop(1, petal.color);
                
                ctx.fillStyle = grad;
                ctx.fill();
                
                ctx.restore();
            });
            
            const centerProgress = Math.max(0, Math.min(1, (this.petalProgress - 0.2) * 2));
            const centerEased = easeOutCubic(centerProgress);
            if (centerEased > 0) {
                ctx.beginPath();
                ctx.arc(0, 0, 8 * this.scale * centerEased, 0, Math.PI * 2);
                ctx.fillStyle = '#fef08a';
                ctx.shadowBlur = 15;
                ctx.shadowColor = '#fde047';
                ctx.fill();
            }
            
            ctx.restore();
        }
    }
}

const flowers = [];
let flowerCount = 0;
const counterEl = document.getElementById('flower-count');

function createFlower(x, y) {
    flowerCount++;
    counterEl.innerText = flowerCount;
    
    const badge = document.querySelector('.badge');
    badge.style.transform = 'scale(1.1)';
    setTimeout(() => badge.style.transform = 'scale(1)', 150);
    
    if (flowerCount === 10) {
        flowers.push(new Flower(width / 2, height * 0.4, true));
        const hint = document.querySelector('.hint-card');
        hint.innerText = "✨ Magical Flower Bloomed! ✨";
        hint.style.color = '#e879f9';
    } else {
        flowers.push(new Flower(x, y));
    }
    
    if (navigator.vibrate) navigator.vibrate(10);
}

function handleInteraction(e) {
    if (e.target.closest('.glass')) return;
    
    let x, y;
    if (e.touches && e.touches.length > 0) {
        x = e.touches[0].clientX;
        y = e.touches[0].clientY;
    } else {
        x = e.clientX;
        y = e.clientY;
    }
    createFlower(x, y);
}

window.addEventListener('mousedown', handleInteraction);
window.addEventListener('touchstart', handleInteraction, { passive: false });

function animate() {
    time++;
    globalWindPhase += 0.01;
    
    bgCtx.clearRect(0, 0, width, height);
    fCtx.clearRect(0, 0, width, height);
    
    fireflies.forEach(f => {
        f.update();
        f.draw(bgCtx);
    });
    
    flowers.forEach(f => {
        f.update();
        f.draw(fCtx);
    });
    
    for (let i = sparkles.length - 1; i >= 0; i--) {
        sparkles[i].update();
        sparkles[i].draw(fCtx);
        if (sparkles[i].life <= 0) sparkles.splice(i, 1);
    }
    
    requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

// UI Controls
document.getElementById('particles-btn').addEventListener('click', (e) => {
    settings.particles = !settings.particles;
    e.target.classList.toggle('active', settings.particles);
    e.target.innerText = `Particles: ${settings.particles ? 'ON' : 'OFF'}`;
});

document.getElementById('wind-btn').addEventListener('click', (e) => {
    settings.wind = !settings.wind;
    e.target.classList.toggle('active', settings.wind);
    e.target.innerText = `Wind: ${settings.wind ? 'ON' : 'OFF'}`;
});

document.getElementById('clear-btn').addEventListener('click', () => {
    fCanvas.style.transition = 'opacity 0.5s ease';
    fCanvas.style.opacity = '0';
    setTimeout(() => {
        flowers.length = 0;
        flowerCount = 0;
        counterEl.innerText = '0';
        document.querySelector('.hint-card').innerText = "Add 10 flowers for a special surprise ✨";
        document.querySelector('.hint-card').style.color = '#fde047';
        fCanvas.style.opacity = '1';
    }, 500);
});

const soundBtn = document.getElementById('sound-btn');
soundBtn.addEventListener('click', () => {
    settings.sound = !settings.sound;
    soundBtn.classList.toggle('muted', !settings.sound);
});
