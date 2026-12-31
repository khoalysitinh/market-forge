// Vẽ nền núi của hero bằng WebGL2. Tối = đêm có mây che, sáng = bình minh mây đã rẽ.
import {
  MARGIN,
  WATER_LINE,
  clamp,
  computeLayout,
  drawWoods,
  mix,
  smoothstep,
  type MountainRange,
  type SceneLayout,
} from "./heroMountainDrawing";
import {
  FINAL_FRAG,
  FULLSCREEN_VERT,
  NOISE_FRAG,
  PARTICLE_FRAG,
  PARTICLE_VERT,
  SCENE_FRAG,
} from "./heroMountainShaders";

export interface HeroMountainScene {
  setDawn(isDawn: boolean): void;
  destroy(): void;
}

const MAIN_IMAGE = "/images/hero-mountain-main.webp";
const FAR_IMAGE = "/images/hero-mountain-far.webp";
const CRESTS = "/images/hero-mountain-crests.bin";
/** File .bin chứa hai đường sống núi uint16: dãy chính rồi dãy xa. */
const CREST_SAMPLES = 3072;
const CREST_MAX = 0.35;
const RIDGE_SAMPLES = 2048;
const UNIT = { NOISE: 0, ROCK: 1, FAR: 2, WOOD: 3, RIDGE: 4, CANDLE: 5, SC: 6 } as const;
const PARTICLE = { bird: 0, petal: 1, firefly: 2 } as const;
const SLOW_FRAME_SECONDS = 0.025;

/** Tâm x, tâm y, nửa rộng, nửa cao trong hệ tọa độ cảnh. */
type Box = [number, number, number, number];
interface HeroCopy { title: HTMLElement; description: HTMLElement; actions: HTMLElement }
type Program = ReturnType<typeof createProgram>;
interface RenderTarget { texture: WebGLTexture; buffer: WebGLFramebuffer; width: number; height: number }
interface Assets { main: MountainRange; far: MountainRange; mainImage: HTMLImageElement; farImage: HTMLImageElement }

function createProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram();
  const shaders = ([[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const).map(([type, source]) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    return shader;
  });
  gl.linkProgram(program);
  const locations = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
    return locations.get(name)!;
  };
  return {
    program,
    check() {
      if (gl.getProgramParameter(program, gl.LINK_STATUS)) return;
      throw new Error([...shaders.map((s) => gl.getShaderInfoLog(s)), gl.getProgramInfoLog(program)].join("\n"));
    },
    use: () => gl.useProgram(program),
    float: (name: string, value: number) => gl.uniform1f(at(name), value),
    vec2: (name: string, x: number, y: number) => gl.uniform2f(at(name), x, y),
    vec3: (name: string, x: number, y: number, z: number) => gl.uniform3f(at(name), x, y, z),
    vec4: (name: string, x: number, y: number, z: number, w: number) => gl.uniform4f(at(name), x, y, z, w),
    int: (name: string, value: number) => gl.uniform1i(at(name), value),
    floats: (name: string, values: number[]) => gl.uniform1fv(at(name), values),
    vec3s: (name: string, values: number[]) => gl.uniform3fv(at(name), values),
  };
}

