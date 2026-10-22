// Home's character (HOME-CHARACTER): a living code walkthrough, drawn in
// 3D from the owner's reference. Three hinged panels read
// code → the current step → visible output: simplified code lines on the
// left, the highlighted line with an amber pointer in the centre, and blocks
// joined by arrows on the right. Two eyes sit above the centre panel and two
// feet below it. Matte cream, graphite, muted teal and amber, slightly
// uneven, like a hand-made wooden toy.
//
// What it does:
// - The pupils follow the pointer anywhere in the window (worked out in each
//   eye's own space, so they stay right as the character turns), kept inside
//   the eyes, with a slight lean; when the pointer leaves the window the
//   gaze relaxes. Occasional blinks.
// - A tap or click on the character (not on empty space; not after a drag)
//   "boops" it: a squash, a blink, a springy rebound, the side panels flutter
//   on their hinges and the feet react. Repeated taps add up only to a
//   limit.
// - Scrolling over it (the dominant axis of the wheel or trackpad; never with
//   Ctrl, which is the browser's zoom) and dragging sideways (mouse, touch,
//   pen) spin it about its vertical axis with momentum; when input stops it
//   slows and settles on the nearest front-facing turn in the direction it
//   was going, never snapping back. Vertical touch gestures scroll the page.
// - Idle: a gentle float, paused during interaction.
// - Reduced motion: no float, no momentum and no automatic blinks; turning
//   follows the input directly and the front is restored at once when input
//   stops; a boop is a blink and a brief squash without a rebound.
// - Keyboard: the character is a button (Enter or Space boops; Left and
//   Right arrows turn it while it has focus).
//
// It is decorative: Home's text says everything. Until it is ready, and if
// WebGL is missing or fails, a still picture of it is shown in the same
// reserved box. three.js (vendored) is loaded only when Home is shown. The
// canvas is transparent. Rendering pauses when it is off screen or the tab
// is hidden, and unmount() releases the renderer, geometry, textures,
// listeners, observers and animation frame.

const THREE_URL = new URL("../../vendor/three/three.module.min.js", import.meta.url).href;

// Colours (sRGB). Graphite is a little lighter on the dark theme so the
// frame stays visible against the page.
const PALETTE = {
  cream: "#f2e6cb",
  creamEdge: "#e2cfa6",
  teal: "#3d988f",
  amber: "#e39a2c",
  pupil: "#16181a",
  glint: "#fbf7ee",
  graphite: { dark: "#50565d", light: "#3b3f44" },
  shadow: { dark: 0.55, light: 0.22 },
};

const TURN = Math.PI * 2;
const SIDE_ANGLE = 0.42;
const MAX_SPIN = 14;
const DRAG_SLOP = 6;
// How quickly a free spin slows (per second, exponential), and how far
// back (radians) it may turn to reach the nearest front once slowed.
const FRICTION = 1.6;
const RETURN = 1.2;
const FAST = 1;

