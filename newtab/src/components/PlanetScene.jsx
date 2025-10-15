import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

// Clean and simple planet scene component
export default function PlanetScene({ onLoadingChange, planetTheme = 'mars', reduceAnimations = false }) {
  const containerRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Inform parent that loading started
    if (typeof onLoadingChange === 'function') {
      onLoadingChange(true);
    }

    const container = containerRef.current;
    if (!container) return;

    // --- Renderer setup ---
    const renderer = new THREE.WebGLRenderer({
      antialias: false, // disable initially for faster first frame; can enable later if desired
      alpha: false,
      powerPreference: 'high-performance'
    });
    // Cap DPR to reduce texture & fill cost for faster start
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 1);
    container.appendChild(renderer.domElement);

    // --- Scene & camera ---
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 2000);
    
  // Camera animation setup
    const cameraStartPos = { x: 0, y: 0, z: 15 }; // Start closer - reduced from 25
    const cameraEndPos = { x: 0, y: 0, z: 7 };    // End at normal viewing distance
    camera.position.set(cameraStartPos.x, cameraStartPos.y, cameraStartPos.z);
    
    // Animation state
    let animationProgress = 0;
    let isAnimating = true;
    const animationDuration = 2500; // 2.5 seconds - slower and more elegant
    const animationStartTime = Date.now();
    
    // Easing function for smooth animation (ease-out cubic)
    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }
    
    // Easing function for camera zoom (ease-in-out)
    function easeInOutQuart(t) {
      return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
    }

    // --- Lighting ---
    const keyLight = new THREE.DirectionalLight(0xfff3df, 1.8);
    keyLight.position.set(-8, 6, 6);
    scene.add(keyLight);
    const fillLight = new THREE.HemisphereLight(0x334455, 0x000000, 0.25);
    scene.add(fillLight);
    const ambient = new THREE.AmbientLight(0x2a1e1a, 0.2);
    scene.add(ambient);

    // --- Planet sphere ---
  const planetRadius = 1.6;
  // Slightly fewer segments for initial mesh (perf)
  const planetGeo = new THREE.SphereGeometry(planetRadius, 48, 32);

    // Texture cache to avoid reloads across hot reloads
    THREE.Cache.enabled = true;

    // Attempt faster decode with ImageBitmapLoader -> Texture
    async function loadOptimizedTexture(url) {
      // Use ImageBitmapLoader if available for faster decode off main thread
      const supportsImageBitmap = !!(window.createImageBitmap && THREE.ImageBitmapLoader);
      if (supportsImageBitmap) {
        try {
          const loader = new THREE.ImageBitmapLoader();
          loader.setOptions({ imageOrientation: 'flipY' });
          const bitmap = await new Promise((resolve, reject) => {
            loader.load(url, resolve, undefined, reject);
          });
          const texture = new THREE.CanvasTexture(bitmap);
          texture.needsUpdate = true;
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.wrapS = THREE.RepeatWrapping;
          texture.wrapT = THREE.ClampToEdgeWrapping;
          texture.minFilter = THREE.LinearMipmapLinearFilter;
          texture.magFilter = THREE.LinearFilter;
          texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
          return texture;
        } catch (e) {
          // Fallback to TextureLoader path
        }
      }
      return await new Promise((resolve, reject) => {
        const loader = new THREE.TextureLoader();
        loader.load(
          url,
          (texture) => {
            texture.wrapS = THREE.RepeatWrapping;
            texture.wrapT = THREE.ClampToEdgeWrapping;
            texture.minFilter = THREE.LinearMipmapLinearFilter;
            texture.magFilter = THREE.LinearFilter;
            texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4);
            texture.colorSpace = THREE.SRGBColorSpace;
            resolve(texture);
          },
          undefined,
          reject
        );
      });
    }

    // Planet selection based on theme
    const isMoon = planetTheme === 'moon';
    const isMars = planetTheme === 'mars';
    const isEarth = planetTheme === 'earth';

    // Planet material - start with neutral color to avoid yellow flash
    const planetMat = new THREE.MeshStandardMaterial({
      color: 0x1a1a1a,
      roughness: isMoon ? 0.9 : (isEarth ? 0.6 : 0.8),
      metalness: 0.0,
      transparent: true,
      opacity: 0.0,
      emissive: new THREE.Color(0x060606),
      emissiveIntensity: 0.3
    });

    // Texture URLs based on theme
    const getTextureUrls = (theme) => {
      switch (theme) {
        case 'moon':
          // Using a publicly available moon texture as fallback
          return [
            'assets/moon/moon_color.jpg',
            'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/moon_1024.jpg'
          ];
        case 'earth':
          return [
            'assets/earth/earth_color.jpg',
            'https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/planets/earth_atmos_2048.jpg'
          ];
        case 'mars':
        default:
          return ['assets/mars/mars_color.jpg'];
      }
    };

    const textureUrls = getTextureUrls(planetTheme);

    // Preload textures to minimize loading flash
    async function loadPlanetTexture() {
      console.log('[PlanetScene] Loading texture for theme:', planetTheme);
      let loaded = false;
      for (const url of textureUrls) {
        if (loaded) break;
        try {
          console.log('[PlanetScene] Trying texture URL:', url);
          const tex = await loadOptimizedTexture(url);
          if (!loaded && tex) {
            planetMat.map = tex;
            planetMat.color.set(0xffffff);
            planetMat.opacity = 1.0;
            planetMat.transparent = false;
            planetMat.needsUpdate = true;
            loaded = true;
            setIsLoading(false);
            if (typeof onLoadingChange === 'function') onLoadingChange(false);
            console.log('[PlanetScene] Texture loaded successfully:', url, 'for theme:', planetTheme);
          }
        } catch (err) {
          console.warn('[PlanetScene] Texture failed', url, err);
        }
      }
      if (!loaded) {
        // Fallback color based on theme
        let fallbackColor;
        if (isMoon) fallbackColor = 0xc4c4c4;      // Light gray for moon
        else if (isEarth) fallbackColor = 0x4f7fa3; // Blue for earth
        else fallbackColor = 0x9f6130;             // Reddish for mars
        
        planetMat.color.set(fallbackColor);
        planetMat.opacity = 1.0;
        planetMat.transparent = false;
        planetMat.needsUpdate = true;
        setIsLoading(false);
        if (typeof onLoadingChange === 'function') onLoadingChange(false);
        console.log('[PlanetScene] Using fallback color for', planetTheme);
      }
    }

    // Kick off texture load AFTER first frame so UI can paint sooner
    setTimeout(loadPlanetTexture, 0);

    // Create planet mesh
    const planet = new THREE.Mesh(planetGeo, planetMat);
    // Set planetary tilt angles
    let tiltAngle;
    if (isMoon) tiltAngle = 6.68;      // Moon: 6.68°
    else if (isEarth) tiltAngle = 23.44; // Earth: 23.44°
    else tiltAngle = 25.19;            // Mars: 25.19°
    
    planet.rotation.z = THREE.MathUtils.degToRad(tiltAngle);

    // Planet group
    const planetGroup = new THREE.Group();
    planetGroup.add(planet);

    // Simple atmosphere (for Mars and Earth)
    if (isMars || isEarth) {
      const atmosphereGeo = new THREE.SphereGeometry(planetRadius * 1.02, 32, 32);
      const atmosphereMat = new THREE.MeshBasicMaterial({
        color: isEarth ? 0x9fcfff : 0xffb88a, // Blue for Earth, orange for Mars
        transparent: true,
        opacity: isEarth ? 0.15 : 0.1, // Slightly more visible for Earth
        side: THREE.BackSide,
      });
      const atmosphere = new THREE.Mesh(atmosphereGeo, atmosphereMat);
      planetGroup.add(atmosphere);
    }

    // Position planet group (keep centered in world space)
    planetGroup.position.x = 0.0;
    
    // Set a camera focus point to the right so the planet appears on the left
    const focusPoint = new THREE.Vector3(-2.5, 0, 0);
    planetGroup.renderOrder = 1; // Render planet in front of stars
    scene.add(planetGroup);

    // Realistic starfield with varying sizes and brightness
    function createStars() {
      const starCount = 1800; // fewer for faster upload
      const starRadius = 400;
      const starGeo = new THREE.BufferGeometry();
      const positions = new Float32Array(starCount * 3);
      const colors = new Float32Array(starCount * 3);
      
      // Star color temperatures (from cool red to hot blue)
      const starColors = [
        { r: 1.0, g: 0.7, b: 0.4 },  // Red dwarf
        { r: 1.0, g: 0.9, b: 0.7 },  // Orange
        { r: 1.0, g: 1.0, b: 0.9 },  // Yellow (like our sun)
        { r: 0.9, g: 0.9, b: 1.0 },  // White
        { r: 0.7, g: 0.8, b: 1.0 },  // Blue-white
        { r: 0.6, g: 0.7, b: 1.0 },  // Blue giant
      ];
      
      for (let i = 0; i < starCount; i++) {
        // Random position on sphere
        const u = Math.random();
        const v = Math.random();
        const theta = 2 * Math.PI * u;
        const phi = Math.acos(2 * v - 1);
        
        positions[i * 3] = starRadius * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = starRadius * Math.sin(phi) * Math.sin(theta);
        positions[i * 3 + 2] = starRadius * Math.cos(phi);
        
        // Choose star color and brightness
        const colorIndex = Math.floor(Math.random() * starColors.length);
        const selectedColor = starColors[colorIndex];
        
        // Realistic brightness distribution (most stars are dim, few are bright)
        const brightness = Math.pow(Math.random(), 2.5); // Power law distribution
        const dimming = 0.2 + brightness * 0.8; // Brightness range: 0.2 to 1.0
        
        colors[i * 3] = selectedColor.r * dimming;
        colors[i * 3 + 1] = selectedColor.g * dimming;
        colors[i * 3 + 2] = selectedColor.b * dimming;
      }
      
      starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      
      const starMat = new THREE.PointsMaterial({
        size: 2,
        sizeAttenuation: true,
        vertexColors: true,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
        depthTest: true,
      });
      
      const stars = new THREE.Points(starGeo, starMat);
      stars.renderOrder = -1; // Render stars behind everything else
      scene.add(stars);
      
      return stars; // Return stars for animation
    }
    
    // Defer star creation to idle to not block first paint
    let starField = null;
    const spawnStars = () => { starField = createStars(); };
    if ('requestIdleCallback' in window) {
      requestIdleCallback(spawnStars, { timeout: 1200 });
    } else {
      setTimeout(spawnStars, 250);
    }

    // Mouse interaction and planet spinning
    let pointerX = 0, pointerY = 0;
    let isDragging = false;
    let isDraggingPlanet = false;
    let dragStartX = 0;
    let lastDragX = 0;
    let dragVelocity = 0;
    let planetRotationY = 0;
    // Different rotation speeds for different planets
    let autoRotationSpeed;
    if (isMoon) autoRotationSpeed = 0.05;      // Moon rotates slower (tidal lock simulation)
    else if (isEarth) autoRotationSpeed = 0.15; // Earth rotates faster (24 hours)
    else autoRotationSpeed = 0.10;             // Mars (24.6 hours, close to Earth)
    
    let userRotationSpeed = 0;     // User-controlled rotation speed
    
    // Raycaster for planet detection
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let isHoveringPlanet = false;
    
    function onPointerMove(e) {
      pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      pointerY = (e.clientY / window.innerHeight) * 2 - 1;
      
      // Update mouse coordinates for raycasting
      mouse.x = pointerX;
      mouse.y = -pointerY;
      
      // Check if hovering over planet (only when not dragging)
      if (!isDragging) {
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObject(planet);
        
        if (intersects.length > 0) {
          if (!isHoveringPlanet) {
            isHoveringPlanet = true;
            document.body.style.cursor = 'grab';
          }
        } else {
          if (isHoveringPlanet) {
            isHoveringPlanet = false;
            document.body.style.cursor = '';
          }
        }
      }
      
      // Handle planet dragging (only if we started dragging the planet)
      if (isDraggingPlanet) {
        const currentX = e.clientX;
        const deltaX = currentX - lastDragX;
        dragVelocity = deltaX * 0.008; // Convert pixel movement to rotation speed
        userRotationSpeed = dragVelocity;
        lastDragX = currentX;
        
        // Add visual feedback - slightly brighten the planet when dragging
        if (planetMat.emissiveIntensity < 0.5) {
          planetMat.emissiveIntensity = Math.min(planetMat.emissiveIntensity + 0.02, 0.5);
        }
      }
    }
    
    function onPointerDown(e) {
      // Check if clicking on the planet
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
      
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObject(planet);
      
      if (intersects.length > 0) {
        // Only start dragging if clicking directly on the planet
        isDragging = true;
        isDraggingPlanet = true;
        dragStartX = e.clientX;
        lastDragX = e.clientX;
        dragVelocity = 0;
        
        // Change cursor to grabbing
        document.body.style.cursor = 'grabbing';
        
        // Prevent text selection during drag
        e.preventDefault();
      }
    }
    
    function onPointerUp(e) {
      if (isDraggingPlanet) {
        isDragging = false;
        isDraggingPlanet = false;
        
        // Reset cursor based on hover state
        if (isHoveringPlanet) {
          document.body.style.cursor = 'grab';
        } else {
          document.body.style.cursor = '';
        }
        
        // Apply momentum - the planet will continue spinning based on drag velocity
        // The momentum will gradually decay back to auto-rotation
      }
    }
    
    // Add mouse event listeners only if animations are enabled
    if (!reduceAnimations) {
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointerup', onPointerUp);
    }

    // Resize handling
    function onResize() {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
      renderer.setSize(window.innerWidth, window.innerHeight);
    }
    window.addEventListener('resize', onResize);

    // Animation loop
    const clock = new THREE.Clock();
    let rafId = 0;
    function animate() {
      const dt = clock.getDelta();
      const currentTime = Date.now();
      
      // Handle entrance zoom animation
      if (isAnimating) {
        const elapsed = currentTime - animationStartTime;
        animationProgress = Math.min(elapsed / animationDuration, 1);
        
        if (animationProgress >= 1) {
          isAnimating = false;
          animationProgress = 1;
        }
        
        // Apply easing to the animation progress
        const easedProgress = easeInOutQuart(animationProgress);
        
        // Interpolate camera position
        const currentZ = cameraStartPos.z + (cameraEndPos.z - cameraStartPos.z) * easedProgress;
        
        // Only update Z position during animation, preserve mouse parallax for X and Y
        if (isAnimating) {
          camera.position.z = currentZ;
        }
        
        // Fade in planet during zoom animation
        const fadeProgress = easeOutCubic(animationProgress);
        if (planetMat.transparent) {
          planetMat.opacity = Math.min(fadeProgress * 1.2, 1.0); // Slightly faster fade-in
          planetMat.needsUpdate = true;
        }
        
        // Subtle star field rotation during entrance
        if (starField) {
          starField.rotation.z = (1 - easedProgress) * 0.1; // Gentle rotation that settles
        }
      }
      
      // Handle planet rotation with user interaction
      if (isDraggingPlanet) {
        // Direct control during drag
        planetRotationY += userRotationSpeed * dt * 60; // Scale by delta time and frame rate
      } else {
        // Apply momentum decay when not dragging
        if (Math.abs(dragVelocity) > 0.001) {
          // Continue with momentum, gradually slowing down
          userRotationSpeed = dragVelocity;
          planetRotationY += userRotationSpeed * dt * 60;
          
          // Decay the momentum
          dragVelocity *= 0.95; // Adjust this value to control how quickly momentum fades
          
          // Reset emissive intensity as momentum fades
          if (planetMat.emissiveIntensity > 0.3) {
            planetMat.emissiveIntensity = Math.max(planetMat.emissiveIntensity - 0.01, 0.3);
          }
        } else {
          // Return to auto-rotation
          dragVelocity = 0;
          userRotationSpeed = 0;
          planetRotationY += autoRotationSpeed * dt;
          
          // Reset emissive intensity to normal
          if (planetMat.emissiveIntensity > 0.3) {
            planetMat.emissiveIntensity = Math.max(planetMat.emissiveIntensity - 0.005, 0.3);
          }
        }
      }
      
      // Apply the rotation
      planet.rotation.y = planetRotationY;
      
      // Camera parallax (slightly increased responsiveness) ---------------------
      // Tunable constants for subtle but noticeable depth reaction.
      const MAX_PARALLAX = 0.28;          // previously 0.2
      const ANIM_PARALLAX_BASE = 0.08;    // scale during animation (was effectively 0.05)
      const parallaxStrength = isAnimating
        ? ANIM_PARALLAX_BASE * animationProgress
        : MAX_PARALLAX;
      const targetX = pointerX * parallaxStrength;
      const targetY = -pointerY * (parallaxStrength * 0.55); // slightly stronger vertical (was 0.5)
      
      if (!isAnimating) {
        // Normal parallax when animation is complete (slightly faster easing)
        camera.position.x += (targetX - camera.position.x) * 0.065; // was 0.05
        camera.position.y += (targetY - camera.position.y) * 0.065; // was 0.05
      } else {
        // Gentle parallax during zoom animation (a touch more than before)
        camera.position.x += (targetX - camera.position.x) * 0.028; // was 0.02
        camera.position.y += (targetY - camera.position.y) * 0.028; // was 0.02
      }
      
      // Look slightly to the right so the planet sits on the left side of the viewport
      camera.lookAt(focusPoint);
      
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    }
    animate();

    // Cleanup
    return () => {
      cancelAnimationFrame(rafId);
      
      // Remove event listeners only if they were added
      if (!reduceAnimations) {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerup', onPointerUp);
      }
      
      window.removeEventListener('resize', onResize);
      
      // Reset cursor on cleanup
      document.body.style.cursor = '';
      
      // Dispose resources
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach(mat => mat.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [planetTheme, reduceAnimations]);

  return (
    <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-black" style={{ margin: 0, padding: 0 }}>
      <div ref={containerRef} className="w-full h-full overflow-hidden" />
    </div>
  );
}
