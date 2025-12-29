// Main Application Class
class App {
    constructor() {
        this.particles = [];
        this.photos = [];
        this.container = document.getElementById('canvas-container');
        this.clock = new THREE.Clock();
        this.gestureManager = null;

        try {
            this.initThree();
            this.initContent();
            this.initGestureManager();
            this.initEvents();
            this.animate();

            // Remove Loader
            setTimeout(() => {
                const loader = document.getElementById('loader');
                if (loader) {
                    loader.style.opacity = '0';
                    setTimeout(() => loader.remove(), 800);
                }
            }, 2000);
        } catch (e) {
            Utils.showError("Initialization Error: " + e.message);
            console.error(e);
        }
    }

    initThree() {
        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.toneMapping = CONFIG.renderer.toneMapping;
        this.renderer.toneMappingExposure = CONFIG.renderer.toneMappingExposure;
        this.renderer.outputEncoding = THREE.sRGBEncoding;
        this.container.appendChild(this.renderer.domElement);

        // Scene
        this.scene = new THREE.Scene();

        // Camera
        const { fov, near, far, defaultPosition } = CONFIG.camera;
        this.camera = new THREE.PerspectiveCamera(fov, window.innerWidth / window.innerHeight, near, far);
        this.camera.position.set(defaultPosition.x, defaultPosition.y, defaultPosition.z);

        // Environment
        const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
        this.scene.environment = pmremGenerator.fromScene(new THREE.RoomEnvironment(), 0.04).texture;

        // Lights
        this.initLights();

        // Group for all content
        this.mainGroup = new THREE.Group();
        this.scene.add(this.mainGroup);

        // Post-Processing
        this.initPostProcessing();
    }

    initLights() {
        const { ambient, inner, spotGold, spotBlue } = CONFIG.lights;

        // Ambient Light
        const ambientLight = new THREE.AmbientLight(ambient.color, ambient.intensity);
        this.scene.add(ambientLight);

        // Inner Light
        const innerLight = new THREE.PointLight(inner.color, inner.intensity, inner.distance);
        innerLight.position.set(0, 10, 0);
        this.scene.add(innerLight);

        // Spot Gold
        const spotGoldLight = new THREE.SpotLight(spotGold.color, spotGold.intensity);
        spotGoldLight.position.set(30, 40, 40);
        spotGoldLight.angle = spotGold.angle;
        spotGoldLight.penumbra = spotGold.penumbra;
        this.scene.add(spotGoldLight);

        // Spot Blue
        const spotBlueLight = new THREE.SpotLight(spotBlue.color, spotBlue.intensity);
        spotBlueLight.position.set(-30, 20, -30);
        spotBlueLight.angle = spotBlue.angle;
        spotBlueLight.penumbra = spotBlue.penumbra;
        this.scene.add(spotBlueLight);
    }

    initPostProcessing() {
        this.composer = new THREE.EffectComposer(this.renderer);
        const renderPass = new THREE.RenderPass(this.scene, this.camera);
        this.composer.addPass(renderPass);

        const { strength, radius, threshold } = CONFIG.postProcessing.bloom;
        const bloomPass = new THREE.UnrealBloomPass(
            new THREE.Vector2(window.innerWidth, window.innerHeight),
            strength,
            radius,
            threshold
        );
        this.composer.addPass(bloomPass);
    }