function createTexture(
  gl: WebGL2RenderingContext,
  target: number,
  unit: number,
  filter: number,
  wrap: number,
  fill: () => void,
): WebGLTexture {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(target, texture);
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
  gl.texParameteri(target, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(target, gl.TEXTURE_WRAP_T, wrap);
  fill();
  return texture;
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

async function loadAssets(): Promise<Assets> {
  const [mainImage, farImage, response] = await Promise.all([loadImage(MAIN_IMAGE), loadImage(FAR_IMAGE), fetch(CRESTS)]);
  const data = await response.arrayBuffer();
  if (!response.ok || data.byteLength !== CREST_SAMPLES * 4) throw new Error("Hero mountain crest data is invalid");
  const readCrest = (index: number) =>
    Float32Array.from(new Uint16Array(data, index * CREST_SAMPLES * 2, CREST_SAMPLES), (v) => (v / 65535) * CREST_MAX);
  return { mainImage, farImage, main: { crest: readCrest(0), wide: 2.8 }, far: { crest: readCrest(1), wide: 3 } };
}

/** @returns null khi trình duyệt không có WebGL2; hero khi đó dùng nền chuyển màu trong CSS. */
export function createHeroMountainScene(
  canvas: HTMLCanvasElement,
  copy: HeroCopy,
  startsAtDawn: boolean,
): HeroMountainScene | null {
  const context = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!context) return null;
  const gl = context;
  const hero = canvas.parentElement!;
  const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const listeners = new AbortController();
  const mouse = { x: 0, y: 0, easedX: 0, easedY: 0, isOver: false, lamp: 0 };

  let programs: { noise: Program; scene: Program; final: Program; particles: Program } | null = null;
  let assets: Assets | null = null;
  let layout: SceneLayout | null = null;
  let target: RenderTarget | null = null;
  let textures: WebGLTexture[] = [];
  let titleBox: Box = [0, 0, 0, 0];
  let footBox: Box = [0, 0, 0, 0];
  let width = 0;
  let height = 0;
  let aspect = 1;
  let quality = 1;
  let isDestroyed = false;
  let isVisible = true;
  let frameId = 0;
  let resizeTimer = 0;
  let bornAt: number | null = null;
  let previous = 0;
  let slowTime = 0;
  let slowFrames = 0;
  let dawnTarget = startsAtDawn ? 1 : 0;
  let open = dawnTarget;
  let birdsLeftAt: number | null = null;

  const drawTriangle = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  async function compile() {
    const next = {
      noise: createProgram(gl, FULLSCREEN_VERT, NOISE_FRAG),
      scene: createProgram(gl, FULLSCREEN_VERT, SCENE_FRAG),
      final: createProgram(gl, FULLSCREEN_VERT, FINAL_FRAG),
      particles: createProgram(gl, PARTICLE_VERT, PARTICLE_FRAG),
    };
    // Để driver biên dịch ở luồng khác thay vì chặn trang.
    const parallel = gl.getExtension("KHR_parallel_shader_compile");
    const isPending = () =>
      parallel && !gl.isContextLost() &&
      Object.values(next).some((p) => !gl.getProgramParameter(p.program, parallel.COMPLETION_STATUS_KHR));
    while (isPending()) await new Promise((resolve) => setTimeout(resolve, 30));
    if (gl.isContextLost()) return null;
    Object.values(next).forEach((p) => p.check());
    return next;
  }

  function bakeNoise(noise: Program) {
    const size = 512;
    const texture = createTexture(gl, gl.TEXTURE_2D, UNIT.NOISE, gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT, () =>
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null));
    const buffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.viewport(0, 0, size, size);
    noise.use();
    noise.vec2("RES", size, size);
    drawTriangle();
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.deleteFramebuffer(buffer);
  }

  async function start() {
    try {
      const [compiled, loaded] = await Promise.all([compile(), assets ?? loadAssets()]);
      if (isDestroyed || !compiled) return;
      assets = loaded;
      gl.bindVertexArray(gl.createVertexArray());
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      for (const [unit, image] of [[UNIT.ROCK, loaded.mainImage], [UNIT.FAR, loaded.farImage]] as const) {
        createTexture(gl, gl.TEXTURE_2D, unit, gl.LINEAR, gl.MIRRORED_REPEAT, () =>
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, image));
      }
      bakeNoise(compiled.noise);
      programs = compiled;
      width = height = 0;
      fit();
    } catch (error) {
      fail(error);
    }
  }

  /** Hero vẫn dùng được với nền CSS; chỉ mất phần cảnh. */
  function fail(error: unknown) {
    cancelAnimationFrame(frameId);
    frameId = 0;
    programs = null;
    delete canvas.dataset.ready;
    console.error("Hero mountain background failed", error);
  }

  function createTarget() {
    if (target) {
      gl.deleteTexture(target.texture);
      gl.deleteFramebuffer(target.buffer);
    }
    const w = Math.round(canvas.width * quality);
    const h = Math.round(canvas.height * quality);
    const texture = createTexture(gl, gl.TEXTURE_2D, UNIT.SC, gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE, () =>
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null));
    const buffer = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    target = { texture, buffer, width: w, height: h };
  }

  /** Đo khối chữ để làm tối nhẹ phần nền phía sau. Trả về đáy tiêu đề theo tỉ lệ chiều cao. */
  function measureCopy() {
    const heroBox = hero.getBoundingClientRect();
    const toBox = (left: number, right: number, top: number, bottom: number): Box => [
      ((left + right) / 2 - heroBox.left) / height,
      1 - ((top + bottom) / 2 - heroBox.top) / height,
      (right - left) / 2 / height,
      (bottom - top) / 2 / height,
    ];
    const title = copy.title.getBoundingClientRect();
    const description = copy.description.getBoundingClientRect();
    const actions = copy.actions.getBoundingClientRect();
    titleBox = toBox(title.left, title.right, title.top, title.bottom);
    footBox = toBox(description.left, description.right, description.top, actions.bottom);
    return (title.bottom - heroBox.top) / height;
  }

  function build(loaded: Assets) {
    textures.forEach((texture) => gl.deleteTexture(texture));
    aspect = width / height;
    const density = Math.min(window.devicePixelRatio || 1, width < 700 ? 2 : 1.5);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    const next = computeLayout(width, aspect, measureCopy(), loaded.main, loaded.far);
    layout = next;

    const ridge = new Float32Array(RIDGE_SAMPLES * next.ridges.length);
    next.ridges.forEach((curve, row) => {
      for (let i = 0; i < RIDGE_SAMPLES; i++) {
        ridge[row * RIDGE_SAMPLES + i] = curve(mix(-MARGIN, aspect + MARGIN, i / (RIDGE_SAMPLES - 1)));
      }
    });
    const sheetHeight = Math.min(canvas.height, 1000);
    const sheetWidth = Math.min(
      Math.round((aspect + 2 * MARGIN) * sheetHeight),
      gl.getParameter(gl.MAX_TEXTURE_SIZE) as number,
    );
    const sheets = drawWoods(next, aspect, sheetWidth, sheetHeight);

    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    const ridgeTexture = createTexture(gl, gl.TEXTURE_2D, UNIT.RIDGE, gl.NEAREST, gl.CLAMP_TO_EDGE, () =>
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, RIDGE_SAMPLES, next.ridges.length, 0, gl.RED, gl.FLOAT, ridge));
    const candleTexture = createTexture(gl, gl.TEXTURE_2D, UNIT.CANDLE, gl.NEAREST, gl.CLAMP_TO_EDGE, () =>
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, next.candles.length / 4, 1, 0, gl.RGBA, gl.FLOAT, next.candles));
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const woodTexture = createTexture(gl, gl.TEXTURE_2D_ARRAY, UNIT.WOOD, gl.LINEAR, gl.CLAMP_TO_EDGE, () => {
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, sheetWidth, sheetHeight, sheets.length);
      sheets.forEach((sheet, i) =>
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, sheetWidth, sheetHeight, 1, gl.RGBA, gl.UNSIGNED_BYTE, sheet));
    });
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    textures = [ridgeTexture, candleTexture, woodTexture];
    createTarget();
  }

  /** Trang có thể mở trong tab nền với bề rộng 0, nên chỉ dựng khi đã có kích thước thật. */
  function fit() {
    const w = hero.clientWidth;
    const h = hero.clientHeight;
    if (!programs || !assets || !w || !h || (w === width && h === height)) return;
    width = w;
    height = h;
    try {
      build(assets);
    } catch (error) {
      fail(error);
      return;
    }
    canvas.dataset.ready = "true";
    resume();
  }

  function resume() {
    if (!programs || !layout || !target || frameId || !isVisible) return;
    previous = 0;
    frameId = requestAnimationFrame(renderFrame);
  }

  function drawParticles(kind: number, count: number, time: number, age: number, dawn: number, pixelHeight: number) {
    const p = programs!.particles;
    const { tree, band } = layout!;
    p.use();
    p.float("A", aspect);
    p.float("T", time);
    p.float("DAWN", dawn);
    p.float("WL", WATER_LINE);
    p.float("HPX", pixelHeight);
    p.float("KIND", kind);
    p.float("AGE", age);
    p.float("BAND", band);
    p.float("FLY", birdsLeftAt === null ? 0 : Math.max(0.002, time - birdsLeftAt));
    p.vec3("TREE", ...tree);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    gl.drawArrays(gl.POINTS, 0, count);
    gl.disable(gl.BLEND);
  }

  function draw(time: number, age: number, delta: number) {
    if (!programs || !layout || !target) return;
    const { scene, final } = programs;
    const { sun, ranges, tree, band, candleCount } = layout;
    open = isStill ? dawnTarget : mix(open, dawnTarget, 1 - Math.exp(-delta * 1.1));
    if (Math.abs(dawnTarget - open) < 0.001) open = dawnTarget;
    const dawn = smoothstep(0, 1, open);
    const rise = [0, 0.12, 0.24, 0.4, 0.55].map((delay, i) =>
      isStill ? 0 : Math.pow(1 - clamp((age - delay) / 2), 4) * (0.1 + i * 0.035));
    const drawnTo = mix(0.64, 1.02, smoothstep(0, 0.9, open)) * (isStill ? 1 : smoothstep(1, 3.4, age));
    const beat = isStill || age < 3.6 ? 2 : ((time * 0.1) % 1.3) * mix(0.64, 1, open);
    mouse.lamp += ((mouse.isOver && !isStill ? 1 : 0) - mouse.lamp) * 0.06;

    const setShared = (p: Program, pixel: number) => {
      p.use();
      for (const name of ["NOISE", "ROCK", "FAR", "WOOD", "RIDGE"] as const) p.int(name, UNIT[name]);
      p.float("A", aspect);
      p.float("T", time);
      p.float("DAWN", dawn);
      p.float("OPEN", open);
      p.float("WL", WATER_LINE);
      p.float("MG", MARGIN);
      p.float("PX", pixel);
      p.float("BAND", band);
      p.vec2("SUN", sun[0], mix(sun[1], sun[2], dawn));
      p.vec2("MOUSE", mouse.easedX, mouse.easedY);
      p.vec3("LAMP", ((mouse.easedX + 1) / 2) * aspect, (mouse.easedY + 1) / 2, mouse.lamp);
      p.floats("RISE", rise);
      p.vec3s("PLACE", ranges.flat());
    };

    gl.bindFramebuffer(gl.FRAMEBUFFER, target.buffer);
    gl.viewport(0, 0, target.width, target.height);
    setShared(scene, 1 / target.height);
    scene.int("CANDLE", UNIT.CANDLE);
    scene.float("N", candleCount);
    scene.float("SEEN", drawnTo);
    scene.float("BEAT", beat);
    drawTriangle();
    drawParticles(PARTICLE.bird, 15, time, age, dawn, target.height);
    gl.activeTexture(gl.TEXTURE0 + UNIT.SC);
    gl.generateMipmap(gl.TEXTURE_2D);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    setShared(final, 1 / canvas.height);
    final.int("SC", UNIT.SC);
    final.vec3("TREE", ...tree);
    final.vec4("TITLE", ...titleBox);
    final.vec4("FOOT", ...footBox);
    drawTriangle();
    if (isStill) return;
    drawParticles(PARTICLE.firefly, 34, time, age, dawn, canvas.height);
    drawParticles(PARTICLE.petal, 56, time, age, dawn, canvas.height);
  }

  /** Máy dưới 40 hình/giây thì tự giảm độ phân giải của cảnh. */
  function adaptQuality(delta: number) {
    slowTime += delta;
    if (++slowFrames < 45) return;
    if (slowTime / slowFrames > SLOW_FRAME_SECONDS && quality > 0.5) {
      quality *= 0.8;
      createTarget();
    }
    slowTime = slowFrames = 0;
  }

  const toSceneTime = (ms: number) => ms / 1000 + 8;

  function renderFrame(now: number) {
    bornAt ??= now;
    const delta = previous ? Math.min(0.1, (now - previous) / 1000) : 0;
    const age = isStill ? 99 : (now - bornAt) / 1000;
    previous = now;
    mouse.easedX += (mouse.x - mouse.easedX) * 0.05;
    mouse.easedY += (mouse.y - mouse.easedY) * 0.05;
    draw(toSceneTime(now), age, delta);
    if (age > 2 && delta) adaptQuality(delta);
    frameId = isVisible && !isStill ? requestAnimationFrame(renderFrame) : 0;
  }

  if (!isStill) {
    hero.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      const box = hero.getBoundingClientRect();
      mouse.x = ((event.clientX - box.left) / box.width) * 2 - 1;
      mouse.y = 1 - ((event.clientY - box.top) / box.height) * 2;
      mouse.isOver = true;
    }, { passive: true, signal: listeners.signal });
    hero.addEventListener("pointerleave", () => {
      mouse.x = mouse.y = 0;
      mouse.isOver = false;
    }, { signal: listeners.signal });
  }
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    cancelAnimationFrame(frameId);
    frameId = 0;
    programs = null;
    target = null;
    textures = [];
    delete canvas.dataset.ready;
  }, { signal: listeners.signal });
  canvas.addEventListener("webglcontextrestored", () => void start(), { signal: listeners.signal });

  const visibility = new IntersectionObserver((entries) => {
    isVisible = entries.some((entry) => entry.isIntersecting);
    resume();
  });
  visibility.observe(hero);
  const resize = new ResizeObserver(() => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(fit, width ? 150 : 0);
  });
  resize.observe(hero);
  void start();

  return {
    setDawn(isDawn) {
      if (dawnTarget === (isDawn ? 1 : 0)) return;
      dawnTarget = isDawn ? 1 : 0;
      birdsLeftAt = isDawn ? toSceneTime(performance.now()) : null;
      resume();
    },
    destroy() {
      isDestroyed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(resizeTimer);
      listeners.abort();
      visibility.disconnect();
      resize.disconnect();
      textures.forEach((texture) => gl.deleteTexture(texture));
      if (target) {
        gl.deleteTexture(target.texture);
        gl.deleteFramebuffer(target.buffer);
      }
      if (programs) Object.values(programs).forEach((p) => gl.deleteProgram(p.program));
      programs = null;
      delete canvas.dataset.ready;
    },
  };
}
