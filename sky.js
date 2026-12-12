const palettes = {
    stars: { ground: ['#7892ee', '#efb76e'], ribbon: ['#ffe1a9', '#c0c8ff'] },
    galaxy: { ground: ['#748cf0', '#d78fce'], ribbon: ['#ffceeb', '#a9ccff'] },
    aurora: { ground: ['#9f75fe', '#e29ee9'], ribbon: ['#fbd0ff', '#91f9df'] },
    meteors: { ground: ['#68afd6', '#f3b88b'], ribbon: ['#ffdbba', '#a4eaff'] },
    rose: {
        ground: ['#d26a9b', '#edaf83'],
        ribbon: ['#ffd9e5', '#ff9fc9'],
        particles: ['#ffe1d4', '#ffc4ca', '#eba9ff', '#ff8bbc', '#fff4ef', '#ffd2ab'],
    },
};

const backdrops = {
    stars: ['#060610', [770, 475, 730, '#1e1742'], [175, 800, 500, '#2c1935']],
    galaxy: ['#040613', [725, 455, 670, '#231a51'], [230, 800, 580, '#301341']],
    aurora: ['#090717', [500, 395, 710, '#211347'], [920, 760, 480, '#261237']],
    meteors: ['#040913', [777, 390, 730, '#10344d'], [200, 880, 530, '#242039']],
    rose: ['#110815', [515, 510, 710, '#421934'], [880, 285, 540, '#2e123a'], [260, 870, 580, '#351b2e']],
};

function makeSurface(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas.getContext('2d');
}

function glow(context, x, y, radius, color) {
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, 'transparent');
    context.fillStyle = gradient;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function paintMilkyWay(context) {
    let seed = 19052;
    function random() {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296;
    }

    function center(x) {
        return 768 - x * .52 + 95 * Math.sin(x * .004);
    }

    context.globalCompositeOperation = 'lighter';
    for (let x = -20; x < 1100; x += 53) {
        const y = center(x);
        glow(context, x, y, 135, '#4e62c913');
        glow(context, x, y - 77, 123, '#d351ac12');
        glow(context, x, y + 57, 140, '#536ac91a');
    }

    for (let i = 0; i < 12500; i++) {
        const x = random() * 1080;
        const spread = (random() + random() + random() - 1.5) * 287;
        const y = center(x) + spread;
        const dust = 13 + 26 * Math.sin(x * .017);
        if (Math.abs(spread - dust) < 21 && random() < .72) continue;
        const tint = random();
        const size = .55 + random() ** 4 * 2.6;
        context.globalAlpha = .11 + .49 * random() ** 2;
        context.fillStyle = tint < .30 ? '#eca2d6' : tint < .67 ? '#85a5ed' : '#f0e2f8';
        context.fillRect(x, y, size, size);
    }
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
}

function lightColumn(color) {
    const context = makeSurface(56, 260);
    const vertical = context.createLinearGradient(0, 0, 0, 260);
    vertical.addColorStop(0, color + '00');
    vertical.addColorStop(.36, color + '10');
    vertical.addColorStop(.65, color + '47');
    vertical.addColorStop(.84, color + '94');
    vertical.addColorStop(.94, color + 'c5');
    vertical.addColorStop(1, color + '00');
    context.fillStyle = vertical;
    context.fillRect(0, 0, 56, 260);
    const edge = context.createLinearGradient(0, 0, 56, 0);
    edge.addColorStop(0, '#0000');
    edge.addColorStop(.5, '#000');
    edge.addColorStop(1, '#0000');
    context.globalCompositeOperation = 'destination-in';
    context.fillStyle = edge;
    context.fillRect(0, 0, 56, 260);
    return context.canvas;
}