    initContent() {
        // Geometries
        const boxGeo = new THREE.BoxGeometry(0.7, 0.7, 0.7);
        const sphereGeo = new THREE.SphereGeometry(0.45, 16, 16);

        // Candy Cane
        const path = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, -1, 0),
            new THREE.Vector3(0, 1, 0),
            new THREE.Vector3(0.5, 1.5, 0),
        ]);
        const tubeGeo = new THREE.TubeGeometry(path, 20, 0.15, 8, false);

        // Materials
        const candyMat = MaterialFactory.createCandyCaneMaterial();
        const matGold = MaterialFactory.getGoldMaterial();
        const matGreen = MaterialFactory.getGreenMaterial();
        const matRed = MaterialFactory.getRedMaterial();
        const matBlue = MaterialFactory.getBlueMaterial();

        // Create Decorations
        for (let i = 0; i < CONFIG.particles.mainCount; i++) {
            let mesh;
            const rand = Math.random();

            if (rand < 0.4) {
                // Gift Boxes
                const colorRand = Math.random();
                let mat = matGold;
                if (colorRand < 0.33) mat = matGreen;
                else if (colorRand < 0.66) mat = matBlue;

                mesh = new THREE.Mesh(boxGeo, mat);
            } else if (rand < 0.75) {
                // Apples
                mesh = new THREE.Mesh(sphereGeo, Math.random() > 0.3 ? matRed : matGold);
            } else {
                // Candy Canes
                mesh = new THREE.Mesh(tubeGeo, candyMat);
            }

            mesh.position.set(0, -100, 0);
            this.mainGroup.add(mesh);
            this.particles.push(new Particle(mesh, 'DECORATION'));
        }

        // Create Leaves using InstancedMesh for better performance
        this.createLeaves();

        // Create Star
        this.createStar();

        // Create Dust Particles
        this.createDust();

        // Set initial layout
        this.updateLayout(MODES.TREE);
    }

    createLeaves() {
        const leafGeo = new THREE.ConeGeometry(0.25, 0.6, 3);
        leafGeo.rotateX(Math.PI / 2);
        const leafMat = MaterialFactory.getLeafMaterial();

        // Use InstancedMesh for performance optimization
        const instancedLeaves = new THREE.InstancedMesh(leafGeo, leafMat, CONFIG.particles.leafCount);
        this.mainGroup.add(instancedLeaves);

        // Store individual leaf data
        this.leafParticles = [];
        for (let i = 0; i < CONFIG.particles.leafCount; i++) {
            const dummy = new THREE.Object3D();
            dummy.position.set(0, -100, 0);
            dummy.updateMatrix();
            instancedLeaves.setMatrixAt(i, dummy.matrix);

            // Store particle data separately
            this.leafParticles.push({
                index: i,
                targetPosition: new THREE.Vector3(),
                targetRotation: new THREE.Euler(),
                currentPosition: new THREE.Vector3(0, -100, 0),
                currentRotation: new THREE.Euler()
            });
        }
        instancedLeaves.instanceMatrix.needsUpdate = true;
        this.instancedLeaves = instancedLeaves;
    }

    createStar() {
        const starGeo = new THREE.OctahedronGeometry(CONFIG.tree.starSize, 0);
        const starMat = MaterialFactory.getStarMaterial();
        const starMesh = new THREE.Mesh(starGeo, starMat);
        this.mainGroup.add(starMesh);
        this.particles.push(new Particle(starMesh, 'STAR'));
    }

    createDust() {
        const tinyBox = new THREE.BoxGeometry(0.1, 0.1, 0.1);
        const matDust = MaterialFactory.getDustMaterial();

        for (let i = 0; i < CONFIG.particles.dustCount; i++) {
            const mesh = new THREE.Mesh(tinyBox, matDust);
            mesh.position.set(0, -100, 0);
            this.mainGroup.add(mesh);
            this.particles.push(new Particle(mesh, 'DUST'));
        }
    }

    addPhotoToScene(texture) {
        // Check max photos limit
        if (this.photos.length >= CONFIG.upload.maxFiles) {
            alert(`Maximum ${CONFIG.upload.maxFiles} photos allowed. Right-click a photo to remove it.`);
            return;
        }

        const frameGeo = new THREE.BoxGeometry(2.2, 2.2, 0.2);
        const frameMat = MaterialFactory.createStandardMaterial(CONFIG.colors.gold, {
            metalness: 0.9,
            roughness: 0.1
        });
        const frame = new THREE.Mesh(frameGeo, frameMat);

        const photoGeo = new THREE.PlaneGeometry(2, 2);
        const photoMat = new THREE.MeshBasicMaterial({ map: texture });
        const photo = new THREE.Mesh(photoGeo, photoMat);
        photo.position.z = 0.11;

        frame.add(photo);
        this.mainGroup.add(frame);

        const particle = new Particle(frame, 'PHOTO');
        this.particles.push(particle);
        this.photos.push(particle);
        this.updateLayout(STATE.mode);
    }

    removePhoto(particle) {
        const index = this.photos.indexOf(particle);
        if (index > -1) {
            this.photos.splice(index, 1);
        }

        const pIndex = this.particles.indexOf(particle);
        if (pIndex > -1) {
            this.particles.splice(pIndex, 1);
        }

        this.mainGroup.remove(particle.mesh);
        particle.dispose();

        // If we removed the focus target, clear it
        if (STATE.focusTarget === particle) {
            STATE.focusTarget = null;
        }

        this.updateLayout(STATE.mode);
    }

    updateLayout(mode) {
        STATE.mode = mode;
        const { maxRadius, height } = CONFIG.tree;

        if (mode === MODES.TREE) {
            let photoIdx = 0;

            this.particles.forEach((p) => {
                if (p.type === 'PHOTO') {
                    const t = photoIdx / (this.photos.length || 1);
                    photoIdx++;
                    const y = t * (height * 0.6) - (height * 0.2);
                    const hRatio = (y + height / 2) / height;
                    const radius = maxRadius * (1 - hRatio) + 2;
                    const angle = t * Math.PI * 2 + Math.PI;

                    p.targetPosition.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
                    p.targetRotation.set(0, -angle, 0);
                    p.targetScale.set(1, 1, 1);
                } else if (p.type === 'STAR') {
                    p.targetPosition.set(0, height / 2 + 1.5, 0);
                    p.targetRotation.set(0, 0, 0);
                    p.targetScale.set(1.5, 1.5, 1.5);
                } else if (p.type === 'DECORATION') {
                    const hRatio = Math.random();
                    const y = hRatio * height - height / 2;
                    const radiusAtY = maxRadius * (1 - hRatio);

                    const r = radiusAtY * (0.9 + Math.random() * 0.2);
                    const theta = Math.random() * Math.PI * 2 * 3;

                    p.targetPosition.set(r * Math.cos(theta), y, r * Math.sin(theta));
                    p.targetRotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
                    p.targetScale.copy(p.baseScale);
                } else if (p.type === 'DUST') {
                    const hRatio = Math.random();
                    const y = hRatio * height - height / 2;
                    const r = Math.random() * 25;
                    const theta = Math.random() * Math.PI * 2;
                    p.targetPosition.set(r * Math.cos(theta), y, r * Math.sin(theta));
                    p.targetScale.copy(p.baseScale);
                }
            });

            // Update leaves
            this.updateLeaves(mode, maxRadius, height);

        } else if (mode === MODES.SCATTER) {
            this.particles.forEach(p => {
                const r = CONFIG.particles.scatterRadiusMin + Math.random() * (CONFIG.particles.scatterRadiusMax - CONFIG.particles.scatterRadiusMin);
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                p.targetPosition.set(r * Math.sin(phi) * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi));
                p.targetScale.copy(p.baseScale);
            });

            this.updateLeaves(mode);

        } else if (mode === MODES.FOCUS) {
            if (!STATE.focusTarget || !this.photos.includes(STATE.focusTarget)) {
                if (this.photos.length > 0) STATE.focusTarget = this.photos[Math.floor(Math.random() * this.photos.length)];
            }

            this.particles.forEach(p => {
                if (p === STATE.focusTarget) {
                    p.targetPosition.set(0, 2, 35);
                    p.targetRotation.set(0, 0, 0);
                    p.targetScale.set(4.5, 4.5, 4.5);
                } else {
                    const r = 25 + Math.random() * 10;
                    const theta = Math.random() * Math.PI * 2;
                    const phi = Math.acos(2 * Math.random() - 1);
                    p.targetPosition.set(r * Math.sin(phi) * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi));
                    p.targetScale.copy(p.baseScale);
                }
            });

            this.updateLeaves(mode);
        }
    }

    updateLeaves(mode, maxRadius = CONFIG.tree.maxRadius, height = CONFIG.tree.height) {
        this.leafParticles.forEach(leaf => {
            if (mode === MODES.TREE) {
                const hRatio = Math.pow(Math.random(), 0.8);
                const y = hRatio * height - height / 2;
                const radiusAtY = maxRadius * (1 - hRatio);

                const r = Math.sqrt(Math.random()) * radiusAtY;
                const theta = Math.random() * Math.PI * 2;

                leaf.targetPosition.set(r * Math.cos(theta), y, r * Math.sin(theta));
                leaf.targetRotation.set(Math.random() * 0.5, -theta, -Math.PI / 2);
            } else if (mode === MODES.SCATTER) {
                const r = CONFIG.particles.scatterRadiusMin + Math.random() * (CONFIG.particles.scatterRadiusMax - CONFIG.particles.scatterRadiusMin);
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                leaf.targetPosition.set(r * Math.sin(phi) * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi));
                leaf.targetRotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
            } else if (mode === MODES.FOCUS) {
                const r = 25 + Math.random() * 10;
                const theta = Math.random() * Math.PI * 2;
                const phi = Math.acos(2 * Math.random() - 1);
                leaf.targetPosition.set(r * Math.sin(phi) * Math.cos(theta), r * Math.sin(phi) * Math.sin(theta), r * Math.cos(phi));
                leaf.targetRotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
            }
        });
    }

    initGestureManager() {
        this.gestureManager = new GestureManager(this);
        this.gestureManager.init();
    }

    initEvents() {
        // Window resize
        window.addEventListener('resize', Utils.debounce(() => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
            this.composer.setSize(window.innerWidth, window.innerHeight);
        }, 250));

        // File upload
        const fileInput = document.getElementById('file-input');
        fileInput.addEventListener('change', (e) => this.handleFileUpload(e));

        // Keyboard controls
        window.addEventListener('keydown', (e) => this.handleKeyboard(e));

        // Mouse interaction fallback
        window.addEventListener('mousemove', (e) => {
            if (!this.gestureManager || !this.gestureManager.handLandmarker) {
                STATE.targetRotation.y = (e.clientX / window.innerWidth - 0.5) * 2;
                STATE.targetRotation.x = (e.clientY / window.innerHeight - 0.5) * 2;
            }
        });

        window.addEventListener('mousedown', () => {
            if (!this.gestureManager || !this.gestureManager.handLandmarker) {
                if (STATE.mode === MODES.TREE) this.updateLayout(MODES.SCATTER);
                else if (STATE.mode === MODES.SCATTER) this.updateLayout(MODES.FOCUS);
                else this.updateLayout(MODES.TREE);
            }
        });

        // Right-click to remove photos
        this.renderer.domElement.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            this.handlePhotoRemoval(e);
        });
    }

    handleFileUpload(e) {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        Array.from(files).forEach(file => {
            const validation = Utils.validateImageFile(file);
            if (!validation.valid) {
                alert(validation.error);
                return;
            }

            const reader = new FileReader();
            reader.onload = (ev) => {
                new THREE.TextureLoader().load(ev.target.result, (texture) => {
                    texture.encoding = THREE.sRGBEncoding;
                    this.addPhotoToScene(texture);
                }, undefined, (err) => {
                    console.error("Failed to load texture:", err);
                    alert("Failed to load image. Please try another file.");
                });
            };
            reader.readAsDataURL(file);
        });

        fileInput.value = '';
    }

    handleKeyboard(e) {
        if (e.key.toLowerCase() === 'h') {
            document.getElementById('ui-layer').classList.toggle('ui-hidden');
        } else if (e.key === '1') {
            this.updateLayout(MODES.TREE);
        } else if (e.key === '2') {
            this.updateLayout(MODES.SCATTER);
        } else if (e.key === '3') {
            this.updateLayout(MODES.FOCUS);
        }
    }

    handlePhotoRemoval(e) {
        const mouse = new THREE.Vector2(
            (e.clientX / window.innerWidth) * 2 - 1,
            -(e.clientY / window.innerHeight) * 2 + 1
        );

        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, this.camera);

        const intersects = raycaster.intersectObjects(this.photos.map(p => p.mesh), true);
        if (intersects.length > 0) {
            const clickedObject = intersects[0].object;
            const photoParticle = this.photos.find(p => p.mesh === clickedObject || p.mesh === clickedObject.parent);
            if (photoParticle && confirm('Remove this photo?')) {
                this.removePhoto(photoParticle);
            }
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());
        const delta = this.clock.getDelta();

        // Rotate main group
        this.mainGroup.rotation.x += (STATE.targetRotation.x * 0.5 - this.mainGroup.rotation.x) * 0.1;
        this.mainGroup.rotation.y += (STATE.targetRotation.y * 0.5 - this.mainGroup.rotation.y) * 0.1;

        // Update particles
        this.particles.forEach(p => p.update(delta, STATE.mode));

        // Update instanced leaves
        this.updateInstancedLeaves(delta);

        // Auto-rotate in tree mode
        if (STATE.mode === MODES.TREE) {
            this.mainGroup.rotation.y += CONFIG.animation.rotationSpeed;
        }

        this.composer.render();
    }

    updateInstancedLeaves(delta) {
        const dummy = new THREE.Object3D();
        this.leafParticles.forEach(leaf => {
            // Lerp position
            leaf.currentPosition.lerp(leaf.targetPosition, CONFIG.animation.lerpFactor);
            leaf.currentRotation.x += (leaf.targetRotation.x - leaf.currentRotation.x) * CONFIG.animation.lerpFactor;
            leaf.currentRotation.y += (leaf.targetRotation.y - leaf.currentRotation.y) * CONFIG.animation.lerpFactor;
            leaf.currentRotation.z += (leaf.targetRotation.z - leaf.currentRotation.z) * CONFIG.animation.lerpFactor;

            dummy.position.copy(leaf.currentPosition);
            dummy.rotation.copy(leaf.currentRotation);
            dummy.updateMatrix();
            this.instancedLeaves.setMatrixAt(leaf.index, dummy.matrix);
        });
        this.instancedLeaves.instanceMatrix.needsUpdate = true;
    }
}
