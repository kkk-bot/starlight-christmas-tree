export const impactTime = 1.62;
const entryTime = .14;

function unit(value) {
    return Math.min(1, Math.max(0, value));
}

function meteorPosition(progress, x, y, direction) {
    return {
        x: x + direction * (1 - progress) * (650 - 230 * progress),
        y: y - (1 - progress) * (1015 + 65 * progress),
    };
}

function flare(context, x, y, radius, tint, opacity) {
    const light = context.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, '#fffdf7');
    light.addColorStop(.13, tint);
    light.addColorStop(1, 'transparent');
    context.globalAlpha = opacity;
    context.fillStyle = light;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawMeteor(context, time, x, y, [core, edge], direction) {
    const travel = unit((time - entryTime) / (impactTime - entryTime));
    const active = travel ** .76;
    const head = meteorPosition(active, x, y, direction);
    const visible = unit(travel * 10);
    const tail = context.createLinearGradient(head.x, head.y, head.x + 195 * direction, head.y - 300);
    tail.addColorStop(0, '#fffdf6');
    tail.addColorStop(.15, core);
    tail.addColorStop(.55, edge);
    tail.addColorStop(1, 'transparent');
    const trailLength = .29;

    for (const [width, opacity] of [[27, .14], [11, .32], [3.8, .98]]) {
        context.beginPath();
        for (let index = 0; index <= 24; index++) {
            const point = meteorPosition(Math.max(0, active - trailLength * index / 24), x, y, direction);
            if (index === 0) context.moveTo(point.x, point.y);
            else context.lineTo(point.x, point.y);
        }
        context.lineCap = 'round';
        context.lineWidth = width;
        context.strokeStyle = tail;
        context.globalAlpha = visible * opacity;
        context.stroke();
    }

    for (let index = 0; index < 82; index++) {
        const offset = (index * .037) % .39;
        if (offset > active) continue;
        const spark = meteorPosition(active - offset, x, y, direction);
        const spread = offset * 190;
        context.globalAlpha = visible * (1 - offset / .4) * (.52 + .42 * Math.sin(index * 5 + time * 16) ** 2);
        context.fillStyle = index % 2 ? edge : core;
        context.fillRect(
            spark.x + Math.sin(index * 37) * spread,
            spark.y + Math.cos(index * 53) * spread,
            1.5 + 3.4 * (1 - offset / .4) ** 2,
            1.5 + 2.9 * (1 - offset / .4),
        );
    }
    flare(context, head.x, head.y, 37, core, visible);
    context.fillStyle = '#fffdf9';
    context.fillRect(head.x - 2, head.y - 2, 4, 4);
}

function drawImpact(context, time, x, y, [core, edge]) {
    const elapsed = time - impactTime;
    const expand = unit(elapsed / 1.48);
    const spread = 1 - (1 - expand) ** 2;
    const radius = 11 + 478 * spread;
    const fade = (1 - expand) ** 1.6;
    for (const [width, color, intensity] of [[23, edge, .17], [8, core, .39], [2, '#fff5ef', .72]]) {
        context.beginPath();
        context.ellipse(x, y, radius, radius * .355, 0, 0, Math.PI * 2);
        context.strokeStyle = color;
        context.lineWidth = width;
        context.globalAlpha = fade * intensity;
        context.stroke();
    }
    for (let index = 0; index < 150; index++) {
        const scale = .68 + ((index * 13) % 29) / 55;
        const angle = index * 2.399963;
        const distance = radius * scale;
        const hop = Math.sin(expand * Math.PI) * (12 + (index % 22) * 2.2);
        context.globalAlpha = fade * (.38 + (index % 5) * .12);
        context.fillStyle = index % 3 ? core : edge;
        context.fillRect(x + Math.cos(angle) * distance, y + Math.sin(angle) * distance * .355 - hop, 2.2, 2.2);
    }
    flare(context, x, y, 62 + 120 * spread, core, .81 * Math.exp(-elapsed * 5.4));
}

function drawConstellation(context, time, x, y, [core, edge]) {
    const nodes = [
        [0, -638], [-126, -421], [-55, -427], [-225, -232], [-118, -245],
        [-313, -45], [313, -45], [118, -245], [225, -232], [55, -427], [126, -421], [0, -638],
    ];
    const appear = unit((time - .22) / 1.26) * (nodes.length - 1);
    const fade = 1 - unit((time - 1.8) / 1.1);
    context.lineJoin = 'round';

    for (const [lineWidth, color, alpha] of [[8, edge, .22], [1.7, core, .86]]) {
        context.beginPath();
        context.moveTo(x + nodes[0][0], y + nodes[0][1]);
        for (let index = 1; index <= Math.ceil(appear); index++) {
            const [fromX, fromY] = nodes[index - 1];
            const [toX, toY] = nodes[index];
            const step = unit(appear - index + 1);
            context.lineTo(x + fromX + (toX - fromX) * step, y + fromY + (toY - fromY) * step);
        }
        context.globalAlpha = fade * alpha;
        context.lineWidth = lineWidth;
        context.strokeStyle = color;
        context.stroke();
    }
    nodes.slice(0, -1).forEach(([dx, dy], index) => {
        const glow = unit((appear - index + 1) * .87) * fade;
        if (glow > 0) flare(context, x + dx, y + dy, index ? 21 : 38, core, glow);
    });
}