function paintAurora(context, time, columns, weight) {
    const phase = time * .32;
    const curtains = [
        { y: 345, lift: 170, sway: .4, opacity: .19, slope: -.20, tint: 0 },
        { y: 498, lift: 292, sway: 2.5, opacity: .32, slope: -.24, tint: 1 },
        { y: 620, lift: 242, sway: 4.2, opacity: .23, slope: .14, tint: 2 },
    ];
    context.globalCompositeOperation = 'lighter';
    for (const curtain of curtains) {
        for (let x = -54; x < 1134; x += 7) {
            const bend = x * .006 + phase + curtain.sway;
            const y = curtain.y + (x - 540) * curtain.slope
                + 82 * Math.sin(bend) + 35 * Math.sin(x * .013 - phase * .8 + curtain.sway);
            const fold = .55 + .45 * Math.sin(x * .028 + 1.4 * Math.sin(bend));
            const length = curtain.lift * (.72 + .37 * fold);
            const fade = Math.max(0, Math.min(1, (x + 55) / 110, (1135 - x) / 120));
            context.globalAlpha = weight * curtain.opacity * (.46 + .50 * fold) * fade;
            const column = columns[curtain.tint];
            context.drawImage(column, x - 17, y - length, 34, length);
        }
    }
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
}

const meteors = [
    [1020, 112, 0.1], [845, 215, 1.3], [1190, 400, 2.4], [617, 170, 3.5],
    [1010, 535, 4.7], [638, 355, 5.8], [1135, 268, 6.6], [810, 610, 7.35],
];

function paintMeteors(context, time, weight) {
    context.globalCompositeOperation = 'lighter';
    for (const [startX, startY, offset] of meteors) {
        const age = (time + offset) % 8.4;
        if (age > 1.2) continue;
        const progress = age / 1.2;
        const x = startX - 445 * progress;
        const y = startY + 220 * progress;
        const tail = 35 + 128 * Math.sin(progress * Math.PI);
        const gradient = context.createLinearGradient(x, y, x + tail, y - tail * .495);
        gradient.addColorStop(0, '#f7ffff');
        gradient.addColorStop(.16, '#a8d7ff');
        gradient.addColorStop(1, '#7399fb00');
        context.globalAlpha = weight * Math.sin(progress * Math.PI) ** .7;
        context.strokeStyle = gradient;
        context.lineWidth = 2.1;
        context.beginPath();
        context.moveTo(x, y);
        context.lineTo(x + tail, y - tail * .495);
        context.stroke();
        glow(context, x, y, 16, '#c4edff88');
    }
    context.globalAlpha = 1;
    context.globalCompositeOperation = 'source-over';
}

export function createSky(width, height, initial) {
    const surfaces = new Map();
    const columns = ['#653aff', '#c35dff', '#6df8d7'].map(lightColumn);
    const weights = new Map();
    let active = Object.hasOwn(palettes, initial) ? initial : 'aurora';
    weights.set(active, 1);

    function getBackdrop(effect) {
        if (!surfaces.has(effect)) {
            const context = makeSurface(width, height);
            const [fill, ...lights] = backdrops[effect];
            context.fillStyle = fill;
            context.fillRect(0, 0, width, height);
            lights.forEach(light => glow(context, ...light));
            if (effect === 'galaxy') paintMilkyWay(context);
            surfaces.set(effect, context.canvas);
        }
        return surfaces.get(effect);
    }

    return {
        get active() { return active; },
        get palette() { return palettes[active]; },
        select(effect) {
            if (!Object.hasOwn(palettes, effect)) return;
            active = effect;
            if (!weights.has(effect)) weights.set(effect, 0);
        },
        draw(context, time, delta) {
            let sum = 0;
            const mix = 1 - Math.exp(-7 * delta);
            for (const [effect, previous] of weights) {
                const weight = previous + ((effect === active ? 1 : 0) - previous) * mix;
                if (effect !== active && weight < .003) {
                    weights.delete(effect);
                    continue;
                }
                context.globalAlpha = sum ? weight / (sum + weight) : 1;
                context.drawImage(getBackdrop(effect), 0, 0);
                weights.set(effect, weight);
                sum += weight;
            }
            context.globalAlpha = 1;
            const weight = weights.get(active);
            if (active === 'aurora' || active === 'meteors') {
                context.save();
                if (active === 'aurora') paintAurora(context, time, columns, weight);
                else paintMeteors(context, time, weight);
                context.restore();
            }
        },
    };
}
