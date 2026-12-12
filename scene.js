import { focusPhoto, initPhotos, isPhotoOpen, updatePhotos } from './photos.js';
import { createSky } from './sky.js';
import { drawOpening, growth, impactTime } from './intro.js';

const canvas = document.querySelector('canvas');
const context = canvas.getContext('2d', { alpha: false });
const title = document.querySelector('.title');
const stage = document.querySelector('.stage');
const width = canvas.width;
const height = canvas.height;
const duration = 14;
const fullTurn = 2 * Math.PI;
const colors = ['#fff3d4', '#f4bc66', '#b7a5f7', '#8ccef9', '#ffffff', '#ffbdce'];
let seed = 61226;

function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
}

function ease(start, end, value) {
    const progress = Math.max(0, Math.min(1, (value - start) / (end - start)));
    return progress * progress * (3 - 2 * progress);
}

const params = new URLSearchParams(location.search);
const sky = createSky(width, height, params.get('sky'));
stage.dataset.sky = sky.active;

const stars = Array.from({ length: 980 }, () => ({
    x: random() * width, y: random() * height, phase: random() * fullTurn,
    size: .65 + random() ** 3 * 2.2, light: .08 + random() ** 2 * .62,
    color: colors[Math.floor(random() * colors.length)],
}));
const floor = Array.from({ length: 5200 }, () => ({
    radius: 25 + random() ** .67 * 490, angle: random() * fullTurn,
    phase: random() * fullTurn, size: .75 + 2.2 * random() ** 3,
    light: .18 + .62 * random(), tint: random(),
}));
const tree = Array.from({ length: 11400 }, (_, index) => {
    const level = random() ** 1.32;
    const band = (index % 3) / 3;
    const angle = band * fullTurn + level * fullTurn * 8.4;
    return {
        level, angle: angle + (random() - .5) * (index % 4 ? .42 : fullTurn),
        radius: 320 * (1 - level) ** .82 * (.65 + random() * .38),
        jitter: (random() - .5) * 29, phase: random() * fullTurn,
        size: .85 + random() ** 3 * 2.5, light: .24 + .7 * random(),
        tint: Math.floor(random() * colors.length),
        cloudRadius: 160 + random() * 425,
        cloudHeight: (random() - .48) * 830,
    };
});
const bursts = Array.from({ length: 1250 }, () => ({
    angle: random() * fullTurn, distance: 90 + random() ** .5 * 630,
    drop: (random() - .5) * 780, delay: random() * .36,
    size: .8 + random() ** 3 * 3, tint: Math.floor(random() * colors.length),
}));

const halo = document.createElement('canvas');
halo.width = halo.height = 100;
const haloContext = halo.getContext('2d');
const gradient = haloContext.createRadialGradient(50, 50, 0, 50, 50, 50);
gradient.addColorStop(0, '#fff9e8');
gradient.addColorStop(.07, '#fff2d4');
gradient.addColorStop(.2, '#f0cc984f');
gradient.addColorStop(1, '#e8b48b00');
haloContext.fillStyle = gradient;
haloContext.fillRect(0, 0, 100, 100);

function drawSpark(x, y, radius, opacity) {
    context.globalAlpha = opacity;
    context.drawImage(halo, x - radius, y - radius, radius * 2, radius * 2);
    context.fillStyle = '#fff6dd';
    context.fillRect(x - radius * .62, y - .5, radius * 1.24, 1);
    context.fillRect(x - .5, y - radius * .45, 1, radius * .9);
}

