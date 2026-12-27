// Cena 3D do topo: produtos em linhas neon passando sobre uma esteira de luz.
// Depende de vendor/three.min.js (r160). Sem WebGL, o topo mostra só a lista de produtos.
{
const T = window.THREE, box = document.getElementById('cena'), cv = document.getElementById('c3d');
const AZ = 0x27c8ff, AM = 0xffd21f, BR = 0xf2fbff;
const V = (x, y, z) => new T.Vector3(x, y, z);

// Um produto = sólido escuro (esconde as linhas de trás) + arestas luminosas + malha fina que descreve o volume.
const FIO = .19; // distância entre os fios da malha
function produto(monta) {
  const g = new T.Group(), massa = [], segs = { [AZ]: [], [AM]: [], [BR]: [] }, fios = { [AZ]: [], [AM]: [], [BR]: [] };
  const escuro = new T.MeshBasicMaterial({ color: 0x050d16, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2, side: T.DoubleSide });
  const linha = (cor, ...p) => { for (let i = 1; i < p.length; i++) segs[cor].push(p[i - 1], p[i]); };
  const fio = (cor, m, ...p) => { p = p.map(v => v.clone().applyMatrix4(m)); for (let i = 1; i < p.length; i++) fios[cor].push(p[i - 1], p[i]); };
  // Peças de faces planas: cortes paralelos nos três eixos, como as seções de um desenho técnico.
  const cortes = (cor, geo, m) => {
    geo.computeBoundingBox(); const a = (geo.index ? geo.toNonIndexed() : geo).attributes.position, { min, max } = geo.boundingBox, P = [V(0, 0, 0), V(0, 0, 0), V(0, 0, 0)];
    for (const e of ['x', 'y', 'z']) {
      const t = max[e] - min[e], n = t < .1 ? 1 : Math.max(2, Math.round(t / FIO));
      for (let i = 0; i < a.count; i += 3) {
        for (let j = 0; j < 3; j++) P[j].fromBufferAttribute(a, i + j);
        const u = P.map(p => (p[e] - min[e]) / t * n), k0 = Math.max(1, Math.ceil(Math.min(...u) + 1e-4)), k1 = Math.min(n - 1, Math.floor(Math.max(...u) - 1e-4));
        for (let k = k0; k <= k1; k++) {
          const q = [];
          for (let j = 0; j < 3; j++) { const b = (j + 1) % 3; if ((u[j] < k) !== (u[b] < k)) q.push(P[j].clone().lerp(P[b], (k - u[j]) / (u[b] - u[j]))); }
          if (q.length === 2) fio(cor, m, ...q);
        }
      }
    }
  };
  // Peças de revolução: meridianos e paralelos. O perfil é [raio, altura].
  const revolucao = (cor, perfil, raios, m) => {
    const em = (r, y, a) => V(r * Math.sin(a), y, r * Math.cos(a)), volta = Array.from({ length: 33 }, (_, i) => i / 32 * 2 * Math.PI);
    for (let k = 0; k < raios; k++) fio(cor, m, ...perfil.map(p => em(p[0], p[1], k / raios * 2 * Math.PI)));
    for (let i = 1; i < perfil.length; i++) {
      const [a, b] = [perfil[i - 1], perfil[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / FIO));
      for (let k = i > 1 ? 0 : 1; k < n; k++) { const q = k / n, R = a[0] + (b[0] - a[0]) * q, y = a[1] + (b[1] - a[1]) * q; if (R > .05) fio(cor, m, ...volta.map(t => em(R, y, t))); }
    }
  };
  const malha = (cor, geo, m) => {
    if (geo.type === 'BufferGeometry' || geo.type === 'TubeGeometry') return; // corpo e tubo já trazem os próprios fios
    const p = geo.parameters || {};
    if (geo.type === 'LatheGeometry') revolucao(cor, p.points.map(q => [q.x, q.y]), 28, m);
    else if (geo.type === 'CylinderGeometry' && p.radialSegments > 8) { const R = Math.max(p.radiusTop, p.radiusBottom), h = p.height / 2; revolucao(cor, [[0, -h], [p.radiusBottom, -h], [p.radiusTop, h], [0, h]], R < .2 ? 8 : R < .45 ? 16 : 28, m); }
    else if (geo.type !== 'CylinderGeometry' || p.radialSegments < 6) cortes(cor, geo, m);
  };
  const solido = (geo, cor, m = new T.Matrix4(), ang = 24, arestas = true) => {
    malha(cor, geo, m);
    geo.applyMatrix4(m); const pos = (geo.index ? geo.toNonIndexed() : geo).attributes.position.array; for (let i = 0; i < pos.length; i++) massa.push(pos[i]);
    if (!arestas) return;
    const a = new T.EdgesGeometry(geo, ang).attributes.position;
    for (let i = 0; i < a.count; i++) segs[cor].push(new T.Vector3().fromBufferAttribute(a, i));
  };
  const caixa = (cor, w, h, d, x, y, z) => solido(new T.BoxGeometry(w, h, d), cor, new T.Matrix4().makeTranslation(x, y, z));
  const circulo = (cor, r, f, n = 28) => linha(cor, ...Array.from({ length: n + 1 }, (_, i) => f(r * Math.cos(i / n * 2 * Math.PI), r * Math.sin(i / n * 2 * Math.PI))));
  // Cilindro com o eixo em x, y ou z; r1 é o raio do topo e r2 o da base.
  const cil3 = (cor, r1, r2, h, x, y, z, eixo = 'y', n = 20, lados = n > 8 && h > .24) => {
    const m = new T.Matrix4().makeTranslation(x, y, z).multiply(eixo === 'x' ? new T.Matrix4().makeRotationZ(Math.PI / 2) : eixo === 'z' ? new T.Matrix4().makeRotationX(Math.PI / 2) : new T.Matrix4());
    solido(new T.CylinderGeometry(r1, r2, h, n), cor, m, 40);
    if (lados) for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + .3, c = Math.cos(a), d = Math.sin(a); linha(cor, V(r1 * c, h / 2, r1 * d).applyMatrix4(m), V(r2 * c, -h / 2, r2 * d).applyMatrix4(m)); }
  };
  const roda = (r, larg, x, y, z) => { cil3(AM, r, r, larg, x, y, z, 'z', 22, false); const f = z + Math.sign(z) * (larg / 2 + .01); circulo(AM, r * .55, (a, b) => V(x + a, y + b, f), 16); };
  // Corpo arredondado a partir da silhueta lateral: contorno cheio no meio e reduzido nos lados.
  const corpo = (cor, pts, esp, k = .76) => {
    const n = pts.length, cx = pts.reduce((a, q) => a + q[0], 0) / n, cy = pts.reduce((a, q) => a + q[1], 0) / n;
    pts = new T.CatmullRomCurve3(pts.map(q => V(q[0], q[1], 0)), true, 'centripetal').getPoints(n * 3).slice(0, -1).map(q => [q.x, q.y]);
    const N = pts.length, C = 5, v = [], Id = new T.Matrix4(), tri = T.ShapeUtils.triangulateShape(pts.map(q => new T.Vector2(q[0], q[1])), []);
    // Mesma silhueta e mesmas laterais; entre elas, camadas em arco no lugar de um único chanfro.
    const camada = c => { const a = c / C * Math.PI / 2, e = k + (1 - k) * Math.cos(a), z = esp * Math.sin(a); return s => pts.map(q => V(cx + (q[0] - cx) * e, cy + (q[1] - cy) * e, s * z)); };
    for (const s of [1, -1]) {
      for (let c = 0; c < C; c++) { const A = camada(c)(s), B = camada(c + 1)(s); for (let i = 0; i < N; i++) { const j = (i + 1) % N; for (const q of [A[i], A[j], B[j], A[i], B[j], B[i]]) v.push(...q.toArray()); fio(cor, Id, A[i], B[i]); } fio(cor, Id, ...B, B[0]); }
      const L = camada(C)(s), face = []; for (const t of tri) for (const i of t) face.push(...L[i].toArray());
      v.push(...face); const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(face, 3)); cortes(cor, g, Id);
    }
    const M = camada(0)(1); linha(cor, ...M, M[0]);
    solido(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(v, 3)), cor, undefined, 1, false);
  };
  const tubo = (cor, pts, raio) => {
    const N = 20, geo = new T.TubeGeometry(new T.CatmullRomCurve3(pts), N, raio, 8), a = geo.attributes.position, at = (i, j) => new T.Vector3().fromBufferAttribute(a, i * 9 + j);
    const Id = new T.Matrix4(); for (let j = 0; j < 8; j++) (j % 4 ? (...p) => fio(cor, Id, ...p) : (...p) => linha(cor, ...p))(...Array.from({ length: N + 1 }, (_, i) => at(i, j)));
    for (let i = 0; i <= N; i++) (i % 10 ? (...p) => fio(cor, Id, ...p) : (...p) => linha(cor, ...p))( ...Array.from({ length: 9 }, (_, j) => at(i, j)));
    solido(geo, cor, undefined, 1, false);
  };
  monta({ linha, solido, caixa, circulo, cil: cil3, roda, corpo, tubo });
  if (massa.length) g.add(new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(massa, 3)), escuro));
  const cil = new T.CylinderGeometry(1, 1, 1, 6, 1, true), M = new T.Matrix4(), q = new T.Quaternion(), up = V(0, 1, 0);
  for (const cor in segs) {
    const s = segs[cor], n = s.length / 2; if (!n) continue;
    for (const [r, op, c] of [[.013, 1, new T.Color(+cor).lerp(new T.Color(0xffffff), .35)], [.036, .26, new T.Color(+cor)], [.09, .07, new T.Color(+cor)]]) {
      const im = new T.InstancedMesh(cil, new T.MeshBasicMaterial({ color: c, transparent: op < 1, opacity: op, blending: op < 1 ? T.AdditiveBlending : T.NormalBlending, depthWrite: op === 1 }), n);
      for (let i = 0; i < n; i++) {
        const a = s[2 * i], b = s[2 * i + 1], d = b.clone().sub(a), L = d.length() || 1e-4;
        q.setFromUnitVectors(up, d.divideScalar(L));
        im.setMatrixAt(i, M.compose(a.clone().add(b).multiplyScalar(.5), q, V(r, L, r)));
      }
      im.frustumCulled = false; g.add(im);
    }
  }
  // Os fios têm sempre 1 pixel: não engrossam o desenho e pesam pouco no celular.
  for (const cor in fios) if (fios[cor].length) g.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(fios[cor]), new T.LineBasicMaterial({ color: +cor, transparent: true, opacity: +cor === BR ? .42 : .55, depthWrite: false })));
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
const lavadora = ({ caixa, linha, circulo, cil }) => {
  caixa(BR, 1.9, 2.5, 1.6, 0, 1.38, 0);
  const z = .81;
  linha(BR, V(-.95, 2.15, z), V(.95, 2.15, z));
  linha(AZ, V(-.8, 2.27, z), V(-.25, 2.27, z), V(-.25, 2.5, z), V(-.8, 2.5, z), V(-.8, 2.27, z));
  circulo(AM, .13, (a, b) => V(.12 + a, 2.38 + b, z), 14); linha(AM, V(.12, 2.38, z), V(.12, 2.51, z));
  for (const x of [.45, .62, .79]) circulo(AZ, .045, (a, b) => V(x + a, 2.38 + b, z), 6);
  cil(AZ, .72, .72, .12, 0, 1.22, .84, 'z', 30, false); circulo(BR, .52, (a, b) => V(a, 1.22 + b, .91), 26);
  linha(AZ, ...Array.from({ length: 13 }, (_, i) => V(-.5 + i / 12, 1.12 + .07 * Math.sin(i * 1.05), .91)));
  linha(BR, V(.6, 1.4, .92), V(.66, 1.22, .92), V(.6, 1.04, .92)); caixa(BR, .4, .16, .02, -.6, .32, z);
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
// Guindaste de cais STS (ship-to-shore) descarregando um navio, com pilha de contêineres no pátio.
const porto = ({ solido, caixa, linha }) => {
  caixa(AZ, 3, .16, 2.6, -1.15, .1, 0);
  for (const z of [-.62, .62]) {
    for (const x of [-1.7, .1]) caixa(AM, .14, 2.45, .14, x, 1.4, z);
    caixa(AM, 1.94, .12, .12, -.8, 1.15, z); caixa(AM, .13, 1.35, .13, .1, 3.2, z * .55);
    linha(AM, V(-1.7, 1.2, z), V(.1, 2.55, z));
    linha(BR, V(.1, 3.85, z * .55), V(2.75, 2.8, z * .4)); linha(BR, V(.1, 3.85, z * .55), V(1.5, 2.8, z * .4)); linha(BR, V(.1, 3.85, z * .55), V(-2.3, 2.8, z * .4));
    caixa(AM, 5.3, .16, .1, .2, 2.7, z * .42);
  }
  caixa(AM, .13, .13, 1.36, -1.7, 2.55, 0); caixa(AM, .13, .13, 1.36, .1, 2.55, 0); caixa(AM, .13, .13, .8, .1, 3.85, 0); caixa(AM, .1, .16, .62, 2.8, 2.7, 0);
  caixa(BR, .8, .42, .7, -1.5, 3.02, 0);
  caixa(BR, .36, .16, .6, 1.6, 2.55, 0);
  for (const x of [1.45, 1.75]) for (const z of [-.3, .3]) linha(BR, V(x, 2.47, z), V(x, 2.02, z));
  caixa(AZ, .5, .42, 1.1, 1.6, 1.8, 0);
  solido(extr([[.75, 1.05], [.95, .1], [2.45, .1], [2.65, 1.05]], 2.5), BR);
  for (const x of [1.15, 1.7, 2.25]) for (const z of [-.62, .62]) caixa(x === 1.7 ? AM : AZ, .48, .34, 1.1, x, 1.23, z);
  for (const [x, y, z, c] of [[-1.15, .36, 0, AZ], [-.6, .36, 0, BR], [-1.15, .7, 0, AM]]) caixa(c, .5, .34, 1, x, y, z);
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

const betoneira = ({ solido, linha, circulo, caixa, cil, roda }) => {
  const perfil = [[0, 0], [.5, .02], [.95, .55], [.95, 1.05], [.52, 1.85]], m = new T.Matrix4().makeTranslation(-.35, 1.05, 0).multiply(new T.Matrix4().makeRotationZ(-.62));
  const P = (x, y, z) => V(x, y, z).applyMatrix4(m);
  solido(new T.LatheGeometry(perfil.map(q => new T.Vector2(q[0], q[1])), 24), BR, m, 1, false);
  for (const [i, c] of [[1, BR], [2, AM], [3, AM], [4, BR]]) circulo(c, perfil[i][0], (a, b) => P(a, perfil[i][1], b), 24);
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; linha(BR, ...perfil.slice(1).map(q => P(q[0] * Math.cos(a), q[1], q[0] * Math.sin(a)))); }
  for (const z of [1.08, -1.08]) { linha(AZ, V(-1.1, .1, z), V(0, 1.75, z), V(1.1, .1, z), V(-1.1, .1, z)); linha(AZ, V(0, 1.75, z), P(0, .8, z * .88)); }
  linha(AZ, V(1.1, .1, -1.08), V(1.1, .1, 1.08)); linha(AZ, V(-1.1, .1, -1.08), V(-1.1, .1, 1.08));
  caixa(AZ, .6, .6, .6, -1.35, .95, 0);
  roda(.38, .16, -1.1, .38, 1.22); roda(.38, .16, -1.1, .38, -1.22);
};
const trator = ({ caixa, linha, cil, roda }) => {
  caixa(AZ, 1.9, .75, .8, .85, 1.3, 0); caixa(AZ, 1.1, .7, 1, -.8, 1.2, 0);
  caixa(BR, 1.15, 1.15, 1.1, -.75, 2.12, 0); caixa(AZ, 1.4, .13, 1.35, -.75, 2.78, 0);
  for (const y of [1.1, 1.3, 1.5]) linha(BR, V(1.81, y, -.3), V(1.81, y, .3));
  for (const s of [.41, -.41]) for (const x of [.3, .6, .9]) linha(AZ, V(x, 1.12, s), V(x + .18, 1.5, s));
  cil(BR, .07, .07, .85, .75, 2.08, 0, 'y', 8);
  for (const s of [1, -1]) { roda(.98, .42, -.95, .98, s * .82); roda(.52, .3, 1.35, .52, s * .66); }
};
const onibus = ({ caixa, linha, roda }) => {
  caixa(AM, 4.9, 1.95, 1.5, 0, 1.45, 0);
  for (const s of [.76, -.76]) {
    for (let i = 0; i < 6; i++) { const x = -2.25 + i * .66; linha(BR, V(x, 1.45, s), V(x + .54, 1.45, s), V(x + .54, 2.1, s), V(x, 2.1, s), V(x, 1.45, s)); }
    linha(BR, V(1.75, .6, s), V(1.75, 2.1, s), V(2.25, 2.1, s), V(2.25, .6, s)); linha(BR, V(2, .6, s), V(2, 2.1, s));
    linha(AZ, V(-2.45, 1.15, s), V(1.7, 1.15, s));
    roda(.42, .22, -1.45, .42, s * .72); roda(.42, .22, 1.2, .42, s * .72);
  }
  for (const x of [2.46, -2.46]) linha(BR, V(x, 1.3, -.62), V(x, 1.3, .62), V(x, 2.1, .62), V(x, 2.1, -.62), V(x, 1.3, -.62));
  for (const z of [-.5, .5]) linha(BR, V(2.47, .8, z - .14), V(2.47, .8, z + .14));
};
const motor = ({ caixa, cil, tubo, circulo, linha, solido }) => {
  caixa(AZ, 2.5, 1.05, 1, 0, 1.25, 0); caixa(BR, 2.5, .42, .9, 0, 1.99, 0); caixa(AM, 2.35, .26, .62, 0, 2.33, 0);
  solido(extr([[-1.2, .72], [1.2, .72], [1.05, .32], [-.4, .32], [-.6, .5], [-1.2, .5]], .8), BR);
  for (let i = 0; i < 4; i++) {
    const x = -.9 + i * .6;
    tubo(AZ, [V(x, 2.02, .45), V(x, 2.15, .8), V(x, 1.85, 1.02), V(x, 1.5, .98)], .11);
    circulo(BR, .1, (a, b) => V(x + a, 2.47, b), 8); linha(BR, V(x, 2.47, 0), V(x + .12, 2.68, 0));
    linha(AZ, V(x - .2, .85, .51), V(x - .2, 1.6, .51), V(x + .2, 1.6, .51), V(x + .2, .85, .51), V(x - .2, .85, .51));
  }
  cil(AZ, .17, .17, 2.3, 0, 1.45, .98, 'x', 12);
  const f = 1.38;
  for (const [y, z, q] of [[.95, 0, .36], [1.95, .22, .27], [1.65, -.52, .22]]) { cil(AM, q, q, .16, f, y, z, 'x', 20); circulo(AM, q * .45, (a, b) => V(f + .09, y + a, z + b), 10); }
  linha(BR, V(f, .85, .35), V(f, 1.93, .49)); linha(BR, V(f, 2.21, .16), V(f, 1.86, -.6)); linha(BR, V(f, 1.55, -.72), V(f, .82, -.34));
  cil(BR, .62, .62, .14, -1.35, 1.1, 0, 'x', 24); cil(BR, .16, .16, .4, .5, 2.6, 0, 'y', 10);
};
const cadeira = ({ caixa }) => {
  caixa(AZ, 1.4, .14, 1.35, 0, 1.3, 0);
  for (const x of [-.6, .6]) { caixa(BR, .13, 1.25, .13, x, .62, .58); caixa(BR, .13, 3, .13, x, 1.5, -.6); }
  for (const y of [1.85, 2.3, 2.75]) caixa(AM, 1.1, .24, .08, 0, y, -.6);
  caixa(BR, 1.1, .08, .08, 0, .55, .58); for (const x of [-.6, .6]) caixa(BR, .08, .08, 1.1, x, .4, 0);
};
const injetora = ({ caixa, cil, linha }) => {
  caixa(AZ, 5, .8, 1.3, 0, .45, 0);
  for (const x of [-2.25, -.55]) caixa(BR, .22, 1.35, 1.2, x, 1.55, 0);
  caixa(BR, .2, 1.35, 1.2, -1.5, 1.55, 0); caixa(AM, .28, .8, .8, -1.24, 1.55, 0); caixa(AM, .28, .8, .8, -.82, 1.55, 0);
  for (const y of [1.05, 2.05]) for (const z of [-.5, .5]) cil(AZ, .06, .06, 1.7, -1.4, y, z, 'x', 6);
  cil(BR, .22, .22, 1.7, .4, 1.55, 0, 'x', 14); for (const x of [0, .35, .7]) cil(AM, .27, .27, .18, x, 1.55, 0, 'x', 14);
  cil(AM, .5, .12, .7, 1.05, 2.3, 0, 'y', 4); caixa(AZ, 1.15, 1, 1, 1.75, 1.38, 0);
  linha(BR, V(1.4, 1.65, .51), V(1.8, 1.65, .51), V(1.8, 1.3, .51), V(1.4, 1.3, .51), V(1.4, 1.65, .51));
};
const paquimetro = ({ solido, linha, cil, caixa }) => {
  const b = (cor, pts, d) => solido(extr(pts, d), cor);
  b(BR, [[-2.4, 1.85], [-2.4, .45], [-2.25, .4], [-1.85, 1.35], [-1.85, 1.85], [2.6, 1.85], [2.6, 2.25], [-1.95, 2.25], [-2.2, 2.85], [-2.4, 2.25]], .16);
  b(AZ, [[-.95, 1.7], [-.95, .45], [-.8, .4], [-.4, 1.35], [-.4, 1.6], [.75, 1.6], [.75, 2.4], [-.5, 2.4], [-.72, 2.85], [-.95, 2.4]], .3);
  for (let i = 0; i < 17; i++) { const x = .9 + i * .1; linha(AM, V(x, 1.87, .09), V(x, i % 5 ? 1.99 : 2.12, .09)); }
  for (let i = 0; i < 9; i++) { const x = -1.8 + i * .1; linha(AM, V(x, 1.87, .09), V(x, i % 5 ? 1.99 : 2.12, .09)); }
  for (let i = 0; i < 9; i++) { const x = -.35 + i * .11; linha(AM, V(x, 1.68, .16), V(x, i % 4 ? 1.8 : 1.9, .16)); }
  cil(AM, .16, .16, .2, .5, 1.52, 0, 'z', 12); cil(AM, .1, .1, .2, 0, 2.5, 0, 'y', 8);
};
const bomba = ({ caixa, cil, linha }) => {
  caixa(BR, 4, .14, 1.4, .1, .12, 0);
  cil(AZ, .88, .88, .55, -1, 1.15, 0, 'x', 24); cil(AZ, .6, .6, .1, -1.33, 1.15, 0, 'x', 20);
  cil(AZ, .3, .3, .5, -1.6, 1.15, 0, 'x', 14); cil(AM, .5, .5, .12, -1.9, 1.15, 0, 'x', 16);
  cil(AZ, .26, .26, .75, -1, 2.2, .45, 'y', 14); cil(AM, .46, .46, .12, -1, 2.6, .45, 'y', 16);
  cil(BR, .24, .24, .7, -.4, 1.15, 0, 'x', 12); cil(AM, .36, .36, .18, -.3, 1.15, 0, 'x', 12);
  cil(BR, .72, .72, 1.7, .95, 1.15, 0, 'x', 24); cil(BR, .6, .6, .2, 1.9, 1.15, 0, 'x', 20);
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; linha(BR, V(.2, 1.15 + .74 * Math.cos(a), .74 * Math.sin(a)), V(1.7, 1.15 + .74 * Math.cos(a), .74 * Math.sin(a))); }
  caixa(AZ, .5, .3, .4, .95, 1.98, 0); caixa(BR, .3, .4, 1, -1, .35, 0); caixa(BR, 1, .4, 1, .95, .35, 0);
};
const frango = ({ corpo, linha, circulo, solido }) => {
  corpo(BR, [[.92, 2.3], [.98, 2.52], [.76, 2.74], [.46, 2.66], [.3, 2.2], [0, 1.88], [-.5, 1.8], [-1, 2.4], [-1.35, 2.3], [-1.3, 1.7], [-1.05, 1.2], [-.5, .82], [.15, .76], [.65, 1], [.88, 1.45], [.8, 1.95]], .5, .7);
  solido(extr([[.94, 2.32], [1.32, 2.36], [.98, 2.5]], .16), AM);
  solido(extr([[.42, 2.66], [.36, 2.98], [.56, 2.86], [.66, 3.1], [.78, 2.88], [.95, 2.98], [.9, 2.62]], .1), AM);
  for (const s of [1, -1]) {
    linha(AZ, V(-.75, 1.5, s * .53), V(.3, 1.62, s * .53), V(.25, 1.2, s * .53), V(-.15, 1.02, s * .53), V(-.75, 1.5, s * .53)); linha(AZ, V(-.45, 1.4, s * .53), V(.1, 1.25, s * .53));
    circulo(AZ, .06, (a, b) => V(.72 + a, 2.48 + b, s * .4), 6);
    const x = -.1, z = s * .28; linha(AM, V(x, .82, z), V(x + .08, .06, z)); for (const d of [[.42, .16], [.46, -.02], [.36, -.2], [-.22, 0]]) linha(AM, V(x + .08, .06, z), V(x + .08 + d[0], .06, z + d[1]));
  }
  linha(AM, V(.92, 2.3, 0), V(.98, 2.05, 0), V(.84, 2.1, 0));
};
const porco = ({ corpo, caixa, linha, circulo, solido, cil }) => {
  corpo(AM, [[1.72, 1.05], [1.8, 1.4], [1.5, 1.58], [1.3, 1.92], [.95, 2.06], [.4, 2.0], [-.4, 2.12], [-1.1, 2.0], [-1.5, 1.6], [-1.5, 1.05], [-1.15, .68], [.7, .62], [1.15, .82]], .68, .74);
  cil(BR, .24, .24, .16, 1.84, 1.24, 0, 'x', 14); for (const z of [-.09, .09]) circulo(BR, .04, (a, b) => V(1.93, 1.24 + a, z + b), 6);
  for (const s of [1, -1]) {
    for (const x of [-1.05, .7]) { caixa(AM, .34, .62, .3, x, .4, s * .38); caixa(BR, .35, .12, .31, x, .1, s * .38); }
    solido(extr([[.9, 1.95], [1.12, 2.45], [1.38, 1.85]], .08), AM, new T.Matrix4().makeTranslation(0, 0, s * .36)); circulo(BR, .05, (a, b) => V(1.36 + a, 1.6 + b, s * .42), 6);
  }
  linha(AM, ...Array.from({ length: 15 }, (_, i) => V(-1.5 - i * .035, 1.65 + .13 * Math.sin(i * .9), .13 * Math.cos(i * .9))));
};

