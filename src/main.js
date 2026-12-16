/* ==========================================================================
   AI Setup Pros — 3D Hero Engine (Three.js)
   Builds a floating, interactive 3D scene behind the hero section:
   - AI neural-network node graph (centerpiece)
   - Orbiting geometric shapes (cube / icosahedron / torus knot)
   - Floating particles & depth grid
   - Mouse parallax + scroll-driven float
   ========================================================================== */
import * as THREE from 'three';

const CANVAS_ID = 'hero-canvas';

let scene, camera, renderer, clock;
let centerGroup, orbitGroup, particles, gridMesh;
let mouse = new THREE.Vector2(0, 0);
let targetMouse = new THREE.Vector2(0, 0);
let time = 0;

const COLORS = {
  cyan: 0x22d3ee,
  violet: 0xa78bfa,
  pink: 0xf472b6,
  dark: 0x060a12,
  dim: 0x1e293b,
};

function init() {
  const canvas = document.getElementById(CANVAS_ID);
  if (!canvas) return;

  // --- Scene ---
  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(COLORS.dark, 0.035);

  // --- Camera ---
  camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 200);
  camera.position.set(0, 2, 7);

  // --- Renderer ---
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ReinhardToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  clock = new THREE.Clock();

  // --- Lights ---
  const ambient = new THREE.AmbientLight(0xffffff, 0.5);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.2);
  keyLight.position.set(5, 8, 5);
  scene.add(keyLight);

  const rimLight = new THREE.SpotLight(COLORS.cyan, 3);
  rimLight.position.set(-4, 4, -4);
  rimLight.lookAt(0, 0, 0);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(COLORS.violet, 1.5);
  fillLight.position.set(4, -2, 3);
  scene.add(fillLight);

  // --- Centerpiece: AI neural network node graph ---
  centerGroup = new THREE.Group();
  scene.add(centerGroup);

  const nodeGeo = new THREE.IcosahedronGeometry(0.07, 1);
  const nodeMat = new THREE.MeshStandardMaterial({ color: COLORS.cyan, emissive: COLORS.cyan, emissiveIntensity: 2 });
  const lineMat = new THREE.LineBasicMaterial({ color: COLORS.violet, transparent: true, opacity: 0.35 });

  const nodes = [];
  const edges = [];
  const nodeCount = 14;
  const radius = 1.1;

  for (let i = 0; i < nodeCount; i++) {
    const phi = Math.acos(-1 + (2 * i) / nodeCount);
    const theta = Math.sqrt(nodeCount * Math.PI) * phi;
    const x = radius * Math.sin(phi) * Math.cos(theta);
    const y = radius * Math.sin(phi) * Math.sin(theta);
    const z = radius * Math.cos(phi);

    const mesh = new THREE.Mesh(nodeGeo, nodeMat);
    mesh.position.set(x, y, z);
    mesh.userData = { ox: x, oy: y, oz: z };
    centerGroup.add(mesh);
    nodes.push(mesh);
  }

  // connect each node to its 3 nearest neighbors
  for (let i = 0; i < nodes.length; i++) {
    const dists = [];
    for (let j = 0; j < nodes.length; j++) {
      if (i === j) continue;
      dists.push({ j, d: nodes[i].position.distanceTo(nodes[j].position) });
    }
    dists.sort((a, b) => a.d - b.d);
    for (let k = 0; k < 3 && k < dists.length; k++) {
      const j = dists[k].j;
      const lineGeo = new THREE.BufferGeometry().setFromPoints([nodes[i].position, nodes[j].position]);
      const line = new THREE.Line(lineGeo, lineMat);
      centerGroup.add(line);
      edges.push(line);
    }
  }

  // --- Orbiting shapes ---
  orbitGroup = new THREE.Group();
  scene.add(orbitGroup);

  const shapes = [];
  const shapeData = [
    { geo: new THREE.BoxGeometry(0.6, 0.6, 0.6), color: COLORS.cyan, speed: 0.8, dist: 2.6, yOff: 0.6 },
    { geo: new THREE.IcosahedronGeometry(0.45, 1), color: COLORS.violet, speed: 1.1, dist: 3.2, yOff: -0.5 },
    { geo: new THREE.TorusKnotGeometry(0.35, 0.15, 64, 16), color: COLORS.pink, speed: 1.4, dist: 3.8, yOff: 1.1 },
  ];

  shapeData.forEach((sd, i) => {
    const mat = new THREE.MeshStandardMaterial({
      color: sd.color,
      emissive: sd.color,
      emissiveIntensity: 1.2,
      metalness: 0.6,
      roughness: 0.25,
      transparent: true,
      opacity: 0.95,
    });
    const mesh = new THREE.Mesh(sd.geo, mat);
    mesh.userData = { speed: sd.speed, dist: sd.dist, yOff: sd.yOff, angle: i * 2.1 };
    orbitGroup.add(mesh);
    shapes.push(mesh);
  });

  // --- Floating particles ---
  const particleCount = 160;
  const particleGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(particleCount * 3);
  const pLife = new Float32Array(particleCount);
  for (let i = 0; i < particleCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 24;
    pPos[i * 3 + 1] = (Math.random() - 0.5) * 14;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 24;
    pLife[i] = Math.random();
  }
  particleGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  particleGeo.setAttribute('aLife', new THREE.BufferAttribute(pLife, 1));
  const particleMat = new THREE.PointsMaterial({
    size: 0.06,
    color: COLORS.cyan,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  // --- Depth grid floor ---
  const gridGeo = new THREE.GridGeometry(60, 60, 1, 1);
  const gridMat = new THREE.LineBasicMaterial({ color: COLORS.dim, transparent: true, opacity: 0.15 });
  gridMesh = new THREE.LineSegments(gridGeo, gridMat);
  gridMesh.position.y = -2.6;
  gridMesh.rotation.x = -Math.PI / 2;
  scene.add(gridMesh);

  // --- Interactivity ---
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('resize', onResize);
  window.addEventListener('touchmove', onTouch, { passive: true });

  animate();
}

function onMouseMove(e) {
  targetMouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  targetMouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
}

function onTouch(e) {
  if (e.touches.length) {
    targetMouse.x = (e.touches[0].clientX / window.innerWidth) * 2 - 1;
    targetMouse.y = -(e.touches[0].clientY / window.innerHeight) * 2 + 1;
  }
}

function onResize() {
  if (!camera || !renderer) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();
  time += dt;

  // smooth mouse follow
  mouse.lerp(targetMouse, 0.08);

  // --- center group: slow rotation + mouse drift ---
  centerGroup.rotation.y = time * 0.25 + mouse.x * 0.15;
  centerGroup.rotation.x = time * 0.12 - mouse.y * 0.15;
  centerGroup.position.y = Math.sin(time * 0.7) * 0.25;

  // nodes pulse
  centerGroup.children.forEach((child, i) => {
    if (child.isMesh && child.geometry.type === 'IcosahedronGeometry') {
      const s = 1 + Math.sin(time * 3 + i) * 0.15;
      child.scale.set(s, s, s);
    }
  });

  // --- orbiting shapes ---
  orbitGroup.children.forEach((mesh) => {
    const ud = mesh.userData;
    ud.angle += dt * ud.speed * 0.5;
    mesh.position.x = Math.cos(ud.angle) * ud.dist;
    mesh.position.z = Math.sin(ud.angle) * ud.dist;
    mesh.position.y = ud.yOff + Math.sin(time * 1.5 + ud.angle) * 0.35;
    mesh.rotation.y += dt * 0.8;
    mesh.rotation.x += dt * 0.5;
  });

  // --- particles drift ---
  const pPos = particles.geometry.attributes.position;
  for (let i = 0; i < pPos.count; i++) {
    pPos.setY(i, pPos.getY(i) + dt * 0.15);
    if (pPos.getY(i) > 7) pPos.setY(i, -7);
  }
  pPos.needsUpdate = true;
  particles.rotation.y = time * 0.05;

  // --- grid subtle pulse ---
  const pulse = 1 + Math.sin(time * 1.2) * 0.05;
  gridMesh.scale.set(pulse, 1, pulse);

  // --- camera gentle float ---
  camera.position.x = Math.sin(time * 0.3) * 0.4 + mouse.x * 0.6;
  camera.position.y = 2 + Math.cos(time * 0.4) * 0.3 - mouse.y * 0.6;
  camera.lookAt(0, 0, 0);

  renderer.render(scene, camera);
}

// Graceful fallback if WebGL isn't available
try {
  if (typeof window !== 'undefined') {
    if (document.readyState === 'loading') {
      window.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
} catch (err) {
  console.warn('Three.js init failed, falling back to flat hero:', err);
}

export { scene, camera, renderer, COLORS };

/* ==========================================================================
   UI Interactions (nav, scroll reveal, tilt cards, contact form)
   ========================================================================== */
function setupUI() {
  const navbar = document.getElementById('navbar');
  const navToggle = document.querySelector('.nav-toggle');
  const navLinks = document.querySelector('.nav-links');
  const toggleBtns = document.querySelectorAll('.nav-toggle span');

  // Navbar scroll state
  let lastScrollY = window.scrollY;
  window.addEventListener('scroll', () => {
    const sy = window.scrollY;
    if (sy > 60) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
    lastScrollY = sy;
  });

  // Mobile menu toggle
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      const open = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!open));
      navLinks.classList.toggle('open');
    });
    // Close menu when clicking a link
    document.querySelectorAll('.nav-links a').forEach((a) => {
      a.addEventListener('click', () => {
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Smooth reveal on scroll
  const reveals = document.querySelectorAll('.reveal');
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -80px 0px' }
  );
  reveals.forEach((el) => observer.observe(el));

  // Tilt effect on service cards (mouse-aware)
  const tiltCards = document.querySelectorAll('[data-tilt]');
  tiltCards.forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = ((y - centerY) / centerY) * -6;
      const rotateY = ((x - centerX) / centerX) * 6;
      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = `perspective(1000px) rotateX(0) rotateY(0) translateY(0)`;
    });
  });

  // Contact form
  const form = document.getElementById('contact-form');
  const msg = document.getElementById('form-message');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const btn = form.querySelector('button[type="submit"]');
      const original = btn.textContent;
      btn.textContent = 'Sending…';
      btn.disabled = true;
      setTimeout(() => {
        btn.textContent = original;
        btn.disabled = false;
        msg.textContent = 'Thanks! We’ll be in touch shortly to schedule your free AI audit.';
        msg.style.color = 'var(--success)';
        form.reset();
      }, 1200);
    });
  }

  // Year in footer
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
}

if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', setupUI);
  } else {
    setupUI();
  }
}
