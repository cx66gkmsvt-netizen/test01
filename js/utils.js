// Utility Functions
const Utils = {
    // Show error message
    showError(msg) {
        const el = document.getElementById('error-msg');
        if (el) {
            el.style.display = 'block';
            el.innerText = msg;
        }
        const spinner = document.querySelector('.spinner');
        if (spinner) spinner.style.display = 'none';
        console.error(msg);
    },

    // Validate image file
    validateImageFile(file) {
        // Check file type
        if (!CONFIG.upload.allowedTypes.includes(file.type)) {
            return {
                valid: false,
                error: `Invalid file type: ${file.type}. Allowed: JPG, PNG, GIF, WebP`
            };
        }

        // Check file size
        if (file.size > CONFIG.upload.maxFileSize) {
            const sizeMB = (file.size / 1024 / 1024).toFixed(2);
            const maxMB = (CONFIG.upload.maxFileSize / 1024 / 1024).toFixed(0);
            return {
                valid: false,
                error: `File too large: ${sizeMB}MB. Max: ${maxMB}MB`
            };
        }

        return { valid: true };
    },

    // Check browser compatibility
    checkBrowserCompatibility() {
        const issues = [];

        // Check WebGL
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
        if (!gl) {
            issues.push('WebGL not supported');
        }

        // Check ES6 features
        try {
            eval('const test = () => {};');
        } catch (e) {
            issues.push('ES6 not supported');
        }

        // Check requestAnimationFrame
        if (!window.requestAnimationFrame) {
            issues.push('requestAnimationFrame not supported');
        }

        return {
            compatible: issues.length === 0,
            issues
        };
    },

    // Show browser warning
    showBrowserWarning(issues) {
        const warning = document.getElementById('browser-warning');
        if (warning) {
            warning.innerHTML = `
                <strong>Browser Compatibility Warning:</strong><br>
                ${issues.join('<br>')}
                <br><br>
                Please use a modern browser (Chrome, Firefox, Edge, Safari)
            `;
            warning.style.display = 'block';
            setTimeout(() => {
                warning.style.display = 'none';
            }, 10000);
        }
    },

    // Calculate distance between two points
    distance(p1, p2) {
        return Math.hypot(p1.x - p2.x, p1.y - p2.y, (p1.z || 0) - (p2.z || 0));
    },

    // Load script with fallback
    loadScript(src, fallbackSrc) {
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = src;
            script.onload = resolve;
            script.onerror = () => {
                if (fallbackSrc) {
                    console.warn(`Failed to load ${src}, trying fallback ${fallbackSrc}`);
                    const fallbackScript = document.createElement('script');
                    fallbackScript.src = fallbackSrc;
                    fallbackScript.onload = resolve;
                    fallbackScript.onerror = reject;
                    document.head.appendChild(fallbackScript);
                } else {
                    reject(new Error(`Failed to load ${src}`));
                }
            };
            document.head.appendChild(script);
        });
    },

    // Debounce function
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
};
