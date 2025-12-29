// Application Configuration
const CONFIG = {
    colors: {
        gold: 0xd4af37,
        cream: 0xfceea7,
        green: 0x0f4d19,
        red: 0x8a0303,
        blue: 0x0000ff,
        orange: 0xffa500
    },

    particles: {
        mainCount: 900,
        leafCount: 4000,
        dustCount: 2000,
        scatterRadiusMin: 8,
        scatterRadiusMax: 20
    },

    tree: {
        maxRadius: 14,
        height: 45,
        starSize: 1.5
    },

    camera: {
        fov: 60,
        near: 0.1,
        far: 1000,
        defaultPosition: { x: 0, y: 2, z: 50 }
    },

    lights: {
        ambient: { color: 0xffffff, intensity: 0.6 },
        inner: { color: 0xffa500, intensity: 2, distance: 50 },
        spotGold: { color: 0xd4af37, intensity: 1.2, angle: Math.PI / 4, penumbra: 0.5 },
        spotBlue: { color: 0x0000ff, intensity: 0.6, angle: Math.PI / 4, penumbra: 0.5 }
    },

    postProcessing: {
        bloom: {
            strength: 0.45,
            radius: 0.4,
            threshold: 0.7
        }
    },

    renderer: {
        toneMapping: THREE.ReinhardToneMapping,
        toneMappingExposure: 2.2
    },

    gestures: {
        cooldown: 800, // ms
        pinchThreshold: 0.05,
        fistThreshold: 0.25,
        openHandThreshold: 0.4
    },

    upload: {
        maxFileSize: 5 * 1024 * 1024, // 5MB
        allowedTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'],
        maxFiles: 20
    },

    animation: {
        lerpFactor: 0.05,
        rotationSpeed: 0.001
    }
};

const MODES = {
    TREE: 'tree',
    SCATTER: 'scatter',
    FOCUS: 'focus'
};

const STATE = {
    mode: MODES.TREE,
    targetRotation: { x: 0, y: 0 },
    focusTarget: null
};
