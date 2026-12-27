import * as THREE from 'three';

/* =========================================================================
   1. DANH SÁCH LỜI CHÚC NĂM MỚI 2027 (BẠN CÓ THỂ SỬA TRỰC TIẾP TẠI ĐÂY)
   - 4 dòng đầu tiên là lời chúc chính: hiển thị lớn, sáng và nổi bật nhất.
   - Các dòng tiếp theo là lời chúc đa ngôn ngữ: hiển thị nhỏ hơn (~60-70%)
     và dịu sáng hơn ở các lớp chiều sâu xung quanh.
   ========================================================================= */
const newYearWishes = [
  // Lời chúc chính (hiển thị lớn, nổi bật nhất)
  "HAPPY NEW YEAR 2027",
  "Chúc em một năm 2027 thật rực rỡ.",
  "Công việc thuận lợi, tiền bạc rủng rỉnh.",
  "Anh luôn ở bên và thương em thật nhiều!",

  // Đa ngôn ngữ đúng ngữ cảnh & cú pháp (hiển thị nhỏ hơn ~60-70% ở các lớp nền)
  "Happy New Year 2027!",
  "2027년 새해 복 많이 받아!",
  "あけましておめでとう！2027年もよろしくね",
  "2027 新年快乐，愿你平安喜乐！",
  "Bonne et heureuse année 2027 !",
  "¡Feliz año nuevo 2027!",
  "Frohes neues Jahr 2027!",
  "Buon anno 2027!",
  "С Новым 2027 годом!",
  "สวัสดีปีใหม่ 2027 นะ!",
  "Selamat Tahun Baru 2027!"
];

// Số lượng câu lời chúc chính tính từ đầu mảng newYearWishes
const PRIMARY_WISH_COUNT = 4;

// Đường dẫn file nhạc nền (đặt file music.mp3 cùng thư mục với index.html)
const MUSIC_FILE = './music.mp3';

/* =========================================================================
   2. CẤU HÌNH MÀU SẮC NEON & HIỆU ỨNG CHIỀU SÂU (DEPTH OF FIELD)
   ========================================================================= */
const COLOR_STAGE_1_GLOW = new THREE.Color('#ff66b2'); // Giai đoạn 1: Hồng/Magenta đậm
const COLOR_STAGE_1_CORE = new THREE.Color('#ff99cc'); // Giai đoạn 1: Hồng sáng
const COLOR_STAGE_2_GLOW = new THREE.Color('#80e5ff'); // Giai đoạn 2: Xanh băng Cyan
const COLOR_STAGE_2_CORE = new THREE.Color('#e8f9ff'); // Giai đoạn 2: Trắng băng

const COLOR_CYCLE_DURATION = 11.0; // Chu kỳ chuyển màu mượt (giây)

const FONT_STACK =
  "'Be Vietnam Pro', 'Noto Sans KR', 'Noto Sans JP', 'Noto Sans SC', 'Noto Sans Thai', sans-serif";

/* =========================================================================
   3. KHỞI TẠO DOM & NHẠC NỀN
   ========================================================================= */
const canvas = document.getElementById('scene-canvas');
const introOverlay = document.getElementById('intro-overlay');
const musicBtn = document.getElementById('music-btn');
const bgMusic = document.getElementById('bg-music');

if (bgMusic && bgMusic.getAttribute('src') !== MUSIC_FILE) {
  bgMusic.src = MUSIC_FILE;
}

let isExperienceStarted = false;
let isMusicMuted = false;

function updateMusicButtonState() {
  musicBtn.classList.toggle('muted', isMusicMuted);
  musicBtn.setAttribute('aria-pressed', String(!isMusicMuted));
}

function tryPlayMusic() {
  if (!bgMusic || isMusicMuted) return;
  bgMusic.volume = 0.72;
  const playPromise = bgMusic.play();
  if (playPromise && typeof playPromise.catch === 'function') {
    playPromise.catch(() => {
      // Nếu chưa có file music.mp3 hoặc trình duyệt từ chối, bỏ qua nhẹ nhàng
    });
  }
}

function startExperience() {
  if (isExperienceStarted) return;
  isExperienceStarted = true;

  tryPlayMusic();

  introOverlay.classList.add('fade-out');
  canvas.classList.add('visible');
  musicBtn.classList.remove('hidden');
  updateMusicButtonState();
}

introOverlay.addEventListener('click', startExperience);
introOverlay.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    startExperience();
  }
});