function render(time, scatter = 0, turn = 0, delta = 1) {
    const camera = ease(4, 8.2, time);
    const zoom = 1.08 - .12 * camera;
    const centerX = width / 2;
    const baseY = 1003 - 66 * camera;
    const treeHeight = 612;
    const rotation = time * .21 + turn;
    const entry = growth[sky.active];
    const delay = entry.delay ?? 0;
    const ignition = ease(5.9 + delay, 6.65 + delay, time) * (1 - scatter);
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
    sky.draw(context, time, delta);
    context.globalCompositeOperation = 'lighter';

    for (const star of stars) {
        context.fillStyle = star.color;
        context.globalAlpha = star.light * (.68 + .28 * Math.sin(star.phase + time * 1.4));
        context.fillRect(star.x, star.y, star.size, star.size);
    }

    const { ground, ribbon, particles = colors } = sky.palette;
    const expansion = ease(impactTime + delay, 3.35 + delay, time);
    const wave = (Math.max(0, time - impactTime) * 145) % 510;
    for (const particle of floor) {
        const radius = particle.radius * (.09 + .91 * expansion);
        const angle = particle.angle + rotation * .23 + radius * .006;
        const depth = Math.sin(angle);
        const shimmer = Math.exp(-(((radius - wave) / 24) ** 2));
        const arm = Math.sin(angle * 3 - radius / 43);
        context.fillStyle = particle.tint < .15 + .59 * (arm * .5 + .5) ? ground[0] : ground[1];
        context.globalAlpha = particle.light * expansion * (.62 + .33 * depth + .42 * shimmer);
        const x = centerX + Math.cos(angle) * radius * zoom;
        const y = baseY + 23 + depth * radius * .355 * zoom;
        context.fillRect(x, y, particle.size, particle.size);
    }

    drawOpening(context, sky.active, time, centerX, baseY + 23, ribbon);

    for (let index = 0; index < tree.length; index++) {
        const particle = tree[index];
        const birth = impactTime + delay + .34 + particle.level * 3.42;
        const rise = ease(birth, birth + 1.45, time);
        if (!rise) continue;
        const angle = particle.angle + rotation + (1 - rise) * entry.twist + scatter * 1.45;
        const depth = Math.sin(angle);
        const radius = particle.radius * (entry.radius + (1 - entry.radius) * rise) * (1 - scatter) + particle.cloudRadius * scatter;
        const scale = zoom * (1 + depth * radius / 2000);
        const sway = Math.sin(particle.level * 8.5 + time * 1.8) * entry.sway * (1 - rise) * (1 - scatter);
        const x = centerX + Math.cos(angle) * radius * scale + sway;
        const formedHeight = (particle.level * treeHeight + particle.jitter) * rise;
        const cloudHeight = treeHeight * .49 + particle.cloudHeight;
        const lift = formedHeight * (1 - scatter) + cloudHeight * scatter;
        const y = baseY + (depth * radius * .25 - lift) * scale;
        const flicker = .72 + .28 * Math.sin(particle.phase + time * 3);
        context.globalAlpha = particle.light * flicker * rise * (.75 + .25 * depth);
        context.fillStyle = particles[particle.tint];
        context.fillRect(x, y, particle.size * scale, particle.size * scale);
        if (index % 211 === 0) {
            drawSpark(x, y, 11 + 9 * flicker, .62 * rise * flicker);
        }
    }

    for (let strand = 0; strand < 2; strand++) {
        const steps = 1500;
        context.fillStyle = ribbon[strand];
        for (let index = 0; index < steps; index++) {
            const level = .045 + .88 * index / steps;
            const birth = impactTime + delay + .48 + level * 3.37;
            const appear = ease(birth, birth + .5, time);
            if (!appear) continue;
            const angle = level * fullTurn * 7.5 + rotation + strand * .62;
            const radius = 335 * (1 - level) ** .84;
            const depth = Math.sin(angle);
            const scale = zoom * (1 + depth * radius / 2000);
            const x = centerX + Math.cos(angle) * radius * scale;
            const y = baseY + (depth * radius * .25 - level * treeHeight) * scale;
            const pulse = .5 + .5 * Math.sin(level * 87 - time * 4);
            context.globalAlpha = (1 - scatter) ** 2 * appear * (.1 + .18 * pulse + .23 * (depth + 1) / 2);
            context.fillRect(x, y, 1.65, 1.65);
        }
    }

    if (ignition > 0) {
        const top = baseY - treeHeight * zoom - 18;
        for (let orbit = 0; orbit < 3; orbit++) {
            context.save();
            context.translate(centerX, top);
            context.rotate(orbit * Math.PI / 3 + rotation * .48);
            context.globalAlpha = .48 * ignition;
            context.strokeStyle = colors[orbit];
            context.lineWidth = 1.65;
            context.beginPath();
            context.ellipse(0, 0, 57, 18, 0, 0, fullTurn);
            context.stroke();
            context.restore();
        }
        const flash = Math.exp(-(((time - 6.65) / .46) ** 2));
        drawSpark(centerX, top, 58 + flash * 51, ignition);
        for (const particle of bursts) {
            const launch = 6.63 + delay + particle.delay;
            const progress = ease(launch, launch + 3, time);
            const fade = progress * (1 - ease(8, 11, time));
            if (!fade) continue;
            const x = centerX + Math.cos(particle.angle) * particle.distance * progress;
            const y = top + 145 + (Math.sin(particle.angle) * particle.distance * .45 + particle.drop) * progress;
            context.globalAlpha = .72 * fade;
            context.fillStyle = particles[particle.tint];
            context.fillRect(x, y, particle.size, particle.size);
        }
    }

    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
    const reveal = ease(7.55 + delay, 7.84 + delay, time);
    const writing = ease(7.55 + delay, 9.64 + delay, time);
    const spark = ease(0, .12, writing) * (1 - ease(.82, 1, writing));
    title.style.opacity = reveal * (1 - scatter);
    title.style.setProperty('--write', writing);
    title.style.setProperty('--spark', spark);
    title.style.setProperty('--flourish', ease(8.85 + delay, 9.92 + delay, time));
    title.style.setProperty('--shine', `${50 + 48 * Math.sin((time - 10) * 1.15)}%`);
    updatePhotos({ time, rotation, centerX, baseY, treeHeight, zoom, scatter, width, height });
    title.style.transform = `translateY(${(1 - reveal) * 18}px)`;
}

