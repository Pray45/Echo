import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

// Clean and simple planet scene component
export default function PlanetScene({ onLoadingChange }) {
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

    // Get planet type from URL
    function getQueryParam(name) {
      try {
        return new URLSearchParams(window.location.search).get(name);
      } catch (e) {
        return null;
      }
    }

    // Planet selection
    const planetParam = (getQueryParam('planet') || '').toLowerCase();
    const isEarth = planetParam === 'earth';

    // Planet material - start with neutral color to avoid yellow flash
    // Quick placeholder gradient (generated via shader-like trick using onBeforeCompile if needed)
    const planetMat = new THREE.MeshStandardMaterial({
      color: 0x1a1a1a,
      roughness: isEarth ? 0.6 : 0.8,
      metalness: 0.0,
      transparent: true,
      opacity: 0.0,
      emissive: new THREE.Color(0x060606),
      emissiveIntensity: 0.3
    });

    // Potential alternate compressed versions (webp) - add if you create them later
    // Only include actual existing assets to avoid 404 spam in console.
    // Removed .webp + root-level duplicates that are not present in /assets.
    const textureUrls = isEarth
      ? [
          // Add earth textures here if you place them under assets/earth/
          // 'assets/earth/earth_color.jpg'
        ]
      : [
          'assets/mars/mars_color.jpg'
        ];

    // Preload textures to minimize loading flash
    async function loadPlanetTexture() {
      let loaded = false;
      for (const url of textureUrls) {
        if (loaded) break;
        try {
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
            console.log('[PlanetScene] Texture loaded', url);
          }
        } catch (err) {
          console.warn('[PlanetScene] Texture failed', url, err);
        }
      }
      if (!loaded) {
        // Fallback color quickly
        planetMat.color.set(isEarth ? 0x4f7fa3 : 0x9f6130);
        planetMat.opacity = 1.0;
        planetMat.transparent = false;
        planetMat.needsUpdate = true;
        setIsLoading(false);
        if (typeof onLoadingChange === 'function') onLoadingChange(false);
        console.log('[PlanetScene] Using fallback color');
      }
    }

    // Kick off texture load AFTER first frame so UI can paint sooner
    setTimeout(loadPlanetTexture, 0);

    // Create planet mesh
    const planet = new THREE.Mesh(planetGeo, planetMat);
    planet.rotation.z = THREE.MathUtils.degToRad(isEarth ? 23.44 : 25.19);

    // Planet group
    const planetGroup = new THREE.Group();
    planetGroup.add(planet);

    // Simple atmosphere (optional)
    const atmoParam = getQueryParam('atmo');
    if (atmoParam !== 'off') {
      const atmosphereGeo = new THREE.SphereGeometry(planetRadius * 1.02, 32, 32);
      const atmosphereMat = new THREE.MeshBasicMaterial({
        color: isEarth ? 0x9fcfff : 0xffb88a,
        transparent: true,
        opacity: 0.1,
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

    // Mouse interaction
    let pointerX = 0, pointerY = 0;
    function onPointerMove(e) {
      pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      pointerY = (e.clientY / window.innerHeight) * 2 - 1;
    }
    window.addEventListener('pointermove', onPointerMove);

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
      
      // Rotate planet
  planet.rotation.y += dt * 0.10; // slightly slower for smoother perception on lower fps
      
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
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      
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
  }, []);

  return (
    <div className="fixed inset-0 w-screen h-screen overflow-hidden bg-black" style={{ margin: 0, padding: 0 }}>
      <div ref={containerRef} className="w-full h-full overflow-hidden" />
    </div>
  );
}
