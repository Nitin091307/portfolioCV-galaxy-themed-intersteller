/**
 * Hyper-Interactive Spiral Galaxy Simulator (Three.js WebGL)
 * Renders a massive 100,000+ star galaxy with Keplerian orbital speeds,
 * vertical density breathing waves, and a 3D raycasted mouse gravity ripple.
 */

(function() {
    const canvas = document.getElementById('bg-canvas');
    if (!canvas) return;

    // 1. SCENE, RENDERER & INTERACTION CLASS DEFINITIONS
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000);
    const renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Interaction Raycasting Setup
    const raycaster = new THREE.Raycaster();
    const mouse2D = new THREE.Vector2();
    const galaxyPlane = new THREE.Plane(); // Dynamic tilted plane matching galaxy orientation
    const mouse3D = new THREE.Vector3();
    let hasMouseInteracted = false;

    // Particle physics state
    let targetCameraX = 0, targetCameraY = 0;
    let targetGalaxyX = 0, targetGalaxyY = 0;

    // Color definitions
    const coreColor = new THREE.Color(0xFFF2D5);   // Golden-ivory core
    const midColor = new THREE.Color(0xDCA3FF);    // Purple-violet dust lanes
    const edgeColor = new THREE.Color(0x609BFF);   // Blue star trails
    const sparkColor = new THREE.Color(0xFF8EAF);  // Pink HII region clouds
    const ambientStarColor = new THREE.Color(0xFFFFFF);

    // 2. DENSE BACKGROUND STAR FIELD (45,000 tiny stars)
    const starCount = 45000;
    const starGeometry = new THREE.BufferGeometry();
    const starPositions = new Float32Array(starCount * 3);
    const starColors = new Float32Array(starCount * 3);
    const starBaseData = [];

    for (let i = 0; i < starCount; i++) {
        // Spherical distribution closer to camera depth for visibility
        const radius = 120 + Math.random() * 480;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);

        const bx = radius * Math.sin(phi) * Math.cos(theta);
        const by = radius * Math.sin(phi) * Math.sin(theta);
        const bz = radius * Math.cos(phi);

        starPositions[i * 3] = bx;
        starPositions[i * 3 + 1] = by;
        starPositions[i * 3 + 2] = bz;

        starBaseData.push({
            x: bx,
            y: by,
            z: bz,
            phase: Math.random() * Math.PI * 2
        });

        // Soft randomized colors
        const brightness = 0.65 + Math.random() * 0.35;
        starColors[i * 3] = brightness;
        starColors[i * 3 + 1] = brightness;
        starColors[i * 3 + 2] = brightness + Math.random() * 0.12;
    }

    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeometry.setAttribute('color', new THREE.BufferAttribute(starColors, 3));

    // Shared soft round star texture
    const starTexture = (() => {
        const c = document.createElement('canvas');
        c.width = 64; c.height = 64;
        const ctx = c.getContext('2d');
        const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        gradient.addColorStop(0, 'rgba(255,255,255,1)');
        gradient.addColorStop(0.2, 'rgba(255,255,255,0.85)');
        gradient.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 64, 64);
        return new THREE.CanvasTexture(c);
    })();

    const starsMaterial = new THREE.PointsMaterial({
        size: 1.25,
        map: starTexture,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        vertexColors: true,
        transparent: true,
        opacity: 0.55, // Set to a fixed, moderately dim constant
        sizeAttenuation: true
    });

    const starField = new THREE.Points(starGeometry, starsMaterial);
    scene.add(starField);

    // 3. MAIN ROTATING SPIRAL GALAXY (450,000 particles)
    const galaxyParticleCount = 450000;
    const galaxyGeometry = new THREE.BufferGeometry();
    const galaxyPositions = new Float32Array(galaxyParticleCount * 3);
    const galaxyColors = new Float32Array(galaxyParticleCount * 3);
    
    // Custom state store for rotation physics & waveforms
    const galaxyBaseData = [];

    const galaxyRadius = 150;
    const armCount = 5;
    const armTwist = 15.5; // Wind arms extremely tight to decrease spacing between waves
    const dispersionWidth = 0.28; // Increased from 0.08 to make waves/arms thicker
    const dispersionEdge = 0.95; // Increased from 0.38 to make outer waves wider and denser

    for (let i = 0; i < galaxyParticleCount; i++) {
        // Logarithmic distribution favoring core
        const r = Math.pow(Math.random(), 2.0) * galaxyRadius;
        
        // Arm offsets
        const armIndex = i % armCount;
        const armOffset = (armIndex / armCount) * Math.PI * 2;
        
        // Logarithmic winding angle
        const spiral = (r / galaxyRadius) * armTwist * Math.PI * 2;
        
        // Scatter increases as we go outwards
        const spread = dispersionWidth + (r / galaxyRadius) * dispersionEdge;
        const angle = armOffset + spiral + (Math.random() - 0.5) * spread;

        // Exponential decay for height thickness near edges
        const thickness = 1.6 * Math.exp(-r / (galaxyRadius * 0.28)) + 0.12;
        const y = (Math.random() - 0.5) * thickness;

        galaxyPositions[i * 3] = Math.cos(angle) * r;
        galaxyPositions[i * 3 + 1] = y;
        galaxyPositions[i * 3 + 2] = Math.sin(angle) * r;

        // Color interpolation based on radius
        const t = r / galaxyRadius;
        const col = new THREE.Color();
        if (t < 0.12) {
            col.copy(coreColor);
        } else if (t < 0.5) {
            col.copy(coreColor).lerp(midColor, (t - 0.12) / 0.38);
        } else {
            col.copy(midColor).lerp(edgeColor, (t - 0.5) / 0.5);
        }

        // Random gaseous pink flecks in the spiral arms
        if (Math.random() < 0.035 && t > 0.15 && t < 0.8) {
            col.lerp(sparkColor, 0.75);
        }

        galaxyColors[i * 3] = col.r;
        galaxyColors[i * 3 + 1] = col.g;
        galaxyColors[i * 3 + 2] = col.b;

        // Keplerian velocity formula: inner stars orbit faster (speed increased by +0.1)
        const baseSpeed = 0.00125 + (0.205 / Math.pow(r + 1.5, 0.72));

        galaxyBaseData.push({
            radius: r,
            angle: angle,
            yVal: y,
            speed: baseSpeed
        });
    }

    galaxyGeometry.setAttribute('position', new THREE.BufferAttribute(galaxyPositions, 3));
    galaxyGeometry.setAttribute('color', new THREE.BufferAttribute(galaxyColors, 3));

    const galaxyMaterial = new THREE.PointsMaterial({
        size: 0.06, // Restored star size for visibility
        map: starTexture,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        vertexColors: true,
        transparent: true,
        opacity: 0.72, // Set to a fixed, slightly dim constant
        sizeAttenuation: true
    });

    const galaxySystem = new THREE.Points(galaxyGeometry, galaxyMaterial);
    
    // Tilt the galaxy disk slightly for perspective
    galaxySystem.rotation.x = 0.6;
    galaxySystem.position.set(0, 0, -95);
    scene.add(galaxySystem);

    // 4. VOLUMETRIC BULGE SPRITE CORE
    const bulgeTexture = (() => {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 256;
        const ctx = c.getContext('2d');
        const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
        gradient.addColorStop(0, 'rgba(255, 246, 220, 0.95)');
        gradient.addColorStop(0.3, 'rgba(255, 220, 150, 0.35)');
        gradient.addColorStop(1, 'rgba(255, 220, 150, 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 256, 256);
        return new THREE.CanvasTexture(c);
    })();
    const coreBulge = new THREE.Sprite(new THREE.SpriteMaterial({
        map: bulgeTexture,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true
    }));
    coreBulge.scale.set(48, 48, 1);
    galaxySystem.add(coreBulge);

    // Ambient Lighting
    const ambientLight = new THREE.AmbientLight(0x202040, 0.4);
    scene.add(ambientLight);

    camera.position.z = 40;

    // 5. MOUSE EVENT LISTENERS (Camera Parallax & Raycast)
    let mouseX = 0, mouseY = 0;
    document.addEventListener('mousemove', (e) => {
        mouseX = (e.clientX / window.innerWidth) * 2 - 1;
        mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
        
        mouse2D.x = mouseX;
        mouse2D.y = mouseY;
        hasMouseInteracted = true;
    });

    document.addEventListener('mouseleave', () => {
        hasMouseInteracted = false;
    });

    // 6. SCREEN RESIZING HANDLE
    function handleResize() {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);

        // Responsive position adjustments
        // Center the galaxy on all screens to frame the layout symmetrically
        targetGalaxyX = 0.0;
        targetGalaxyY = 0.0;
        if (window.innerWidth > 1024) {
            galaxySystem.scale.set(3.4, 3.4, 3.4);
        } else {
            galaxySystem.scale.set(2.2, 2.2, 2.2);
        }
    }
    window.addEventListener('resize', handleResize);
    handleResize(); // Trigger alignment initially

    // 7. ANIMATION RUN LOOP
    let time = 0;

    function renderLoop() {
        requestAnimationFrame(renderLoop);
        time += 0.032; // Speed increased by +0.1

        // Parallax updates
        targetCameraX += (mouseX * 5 - targetCameraX) * 0.015;
        targetCameraY += (mouseY * 4.5 - targetCameraY) * 0.015;
        
        camera.position.x = targetCameraX;
        camera.position.y = targetCameraY;
        camera.lookAt(targetGalaxyX * 0.7, targetGalaxyY * 0.7, -10);

        // Smoothly glide galaxy to target offsets
        galaxySystem.position.x += (targetGalaxyX - galaxySystem.position.x) * 0.04;
        galaxySystem.position.y += (targetGalaxyY - galaxySystem.position.y) * 0.04;

        // Slow ambient rotation & static opacities (stopped dynamic dimming/twinkling)
        // Background stars constant dimness
        starsMaterial.opacity = 0.55;
        
        // Galaxy stars constant dimness
        galaxyMaterial.opacity = 0.72;

        // Bulge breathing glow pulsing
        coreBulge.material.opacity = 0.85 + Math.sin(time * 2.2) * 0.1;

        // Project mouse coordinates to compute a 3D ray direction vector
        if (hasMouseInteracted) {
            raycaster.setFromCamera(mouse2D, camera);
        }

        const bPositions = starGeometry.attributes.position.array;
        const rayDir = raycaster.ray.direction;
        const rayOrig = raycaster.ray.origin;

        // Update background star field coordinate matrix dynamically (Mouse Ray Interaction)
        for (let i = 0; i < starCount; i++) {
            const base = starBaseData[i];
            
            // Slow orbital rotation of background stars
            const rotAngle = time * 0.004 + base.phase * 0.005;
            const cosRot = Math.cos(rotAngle);
            const sinRot = Math.sin(rotAngle);
            
            let x = base.x * cosRot - base.z * sinRot;
            let y = base.y;
            let z = base.x * sinRot + base.z * cosRot;

            if (hasMouseInteracted) {
                // Vector from ray origin to the background star position
                const ox = x - rayOrig.x;
                const oy = y - rayOrig.y;
                const oz = z - rayOrig.z;

                // Projection along ray direction
                const dot = ox * rayDir.x + oy * rayDir.y + oz * rayDir.z;

                if (dot > 0) { // Only displace stars in front of camera view frustum
                    // Closest point coordinates on the ray path line
                    const cx = rayOrig.x + dot * rayDir.x;
                    const cy = rayOrig.y + dot * rayDir.y;
                    const cz = rayOrig.z + dot * rayDir.z;

                    // Deflection displacement vector
                    const dx = x - cx;
                    const dy = y - cy;
                    const dz = z - cz;

                    const distSq = dx * dx + dy * dy + dz * dz;
                    const dist = Math.sqrt(distSq);

                    const deflectionRadius = 14.0; // Volumetric radius of interaction zone (made much smaller)
                    if (dist < deflectionRadius) {
                        const factor = 1.0 - (dist / deflectionRadius);
                        const push = factor * 10.0; // Shift stars outwards around mouse pointer line of sight
                        x += (dx / dist) * push;
                        y += (dy / dist) * push;
                        z += (dz / dist) * push;
                    }
                }
            }

            bPositions[i * 3] = x;
            bPositions[i * 3 + 1] = y;
            bPositions[i * 3 + 2] = z;
        }
        starGeometry.attributes.position.needsUpdate = true;

        const positions = galaxyGeometry.attributes.position.array;

        // 8. UPDATE PARTICLE MATRICES
        for (let i = 0; i < galaxyParticleCount; i++) {
            const data = galaxyBaseData[i];
            
            // Keplerian orbital angle update
            data.angle += data.speed;

            // Density breathing wave (sine ripple offset propagating from core)
            const rippleFreq = 3.2;
            const rippleWidth = 0.32; // Increased to 0.32 for tighter wave density
            const waveY = Math.sin(time * rippleFreq - data.radius * rippleWidth) * 1.4 * Math.exp(-data.radius / 72);
            
            // Base coordinates
            let x = Math.cos(data.angle) * data.radius;
            let z = Math.sin(data.angle) * data.radius;
            let y = data.yVal + waveY;

            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;
        }

        galaxyGeometry.attributes.position.needsUpdate = true;
        renderer.render(scene, camera);
    }

    renderLoop(); // Initialize loop
})();