function drawGalaxy(context, time, x, y, [core, edge]) {
    const arrival = unit((time - .12) / 1.86);
    const fade = unit(arrival * 7) * (1 - unit((time - 1.93) / 1.13));
    const contraction = 1 - .74 * arrival ** 2;
    const centerY = y - 380 * (1 - arrival) ** 1.55;

    for (let index = 0; index < 1770; index++) {
        const distance = ((index * 89) % 1771) / 1770;
        const arm = index % 3 * Math.PI * 2 / 3;
        const radius = (32 + 550 * distance) * contraction;
        const angle = arm + distance * 5.7 + time * 1.52 + Math.sin(index * 29) * .46;
        const pointX = Math.cos(angle) * radius;
        const pointY = Math.sin(angle) * radius * .51;
        const size = 1 + (1 - distance) * ((index % 19) / 8);
        context.globalAlpha = fade * (.23 + (1 - distance) * .47);
        context.fillStyle = index % 4 ? edge : core;
        context.fillRect(x + pointX, centerY + pointY + pointX * .27, size, size);
    }
    flare(context, x, centerY, 59 + 28 * arrival, core, fade * .78);
}

function drawAuroraDescent(context, time, x, y, [core, edge]) {
    const progress = unit((time - .17) / 1.7);
    const fade = unit(progress * 8) * (1 - unit((time - 1.92) / 1.1));
    const span = 570 * (1 - progress ** 2) + 15;
    const center = y - 735 * (1 - progress) ** 1.08;
    for (let band = 0; band < 3; band++) {
        for (let thread = 0; thread < 108; thread++) {
            const position = (thread / 107) * 2 - 1;
            const wave = Math.sin(position * 5 + time * 2.8 + band) * (62 - 44 * progress);
            const columnX = x + position * span + band * 8;
            const foot = center + wave + band * 26 * (1 - progress);
            const length = (114 + 62 * Math.cos(position * 7 + band)) * (1 - progress * .5);
            const column = context.createLinearGradient(0, foot - length, 0, foot);
            column.addColorStop(0, 'transparent');
            column.addColorStop(.60, band === 1 ? core : edge);
            column.addColorStop(1, 'transparent');
            context.globalAlpha = fade * (1 - Math.abs(position) ** 2) * (.14 + .17 * Math.sin(thread * 1.28) ** 2);
            context.fillStyle = column;
            context.fillRect(columnX - 5, foot - length, 10, length);
        }
    }
    flare(context, x, center - 14, 42, core, fade * progress * .78);
}

const shower = [
    [-.35, -150, -15, -1],
    [-.17, 112, -9, 1],
    [0, 0, 0, 1],
    [.17, -82, -22, -1],
];

function drawMeteorShower(context, time, x, y, palette) {
    for (const [delay, offsetX, offsetY, direction] of shower) {
        const local = time - delay;
        if (local <= entryTime || local > impactTime + 1.48) continue;
        if (local < impactTime) drawMeteor(context, local, x + offsetX, y + offsetY, palette, direction);
        else drawImpact(context, local, x + offsetX, y + offsetY, palette);
    }
}

const heartParticles = Array.from({ length: 560 }, (_, index) => {
    const angle = index * Math.PI * 2 / 560;
    const x = 16 * Math.sin(angle) ** 3;
    const y = 13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle);
    return {
        x, y,
        drift: Math.sin(index * 31) * 18,
        depth: Math.sin(index * 11.2),
    };
});

function drawRoseHeart(context, time, x, y, [core, edge]) {
    const growth = unit((time - .12) / 1.1);
    const fall = unit((time - 1.37) / 1.36);
    const scale = (8 + 13 * growth) * (1 - .77 * fall);
    const centerY = y - 501 * (1 - fall ** 1.36);
    const fade = 1 - fall ** 3;
    const pulse = 1 + .018 * Math.sin(time * 8);

    for (let index = 0; index < heartParticles.length * growth; index++) {
        const point = heartParticles[index];
        const px = x + point.x * scale * pulse + point.drift * (1 + fall * 2);
        const py = centerY - point.y * scale + point.depth * 19 * (1 + fall * 3);
        const gleam = .48 + .5 * Math.sin(time * 4.4 + index * 2) ** 2;
        context.globalAlpha = fade * gleam * (.32 + .5 * (point.depth + 1) / 2);
        context.fillStyle = index % 4 ? edge : core;
        const size = 1.2 + (index % 12) / 7;
        context.fillRect(px, py, size, size);
        if (index % 43 === 0) flare(context, px, py, 14 + gleam * 15, core, fade * gleam * .8);
    }
    const light = unit((time - 2.27) / .4) * (1 - unit((time - 2.75) / .47));
    if (light > 0) flare(context, x, y, 145, edge, light * .67);
}

const openings = {
    stars: drawConstellation,
    galaxy: drawGalaxy,
    aurora: drawAuroraDescent,
    meteors: drawMeteorShower,
    rose: drawRoseHeart,
};

// Horizontal spread and rotation at the start of the climb. All presets reach the same tree shape.
export const growth = {
    stars: { radius: .78, twist: .52, sway: 0 },
    galaxy: { radius: 1.58, twist: 7.2, sway: 0 },
    aurora: { radius: .43, twist: 1.55, sway: 95 },
    meteors: { radius: .15, twist: 4.2, sway: 0 },
    rose: { radius: .59, twist: 3.7, sway: 42, delay: .56 },
};

export function drawOpening(context, effect, time, x, y, palette) {
    if (time > impactTime + 1.65) return;
    context.save();
    openings[effect](context, time, x, y, palette);
    context.restore();
}
