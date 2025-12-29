// Gesture Recognition Manager
class GestureManager {
    constructor(app) {
        this.app = app;
        this.handLandmarker = null;
        this.lastVideoTime = 0;
        this.lastGestureTime = 0;
        this.video = document.getElementById('webcam');
    }

    async init() {
        try {
            const hint = document.querySelector('.hint-text');
            let loadingSpan = this.createLoadingIndicator(hint);

            // Import HandLandmarker
            const { HandLandmarker, FilesetResolver } = await import(
                "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/+esm"
            ).catch(() => window.vision);

            // Resolve Model Path
            let modelPath = await this.resolveModelPath();

            // Initialize WASM
            const visionTasks = await FilesetResolver.forVisionTasks(
                "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
            );

            // Create Landmarker
            this.handLandmarker = await HandLandmarker.createFromOptions(visionTasks, {
                baseOptions: {
                    modelAssetPath: modelPath,
                    delegate: "GPU"
                },
                runningMode: "VIDEO",
                numHands: 1
            });

            await this.startWebcam();
            console.log("CV Initialized");

            // Update indicator
            if (loadingSpan) {
                loadingSpan.innerHTML = "<br>(CV Ready: Use Hand Gestures)";
                setTimeout(() => loadingSpan.remove(), 5000);
            }

        } catch (error) {
            this.handleInitError(error);
        }
    }

    createLoadingIndicator(hint) {
        let loadingSpan = document.getElementById('cv-loading');
        if (!loadingSpan && hint) {
            loadingSpan = document.createElement('span');
            loadingSpan.id = 'cv-loading';
            loadingSpan.style.color = '#00ffff';
            loadingSpan.innerHTML = "<br>(Initializing Camera...)";
            hint.appendChild(loadingSpan);
        }
        return loadingSpan;
    }

    async resolveModelPath() {
        let modelPath = `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`;

        if (window.handLandmarkerData) {
            try {
                const base64Content = window.handLandmarkerData.split(',')[1] || window.handLandmarkerData;
                const byteCharacters = atob(base64Content);
                const byteNumbers = new Array(byteCharacters.length);
                for (let i = 0; i < byteCharacters.length; i++) {
                    byteNumbers[i] = byteCharacters.charCodeAt(i);
                }
                const byteArray = new Uint8Array(byteNumbers);
                const blob = new Blob([byteArray], { type: 'application/octet-stream' });
                modelPath = URL.createObjectURL(blob);
                console.log("Using Local Model Blob");
            } catch (e) {
                console.warn("Failed to create model blob", e);
            }
        }

        return modelPath;
    }

    async startWebcam() {
        const constraints = { video: { width: 640, height: 480 } };
        try {
            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            this.video.srcObject = stream;
            await new Promise(resolve => {
                this.video.addEventListener('loadeddata', resolve, { once: true });
            });
            this.predictWebcam();
        } catch (e) {
            console.warn("Webcam access denied:", e);
            throw new Error("Webcam access required for gesture control");
        }
    }

    async predictWebcam() {
        if (!this.handLandmarker || !this.video) return;

        if (this.video.currentTime !== this.lastVideoTime) {
            this.lastVideoTime = this.video.currentTime;
            try {
                const result = this.handLandmarker.detectForVideo(this.video, performance.now());
                this.processGestures(result);
            } catch (e) {
                // Ignore runtime errors
            }
        }
        requestAnimationFrame(() => this.predictWebcam());
    }

    processGestures(result) {
        if (!result.landmarks || result.landmarks.length === 0) return;

        const lm = result.landmarks[0];
        const wrist = lm[0];
        const thumbTip = lm[4];
        const indexTip = lm[8];
        const middleTip = lm[12];
        const ringTip = lm[16];
        const pinkyTip = lm[20];

        // 1. Rotation Logic
        const targetRotY = (lm[9].x - 0.5) * 2.5;
        const targetRotX = (lm[9].y - 0.5) * 2.5;

        STATE.targetRotation.x = targetRotX;
        STATE.targetRotation.y = targetRotY;

        // 2. Gesture Recognition
        const pinchDist = Utils.distance(thumbTip, indexTip);

        const tips = [indexTip, middleTip, ringTip, pinkyTip];
        let avgTipDist = 0;
        tips.forEach(tip => avgTipDist += Utils.distance(tip, wrist));
        avgTipDist /= 4;

        // Gesture States
        const isPinch = pinchDist < CONFIG.gestures.pinchThreshold;
        const isFist = avgTipDist < CONFIG.gestures.fistThreshold;
        const isOpen = avgTipDist > CONFIG.gestures.openHandThreshold;

        // Mode Switching with Cooldown
        const now = performance.now();
        if (now - this.lastGestureTime < CONFIG.gestures.cooldown) return;

        let newMode = null;

        if (isPinch) {
            newMode = MODES.FOCUS;
        } else if (isOpen) {
            newMode = MODES.SCATTER;
        } else if (isFist) {
            newMode = MODES.TREE;
        }

        if (newMode && newMode !== STATE.mode) {
            this.app.updateLayout(newMode);
            this.lastGestureTime = now;
            this.showGestureFeedback(newMode);
        }
    }

    showGestureFeedback(mode) {
        const hint = document.querySelector('.hint-text');
        const modeName = mode === MODES.FOCUS ? "FOCUS (Pinch)" :
            (mode === MODES.SCATTER ? "SCATTER (Open Hand)" : "TREE (Fist)");

        if (hint) {
            let status = document.getElementById('gesture-status');
            if (!status) {
                status = document.createElement('div');
                status.id = 'gesture-status';
                hint.appendChild(status);
            }
            status.innerText = `Detected: ${modeName}`;

            // Flash effect
            status.style.opacity = '1';
            setTimeout(() => status.style.opacity = '0.7', 200);
        }
    }

    handleInitError(error) {
        console.warn("CV Init Failed:", error);
        const hint = document.querySelector('.hint-text');
        const loadingSpan = document.getElementById('cv-loading');
        if (loadingSpan) loadingSpan.remove();

        if (hint && !hint.innerText.includes('Mouse Only')) {
            if (error.message && error.message.includes('fetch')) {
                hint.innerHTML += "<br><span style='color:#ffaa00'>(Browser Blocked AI - Using Mouse Mode)</span>";
            } else if (error.message && error.message.includes('Webcam')) {
                hint.innerHTML += "<br><span style='color:#ffaa00'>(Webcam Required - Using Mouse Mode)</span>";
            } else {
                hint.innerHTML += "<br><span style='color:#ffaa00'>(CV Error - Mouse Only)</span>";
            }
        }
    }
}
