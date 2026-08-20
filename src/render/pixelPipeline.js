// ============================================================================
// Pipeline « pixel art » : la scène est rendue dans une render target basse
// résolution, puis upscalée en nearest-neighbor à travers un shader CRT
// (distorsion barrel, scanlines, vignette, aberration chromatique, flicker).
// ============================================================================
import * as THREE from 'three';

const VIRTUAL_HEIGHT = 270; // hauteur interne du rendu (le « 270p » du pixel art)

const CRT_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const CRT_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uTex;
  uniform vec2 uRes;      // résolution virtuelle (pixels du rendu interne)
  uniform float uTime;
  uniform float uGlow;    // boost lumineux (séquence finale)
  uniform float uCrt;     // 0 = shader quasi neutre (reduced motion)
  varying vec2 vUv;

  vec2 barrel(vec2 uv, float amount) {
    vec2 c = uv - 0.5;
    float r2 = dot(c, c);
    return uv + c * r2 * amount;
  }

  void main() {
    vec2 uv = barrel(vUv, 0.06 * uCrt);

    // hors écran après distorsion -> noir
    if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
      gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
      return;
    }

    // aberration chromatique légère sur les bords
    float ab = (0.0012 + 0.0025 * uGlow) * uCrt;
    vec2 dir = uv - 0.5;
    vec3 col;
    col.r = texture2D(uTex, uv + dir * ab).r;
    col.g = texture2D(uTex, uv).g;
    col.b = texture2D(uTex, uv - dir * ab).b;

    // scanlines alignées sur les pixels virtuels
    float line = sin(uv.y * uRes.y * 3.14159);
    col *= mix(1.0, 0.88 + 0.12 * line * line, uCrt);

    // masque RGB très léger
    float m = mod(gl_FragCoord.x, 3.0);
    vec3 mask = vec3(
      m < 1.0 ? 1.05 : 0.97,
      m >= 1.0 && m < 2.0 ? 1.05 : 0.97,
      m >= 2.0 ? 1.05 : 0.97
    );
    col *= mix(vec3(1.0), mask, 0.35 * uCrt);

    // vignette
    float vig = 1.0 - dot(dir, dir) * 0.65;
    col *= mix(1.0, clamp(vig, 0.0, 1.0), 0.7 * uCrt);

    // flicker phosphore
    col *= 1.0 + 0.012 * uCrt * sin(uTime * 73.0);

    // glow final : pousse vers le blanc-vert
    col += uGlow * vec3(0.55, 0.9, 0.65) * uGlow;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export class PixelPipeline {
  constructor(renderer) {
    this.renderer = renderer;
    this.target = new THREE.WebGLRenderTarget(16, 16, {
      magFilter: THREE.NearestFilter,
      minFilter: THREE.NearestFilter,
      depthBuffer: true,
    });

    this.postScene = new THREE.Scene();
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.material = new THREE.ShaderMaterial({
      vertexShader: CRT_VERT,
      fragmentShader: CRT_FRAG,
      uniforms: {
        uTex: { value: this.target.texture },
        uRes: { value: new THREE.Vector2(16, 16) },
        uTime: { value: 0 },
        uGlow: { value: 0 },
        uCrt: { value: 1 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material));
  }

  setSize(width, height, pixelRatio) {
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
    const vh = VIRTUAL_HEIGHT;
    const vw = Math.round((width / height) * vh);
    this.target.setSize(vw, vh);
    this.material.uniforms.uRes.value.set(vw, vh);
    return { vw, vh };
  }

  set glow(v) { this.material.uniforms.uGlow.value = v; }
  get glow() { return this.material.uniforms.uGlow.value; }
  set crtAmount(v) { this.material.uniforms.uCrt.value = v; }

  render(scene, camera, time) {
    this.material.uniforms.uTime.value = time;
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.postScene, this.postCamera);
  }
}