// A small, repeatable random sequence, so the "hand-made" irregularities are
// the same on every visit.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createHomeCharacter(container) {
  const fallback = container.querySelector(".home-character-fallback");
  const control = container.querySelector(".home-character-control");
  const hint = container.querySelector(".home-character-hint");
  let mounted = null;
  let mounting = null;
  let generation = 0;

  function webglAvailable() {
    try {
      const probe = document.createElement("canvas");
      return Boolean(probe.getContext("webgl2") || probe.getContext("webgl"));
    } catch {
      return false;
    }
  }

  function showFallback() {
    container.classList.remove("is-live");
    control.hidden = true;
    hint.hidden = true;
  }

  async function mount() {
    if (mounted || mounting) return mounting;
    const mine = ++generation;
    mounting = (async () => {
      if (!webglAvailable()) {
        container.dataset.character = "fallback";
        return showFallback();
      }
      let THREE;
      try {
        THREE = await import(THREE_URL);
      } catch {
        container.dataset.character = "fallback";
        return showFallback();
      }
      // Left Home while loading.
      if (mine !== generation) return;
      try {
        mounted = build(THREE);
        container.dataset.character = "live";
      } catch {
        mounted?.dispose();
        mounted = null;
        container.dataset.character = "fallback";
        showFallback();
      }
    })().finally(() => {
      mounting = null;
    });
    return mounting;
  }

  function unmount() {
    generation += 1;
    mounted?.dispose();
    mounted = null;
    showFallback();
    delete container.dataset.character;
  }

  // --- The character -----------------------------------------------------

  function build(THREE) {
    const motion = () => document.documentElement.dataset.motion === "reduce" ? "reduce" : "allow";
    const theme = () => document.documentElement.dataset.theme === "light" ? "light" : "dark";
    const rand = seeded(20261022);
    const jitter = (amount) => (rand() - 0.5) * 2 * amount;

    const canvas = document.createElement("canvas");
    canvas.className = "home-character-canvas";
    canvas.setAttribute("aria-hidden", "true");
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1.5, 0.1, 50);
    const disposables = [];
    const keep = (thing) => (disposables.push(thing), thing);

    // A faint, uneven grain (paint on wood), drawn once: multiplies the
    // colours by 0.9–1.
    const grainCanvas = document.createElement("canvas");
    grainCanvas.width = grainCanvas.height = 128;
    const g = grainCanvas.getContext("2d");
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) {
      const v = 230 + Math.floor(rand() * 26);
      g.fillStyle = `rgb(${v},${v},${v})`;
      g.fillRect(rand() * 128, rand() * 128, 1 + rand() * 2.5, 1 + rand() * 1.5);
    }
    g.globalAlpha = 0.035;
    g.strokeStyle = "#000000";
    for (let i = 0; i < 10; i++) {
      g.beginPath();
      const y = rand() * 128;
      g.moveTo(0, y);
      g.bezierCurveTo(40, y + jitter(6), 90, y + jitter(6), 128, y + jitter(4));
      g.stroke();
    }
    const grain = keep(new THREE.CanvasTexture(grainCanvas));
    grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
    grain.repeat.set(2, 2);
    grain.colorSpace = THREE.SRGBColorSpace;

    const matte = (color, extra = {}) => keep(new THREE.MeshStandardMaterial({ color, roughness: 0.86, metalness: 0, map: grain, ...extra }));
    const mat = {
      graphite: matte(PALETTE.graphite[theme()]),
      cream: matte(PALETTE.cream),
      creamEdge: matte(PALETTE.creamEdge, { roughness: 0.9 }),
      teal: matte(PALETTE.teal, { roughness: 0.78 }),
      amber: matte(PALETTE.amber, { roughness: 0.74 }),
      pupil: keep(new THREE.MeshStandardMaterial({ color: PALETTE.pupil, roughness: 0.4, metalness: 0 })),
      glint: keep(new THREE.MeshBasicMaterial({ color: PALETTE.glint })),
    };

    // --- Geometry helpers ---

    function roundedRect(w, h, r) {
      const shape = new THREE.Shape();
      const x = -w / 2;
      const y = -h / 2;
      shape.moveTo(x + r, y);
      shape.lineTo(x + w - r, y);
      shape.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
      shape.lineTo(x + w, y + h - r);
      shape.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
      shape.lineTo(x + r, y + h);
      shape.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
      shape.lineTo(x, y + r);
      shape.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
      return shape;
    }

    // A rounded slab, centred, with softened (bevelled) edges.
    function slab(w, h, depth, r, bevel = Math.min(0.02, depth / 3)) {
      const geometry = new THREE.ExtrudeGeometry(roundedRect(w - 2 * bevel, h - 2 * bevel, Math.max(0.005, r - bevel)), {
        depth: Math.max(0.001, depth - 2 * bevel),
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 3,
        curveSegments: 8,
      });
      geometry.translate(0, 0, -(depth - 2 * bevel) / 2);
      return keep(geometry);
    }

    // A rounded frame (a slab with a rounded hole).
    function rim(w, h, depth, r, border) {
      const shape = roundedRect(w, h, r);
      shape.holes.push(roundedRect(w - 2 * border, h - 2 * border, Math.max(0.01, r - border * 0.6)));
      const bevel = 0.02;
      const geometry = new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: 0.012, bevelSegments: 3, curveSegments: 8 });
      geometry.translate(0, 0, -(depth - 2 * bevel) / 2);
      return keep(geometry);
    }

    const mesh = (geometry, material, x = 0, y = 0, z = 0) => {
      const m = new THREE.Mesh(geometry, material);
      m.position.set(x, y, z);
      return m;
    };

    function tube(points, radius, material) {
      const path = new THREE.CurvePath();
      for (let i = 1; i < points.length; i++) path.add(new THREE.LineCurve3(new THREE.Vector3(...points[i - 1]), new THREE.Vector3(...points[i])));
      const group = new THREE.Group();
      group.add(new THREE.Mesh(keep(new THREE.TubeGeometry(path, points.length * 6, radius, 8, false)), material));
      // Rounded ends and joints.
      for (const p of points) group.add(mesh(keep(new THREE.SphereGeometry(radius, 10, 8)), material, ...p));
      return group;
    }

    function curvedArrow(from, control2, to, material) {
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...from), new THREE.Vector3(...control2), new THREE.Vector3(...to));
      const group = new THREE.Group();
      group.add(new THREE.Mesh(keep(new THREE.TubeGeometry(curve, 16, 0.016, 8, false)), material));
      const head = mesh(keep(new THREE.ConeGeometry(0.04, 0.08, 12)), material, ...to);
      const direction = curve.getTangent(1);
      head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
      group.add(head);
      return group;
    }

    // A raised bar on a panel face, a little uneven.
    function bar(length, x, y, material, height = 0.1) {
      const m = mesh(slab(length, height, 0.04, height / 2, 0.012), material, x + jitter(0.006), y + jitter(0.006), 0.02);
      m.rotation.z = jitter(0.015);
      return m;
    }

    // A panel: graphite back and rim round a recessed cream face; features
    // sit on the face (local z from the face's surface).
    const PANEL_DEPTH = 0.16;
    function panel(w, h) {
      const group = new THREE.Group();
      group.add(mesh(slab(w, h, 0.09, 0.13), mat.graphite, 0, 0, -0.035));
      group.add(mesh(rim(w, h, 0.09, 0.13, 0.075), mat.graphite, 0, 0, 0.035));
      group.add(mesh(slab(w - 0.13, h - 0.13, 0.03, 0.08, 0.01), mat.cream, 0, 0, 0.02));
      // The back: a raised plate and four screws, so it reads from behind.
      const back = mesh(slab(w * 0.62, h * 0.5, 0.02, 0.06, 0.006), mat.graphite, 0, 0, -PANEL_DEPTH / 2 - 0.004);
      group.add(back);
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const screw = mesh(keep(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 12)), mat.cream, sx * (w / 2 - 0.12), sy * (h / 2 - 0.12), -PANEL_DEPTH / 2 - 0.006);
        screw.rotation.x = Math.PI / 2;
        group.add(screw);
      }
      const face = new THREE.Group();
      face.position.z = 0.035;
      group.add(face);
      return { group, face };
    }

    // --- Assembly ---
    // root: on the ground (float, squash about the feet)
    //   spin: turned about the vertical axis
    //     lean: towards the pointer
    //       body: panels, hinges, eyes, legs and feet
    const root = new THREE.Group();
    const spin = new THREE.Group();
    const lean = new THREE.Group();
    const body = new THREE.Group();
    root.add(spin);
    spin.add(lean);
    lean.add(body);
    scene.add(root);
    body.position.y = 1.06;

    const CW = 1.5;
    const CH = 1.25;
    const SW = 1.32;
    const SH = 1.18;

    // Centre: the current step. Three lines; the middle one is highlighted
    // (teal), with the amber pointer at its start and a few sparks at its
    // end.
    const centre = panel(CW, CH);
    body.add(centre.group);
    centre.face.add(bar(0.66, 0.13, 0.31, mat.graphite));
    centre.face.add(bar(0.7, 0.15, 0, mat.teal, 0.15));
    centre.face.add(bar(0.66, 0.13, -0.31, mat.graphite));
    const arrowShape = new THREE.Shape();
    arrowShape.moveTo(-0.17, 0.045);
    arrowShape.lineTo(-0.02, 0.045);
    arrowShape.lineTo(-0.02, 0.11);
    arrowShape.lineTo(0.1, 0);
    arrowShape.lineTo(-0.02, -0.11);
    arrowShape.lineTo(-0.02, -0.045);
    arrowShape.lineTo(-0.17, -0.045);
    arrowShape.closePath();
    const arrowGeometry = keep(new THREE.ExtrudeGeometry(arrowShape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.016, bevelSegments: 3 }));
    const pointer = mesh(arrowGeometry, mat.amber, -0.36, 0, 0.02);
    pointer.rotation.z = jitter(0.03);
    centre.face.add(pointer);
    for (const angle of [0.75, 0, -0.75]) {
      const spark = mesh(keep(new THREE.CapsuleGeometry(0.013, 0.05, 4, 8)), mat.graphite, 0.57 + Math.cos(angle) * 0.07, Math.sin(angle) * 0.1, 0.03);
      spark.rotation.z = angle - Math.PI / 2;
      centre.face.add(spark);
    }

    // Hinges: two knuckles on each joint, joining the panels without a gap.
    for (const side of [-1, 1]) {
      for (const y of [0.33, -0.33]) {
        const knuckle = mesh(keep(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 14)), mat.graphite, side * (CW / 2 + 0.005), y, 0.0);
        body.add(knuckle);
      }
    }

    // Side panels turn about their hinge (the centre panel's edge), folded a
    // little towards the viewer.
    function sidePanel(side) {
      const hinge = new THREE.Group();
      hinge.position.x = side * (CW / 2 + 0.01);
      hinge.rotation.y = side * -SIDE_ANGLE;
      const p = panel(SW, SH);
      p.group.position.x = side * (SW / 2 + 0.01);
      hinge.add(p.group);
      body.add(hinge);
      return { hinge, face: p.face };
    }

    // Left: the code. "<>" and three lines, each with a short indent mark;
    // the middle line is the one being run (teal).
    const left = sidePanel(-1);
    left.face.add(tube([[-0.31, 0.43, 0.035], [-0.4, 0.35, 0.035], [-0.31, 0.27, 0.035]], 0.022, mat.graphite));
    left.face.add(tube([[-0.17, 0.43, 0.035], [-0.08, 0.35, 0.035], [-0.17, 0.27, 0.035]], 0.022, mat.graphite));
    for (const [y, material] of [[0.1, mat.graphite], [-0.13, mat.teal], [-0.36, mat.graphite]]) {
      left.face.add(bar(0.11, -0.39, y, mat.graphite));
      left.face.add(bar(0.66, 0.11, y, material));
    }

    // Right: the output. Three blocks stepping down, joined by curved arrows,
    // and a ball in a little round recess.
    const right = sidePanel(1);
    const cube = (x, y) => {
      const m = mesh(slab(0.25, 0.22, 0.2, 0.04, 0.02), mat.teal, x, y, 0.1);
      m.rotation.z = jitter(0.04);
      return m;
    };
    right.face.add(cube(-0.33, 0.3), cube(-0.06, 0.0), cube(0.2, -0.3));
    right.face.add(curvedArrow([-0.15, 0.32, 0.06], [-0.04, 0.32, 0.06], [-0.04, 0.17, 0.06], mat.graphite));
    right.face.add(curvedArrow([0.12, 0.02, 0.06], [0.23, 0.02, 0.06], [0.23, -0.13, 0.06], mat.graphite));
    right.face.add(mesh(keep(new THREE.TorusGeometry(0.105, 0.022, 10, 28)), mat.creamEdge, 0.42, -0.33, 0.02));
    right.face.add(mesh(keep(new THREE.SphereGeometry(0.085, 20, 14)), mat.teal, 0.42, -0.33, 0.05));
    for (const angle of [2.0, 1.45, 0.9]) {
      const spark = mesh(keep(new THREE.CapsuleGeometry(0.012, 0.04, 4, 8)), mat.graphite, 0.42 + Math.cos(angle) * 0.17, -0.33 + Math.sin(angle) * 0.17, 0.03);
      spark.rotation.z = angle - Math.PI / 2;
      right.face.add(spark);
    }

    // Eyes: graphite sockets on the centre panel's top edge, cream with a
    // dark pupil and a glint; a graphite lid closes from the top.
    const SCLERA = 0.205;
    const PUPIL = 0.092;
    const PUPIL_REACH = SCLERA - PUPIL - 0.02;
    const eyes = [-0.34, 0.34].map((x) => {
      const eye = new THREE.Group();
      eye.position.set(x, CH / 2 + 0.11, 0.0);
      const socket = mesh(keep(new THREE.CylinderGeometry(0.27, 0.27, 0.24, 36)), mat.graphite);
      socket.rotation.x = Math.PI / 2;
      eye.add(socket);
      const sclera = mesh(keep(new THREE.CylinderGeometry(SCLERA, SCLERA, 0.03, 36)), mat.cream, 0, 0, 0.125);
      sclera.rotation.x = Math.PI / 2;
      eye.add(sclera);
      const pupilGroup = new THREE.Group();
      pupilGroup.position.z = 0.142;
      const pupil = mesh(keep(new THREE.CylinderGeometry(PUPIL, PUPIL, 0.02, 28)), mat.pupil);
      pupil.rotation.x = Math.PI / 2;
      pupilGroup.add(pupil);
      pupilGroup.add(mesh(keep(new THREE.SphereGeometry(0.026, 12, 8)), mat.glint, 0.034, 0.036, 0.012));
      eye.add(pupilGroup);
      const lidGeometry = keep(new THREE.CylinderGeometry(SCLERA + 0.012, SCLERA + 0.012, 0.03, 36));
      lidGeometry.rotateX(Math.PI / 2);
      lidGeometry.translate(0, -(SCLERA + 0.012), 0);
      const lid = mesh(lidGeometry, mat.graphite, 0, SCLERA + 0.012, 0.16);
      lid.scale.y = 0.001;
      lid.visible = false;
      eye.add(lid);
      body.add(eye);
      return { eye, pupilGroup, lid, offset: new THREE.Vector2() };
    });

    // Legs and feet (teal shoes with graphite soles).
    const feet = [-0.3, 0.3].map((x) => {
      const leg = mesh(slab(0.19, 0.3, 0.16, 0.05), mat.graphite, x, -CH / 2 - 0.13, -0.01);
      body.add(leg);
      const foot = new THREE.Group();
      foot.position.set(x, -CH / 2 - 0.3, 0.0);
      const shoe = mesh(slab(0.42, 0.15, 0.36, 0.06), mat.teal, x > 0 ? 0.04 : -0.04, -0.02, 0.09);
      shoe.rotation.y = x > 0 ? -0.14 : 0.14;
      foot.add(shoe);
      const sole = mesh(slab(0.43, 0.05, 0.37, 0.02, 0.012), mat.graphite, shoe.position.x, -0.11, 0.09);
      sole.rotation.y = shoe.rotation.y;
      foot.add(sole);
      body.add(foot);
      return foot;
    });

    // A soft shadow on the ground (a blurred disc, not a shadow map).
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = shadowCanvas.height = 128;
    const sg = shadowCanvas.getContext("2d");
    const gradient = sg.createRadialGradient(64, 64, 4, 64, 64, 62);
    gradient.addColorStop(0, "rgba(0,0,0,0.9)");
    gradient.addColorStop(0.55, "rgba(0,0,0,0.35)");
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    sg.fillStyle = gradient;
    sg.fillRect(0, 0, 128, 128);
    const shadowTexture = keep(new THREE.CanvasTexture(shadowCanvas));
    const shadowMaterial = keep(new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, opacity: PALETTE.shadow[theme()] }));
    const shadow = new THREE.Mesh(keep(new THREE.PlaneGeometry(3.2, 1.3)), shadowMaterial);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.002;
    scene.add(shadow);

    // Light: a warm key from the upper left, a cool fill, and a rim from
    // behind so the graphite edges read on a dark page.
    scene.add(keep(new THREE.HemisphereLight(0xfff4e0, 0x2a3036, 1.6)));
    const key = new THREE.DirectionalLight(0xfff1dc, 2.1);
    key.position.set(-3, 5, 6);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xdce8ff, 0.55);
    fill.position.set(4, 1.5, 3);
    scene.add(fill);
    const rimLight = new THREE.DirectionalLight(0xffffff, 1.1);
    rimLight.position.set(0, 4, -5);
    scene.add(rimLight);

    function applyTheme() {
      const t = theme();
      mat.graphite.color.set(PALETTE.graphite[t]);
      shadowMaterial.opacity = PALETTE.shadow[t];
    }

    // --- Framing -----------------------------------------------------------
    // Rotation-safe: the camera stands back just far enough that the whole
    // character stays in view at every turn, at the boop's full squash and
    // stretch and the float's height (perspective included: a panel turning
    // towards the camera looks bigger and lower). The model is measured once
    // as a profile: its vertices in height bands, each band's reach from the
    // turning axis; a turn sweeps each band round a circle of that radius.
    scene.updateMatrixWorld(true);
    const BANDS = 12;
    const vertex = new THREE.Vector3();
    let low = Infinity;
    let high = -Infinity;
    const points = [];
    body.traverse((object) => {
      if (!object.isMesh) return;
      const position = object.geometry.attributes.position;
      for (let i = 0; i < position.count; i++) {
        vertex.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld);
        points.push([vertex.y, Math.hypot(vertex.x, vertex.z)]);
        low = Math.min(low, vertex.y);
        high = Math.max(high, vertex.y);
      }
    });
    const band = (y) => Math.min(BANDS - 1, Math.floor(((y - low) / (high - low)) * BANDS));
    const reach = new Array(BANDS).fill(0);
    for (const [y, r] of points) reach[band(y)] = Math.max(reach[band(y)], r);
    // Each band's edges, at the extremes of squash (wider, lower) and
    // stretch (narrower, taller), raised by the float.
    const rings = [];
    for (let i = 0; i < BANDS; i++) {
      if (!reach[i]) continue;
      for (const [sx, sy] of [[1.09, 0.84], [0.93, 1.16]]) {
        for (const y of [low + ((high - low) * i) / BANDS, low + ((high - low) * (i + 1)) / BANDS]) rings.push([reach[i] * sx, y * sy + 0.04]);
      }
    }
    const centreY = (low + high * 1.16) / 2;
    const probe = new THREE.Vector3();
    function fits(distance) {
      camera.position.set(0, centreY + 0.35, distance);
      camera.lookAt(0, centreY, 0);
      camera.updateMatrixWorld(true);
      for (const [r, y] of rings) {
        for (let a = 0; a < TURN; a += Math.PI / 24) {
          probe.set(r * Math.cos(a), y, r * Math.sin(a)).project(camera);
          if (Math.abs(probe.x) > 0.97 || Math.abs(probe.y) > 0.97) return false;
        }
      }
      return true;
    }
    function frame() {
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      let distance = 3;
      while (distance < 40 && !fits(distance)) distance += 0.05;
      fits(distance);
    }

    // --- State -------------------------------------------------------------
    const state = {
      angle: 0,
      velocity: 0,
      lastInput: -1,
      settling: null,
      dragging: null,
      pointer: null, // { x, y } in the canvas's normalised coordinates, or null (relaxed)
      squash: 0,
      squashVelocity: 0,
      flutter: 0,
      flutterVelocity: 0,
      kick: 0,
      kickVelocity: 0,
      blink: 0,
      blinkStart: -1,
      nextBlink: 2 + rand() * 3,
      idle: 1,
      boops: 0,
      lean: new THREE.Vector2(),
      reducedSquashUntil: -1,
    };
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const gazePlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -2.6);
    const gazePoint = new THREE.Vector3();
    let time = 0;

    const clock = { last: performance.now() };
    const now = () => time;

    function normalised(event) {
      const rect = canvas.getBoundingClientRect();
      return { x: ((event.clientX - rect.left) / rect.width) * 2 - 1, y: -(((event.clientY - rect.top) / rect.height) * 2 - 1) };
    }

    function hits(event) {
      const p = normalised(event);
      ndc.set(p.x, p.y);
      raycaster.setFromCamera(ndc, camera);
      return raycaster.intersectObject(root, true).length > 0;
    }

    function boop() {
      state.boops += 1;
      state.blinkStart = now();
      if (motion() === "reduce") {
        state.reducedSquashUntil = now() + 0.14;
        return;
      }
      // Impulses add up, within limits.
      state.squashVelocity = Math.min(state.squashVelocity + 3.2, 4.2);
      state.flutterVelocity = Math.min(state.flutterVelocity + 5, 7);
      state.kickVelocity = Math.min(state.kickVelocity + 4.5, 6);
    }

    function turnBy(radians) {
      state.lastInput = now();
      state.settling = null;
      if (motion() === "reduce") state.angle += radians;
      else state.velocity = Math.max(-MAX_SPIN, Math.min(MAX_SPIN, state.velocity + radians * 6));
    }

    // --- Input -------------------------------------------------------------
    const abort = new AbortController();
    const on = (target, type, handler, options = {}) => target.addEventListener(type, handler, { ...options, signal: abort.signal });

    on(window, "pointermove", (event) => {
      state.pointer = normalised(event);
    }, { passive: true });
    // The pointer left the window: the gaze relaxes.
    on(document.documentElement, "pointerleave", () => {
      state.pointer = null;
    });
    on(window, "blur", () => {
      state.pointer = null;
    });

    on(control, "pointerdown", (event) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      state.dragging = { id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, lastT: now(), started: now(), moved: false, turning: false, rate: 0 };
    });
    on(control, "pointermove", (event) => {
      const drag = state.dragging;
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.turning) {
        if (Math.abs(dx) > DRAG_SLOP && Math.abs(dx) > Math.abs(dy) * 1.2) {
          drag.turning = true;
          drag.moved = true;
          drag.lastX = event.clientX;
          try {
            control.setPointerCapture(event.pointerId);
          } catch {}
        } else if (Math.hypot(dx, dy) > DRAG_SLOP) {
          // Mostly vertical: the page scrolls (touch), and it is no tap.
          drag.moved = true;
        }
        return;
      }
      // At most a quarter turn per event (a pointer that jumps, or leaves
      // and comes back, can't fling it round).
      const step = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, (event.clientX - drag.lastX) * (TURN / Math.max(500, canvas.clientWidth * 1.4))));
      const dt = Math.max(0.008, now() - drag.lastT);
      state.angle += step;
      drag.rate = drag.rate * 0.6 + (step / dt) * 0.4;
      drag.lastX = event.clientX;
      drag.lastT = now();
      state.velocity = 0;
      state.settling = null;
      state.lastInput = now();
    });
    function endDrag(event, cancelled) {
      const drag = state.dragging;
      if (!drag || drag.id !== event.pointerId) return;
      state.dragging = null;
      if (drag.turning) {
        state.lastInput = now();
        // A modest throw; none if the pointer had stopped before release.
        const fresh = now() - drag.lastT < 0.08;
        state.velocity = cancelled || !fresh || motion() === "reduce" ? 0 : Math.max(-8, Math.min(8, drag.rate * 0.6));
        return;
      }
      if (!cancelled && !drag.moved && now() - drag.started < 0.6 && hits(event)) boop();
    }
    on(control, "pointerup", (event) => endDrag(event, false));
    on(control, "pointercancel", (event) => endDrag(event, true));
    on(control, "lostpointercapture", (event) => {
      if (state.dragging?.turning && state.dragging.id === event.pointerId) endDrag(event, false);
    });
    // Released or cancelled anywhere (outside the box or the window, where
    // a browser may not deliver it to the box), or the window lost focus:
    // the drag ends there too.
    on(window, "pointerup", (event) => endDrag(event, false));
    on(window, "pointercancel", (event) => endDrag(event, true));
    on(window, "blur", () => {
      if (state.dragging) endDrag({ pointerId: state.dragging.id }, true);
    });

    // Wheel and trackpad over the character: the dominant axis turns it.
    // Ctrl (the browser's zoom gesture) is left alone, and so is the page
    // outside this box.
    on(control, "wheel", (event) => {
      if (event.ctrlKey) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? container.clientHeight : 1;
      const dx = event.deltaX * unit;
      const dy = event.deltaY * unit;
      const delta = Math.abs(dx) > Math.abs(dy) ? dx : dy;
      if (!delta) return;
      event.preventDefault();
      const clamped = Math.max(-120, Math.min(120, delta));
      turnBy(clamped * 0.0055);
    }, { passive: false });

    // Keyboard: Enter or Space boop (the button's click); the arrows turn it.
    on(control, "click", (event) => {
      if (event.detail === 0) boop();
    });
    on(control, "keydown", (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      turnBy((event.key === "ArrowRight" ? 1 : -1) * (Math.PI / 4));
    });

    // --- Animation ---------------------------------------------------------
    const spring = (value, velocity, stiffness, damping, dt) => {
      const a = -stiffness * value - damping * velocity;
      velocity += a * dt;
      value += velocity * dt;
      return [value, velocity];
    };

    function updateSpin(dt) {
      if (state.dragging?.turning) return;
      const idleFor = now() - state.lastInput;
      if (motion() === "reduce") {
        // No momentum: the front comes back at once after a pause.
        state.velocity = 0;
        if (state.lastInput >= 0 && idleFor > 1.2) state.angle = Math.round(state.angle / TURN) * TURN;
        return;
      }
      if (!state.settling) {
        state.angle += state.velocity * dt;
        state.velocity *= Math.exp(-dt * FRICTION);
        // Once input has stopped, it settles.
        if (idleFor > 0.15) state.settling = settleTarget();
        return;
      }
      const { target, ahead, v0, d0 } = state.settling;
      const remaining = target - state.angle;
      if (ahead) {
        // Coasting in at an even deceleration from the speed it had, so it
        // only slows, never turns back, and stops at the front.
        const speed = v0 * Math.sqrt(Math.max(0, Math.abs(remaining)) / d0);
        state.velocity = Math.sign(remaining) * Math.max(speed, Math.abs(remaining) > 0.002 ? 0.01 : 0);
        state.angle += state.velocity * dt;
        if ((target - state.angle) * Math.sign(remaining) < 0) state.angle = target;
      } else if (Math.abs(state.velocity) >= 0.3 && Math.sign(state.velocity) !== Math.sign(remaining)) {
        // Going back to the nearest front: first slow down...
        state.angle += state.velocity * dt;
        state.velocity *= Math.exp(-dt * FRICTION * 1.5);
      } else {
        // ...then a soft spring that doesn't overshoot.
        [state.angle, state.velocity] = (([x, v]) => [target + x, v])(spring(state.angle - target, state.velocity, 4, 4, dt));
      }
      if (Math.abs(target - state.angle) < 0.002 && Math.abs(state.velocity) < 0.05) {
        // A whole number of turns is the same pose; keep the angle small.
        state.angle = 0;
        state.velocity = 0;
        state.settling = null;
      }
    }

    // Where a spin comes to rest: the front-facing turn nearest to where
    // friction alone would stop it. A fast spin (at least FAST) whose nearest
    // front is ahead coasts in; if that front is just behind (at most RETURN
    // radians from the stopping point) it slows and comes gently back, and
    // further than that it carries on to the next front ahead instead of
    // swinging back. A slow turn comes back to the nearest front gently.
    function settleTarget() {
      const v = state.velocity;
      const direction = Math.abs(v) >= FAST ? Math.sign(v) : 0;
      const stop = state.angle + v / FRICTION;
      let target = Math.round((direction ? stop : state.angle) / TURN) * TURN;
      if (Math.abs(target - state.angle) < 0.002 && Math.abs(v) < 0.05) {
        state.angle = 0;
        state.velocity = 0;
        return null;
      }
      let ahead = Boolean(direction) && Math.sign(target - state.angle) === direction;
      if (direction && !ahead && Math.abs(stop - target) > RETURN) {
        target += direction * TURN;
        ahead = true;
      }
      return { target, ahead, v0: Math.abs(v), d0: Math.abs(target - state.angle) };
    }

    function updateEyes(dt) {
      const relaxed = !state.pointer;
      for (const eye of eyes) {
        let tx = 0;
        let ty = -0.25 * PUPIL_REACH;
        if (!relaxed) {
          ndc.set(state.pointer.x, state.pointer.y);
          raycaster.setFromCamera(ndc, camera);
          if (raycaster.ray.intersectPlane(gazePlane, gazePoint)) {
            const local = eye.eye.worldToLocal(gazePoint.clone());
            const depth = Math.max(0.6, local.z);
            tx = (local.x / depth) * 0.42;
            ty = (local.y / depth) * 0.42;
            const length = Math.hypot(tx, ty);
            const max = PUPIL_REACH;
            if (length > max) {
              tx *= max / length;
              ty *= max / length;
            }
          }
        }
        const k = 1 - Math.exp(-dt * (motion() === "reduce" ? 30 : 12));
        eye.offset.x += (tx - eye.offset.x) * k;
        eye.offset.y += (ty - eye.offset.y) * k;
        eye.pupilGroup.position.x = eye.offset.x;
        eye.pupilGroup.position.y = eye.offset.y;
      }
      // Blinks: occasional, and on a boop.
      if (motion() !== "reduce" && state.blinkStart < 0 && now() > state.nextBlink) state.blinkStart = now();
      let lid = 0;
      if (state.blinkStart >= 0) {
        const t = (now() - state.blinkStart) / 0.17;
        if (t >= 1) {
          state.blinkStart = -1;
          state.nextBlink = now() + 2.5 + rand() * 4;
        } else lid = Math.sin(t * Math.PI);
      }
      state.blink = lid;
      for (const eye of eyes) {
        eye.lid.visible = lid > 0.02;
        eye.lid.scale.y = Math.max(0.001, lid);
      }
    }

    function updateBody(dt) {
      const reduced = motion() === "reduce";
      [state.squash, state.squashVelocity] = spring(state.squash, state.squashVelocity, 170, 9, dt);
      [state.flutter, state.flutterVelocity] = spring(state.flutter, state.flutterVelocity, 110, 7, dt);
      [state.kick, state.kickVelocity] = spring(state.kick, state.kickVelocity, 140, 9, dt);
      state.squash = Math.max(-0.16, Math.min(0.2, state.squash));
      state.flutter = Math.max(-0.3, Math.min(0.3, state.flutter));
      state.kick = Math.max(-0.3, Math.min(0.3, state.kick));
      const squash = reduced ? (now() < state.reducedSquashUntil ? 0.05 : 0) : state.squash;
      root.scale.set(1 + squash * 0.45, 1 - squash, 1 + squash * 0.45);
      left.hinge.rotation.y = SIDE_ANGLE + state.flutter;
      right.hinge.rotation.y = -SIDE_ANGLE - state.flutter * 0.85;
      feet[0].rotation.x = state.kick;
      feet[1].rotation.x = -state.kick * 0.8;
      // Idle float, paused while being handled.
      const busy = state.dragging || state.settling || Math.abs(state.velocity) > 0.05 || Math.abs(state.squashVelocity) > 0.05 || now() - state.lastInput < 1.2;
      state.idle += ((busy || reduced ? 0 : 1) - state.idle) * (1 - Math.exp(-dt * 3));
      const float = reduced ? 0 : state.idle;
      root.position.y = Math.sin(now() * 1.7) * 0.035 * float;
      root.rotation.z = Math.sin(now() * 0.9) * 0.018 * float;
      shadow.scale.setScalar(1 - root.position.y * 0.6);
      // A slight lean towards the pointer.
      const p = state.pointer || { x: 0, y: -0.2 };
      const tx = Math.max(-1.5, Math.min(1.5, p.x));
      const ty = Math.max(-1.5, Math.min(1.5, p.y));
      const k = 1 - Math.exp(-dt * 5);
      state.lean.x += (tx - state.lean.x) * k;
      state.lean.y += (ty - state.lean.y) * k;
      const calm = Math.max(0, 1 - Math.abs(state.velocity) / 3);
      lean.rotation.y = state.lean.x * 0.1 * calm;
      lean.rotation.x = -state.lean.y * 0.05 * calm;
      spin.rotation.y = state.angle;
    }

    // --- Loop: only while shown -------------------------------------------
    let frameId = 0;
    let onScreen = true;
    const running = () => onScreen && document.visibilityState === "visible";
    function tick(at) {
      frameId = 0;
      const dt = Math.min(0.05, Math.max(0, (at - clock.last) / 1000));
      clock.last = at;
      time += dt;
      updateSpin(dt);
      updateEyes(dt);
      updateBody(dt);
      renderer.render(scene, camera);
      if (running()) frameId = requestAnimationFrame(tick);
    }
    function wake() {
      if (frameId || !running()) return;
      clock.last = performance.now();
      frameId = requestAnimationFrame(tick);
    }
    function sleep() {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }

    const visibility = new IntersectionObserver((entries) => {
      onScreen = entries.some((e) => e.isIntersecting);
      if (onScreen) wake();
      else sleep();
    });
    visibility.observe(container);
    on(document, "visibilitychange", () => (running() ? wake() : sleep()));
    const resize = new ResizeObserver(() => {
      frame();
      if (!frameId) renderer.render(scene, camera);
    });
    resize.observe(container);
    const themeWatch = new MutationObserver(() => {
      applyTheme();
      if (!frameId) renderer.render(scene, camera);
    });
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-motion"] });

    on(canvas, "webglcontextlost", (event) => {
      event.preventDefault();
      sleep();
      container.dataset.character = "fallback";
      canvas.remove();
      showFallback();
    });

    // --- Show it ----------------------------------------------------------
    applyTheme();
    container.prepend(canvas);
    frame();
    renderer.render(scene, camera);
    container.classList.add("is-live");
    control.hidden = false;
    hint.hidden = false;
    wake();

    // Diagnostics for tests and measurements (like window.__iseecode).
    const diagnostics = {
      state: () => ({
        angle: state.angle,
        velocity: state.velocity,
        settling: Boolean(state.settling),
        dragging: Boolean(state.dragging?.turning),
        squash: state.squash,
        flutter: state.flutter,
        kick: state.kick,
        blink: state.blink,
        idle: state.idle,
        boops: state.boops,
        pupils: eyes.map((e) => ({ x: e.offset.x, y: e.offset.y })),
        pupilReach: PUPIL_REACH,
        lean: { x: lean.rotation.x, y: lean.rotation.y },
        floatY: root.position.y,
        running: Boolean(frameId),
        meshes: (() => {
          let n = 0;
          scene.traverse((o) => (n += o.isMesh ? 1 : 0));
          return n;
        })(),
        pixelRatio: renderer.getPixelRatio(),
        graphite: `#${mat.graphite.color.getHexString(THREE.SRGBColorSpace)}`,
      }),
      // How far the character reaches on screen at a turn (and squash), in
      // the camera's normalised coordinates (inside is -1 to 1): every
      // vertex of every part, projected.
      extent({ angle = state.angle, squash = 0 } = {}) {
        const saved = [spin.rotation.y, root.scale.x, root.scale.y, root.scale.z];
        spin.rotation.y = angle;
        root.scale.set(1 + squash * 0.45, 1 - squash, 1 + squash * 0.45);
        scene.updateMatrixWorld(true);
        const box = { left: Infinity, right: -Infinity, bottom: Infinity, top: -Infinity };
        const v = new THREE.Vector3();
        root.traverse((object) => {
          if (!object.isMesh) return;
          const position = object.geometry.attributes.position;
          for (let i = 0; i < position.count; i++) {
            v.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld).project(camera);
            box.left = Math.min(box.left, v.x);
            box.right = Math.max(box.right, v.x);
            box.bottom = Math.min(box.bottom, v.y);
            box.top = Math.max(box.top, v.y);
          }
        });
        [spin.rotation.y] = saved;
        root.scale.set(saved[1], saved[2], saved[3]);
        scene.updateMatrixWorld(true);
        return box;
      },
      // Where a part of the character is on screen (client px), e.g. to tap it.
      screenPoint(part = "centre") {
        const target = { centre: centre.group, left: left.face, right: right.face, eye: eyes[0].eye }[part];
        const v = new THREE.Vector3();
        target.getWorldPosition(v);
        v.project(camera);
        const rect = canvas.getBoundingClientRect();
        return { x: rect.left + ((v.x + 1) / 2) * rect.width, y: rect.top + ((1 - v.y) / 2) * rect.height };
      },
      // The rendered pixels (a still for the fallback picture).
      snapshot(type = "image/png", quality) {
        renderer.render(scene, camera);
        return canvas.toDataURL(type, quality);
      },
      pose({ angle = 0, pointer = null } = {}) {
        state.angle = angle;
        state.velocity = 0;
        state.settling = null;
        state.pointer = pointer;
      },
    };
    if (window.__iseecode) window.__iseecode.character = diagnostics;

    return {
      dispose() {
        sleep();
        abort.abort();
        visibility.disconnect();
        resize.disconnect();
        themeWatch.disconnect();
        scene.traverse((object) => {
          if (object.isMesh) object.geometry?.dispose();
        });
        for (const thing of disposables) thing.dispose?.();
        renderer.dispose();
        renderer.forceContextLoss?.();
        canvas.remove();
        if (window.__iseecode?.character === diagnostics) delete window.__iseecode.character;
      },
    };
  }

  return { mount, unmount };
}
