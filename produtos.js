// Cena 3D do topo: produtos em linhas neon passando sobre uma esteira de luz.
// Depende de vendor/three.min.js (r160). Sem WebGL, o topo mostra só a lista de produtos.
{
const T = window.THREE, box = document.getElementById('cena'), cv = document.getElementById('c3d');
const AZ = 0x27c8ff, AM = 0xffd21f, BR = 0xf2fbff;
const V = (x, y, z) => new T.Vector3(x, y, z);

// Um produto = sólido escuro (esconde as linhas de trás) + arestas luminosas.
function produto(monta) {
  const g = new T.Group(), segs = { [AZ]: [], [AM]: [], [BR]: [] };
  const escuro = new T.MeshBasicMaterial({ color: 0x050d16, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2, side: T.DoubleSide });
  const linha = (cor, ...p) => { for (let i = 1; i < p.length; i++) segs[cor].push(p[i - 1], p[i]); };
  const solido = (geo, cor, m = new T.Matrix4(), ang = 24, arestas = true) => {
    geo.applyMatrix4(m); g.add(new T.Mesh(geo, escuro));
    if (!arestas) return;
    const a = new T.EdgesGeometry(geo, ang).attributes.position;
    for (let i = 0; i < a.count; i++) segs[cor].push(new T.Vector3().fromBufferAttribute(a, i));
  };
  const caixa = (cor, w, h, d, x, y, z) => solido(new T.BoxGeometry(w, h, d), cor, new T.Matrix4().makeTranslation(x, y, z));
  const circulo = (cor, r, f, n = 28) => linha(cor, ...Array.from({ length: n + 1 }, (_, i) => f(r * Math.cos(i / n * 2 * Math.PI), r * Math.sin(i / n * 2 * Math.PI))));
  monta({ linha, solido, caixa, circulo });
  const cil = new T.CylinderGeometry(1, 1, 1, 6, 1, true), M = new T.Matrix4(), q = new T.Quaternion(), up = V(0, 1, 0);
  for (const cor in segs) {
    const s = segs[cor], n = s.length / 2; if (!n) continue;
    for (const [r, op, c] of [[.017, 1, new T.Color(+cor).lerp(new T.Color(0xffffff), .35)], [.045, .3, new T.Color(+cor)], [.1, .1, new T.Color(+cor)]]) {
      const im = new T.InstancedMesh(cil, new T.MeshBasicMaterial({ color: c, transparent: op < 1, opacity: op, blending: op < 1 ? T.AdditiveBlending : T.NormalBlending, depthWrite: op === 1 }), n);
      for (let i = 0; i < n; i++) {
        const a = s[2 * i], b = s[2 * i + 1], d = b.clone().sub(a), L = d.length() || 1e-4;
        q.setFromUnitVectors(up, d.divideScalar(L));
        im.setMatrixAt(i, M.compose(a.clone().add(b).multiplyScalar(.5), q, V(r, L, r)));
      }
      im.frustumCulled = false; g.add(im);
    }
  }
  return g;
}
const forma = p => new T.Shape(p.map(a => new T.Vector2(a[0], a[1])));
const extr = (p, d) => new T.ExtrudeGeometry(forma(p), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);

const geladeira = ({ caixa, linha }) => {
  caixa(AZ, 1.5, 3.1, 1.3, 0, 1.65, 0);
  const z = .66;
  linha(AZ, V(-.75, 2.35, z), V(.75, 2.35, z));
  linha(AZ, V(.75, 2.35, .65), V(.75, 2.35, .45));
  caixa(BR, .07, .5, .09, -.56, 2.68, .71); caixa(BR, .07, .95, .09, -.56, 1.7, .71);
  linha(BR, V(.2, 2.95, z), V(.55, 2.95, z));
};
// Refrigerador de duas portas, com a porta direita aberta e as prateleiras à vista.
const refrigerador = ({ caixa, linha, solido }) => {
  const w = 1.9, h = 3.1, d = 1.2;
  solido(new T.BoxGeometry(w, .08, d), BR, new T.Matrix4().makeTranslation(0, h + .1, 0));
  solido(new T.BoxGeometry(w, .08, d), BR, new T.Matrix4().makeTranslation(0, .14, 0));
  for (const x of [-w / 2 + .04, w / 2 - .04]) solido(new T.BoxGeometry(.08, h, d), BR, new T.Matrix4().makeTranslation(x, h / 2 + .1, 0));
  caixa(BR, w, h, .06, 0, h / 2 + .1, -d / 2);
  for (const y of [.8, 1.45, 2.1, 2.7]) caixa(AZ, w / 2 - .1, .04, d - .25, w / 4 - .02, y, -.05);
  caixa(BR, w / 2, h, .12, -w / 4, h / 2 + .1, d / 2 + .06);
  caixa(AM, .06, 1.3, .08, -.12, 1.8, d / 2 + .18);
  const m = new T.Matrix4().makeTranslation(w / 2, h / 2 + .1, d / 2).multiply(new T.Matrix4().makeRotationY(1.75)).multiply(new T.Matrix4().makeTranslation(-w / 4, 0, .06));
  solido(new T.BoxGeometry(w / 2, h, .12), BR, m);
};
const carro = ({ solido, linha, circulo }) => {
  const arco = (cx, r) => Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1 - i / 8); return [cx + r * Math.cos(a), .42 + r * Math.sin(a)]; });
  const corpo = [[-2.15, .42], ...arco(-1.3, .47), ...arco(1.3, .47), [2.2, .42], [2.22, .8], [2, .98], [1.05, 1.12], [-1.75, 1.14], [-2.18, 1.02]];
  solido(extr(corpo, 1.7), AZ, undefined, 30);
  const cab = extr([[-1.7, 1.13], [1.05, 1.13], [.3, 1.72], [-1.05, 1.74]], 1.56), p = cab.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 1.5) p.setZ(i, p.getZ(i) * .8);
  solido(cab, BR);
  for (const s of [1, -1]) {
    const f = (y) => s * (.79 - .16 * (y - 1.13) / .6);
    linha(BR, V(-1.38, 1.2, f(1.2)), V(-.98, 1.64, f(1.64)), V(.24, 1.63, f(1.63)), V(.8, 1.2, f(1.2)), V(-1.38, 1.2, f(1.2)));
    linha(BR, V(-.38, 1.2, f(1.2)), V(-.38, 1.64, f(1.64)));
    linha(AZ, V(-.4, 1.12, s * .86), V(-.4, .45, s * .86)); linha(AZ, V(.72, 1.1, s * .86), V(.62, .45, s * .86));
    linha(AM, V(2.02, .93, s * .86), V(2.21, .84, s * .86), V(2.22, .8, s * .45));
    for (const x of [-1.3, 1.3]) {
      solido(new T.CylinderGeometry(.4, .4, .26, 24), AM, new T.Matrix4().makeTranslation(x, .4, s * .76).multiply(new T.Matrix4().makeRotationX(Math.PI / 2)), 40);
      circulo(AM, .22, (a, b) => V(x + a, .4 + b, s * .9), 16);
    }
  }
};
const navio = ({ solido, caixa, linha }) => {
  const casco = new T.ExtrudeGeometry(forma([[-2.7, -.62], [1.7, -.62], [2.4, -.36], [2.95, 0], [2.4, .36], [1.7, .62], [-2.7, .62]]), { depth: .95, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, .1, 0);
  const p = casco.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) < .5) { p.setZ(i, p.getZ(i) * .68); p.setX(i, p.getX(i) * .86); }
  solido(casco, BR);
  const cores = [AZ, AM, AZ, AZ, AM];
  for (let i = 0; i < 5; i++) for (let k = 0; k < [2, 3, 3, 2, 1][i]; k++) caixa(cores[(i + k) % 5], .66, .36, 1.02, -1.12 + i * .74, 1.24 + k * .37, 0);
  caixa(BR, .55, 1.5, 1.05, -2.1, 1.8, 0);
  linha(BR, V(-1.81, 2.3, -.5), V(-1.81, 2.3, .5)); linha(BR, V(-1.81, 2.1, -.5), V(-1.81, 2.1, .5));
  caixa(AM, .28, .5, .4, -2.45, 2.75, 0);
  linha(BR, V(-1.95, 2.55, 0), V(-1.95, 3.1, 0));
};
const lingotes = ({ solido }) => {
  const um = (x, y, z, giro) => solido(extr([[-.36, 0], [.36, 0], [.25, .4], [-.25, .4]], 2.5), y > 1 ? BR : giro ? AZ : BR, new T.Matrix4().makeTranslation(x, y, z).multiply(new T.Matrix4().makeRotationY(giro ? Math.PI / 2 : 0)));
  for (let c = 0; c < 4; c++) for (let i = 0; i < 3; i++) c % 2 ? um(0, .12 + c * .43, -.82 + i * .82, 1) : um(-.82 + i * .82, .12 + c * .43, 0, 0);
};
const camisa = ({ solido, linha, circulo }) => {
  solido(extr([[-.78, .1], [.78, .1], [.8, 1.9], [1.32, 1.32], [1.72, 1.66], [.98, 2.82], [.38, 3.04], [0, 2.72], [-.38, 3.04], [-.98, 2.82], [-1.72, 1.66], [-1.32, 1.32], [-.8, 1.9]], .42), AM, undefined, 10);
  const z = .22;
  linha(BR, V(0, 2.72, z), V(0, .1, z)); linha(BR, V(.12, 2.6, z), V(.12, .1, z));
  linha(BR, V(-.38, 3.04, z), V(-.5, 2.62, z), V(0, 2.72, z), V(.5, 2.62, z), V(.38, 3.04, z));
  linha(BR, V(-.38, 3.04, z), V(-.3, 3.16, 0), V(.3, 3.16, 0), V(.38, 3.04, z));
  for (const y of [.5, .95, 1.4, 1.85, 2.3]) circulo(BR, .035, (a, b) => V(.06 + a, y + b, z), 6);
  linha(AM, V(.32, 2.15, z), V(.66, 2.15, z), V(.66, 1.75, z), V(.49, 1.65, z), V(.32, 1.75, z), V(.32, 2.15, z));
  for (const s of [1, -1]) { linha(AM, V(s * .8, 1.9, z), V(s * .98, 2.82, z)); linha(AM, V(s * 1.27, 1.42, z), V(s * 1.64, 1.76, z)); linha(AM, V(s * .8, 1.9, -z), V(s * .98, 2.82, -z)); }
};
const compressor = ({ solido, linha, circulo, caixa }) => {
  const perfil = [[0, .3], [.7, .34], [.98, .62], [1.02, 1.2], [1.06, 1.22], [1.06, 1.34], [1.0, 1.36], [.86, 1.86], [.5, 2.16], [0, 2.24]];
  solido(new T.LatheGeometry(perfil.map(a => new T.Vector2(a[0], a[1])), 32), AZ, undefined, 1, false);
  for (const [i, c] of [[1, AZ], [2, AZ], [4, AM], [5, AM], [7, AZ], [8, AZ]]) circulo(c, perfil[i][0], (a, b) => V(a, perfil[i][1], b), 32);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; linha(AZ, ...perfil.map(p => V(p[0] * Math.cos(a), p[1], p[0] * Math.sin(a)))); }
  caixa(BR, 2.5, .08, .5, 0, .22, 0); caixa(BR, .5, .08, 2.1, 0, .21, 0);
  caixa(BR, .3, .6, .6, 1.12, 1.0, 0);
  const tubo = (x, z, h) => linha(BR, ...Array.from({ length: 9 }, (_, i) => { const a = i / 8 * Math.PI / 2; return V(x * (1 + .45 * Math.sin(a)), 1.0 + .35 * (1 - Math.cos(a)), z * (1 + .45 * Math.sin(a))); }), V(x * 1.45, h, z * 1.45));
  tubo(-.75, .7, 2.3); tubo(-.95, .3, 1.9);
};