musicBtn.addEventListener('click', (event) => {
  event.stopPropagation();
  isMusicMuted = !isMusicMuted;
  if (isMusicMuted) {
    bgMusic.pause();
  } else {
    tryPlayMusic();
  }
  updateMusicButtonState();
});

/* =========================================================================
   4. ĐẢM BẢO NẠP ĐỦ FONT ĐA NGÔN NGỮ TRƯỚC KHI VẼ CHỮ LÊN TEXTURE
   ========================================================================= */
async function ensureMultilingualFontsLoaded() {
  if (!document.fonts) return;

  const fontRequests = [
    "600 48px 'Be Vietnam Pro'",
    "500 36px 'Noto Sans KR'",
    "500 36px 'Noto Sans JP'",
    "500 36px 'Noto Sans SC'",
    "500 36px 'Noto Sans Thai'"
  ];

  try {
    await Promise.allSettled(fontRequests.map((font) => document.fonts.load(font, '2027')));
    await document.fonts.ready;
  } catch {
    // Tiếp tục chạy nếu trình duyệt không hỗ trợ đầy đủ Font Loading API
  }
}

/* =========================================================================
   5. TẠO TEXTURE CHỮ SẮC NÉT & TRÁI TIM ĐỎ
   ========================================================================= */
function createWishTexture(text, isPrimary) {
  const offCanvas = document.createElement('canvas');
  const ctx = offCanvas.getContext('2d');

  const isHeroTitle = text === 'HAPPY NEW YEAR 2027';
  const fontSize = isHeroTitle ? 76 : isPrimary ? 58 : 42;
  const fontWeight = isHeroTitle ? 700 : isPrimary ? 600 : 500;
  const fontString = `${fontWeight} ${fontSize}px ${FONT_STACK}`;

  ctx.font = fontString;
  const metrics = ctx.measureText(text);
  const textWidth = Math.ceil(metrics.width);

  // Chừa viền đệm rộng để hiệu ứng neon glow và bokeh blur không bị cắt mép
  const padX = isPrimary ? 96 : 74;
  const padY = isPrimary ? 76 : 62;

  offCanvas.width = Math.min(2048, textWidth + padX * 2);
  offCanvas.height = Math.ceil(fontSize * 1.45) + padY * 2;

  ctx.clearRect(0, 0, offCanvas.width, offCanvas.height);
  ctx.font = fontString;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const cx = offCanvas.width / 2;
  const cy = offCanvas.height / 2;

  // Lớp hào quang mềm ban đầu (sẽ được shader nhuộm màu neon động)
  ctx.save();
  ctx.shadowColor = 'rgba(255, 255, 255, 0.92)';
  ctx.shadowBlur = isPrimary ? 24 : 16;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.fillText(text, cx, cy);
  ctx.restore();

  // Lớp chữ lõi trắng tinh sắc nét
  ctx.save();
  ctx.shadowColor = 'rgba(255, 255, 255, 0.65)';
  ctx.shadowBlur = isPrimary ? 8 : 5;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, cx, cy);
  ctx.restore();

  const texture = new THREE.CanvasTexture(offCanvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  return {
    texture,
    aspect: offCanvas.width / offCanvas.height,
    isHeroTitle
  };
}