if (params.has('t')) {
    document.body.classList.add('capture');
    const time = Number(params.get('t'));
    render(Number.isFinite(time) ? Math.max(0, Math.min(duration, time)) : duration);
} else {
    const status = document.querySelector('#status');
    const effects = document.querySelector('#sky-effects');
    for (const input of effects.querySelectorAll('input')) {
        input.checked = input.value === sky.active;
    }
    const cameraButton = document.querySelector('#camera');
    const preview = document.querySelector('#camera-preview');
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const replayButton = document.querySelector('#replay-opening');
    replayButton.hidden = reduceMotion;
    let time = reduceMotion ? duration : 0;
    let scatter = 0;
    let targetScatter = 0;
    let turn = 0;
    let targetTurn = 0;
    let lastFrame;
    let camera;

    initPhotos(message => {
        time = Math.max(time, 10.5);
        status.textContent = message;
    });

    function setMode(mode) {
        if (isPhotoOpen()) return;
        if (mode === 'focus') {
            if (!focusPhoto()) status.textContent = '先选照片，再捏合手指查看';
            return;
        }
        targetScatter = mode === 'scatter' ? 1 : 0;
        if (mode === 'tree') targetTurn = 0;
        time = Math.max(time, 10.5);
        status.textContent = mode === 'scatter' ? '星云模式 · 握拳聚回圣诞树' : '圣诞树模式 · 张开手掌散成星云';
    }

    document.querySelector('#gather').addEventListener('click', () => setMode('tree'));
    document.querySelector('#scatter').addEventListener('click', () => setMode('scatter'));
    const openingLabels = {
        stars: '星点连线 · 星尘聚成树',
        galaxy: '星臂旋拢 · 银河化成树',
        aurora: '光幕落下 · 极光织成树',
        meteors: '流星接连落地 · 星尘聚成树',
        rose: '心形星尘落下 · 粉金光带聚成树',
    };

    function replayOpening() {
        time = reduceMotion ? duration : 0;
        scatter = targetScatter = 0;
        turn = targetTurn = 0;
        status.textContent = reduceMotion ? '圣诞树模式 · 张开手掌散成星云' : openingLabels[sky.active];
    }

    replayButton.addEventListener('click', replayOpening);
    effects.addEventListener('change', event => {
        sky.select(event.target.value);
        stage.dataset.sky = sky.active;
        replayOpening();
    });

    cameraButton.addEventListener('click', async () => {
        if (camera) {
            camera.stop();
            camera = undefined;
            targetTurn = 0;
            cameraButton.textContent = '开启手势';
            status.textContent = '摄像头已关闭，按钮仍可控制';
            return;
        }

        if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
            status.textContent = '当前浏览器无法访问摄像头，可用 Chrome 打开 HTML 或访问在线版';
            return;
        }

        cameraButton.disabled = true;
        status.textContent = '正在连接摄像头和加载手势模型…';
        try {
            const { startCamera } = await import('./camera.js');
            camera = await startCamera(preview, {
                mode: setMode,
                position: x => { targetTurn = targetScatter * x * 1.2; },
                status: message => { status.textContent = message; },
            });
            cameraButton.textContent = '关闭手势';
            status.textContent = '握拳聚成树 · 张开散成星云 · 捏合看照片';
        } catch (error) {
            console.warn('手势初始化失败', error);
            status.textContent = error.name === 'NotAllowedError'
                ? '未获得摄像头权限，仍可用按钮控制'
                : '摄像头或手势模型暂不可用，仍可用按钮控制';
        } finally {
            cameraButton.disabled = false;
        }
    });

    function resizeCanvas() {
        const pixels = Math.min(width, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 1.5)));
        if (!pixels || canvas.width === pixels) return;
        canvas.width = pixels;
        canvas.height = Math.round(pixels * height / width);
        context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    }

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    function tick(now) {
        const delta = lastFrame === undefined ? 0 : Math.min(.25, (now - lastFrame) / 1000);
        lastFrame = now;
        time += delta;
        const blend = reduceMotion ? 1 : 1 - Math.exp(-3.4 * delta);
        scatter += (targetScatter - scatter) * blend;
        turn += (targetTurn - turn) * blend;
        render(reduceMotion ? duration : time, scatter, turn, reduceMotion ? 1 : delta);
        requestAnimationFrame(tick);
    }

    render(time);
    requestAnimationFrame(tick);
}