const lista = [geladeira, carro, lingotes, camisa, navio, refrigerador, compressor];
const rot = [-.5, -.55, .6, -.35, -.5, -.6, .4];
const nomes = [...document.querySelectorAll('#nomes li')];

function inicia() {
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(28, 2, .1, 80);
  cena.fog = new T.Fog(0x03070d, 15, 34);
  const PASSO = 5.4, VOLTA = PASSO * lista.length;
  const itens = lista.map((f, i) => {
    const g = new T.Group(), p = produto(f), disco = produto(({ circulo }) => { circulo(AZ, 1.95, (a, b) => V(a, .02, b), 6); });
    g.add(p, disco); g.p = p; cena.add(g); return g;
  });
  // Piso em grade e os dois trilhos de luz da esteira
  const pts = [];
  for (let i = -40; i <= 40; i++) pts.push(V(i * 1.35, 0, -26), V(i * 1.35, 0, 8));
  const grade = new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0x0e5a78 }));
  const fixa = []; for (let z = -26; z <= 8; z += 1.35) fixa.push(V(-56, 0, z), V(56, 0, z));
  cena.add(grade, new T.LineSegments(new T.BufferGeometry().setFromPoints(fixa), grade.material));
  cena.add(produto(({ linha }) => { for (const [z, c] of [[-2.5, AZ], [2.5, AM]]) linha(c, V(-30, .02, z), V(30, .02, z)); }));

  let t = 1.1, antes = 0, visivel = true, pausado = matchMedia('(prefers-reduced-motion:reduce)').matches, L = 0, A = 0;
  const v = V(0, 0, 0);
  function desenha() {
    itens.forEach((g, i) => {
      const x = ((i * PASSO - t * .62) % VOLTA + VOLTA * 1.5) % VOLTA - VOLTA / 2;
      g.position.x = x; g.visible = Math.abs(x) < 17;
      g.p.rotation.y = rot[i] + Math.sin(t * .32 + i) * .55;
      v.set(x, 0, 2.5).project(cam);
      const px = (v.x + 1) / 2 * L, li = nomes[i];
      li.style.transform = `translate(${px.toFixed(1)}px,0) translateX(-50%)`;
      li.style.opacity = Math.max(0, Math.min(1, (L / 2 - Math.abs(px - L / 2)) / (L * .1) - .6));
    });
    grade.position.x = -(t * .62 % 1.35);
    r.render(cena, cam);
  }
  function mede() {
    L = box.clientWidth; A = cv.clientHeight; if (!L || !A) return;
    r.setSize(L, A, false); cam.aspect = L / A;
    cam.position.set(0, 3.3, 12.6); cam.lookAt(0, 1.2, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    desenha();
  }
  function passo(agora) {
    if (!visivel || pausado) { antes = 0; roda = 0; return; }
    if (antes) t += Math.min(.05, (agora - antes) / 1000);
    antes = agora; desenha(); roda = requestAnimationFrame(passo);
  }
  let roda = 0;
  const liga = () => { if (!roda && visivel && !pausado) roda = requestAnimationFrame(passo); };
  const bt = document.getElementById('pausa'), rotulo = () => { bt.setAttribute('aria-pressed', pausado); };
  bt.hidden = false; bt.onclick = () => { pausado = !pausado; rotulo(); liga(); }; rotulo();
  const olhoTam = new ResizeObserver(mede); olhoTam.observe(box);
  const olhoVis = new IntersectionObserver(e => { visivel = e[0].isIntersecting; liga(); }); olhoVis.observe(box);
  box.classList.add('viva'); mede(); liga();
}
try { if (T) inicia(); } catch (e) { box.classList.remove('viva'); console.warn('Cena 3D indisponível:', e.message); }
}