function createHeartTexture() {
  const size = 256;
  const offCanvas = document.createElement('canvas');
  offCanvas.width = size;
  offCanvas.height = size;
  const ctx = offCanvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2, size / 2 + 12);
  ctx.scale(2.15, 2.15);

  const grad = ctx.createRadialGradient(-8, -14, 4, 0, 0, 48);
  grad.addColorStop(0, '#ff7a8a');
  grad.addColorStop(0.35, '#ff4d4d');
  grad.addColorStop(0.85, '#ff2a2a');
  grad.addColorStop(1, '#c8102e');

  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.bezierCurveTo(-40, 2, -46, -24, -22, -32);
  ctx.bezierCurveTo(-8, -36, 0, -24, 0, -16);
  ctx.bezierCurveTo(0, -24, 8, -36, 22, -32);
  ctx.bezierCurveTo(46, -24, 40, 2, 0, 26);
  ctx.closePath();

  ctx.shadowColor = 'rgba(255, 42, 42, 0.85)';
  ctx.shadowBlur = 22;
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.restore();

  const texture = new THREE.CanvasTexture(offCanvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

/* =========================================================================
   6. GLSL SHADERS CHO DEPTH OF FIELD (BOKEH ĐỘNG) & NEON CHUYỂN MÀU
   ========================================================================= */

// Shader cho chữ 3D: tự xoay hướng về camera (billboard), blur bokeh theo khoảng cách
// lấy nét và chuyển màu neon mượt giữa hồng/magenta <-> trắng/cyan
const wishVertexShader = /* glsl */ `
  uniform float uFocusDistance;
  uniform float uDofRange;
  uniform float uMaxBlur;

  varying vec2 vUv;
  varying float vBlur;
  varying float vDepthAlpha;

  void main() {
    vUv = uv;

    // Tính vị trí tâm đối tượng trong hệ tọa độ camera
    vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float viewDist = -mvCenter.z;

    // Độ lệch so với mặt phẳng lấy nét (0 = siêu nét, 1 = mờ bokeh)
    float distFromFocus = abs(viewDist - uFocusDistance);
    vBlur = clamp((distFromFocus - 2.6) / uDofRange, 0.0, 1.0) * uMaxBlur;

    // Mờ dần mượt mà khi quá gần ống kính hoặc quá xa nền
    float nearFade = smoothstep(2.2, 6.2, viewDist);
    float farFade = 1.0 - smoothstep(32.0, 56.0, viewDist);
    vDepthAlpha = nearFade * farFade;

    // Billboard: luôn hướng mặt chữ về phía camera, giữ nguyên scale X/Y của mesh
    vec3 scale = vec3(
      length(modelMatrix[0].xyz),
      length(modelMatrix[1].xyz),
      1.0
    );
    vec4 mvPosition = mvCenter + vec4(position.x * scale.x, position.y * scale.y, 0.0, 0.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const wishFragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uGlowColor;
  uniform vec3 uCoreColor;
  uniform float uBrightness;
  uniform float uOpacity;
  uniform vec2 uTexelSize;

  varying vec2 vUv;
  varying float vBlur;
  varying float vDepthAlpha;

  void main() {
    // Lấy mẫu bokeh tròn 9 điểm tối ưu 60fps trên GPU di động
    vec2 radius = uTexelSize * (vBlur * 15.0);

    vec4 center = texture2D(uMap, vUv);
    vec4 sum = center * 0.24;

    if (vBlur > 0.015) {
      sum += texture2D(uMap, vUv + vec2( radius.x,  0.0)) * 0.11;
      sum += texture2D(uMap, vUv + vec2(-radius.x,  0.0)) * 0.11;
      sum += texture2D(uMap, vUv + vec2( 0.0,  radius.y)) * 0.11;
      sum += texture2D(uMap, vUv + vec2( 0.0, -radius.y)) * 0.11;
      sum += texture2D(uMap, vUv + vec2( radius.x * 0.72,  radius.y * 0.72)) * 0.08;
      sum += texture2D(uMap, vUv + vec2(-radius.x * 0.72,  radius.y * 0.72)) * 0.08;
      sum += texture2D(uMap, vUv + vec2( radius.x * 0.72, -radius.y * 0.72)) * 0.08;
      sum += texture2D(uMap, vUv + vec2(-radius.x * 0.72, -radius.y * 0.72)) * 0.08;
    } else {
      sum = center;
    }

    float alpha = sum.a;
    if (alpha < 0.008) discard;

    // Phần lõi chữ sáng trắng/pastel, phần hào quang ngoài mang màu neon rực
    float coreMask = smoothstep(0.42, 0.92, alpha);
    vec3 neonMixed = mix(uGlowColor, uCoreColor, coreMask * 0.72);
    vec3 finalColor = mix(neonMixed, vec3(1.0), coreMask * 0.45) * uBrightness;

    // Khi mờ bokeh ở xa/gần, giảm nhẹ độ chói để không gây rối mắt
    float bokehSoftness = mix(1.0, 0.68, vBlur);
    float finalAlpha = alpha * uOpacity * vDepthAlpha * bokehSoftness;

    gl_FragColor = vec4(finalColor, finalAlpha);
  }
`;

// Shader cho trái tim đỏ 3D có hiệu ứng mờ bokeh theo chiều sâu
const heartVertexShader = /* glsl */ `
  uniform float uFocusDistance;
  uniform float uDofRange;
  uniform float uTime;

  attribute float aPhase;
  varying vec2 vUv;
  varying float vBlur;
  varying float vDepthAlpha;

  void main() {
    vUv = uv;

    vec4 mvCenter = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float viewDist = -mvCenter.z;

    float distFromFocus = abs(viewDist - uFocusDistance);
    vBlur = clamp((distFromFocus - 2.2) / uDofRange, 0.0, 1.0);

    float nearFade = smoothstep(1.8, 5.0, viewDist);
    float farFade = 1.0 - smoothstep(32.0, 56.0, viewDist);
    vDepthAlpha = nearFade * farFade;

    // Nhịp thở nhẹ + nghiêng dịu cho trái tim
    float pulse = 1.0 + 0.06 * sin(uTime * 2.1 + aPhase);
    float angle = sin(uTime * 0.9 + aPhase) * 0.16;
    float c = cos(angle);
    float s = sin(angle);

    vec3 scale = vec3(
      length(modelMatrix[0].xyz),
      length(modelMatrix[1].xyz),
      1.0
    ) * pulse;

    vec2 rotated = vec2(
      position.x * c - position.y * s,
      position.x * s + position.y * c
    );

    vec4 mvPosition = mvCenter + vec4(rotated.x * scale.x, rotated.y * scale.y, 0.0, 0.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const heartFragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;

  varying vec2 vUv;
  varying float vBlur;
  varying float vDepthAlpha;

  void main() {
    float r = vBlur * 0.055;
    vec4 center = texture2D(uMap, vUv);
    vec4 sum = center * 0.24;

    if (vBlur > 0.02) {
      sum += texture2D(uMap, vUv + vec2( r,  0.0)) * 0.11;
      sum += texture2D(uMap, vUv + vec2(-r,  0.0)) * 0.11;
      sum += texture2D(uMap, vUv + vec2( 0.0,  r)) * 0.11;
      sum += texture2D(uMap, vUv + vec2( 0.0, -r)) * 0.11;
      sum += texture2D(uMap, vUv + vec2( r * 0.7,  r * 0.7)) * 0.08;
      sum += texture2D(uMap, vUv + vec2(-r * 0.7,  r * 0.7)) * 0.08;
      sum += texture2D(uMap, vUv + vec2( r * 0.7, -r * 0.7)) * 0.08;
      sum += texture2D(uMap, vUv + vec2(-r * 0.7, -r * 0.7)) * 0.08;
    } else {
      sum = center;
    }

    if (sum.a < 0.01) discard;

    float bokehFade = mix(1.0, 0.62, vBlur);
    gl_FragColor = vec4(sum.rgb * 1.15, sum.a * uOpacity * vDepthAlpha * bokehFade);
  }
`;

// Shader cho ngôi sao 4 cánh lấp lánh (sparkle) & bụi sáng đồng bộ màu neon
const sparkleVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;

  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  attribute float aKind; // 0.0 = bụi sáng tròn, 1.0 = sao 4 cánh

  varying float vTwinkle;
  varying float vKind;
  varying float vDepthFade;

  void main() {
    vec3 pos = position;
    // Bụi sao trôi nhẹ lên trên và lắc lư rất êm
    pos.y += sin(uTime * 0.35 + aPhase) * 0.45;
    pos.x += cos(uTime * 0.28 + aPhase * 1.3) * 0.35;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float dist = max(1.5, -mvPosition.z);

    float twinkle = 0.55 + 0.45 * sin(uTime * aSpeed + aPhase);
    vTwinkle = twinkle;
    vKind = aKind;
    vDepthFade = smoothstep(2.0, 6.0, dist) * (1.0 - smoothstep(38.0, 64.0, dist));

    gl_PointSize = aSize * uPixelRatio * (24.0 / dist) * (0.78 + 0.32 * twinkle);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const sparkleFragmentShader = /* glsl */ `
  uniform vec3 uGlowColor;
  uniform vec3 uCoreColor;

  varying float vTwinkle;
  varying float vKind;
  varying float vDepthFade;

  void main() {
    vec2 p = gl_PointCoord * 2.0 - 1.0;
    float d = length(p);
    if (d > 1.0) discard;

    float intensity = 0.0;

    if (vKind > 0.5) {
      // Ngôi sao 4 cánh sắc nét + hào quang mềm ở tâm
      float ax = abs(p.x);
      float ay = abs(p.y);
      float spikeH = exp(-ay * 9.5) * exp(-ax * 2.6);
      float spikeV = exp(-ax * 9.5) * exp(-ay * 2.6);
      float core = exp(-d * 4.5);
      intensity = clamp((spikeH + spikeV) * 0.85 + core * 0.95, 0.0, 1.0);
    } else {
      // Hạt bụi sáng bokeh mềm
      intensity = pow(1.0 - d, 2.4);
    }

    vec3 col = mix(uGlowColor, uCoreColor, smoothstep(0.35, 0.95, intensity));
    col = mix(col, vec3(1.0), smoothstep(0.75, 1.0, intensity) * 0.65);

    float alpha = intensity * vTwinkle * vDepthFade;
    if (alpha < 0.01) discard;

    gl_FragColor = vec4(col, alpha);
  }
`;

/* =========================================================================
   7. DỰNG CẢNH 3D & VÒNG LẶP 60FPS
   ========================================================================= */
async function init3DScene() {
  await ensureMultilingualFontsLoaded();

  const isMobile = window.innerWidth < 768;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.setClearColor(0x000000, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    isMobile ? 62 : 54,
    window.innerWidth / window.innerHeight,
    0.5,
    120
  );

  // Nhóm tổng chứa toàn bộ chữ & hạt
  const universeGroup = new THREE.Group();
  scene.add(universeGroup);

  // Uniforms dùng chung để đồng bộ màu neon & tiêu cự Depth of Field
  const sharedUniforms = {
    uTime: { value: 0 },
    uGlowColor: { value: COLOR_STAGE_1_GLOW.clone() },
    uCoreColor: { value: COLOR_STAGE_1_CORE.clone() },
    uFocusDistance: { value: isMobile ? 16.5 : 15.5 },
    uDofRange: { value: 13.5 },
    uPixelRatio: { value: renderer.getPixelRatio() }
  };

  /* -----------------------------------------------------------------------
     A. TẠO CÁC LỚP CHỮ BAY LƠ LỬNG 3D (PHÂN CẤP CHÍNH / ĐA NGÔN NGỮ)
     ----------------------------------------------------------------------- */
  const wishMaterials = [];
  const floatingWishes = [];

  // Tạo sẵn texture cho từng câu để tái sử dụng, cực nhẹ bộ nhớ trên điện thoại
  const wishTextures = newYearWishes.map((text, idx) =>
    createWishTexture(text, idx < PRIMARY_WISH_COUNT)
  );

  const planeGeom = new THREE.PlaneGeometry(1, 1);

  // Sắp xếp vị trí có chủ đích cho nhóm lời chúc chính ở vùng trung tâm/lấy nét
  // và lặp lại 2 vòng chiều sâu để xoay góc nào cũng thấy lời chúc đẹp
  const totalInstances = isMobile ? 38 : 48;

  for (let i = 0; i < totalInstances; i++) {
    let wishIndex;
    if (i < PRIMARY_WISH_COUNT * 3) {
      // 12 bản thể ưu tiên cho 4 lời chúc chính (mỗi câu 3 vị trí ở các góc khác nhau)
      wishIndex = i % PRIMARY_WISH_COUNT;
    } else {
      // Các câu đa ngôn ngữ phân bố ở lớp nền xung quanh
      const multiCount = newYearWishes.length - PRIMARY_WISH_COUNT;
      wishIndex = PRIMARY_WISH_COUNT + ((i - PRIMARY_WISH_COUNT * 3) % multiCount);
    }

    const isPrimary = wishIndex < PRIMARY_WISH_COUNT;
    const { texture, aspect, isHeroTitle } = wishTextures[wishIndex];

    // Kích thước phân cấp: câu đa ngôn ngữ nhỏ hơn ~60-70% so với câu chính
    const baseHeight = isHeroTitle
      ? isMobile ? 1.55 : 1.75
      : isPrimary
        ? isMobile ? 1.2 : 1.35
        : isMobile ? 0.68 : 0.78;

    const width = baseHeight * aspect;

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: texture },
        uGlowColor: sharedUniforms.uGlowColor,
        uCoreColor: sharedUniforms.uCoreColor,
        uFocusDistance: sharedUniforms.uFocusDistance,
        uDofRange: sharedUniforms.uDofRange,
        uMaxBlur: { value: isPrimary ? 0.92 : 1.0 },
        uBrightness: { value: isHeroTitle ? 1.32 : isPrimary ? 1.18 : 0.88 },
        uOpacity: { value: isPrimary ? 0.98 : 0.76 },
        uTexelSize: {
          value: new THREE.Vector2(1 / texture.image.width, 1 / texture.image.height)
        }
      },
      vertexShader: wishVertexShader,
      fragmentShader: wishFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    wishMaterials.push(material);

    const mesh = new THREE.Mesh(planeGeom, material);
    mesh.scale.set(width, baseHeight, 1);

    // Phân bố không gian 3D nhiều lớp X, Y, Z theo cấu trúc cầu/xoắn ốc thoáng mắt
    let x, y, z;
    if (i < PRIMARY_WISH_COUNT) {
      // 4 lời chúc chính đầu tiên hiện ngay vùng trung tâm lấy nét khi vừa mở
      const yOffsets = [2.6, 0.75, -1.05, -2.85];
      x = (i % 2 === 0 ? -1 : 1) * (0.4 + Math.random() * 0.9);
      y = yOffsets[i];
      z = (Math.random() - 0.5) * 3.6;
    } else if (isPrimary) {
      const angle = (i * 2.39996) + 0.5;
      const radius = 5.5 + Math.random() * 9.5;
      x = Math.cos(angle) * radius;
      z = Math.sin(angle) * radius;
      y = (Math.random() - 0.5) * 14.0;
    } else {
      const angle = i * 2.39996;
      const radius = 6.5 + Math.random() * 16.5;
      x = Math.cos(angle) * radius;
      z = Math.sin(angle) * radius;
      y = (Math.random() - 0.5) * 20.0;
    }

    mesh.position.set(x, y, z);
    universeGroup.add(mesh);

    floatingWishes.push({
      mesh,
      baseX: x,
      baseY: y,
      baseZ: z,
      driftSpeedY: 0.25 + Math.random() * 0.45,
      driftSpeedX: 0.12 + Math.random() * 0.25,
      driftAmpY: 0.35 + Math.random() * 0.55,
      driftAmpX: 0.2 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2
    });
  }

  /* -----------------------------------------------------------------------
     B. TRÁI TIM ĐỎ BAY TRÔI NỔI NHIỀU LỚP XA/GẦN (CÓ BOKEH)
     ----------------------------------------------------------------------- */
  const heartTexture = createHeartTexture();
  const heartCount = isMobile ? 42 : 58;
  const floatingHearts = [];

  for (let i = 0; i < heartCount; i++) {
    const heartGeom = new THREE.PlaneGeometry(1, 1);
    const phaseVal = Math.random() * Math.PI * 2;
    const phaseAttr = new Float32Array([phaseVal, phaseVal, phaseVal, phaseVal]);
    heartGeom.setAttribute('aPhase', new THREE.BufferAttribute(phaseAttr, 1));

    const heartMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: heartTexture },
        uFocusDistance: sharedUniforms.uFocusDistance,
        uDofRange: { value: 11.0 },
        uTime: sharedUniforms.uTime,
        uOpacity: { value: 0.72 + Math.random() * 0.26 }
      },
      vertexShader: heartVertexShader,
      fragmentShader: heartFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const heartMesh = new THREE.Mesh(heartGeom, heartMat);
    const size = 0.48 + Math.random() * 0.92;
    heartMesh.scale.set(size, size, 1);

    const theta = Math.random() * Math.PI * 2;
    const radius = 3.2 + Math.random() * 20.0;
    const x = Math.cos(theta) * radius;
    const z = Math.sin(theta) * radius;
    const y = (Math.random() - 0.5) * 24.0;

    heartMesh.position.set(x, y, z);
    universeGroup.add(heartMesh);

    floatingHearts.push({
      mesh: heartMesh,
      baseX: x,
      baseZ: z,
      riseSpeed: 0.32 + Math.random() * 0.55,
      swayAmp: 0.35 + Math.random() * 0.7,
      swaySpeed: 0.4 + Math.random() * 0.6,
      phase: phaseVal
    });
  }

  /* -----------------------------------------------------------------------
     C. NGÔI SAO 4 CÁNH LẤP LÁNH & BỤI SÁNG ĐỒNG BỘ MÀU NEON
     ----------------------------------------------------------------------- */
  const dustCount = isMobile ? 420 : 650;
  const sparkleCount = isMobile ? 110 : 165;
  const totalParticles = dustCount + sparkleCount;

  const positions = new Float32Array(totalParticles * 3);
  const sizes = new Float32Array(totalParticles);
  const phases = new Float32Array(totalParticles);
  const speeds = new Float32Array(totalParticles);
  const kinds = new Float32Array(totalParticles);

  for (let i = 0; i < totalParticles; i++) {
    const isStar = i >= dustCount;
    const u = Math.random();
    const v = Math.random();
    const theta = u * 2.0 * Math.PI;
    const phi = Math.acos(2.0 * v - 1.0);
    const r = 4.0 + Math.cbrt(Math.random()) * 28.0;

    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi) * 0.85;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    sizes[i] = isStar ? 10.0 + Math.random() * 14.0 : 2.2 + Math.random() * 4.8;
    phases[i] = Math.random() * Math.PI * 2;
    speeds[i] = isStar ? 1.8 + Math.random() * 2.8 : 0.8 + Math.random() * 1.8;
    kinds[i] = isStar ? 1.0 : 0.0;
  }

  const particleGeom = new THREE.BufferGeometry();
  particleGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  particleGeom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  particleGeom.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  particleGeom.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  particleGeom.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1));

  const particleMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: sharedUniforms.uTime,
      uPixelRatio: sharedUniforms.uPixelRatio,
      uGlowColor: sharedUniforms.uGlowColor,
      uCoreColor: sharedUniforms.uCoreColor
    },
    vertexShader: sparkleVertexShader,
    fragmentShader: sparkleFragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });

  const particleSystem = new THREE.Points(particleGeom, particleMat);
  universeGroup.add(particleSystem);

  /* -----------------------------------------------------------------------
     D. ĐIỀU KHIỂN CAMERA: TỰ ĐỘNG TRÔI + VUỐT XOAY / CHỤM ZOOM MƯỢT
     ----------------------------------------------------------------------- */
  const orbitState = {
    yaw: 0,
    pitch: 0.06,
    targetYaw: 0,
    targetPitch: 0.06,
    distance: isMobile ? 16.5 : 15.5,
    targetDistance: isMobile ? 16.5 : 15.5,
    minDistance: 9.0,
    maxDistance: 27.0
  };

  let isDragging = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let lastInteractionTime = 0;
  let initialPinchDist = null;
  let initialPinchZoom = orbitState.targetDistance;

  // Chuột (Desktop)
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') return;
    isDragging = true;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    lastInteractionTime = performance.now();
  });

  window.addEventListener('pointermove', (e) => {
    if (!isDragging || e.pointerType === 'touch') return;
    const dx = e.clientX - lastPointerX;
    const dy = e.clientY - lastPointerY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;

    orbitState.targetYaw -= dx * 0.0052;
    orbitState.targetPitch = THREE.MathUtils.clamp(
      orbitState.targetPitch + dy * 0.0042,
      -0.75,
      0.75
    );
    lastInteractionTime = performance.now();
  });

  window.addEventListener('pointerup', () => {
    isDragging = false;
  });

  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      orbitState.targetDistance = THREE.MathUtils.clamp(
        orbitState.targetDistance + e.deltaY * 0.012,
        orbitState.minDistance,
        orbitState.maxDistance
      );
      lastInteractionTime = performance.now();
    },
    { passive: false }
  );

  // Cảm ứng (Mobile: 1 ngón xoay, 2 ngón chụm zoom)
  canvas.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 1) {
        isDragging = true;
        lastPointerX = e.touches[0].clientX;
        lastPointerY = e.touches[0].clientY;
      } else if (e.touches.length === 2) {
        isDragging = false;
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        initialPinchDist = Math.hypot(dx, dy);
        initialPinchZoom = orbitState.targetDistance;
      }
      lastInteractionTime = performance.now();
    },
    { passive: false }
  );

  canvas.addEventListener(
    'touchmove',
    (e) => {
      e.preventDefault();
      if (e.touches.length === 1 && isDragging) {
        const dx = e.touches[0].clientX - lastPointerX;
        const dy = e.touches[0].clientY - lastPointerY;
        lastPointerX = e.touches[0].clientX;
        lastPointerY = e.touches[0].clientY;

        orbitState.targetYaw -= dx * 0.0065;
        orbitState.targetPitch = THREE.MathUtils.clamp(
          orbitState.targetPitch + dy * 0.0052,
          -0.78,
          0.78
        );
      } else if (e.touches.length === 2 && initialPinchDist) {
        const dx = e.touches[0].clientX - e.touches[1].clientX;
        const dy = e.touches[0].clientY - e.touches[1].clientY;
        const currentDist = Math.hypot(dx, dy);
        const ratio = initialPinchDist / Math.max(10, currentDist);

        orbitState.targetDistance = THREE.MathUtils.clamp(
          initialPinchZoom * ratio,
          orbitState.minDistance,
          orbitState.maxDistance
        );
      }
      lastInteractionTime = performance.now();
    },
    { passive: false }
  );

  canvas.addEventListener('touchend', (e) => {
    if (e.touches.length < 2) initialPinchDist = null;
    if (e.touches.length === 0) isDragging = false;
  });

  // Responsive khi xoay ngang/dọc điện thoại
  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.fov = w < 768 ? 62 : 54;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    sharedUniforms.uPixelRatio.value = renderer.getPixelRatio();
  });

  /* -----------------------------------------------------------------------
     E. VÒNG LẶP ANIMATION 60FPS
     ----------------------------------------------------------------------- */
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.getElapsedTime();
    sharedUniforms.uTime.value = elapsed;

    // 1. Chuyển màu neon mượt theo chu kỳ: Hồng/Magenta <-> Trắng/Xanh băng Cyan
    const cycleMix = 0.5 - 0.5 * Math.cos((elapsed / COLOR_CYCLE_DURATION) * Math.PI * 2.0);
    sharedUniforms.uGlowColor.value.lerpColors(COLOR_STAGE_1_GLOW, COLOR_STAGE_2_GLOW, cycleMix);
    sharedUniforms.uCoreColor.value.lerpColors(COLOR_STAGE_1_CORE, COLOR_STAGE_2_CORE, cycleMix);

    // 2. Camera tự động trôi và xoay quỹ đạo chậm khi người dùng không kéo
    const idleSeconds = (performance.now() - lastInteractionTime) / 1000;
    if (!isDragging && idleSeconds > 0.35) {
      orbitState.targetYaw += delta * 0.11;
      const gentlePitch = Math.sin(elapsed * 0.22) * 0.16;
      orbitState.targetPitch += (gentlePitch - orbitState.targetPitch) * delta * 0.35;
    }

    // Damping siêu mượt cho góc xoay và zoom
    const damp = 1.0 - Math.exp(-5.5 * delta);
    orbitState.yaw += (orbitState.targetYaw - orbitState.yaw) * damp;
    orbitState.pitch += (orbitState.targetPitch - orbitState.pitch) * damp;
    orbitState.distance += (orbitState.targetDistance - orbitState.distance) * damp;

    // Đồng bộ mặt phẳng lấy nét Depth of Field theo khoảng cách camera hiện tại
    sharedUniforms.uFocusDistance.value = orbitState.distance;

    const driftX = Math.sin(elapsed * 0.25) * 0.65;
    const driftY = Math.cos(elapsed * 0.19) * 0.45;

    camera.position.x =
      Math.sin(orbitState.yaw) * Math.cos(orbitState.pitch) * orbitState.distance + driftX;
    camera.position.y = Math.sin(orbitState.pitch) * orbitState.distance + driftY;
    camera.position.z =
      Math.cos(orbitState.yaw) * Math.cos(orbitState.pitch) * orbitState.distance;
    camera.lookAt(0, 0, 0);

    // 3. Chữ bay lơ lửng êm dịu
    for (let i = 0; i < floatingWishes.length; i++) {
      const item = floatingWishes[i];
      item.mesh.position.y =
        item.baseY + Math.sin(elapsed * item.driftSpeedY + item.phase) * item.driftAmpY;
      item.mesh.position.x =
        item.baseX + Math.cos(elapsed * item.driftSpeedX + item.phase) * item.driftAmpX;
    }

    // 4. Trái tim đỏ bay trôi chậm lên trên và lặp lại vòng đời mượt mà
    for (let i = 0; i < floatingHearts.length; i++) {
      const h = floatingHearts[i];
      h.mesh.position.y += h.riseSpeed * delta;
      if (h.mesh.position.y > 13.0) {
        h.mesh.position.y = -13.0;
      }
      h.mesh.position.x = h.baseX + Math.sin(elapsed * h.swaySpeed + h.phase) * h.swayAmp;
    }

    // 5. Xoay nhẹ toàn bộ bầu trời sao
    particleSystem.rotation.y = elapsed * 0.018;

    renderer.render(scene, camera);
  }

  animate();
}

init3DScene();
