// Material Factory - Centralized material creation
class MaterialFactory {
    static createStandardMaterial(color, options = {}) {
        const defaults = {
            color,
            metalness: 0.5,
            roughness: 0.5
        };
        return new THREE.MeshStandardMaterial({ ...defaults, ...options });
    }

    static createPhysicalMaterial(color, options = {}) {
        const defaults = {
            color,
            metalness: 0.1,
            roughness: 0.2,
            clearcoat: 1.0
        };
        return new THREE.MeshPhysicalMaterial({ ...defaults, ...options });
    }

    static createBasicMaterial(color, options = {}) {
        return new THREE.MeshBasicMaterial({ color, ...options });
    }

    // Predefined materials
    static getGoldMaterial() {
        return this.createStandardMaterial(CONFIG.colors.gold, {
            metalness: 0.8,
            roughness: 0.2
        });
    }

    static getGreenMaterial() {
        return this.createStandardMaterial(CONFIG.colors.green, {
            roughness: 0.8
        });
    }

    static getRedMaterial() {
        return this.createPhysicalMaterial(CONFIG.colors.red);
    }

    static getBlueMaterial() {
        return this.createStandardMaterial(CONFIG.colors.blue, {
            metalness: 0.5,
            roughness: 0.4
        });
    }

    static getDustMaterial() {
        return this.createBasicMaterial(CONFIG.colors.cream, {
            transparent: true,
            opacity: 0.6
        });
    }

    static getStarMaterial() {
        return this.createStandardMaterial(CONFIG.colors.gold, {
            emissive: 0x442200,
            roughness: 0.1,
            metalness: 1.0
        });
    }

    static getLeafMaterial() {
        return this.createStandardMaterial(CONFIG.colors.green, {
            roughness: 0.8,
            flatShading: true
        });
    }

    static createCandyCaneMaterial() {
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 64, 64);

        ctx.fillStyle = '#ff0000';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(32, 0);
        ctx.lineTo(0, 32);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(64, 64);
        ctx.lineTo(32, 64);
        ctx.lineTo(64, 32);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(32, 0);
        ctx.lineTo(64, 0);
        ctx.lineTo(0, 64);
        ctx.lineTo(0, 32);
        ctx.fill();

        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(1, 4);

        return new THREE.MeshStandardMaterial({
            map: tex,
            roughness: 0.2
        });
    }
}
