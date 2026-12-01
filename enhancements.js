(() => {
  'use strict';

  // Decorative only: the network and spectrum are a deterministic illustration.
  const progress = document.querySelector('.reading-progress');
  if (progress) {
    let progressFrame = 0;
    const updateProgress = () => {
      progressFrame = 0;
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const fraction = scrollable > 0 ? Math.max(0, Math.min(1, window.scrollY / scrollable)) : 0;
      progress.style.transform = `scaleX(${fraction})`;
    };
    const scheduleProgress = () => {
      if (!progressFrame) progressFrame = window.requestAnimationFrame(updateProgress);
    };
    window.addEventListener('scroll', scheduleProgress, { passive: true });
    window.addEventListener('resize', scheduleProgress, { passive: true });
    window.addEventListener('load', scheduleProgress, { once: true });
    if ('ResizeObserver' in window) new ResizeObserver(scheduleProgress).observe(document.body);
    updateProgress();
  }

  const canvas = document.querySelector('#research-network');
  const wrapper = canvas && canvas.closest('.network-art');
  if (!canvas || !wrapper) return;
  const toggle = wrapper.querySelector('.motion-toggle');
  let context;
  try { context = canvas.getContext('2d', { alpha: true }); } catch (_) { /* Keep the SVG fallback. */ }
  if (!context) {
    if (toggle) toggle.hidden = true;
    return;
  }

  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const palette = ['100, 255, 218', '121, 166, 220', '172, 167, 237'];
  const clusters = [
    { x: -57, y: -49, z: 15, count: 11 },
    { x: 65, y: -7, z: -18, count: 11 },
    { x: -26, y: 67, z: 10, count: 10 }
  ];
  const nodes = [];
  let seed = 127;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  clusters.forEach((cluster, group) => {
    for (let i = 0; i < cluster.count; i += 1) {
      const angle = i * 2.399963229728653 + group * 0.67;
      const radius = 17 + 43 * Math.sqrt(i / (cluster.count - 1));
      nodes.push({
        x: cluster.x + Math.cos(angle) * radius,
        y: cluster.y + Math.sin(angle) * radius * 0.86,
        z: cluster.z + (random() - 0.5) * 77,
        group,
        radius: i === 0 ? 3.5 : 1.7 + random() * 1.1,
        phase: random() * Math.PI * 2
      });
    }
  });

  const edgeKeys = new Set();
  const edges = [];
  const addEdge = (a, b, bridge = false) => {
    const key = `${Math.min(a, b)}:${Math.max(a, b)}`;
    if (edgeKeys.has(key)) return;
    edgeKeys.add(key);
    edges.push({ a, b, bridge });
  };
  nodes.forEach((node, index) => {
    nodes.map((other, otherIndex) => ({
      index: otherIndex,
      group: other.group,
      distance: (node.x - other.x) ** 2 + (node.y - other.y) ** 2 + (node.z - other.z) ** 2 * 0.35
    }))
      .filter(other => other.index !== index && other.group === node.group)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 2)
      .forEach(other => addEdge(index, other.index));
  });
  [[0, 11], [3, 18], [8, 24], [11, 22], [16, 27], [5, 22]].forEach(([a, b]) => addEdge(a, b, true));

  let width = 0;
  let height = 0;
  let pixelRatio = 1;
  let paused = false;
  let visible = false;
  let frame = 0;
  let lastDraw = 0;
  let lastMotionTime = 0;
  let time = 0;
  let dirty = true;
  let pointer = null;
  const frameInterval = 1000 / 30;
  const rgba = (group, alpha) => `rgba(${palette[group]}, ${alpha})`;
  const canAnimate = () => !paused && !motionPreference.matches;

  function updateToggle() {
    if (!toggle) return;
    const chinese = document.documentElement.lang.toLowerCase().startsWith('zh');
    const label = chinese
      ? (paused ? '播放网络动画' : '暂停网络动画')
      : (paused ? 'Play network animation' : 'Pause network animation');
    toggle.setAttribute('aria-label', label);
    toggle.setAttribute('title', label);
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.classList.toggle('is-paused', paused);
    toggle.disabled = motionPreference.matches;
    toggle.hidden = motionPreference.matches;
  }

  function project(node, scale, centerX, centerY) {
    const orbit = time * 0.00007;
    const yaw = -0.17 + Math.sin(orbit) * 0.2;
    const pitch = 0.08 + Math.sin(orbit * 0.73) * 0.09;
    const x = node.x * Math.cos(yaw) + node.z * Math.sin(yaw);
    const depth = node.z * Math.cos(yaw) - node.x * Math.sin(yaw);
    const y = node.y * Math.cos(pitch) - depth * Math.sin(pitch);
    const z = depth * Math.cos(pitch) + node.y * Math.sin(pitch);
    const perspective = 460 / (460 - z);
    const float = Math.sin(time * 0.00034 + (node.phase || 0)) * 2.1;
    return {
      x: centerX + x * perspective * scale,
      y: centerY + (y * perspective + float) * scale,
      z,
      radius: (node.radius || 2) * perspective * scale
    };
  }

  function draw() {
    if (!width || !height) return;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, width, height);
    const scale = Math.min(width * 0.94, height * 0.76) / 320;
    const centerX = width * 0.5;
    const centerY = height * 0.39;
    const projected = nodes.map(node => project(node, scale, centerX, centerY));
    let nearest = -1;
    let closestDistance = (48 * scale) ** 2;
    if (pointer) projected.forEach((node, index) => {
      const distance = (node.x - pointer.x) ** 2 + (node.y - pointer.y) ** 2;
      if (distance < closestDistance) {
        nearest = index;
        closestDistance = distance;
      }
    });

    clusters.forEach((cluster, group) => {
      const point = project(cluster, scale, centerX, centerY);
      const radius = 85 * scale;
      const glow = context.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius);
      glow.addColorStop(0, rgba(group, 0.045));
      glow.addColorStop(1, rgba(group, 0));
      context.fillStyle = glow;
      context.beginPath();
      context.arc(point.x, point.y, radius, 0, Math.PI * 2);
      context.fill();
    });

    // A faint orbit gives depth without competing with the connected structure.
    context.save();
    context.translate(centerX, centerY + 6 * scale);
    context.rotate(-0.31);
    context.strokeStyle = rgba(0, 0.055);
    context.lineWidth = 0.7;
    context.beginPath();
    context.ellipse(0, 0, 145 * scale, 112 * scale, 0, 0.15, Math.PI * 1.8);
    context.stroke();
    context.restore();

    edges.forEach(edge => {
      const a = projected[edge.a];
      const b = projected[edge.b];
      const highlighted = edge.a === nearest || edge.b === nearest;
      const depth = Math.max(0, Math.min(1, ((a.z + b.z) / 2 + 65) / 130));
      const opacity = highlighted ? 0.7 : (edge.bridge ? 0.12 : 0.16) + depth * 0.15;
      const line = context.createLinearGradient(a.x, a.y, b.x, b.y);
      line.addColorStop(0, rgba(nodes[edge.a].group, opacity));
      line.addColorStop(1, rgba(nodes[edge.b].group, opacity));
      context.strokeStyle = line;
      context.lineWidth = highlighted ? 1.2 : 0.7;
      context.beginPath();
      context.moveTo(a.x, a.y);
      context.lineTo(b.x, b.y);
      context.stroke();
    });

    projected.map((point, index) => ({ point, index }))
      .sort((a, b) => a.point.z - b.point.z)
      .forEach(({ point, index }) => {
        const node = nodes[index];
        const highlighted = index === nearest;
        const opacity = 0.5 + Math.max(0, Math.min(1, (point.z + 75) / 150)) * 0.45;
        if (highlighted || node.radius > 3) {
          const radius = point.radius * (highlighted ? 5 : 3.8);
          const glow = context.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius);
          glow.addColorStop(0, rgba(node.group, highlighted ? 0.28 : 0.15));
          glow.addColorStop(1, rgba(node.group, 0));
          context.fillStyle = glow;
          context.beginPath();
          context.arc(point.x, point.y, radius, 0, Math.PI * 2);
          context.fill();
        }
        context.fillStyle = rgba(node.group, highlighted ? 1 : opacity);
        context.beginPath();
        context.arc(point.x, point.y, point.radius, 0, Math.PI * 2);
        context.fill();
        if (highlighted) {
          context.strokeStyle = rgba(node.group, 0.55);
          context.lineWidth = 0.7;
          context.beginPath();
          context.arc(point.x, point.y, point.radius + 5 * scale, 0, Math.PI * 2);
          context.stroke();
        }
      });

    const spectrumWidth = Math.min(width * 0.62, 232);
    const baseline = height * 0.91;
    const barCount = 22;
    const spacing = spectrumWidth / barCount;
    const barWidth = Math.max(2, spacing * 0.5);
    const startX = (width - spectrumWidth) / 2;
    context.strokeStyle = rgba(0, 0.16);
    context.lineWidth = 0.7;
    context.beginPath();
    context.moveTo(startX - 8, baseline + 5);
    context.lineTo(startX + spectrumWidth + 8, baseline + 5);
    context.stroke();
    for (let i = 0; i < barCount; i += 1) {
      const envelope = Math.exp(-i * 0.14);
      const breathe = 1 + Math.sin(time * 0.0006 + i * 0.35) * 0.045;
      const barHeight = (4 + height * 0.108 * envelope) * breathe;
      context.fillStyle = rgba(i < 8 ? 0 : i < 15 ? 1 : 2, 0.2 + envelope * 0.23);
      context.fillRect(startX + i * spacing, baseline - barHeight, barWidth, barHeight);
    }
  }

  function render(timestamp) {
    frame = 0;
    if (!visible || document.hidden) return;
    if (!lastDraw || timestamp - lastDraw >= frameInterval) {
      if (canAnimate()) {
        if (lastMotionTime) time += Math.min(timestamp - lastMotionTime, 80);
        lastMotionTime = timestamp;
      }
      draw();
      dirty = false;
      lastDraw = timestamp;
    }
    if (canAnimate() || dirty) frame = window.requestAnimationFrame(render);
  }

  function synchronize() {
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    lastMotionTime = 0;
    if (visible && !document.hidden && (canAnimate() || dirty)) {
      frame = window.requestAnimationFrame(render);
    }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(width * pixelRatio));
    canvas.height = Math.max(1, Math.round(height * pixelRatio));
    visible = width > 0 && height > 0 && rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
    dirty = true;
    if (width && height) {
      draw();
      wrapper.classList.add('canvas-ready');
    }
    synchronize();
  }

  canvas.addEventListener('pointermove', event => {
    // Touch scrolling needs no decorative hover treatment.
    if (event.pointerType === 'touch') return;
    const rect = canvas.getBoundingClientRect();
    pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    dirty = true;
    if (!frame && visible && !document.hidden) frame = window.requestAnimationFrame(render);
  }, { passive: true });
  canvas.addEventListener('pointerleave', () => {
    pointer = null;
    dirty = true;
    if (!frame && visible && !document.hidden) frame = window.requestAnimationFrame(render);
  });
  if (toggle) toggle.addEventListener('click', () => {
    paused = !paused;
    updateToggle();
    dirty = true;
    synchronize();
  });

  const preferenceChanged = () => {
    updateToggle();
    dirty = true;
    synchronize();
  };
  if (typeof motionPreference.addEventListener === 'function') motionPreference.addEventListener('change', preferenceChanged);
  else if (typeof motionPreference.addListener === 'function') motionPreference.addListener(preferenceChanged);
  new MutationObserver(updateToggle).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  document.addEventListener('visibilitychange', synchronize);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting && width > 0 && height > 0;
      if (visible) dirty = true;
      synchronize();
    }, { threshold: 0 }).observe(wrapper);
  } else {
    window.addEventListener('scroll', () => {
      const rect = canvas.getBoundingClientRect();
      const inView = rect.bottom > 0 && rect.top < window.innerHeight;
      if (inView !== visible) {
        visible = inView;
        if (visible) dirty = true;
        synchronize();
      }
    }, { passive: true });
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  window.addEventListener('resize', resize, { passive: true });
  updateToggle();
  resize();
})();
