const limit = 12;
const layer = document.querySelector('#photo-layer');
const picker = document.querySelector('#photo-files');
const clear = document.querySelector('#clear-photos');
const dialog = document.querySelector('#photo-dialog');
const enlarged = dialog.querySelector('img');
const photos = [];
let selection = 0;
let hovered = null;

layer.addEventListener('pointerover', event => {
    if (event.pointerType === 'mouse') hovered = event.target.closest('.ornament');
});
layer.addEventListener('pointerout', event => {
    if (!hovered?.contains(event.relatedTarget)) hovered = null;
});

document.querySelector('#choose-photos').addEventListener('click', () => picker.click());

function openPhoto(photo) {
    enlarged.src = photo.image.src;
    enlarged.alt = photo.image.alt;
    if (!dialog.open) dialog.showModal();
}

dialog.addEventListener('close', () => enlarged.removeAttribute('src'));

function clearPhotos() {
    if (dialog.open) dialog.close();
    for (const photo of photos) URL.revokeObjectURL(photo.image.src);
    photos.length = 0;
    hovered = null;
    layer.replaceChildren();
    clear.hidden = true;
}

function loadPhoto(file) {
    return new Promise(resolve => {
        const image = new Image();
        image.alt = file.name;
        const url = URL.createObjectURL(file);
        image.onload = () => resolve(image);
        image.onerror = () => {
            URL.revokeObjectURL(url);
            resolve(null);
        };
        image.src = url;
    });
}

export function initPhotos(onChange) {
    clear.addEventListener('click', () => {
        selection++;
        clearPhotos();
        onChange('已清空照片');
    });

    picker.addEventListener('change', async () => {
        const files = Array.from(picker.files);
        picker.value = '';
        if (!files.length) return;

        const request = ++selection;
        const images = (await Promise.all(files.slice(0, limit).map(loadPhoto))).filter(Boolean);
        if (request !== selection) {
            images.forEach(image => URL.revokeObjectURL(image.src));
            return;
        }
        if (!images.length) {
            onChange('这些照片无法读取，请选择 JPG、PNG 或 WebP 图片');
            return;
        }

        clearPhotos();
        images.forEach((image, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'ornament';
            button.hidden = true;
            button.setAttribute('aria-label', `查看照片 ${index + 1}，${image.alt}`);
            button.append(image);
            const photo = { button, image, x: 0, y: 0, depth: 0 };
            button.addEventListener('click', () => openPhoto(photo));
            photos.push(photo);
            layer.append(button);
        });
        clear.hidden = false;
        const skipped = files.length - images.length;
        const count = `已挂上 ${images.length} 张照片${skipped ? `，跳过 ${skipped} 张` : ''}`;
        onChange(`${count} · 点击照片或捏合手指查看`);
    });
}

export function updatePhotos({ time, rotation, centerX, baseY, treeHeight, zoom, scatter, width, height }) {
    photos.forEach((photo, index) => {
        if (photo.button === hovered || photo.button === document.activeElement) return;
        const level = .14 + .67 * (index + .5) / photos.length;
        const angle = index * 2.399963 + rotation + scatter * 1.3;
        const radius = 330 * (1 - level) ** .84 * (1 - scatter) + (195 + index % 4 * 60) * scatter;
        const depth = Math.sin(angle);
        const lift = (level * treeHeight) * (1 - scatter) + (150 + index % 6 * 100) * scatter;
        const scale = zoom * (1 + depth * radius / 2000);
        photo.x = centerX + Math.cos(angle) * radius * scale;
        photo.y = baseY + (depth * radius * .25 - lift) * scale;
        photo.depth = depth;
        photo.button.hidden = time < 2.2 + level * 4.1;
        photo.button.style.left = `${photo.x / width * 100}%`;
        photo.button.style.top = `${photo.y / height * 100}%`;
        photo.button.style.zIndex = Math.round((depth + 1) * 10);
        photo.button.style.opacity = .48 + (depth + 1) * .26;
        photo.button.style.setProperty('--tilt', `${Math.cos(angle) * 12}deg`);
        photo.button.style.setProperty('--photo-scale', .85 + (depth + 1) * .16);
    });
}

export function focusPhoto() {
    if (dialog.open) return true;
    const visible = photos.filter(photo => !photo.button.hidden);
    if (!visible.length) return false;
    const closest = visible.reduce((front, photo) => photo.depth > front.depth ? photo : front);
    openPhoto(closest);
    return true;
}

export function isPhotoOpen() {
    return dialog.open;
}
