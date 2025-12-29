// Particle Class - Manages individual particle behavior
class Particle {
    constructor(mesh, type = 'DECORATION') {
        this.mesh = mesh;
        this.type = type; // 'DECORATION', 'DUST', 'PHOTO', 'LEAF', 'STAR'
        this.baseScale = mesh.scale.clone();

        // Physics/Motion state
        this.targetPosition = new THREE.Vector3();
        this.targetRotation = new THREE.Euler();
        this.targetScale = new THREE.Vector3();

        // Scatter mode specific
        this.scatterVelocity = new THREE.Vector3(
            (Math.random() - 0.5) * 0.02,
            (Math.random() - 0.5) * 0.02,
            (Math.random() - 0.5) * 0.02
        );
        this.scatterRotationSpeed = {
            x: (Math.random() - 0.5) * 0.05,
            y: (Math.random() - 0.5) * 0.05
        };
    }

    update(dt, mode) {
        // Lerp position
        this.mesh.position.lerp(this.targetPosition, CONFIG.animation.lerpFactor);

        // Lerp scale
        this.mesh.scale.lerp(this.targetScale, CONFIG.animation.lerpFactor);

        // Rotation logic
        if (mode === MODES.SCATTER) {
            this.mesh.rotation.x += this.scatterRotationSpeed.x;
            this.mesh.rotation.y += this.scatterRotationSpeed.y;
        } else {
            this.mesh.rotation.x += (this.targetRotation.x - this.mesh.rotation.x) * CONFIG.animation.lerpFactor;
            this.mesh.rotation.y += (this.targetRotation.y - this.mesh.rotation.y) * CONFIG.animation.lerpFactor;
            this.mesh.rotation.z += (this.targetRotation.z - this.mesh.rotation.z) * CONFIG.animation.lerpFactor;
        }
    }

    // Clean up resources
    dispose() {
        if (this.mesh.geometry) this.mesh.geometry.dispose();
        if (this.mesh.material) {
            if (Array.isArray(this.mesh.material)) {
                this.mesh.material.forEach(mat => mat.dispose());
            } else {
                this.mesh.material.dispose();
            }
        }
    }
}
