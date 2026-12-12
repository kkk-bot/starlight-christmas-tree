const cdn = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3';
const thresholds = {
    fistExtensionRatio: 1.5,
    openExtensionRatio: 1.7,
    pinchRatio: .35,
    minHandSize: .02,
};
const model = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

export function classifyHand(landmarks) {
    if (!landmarks) return null;

    const wrist = landmarks[0];
    const center = landmarks[9];
    const size = distance(wrist, center);
    if (size < thresholds.minHandSize) return null;

    const extension = [8, 12, 16, 20]
        .reduce((sum, index) => sum + distance(wrist, landmarks[index]), 0) / (4 * size);
    const pinch = distance(landmarks[4], landmarks[8]) / size;
    if (extension < thresholds.fistExtensionRatio) return { mode: 'tree', x: 0 };
    if (pinch < thresholds.pinchRatio) return { mode: 'focus', x: 0 };
    if (extension > thresholds.openExtensionRatio) {
        return { mode: 'scatter', x: (0.5 - center.x) * 2 };
    }
    return null;
}

export async function startCamera(video, events) {
    const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
    });
    let detector;
    let frame;
    let lastVideoTime = -1;
    let lastScan = -Infinity;
    let candidate;
    let candidateSince = 0;
    let emitted;
    let errors = 0;

    function stop() {
        cancelAnimationFrame(frame);
        stream.getTracks().forEach(track => track.stop());
        video.srcObject = null;
        video.hidden = true;
        detector?.close();
    }

    try {
        const { FilesetResolver, HandLandmarker } = await import(`${cdn}/+esm`);
        const files = await FilesetResolver.forVisionTasks(`${cdn}/wasm`);
        detector = await HandLandmarker.createFromOptions(files, {
            baseOptions: { modelAssetPath: model },
            runningMode: 'VIDEO',
            numHands: 1,
        });
        video.srcObject = stream;
        await video.play();
        video.hidden = false;
    } catch (error) {
        stop();
        throw error;
    }

    function scan(now) {
        frame = requestAnimationFrame(scan);
        if (video.readyState < 2 || video.currentTime === lastVideoTime || now - lastScan < 65) return;
        lastVideoTime = video.currentTime;
        lastScan = now;

        let hand;
        try {
            hand = classifyHand(detector.detectForVideo(video, now).landmarks[0]);
            errors = 0;
        } catch (error) {
            if (++errors === 15) events.status('识别暂时中断，仍可用按钮控制');
            return;
        }

        if (hand?.mode !== candidate) {
            candidate = hand?.mode;
            candidateSince = now;
        }
        if (!hand) {
            emitted = undefined;
            return;
        }
        if (now - candidateSince < 110) return;
        if (emitted !== hand.mode) {
            emitted = hand.mode;
            events.mode(hand.mode);
        }
        events.position(hand.x);
    }

    frame = requestAnimationFrame(scan);
    return { stop };
}