// Ordem misturada de propósito: vizinhos nunca são do mesmo setor, nem na volta do último ao primeiro.
// Ao mudar a ordem, mude também a lista #nomes do index.html.
const lista = [geladeira, trator, camisa, paquimetro, frango, onibus, compressor, betoneira, cadeira, motor, lavadora, porco, bomba, carro, injetora, lingotes, porto];
const rot = [-.5, -.6, -.3, -.12, -.15, -.6, .4, -.45, .6, -.6, -.45, -.25, -.45, -.55, -.4, .6, -.35];
const nomes = [...document.querySelectorAll('#nomes li')];

function inicia() {
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'low-power' });
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const cena = new T.Scene(), cam = new T.PerspectiveCamera(28, 2, .1, 80);
  cena.fog = new T.Fog(0x03070d, 19, 42);
  const PASSO = 5.6, VOLTA = PASSO * lista.length;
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
  cena.add(produto(({ linha }) => { for (const [z, c] of [[-2.5, AZ], [2.5, AM]]) linha(c, V(-45, .02, z), V(45, .02, z)); }));

  let t = Math.floor(Math.random() * lista.length) * PASSO / .62, antes = 0, visivel = true, pausado = matchMedia('(prefers-reduced-motion:reduce)').matches, L = 0, A = 0;
  const v = V(0, 0, 0);
  function desenha() {
    itens.forEach((g, i) => {
      const x = ((i * PASSO - t * .62) % VOLTA + VOLTA * 1.5) % VOLTA - VOLTA / 2;
      g.position.x = x; g.visible = Math.abs(x) < 26;
      g.p.rotation.y = rot[i] + Math.sin(t * .32 + i) * .42;
      v.set(x, 0, 0).project(cam);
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
    cam.position.set(0, 4.2, 16.5); cam.lookAt(0, 1.15, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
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
