// The living background of the Vitro site: silk made of light.
(() => {
  const D = document.documentElement, cv = document.querySelector('#gl'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, page = document.querySelector('#vid') ? 1 : .5;
  const gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' }); if (!gl) { D.classList.add('nogl'); return; }
  const HEAD = `precision highp float;uniform vec2 r,m;uniform float t,dim,sc,ph;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 fin(vec3 c,vec2 p){float side=ph>.5?0.:smoothstep(.5,.85,p.x)*.38;c*=1.-side;c*=1.-.45*smoothstep(.2,.0,p.y);c=mix(c*.42+vec3(.006,.010,.035),c,dim);c+=(h(gl_FragCoord.xy+fract(t)*61.)-.5)/160.;return c;}`;
  const F3 = HEAD + `
float H(vec2 p){float w=n(p*1.1+vec2(t*.045,-t*.03))*1.7;float a=p.x*.75+p.y*1.55+w;float f=sin(a*2.5+t*.13+sin(p.x*1.2-t*.1)*1.2);f=f*.55+.32*sin(a*5.3-t*.18+n(p*2.1)*3.2)+.13*sin(a*9.+n(p*3.+4.)*5.);return f;}
void main(){vec2 p=vec2(gl_FragCoord.x,r.y-gl_FragCoord.y)/r;vec2 q=vec2((p.x-.5)*r.x/r.y,p.y-.5)*(ph>.5?1.5:1.25)+vec2(m.x*.05,sc*.35+m.y*.04);float e=.006;float a=H(q),b=H(q+vec2(e,0.)),c=H(q+vec2(0.,e));vec3 N=normalize(vec3(-(b-a)/e*.17,-(c-a)/e*.17,1.));
 vec3 T=normalize(vec3(.55,-.83,0.));vec3 L1=normalize(vec3(-.5,-.62,.62)),L2=normalize(vec3(.75,.25,.45));float d1=max(dot(N,L1),0.),d2=max(dot(N,L2),0.);float s1=pow(max(dot(reflect(-L1,N),vec3(0,0,1)),0.),22.),s2=pow(max(dot(reflect(-L2,N),vec3(0,0,1)),0.),12.);float fr=pow(1.-N.z,1.4);
 float k=smoothstep(-.9,.9,q.x+.35*sin(t*.09)+a*.22);vec3 cy=vec3(.05,.55,.95),vi=vec3(.42,.16,.98);vec3 base=mix(vec3(.010,.040,.13),vec3(.045,.018,.15),k);vec3 col=base*(.5+d1*1.3);col+=mix(cy,vi,k)*(s1*.62+pow(d1,5.)*.22);col+=mix(vi,vec3(.95,.35,.75),k*.55)*s2*.30;col+=mix(cy,vi,k)*fr*.16;col+=vec3(.8,.93,1.)*pow(s1,4.)*.38;
 float fall=smoothstep(1.05,.2,length((p-vec2(.40,.45))*vec2(.85,.8)));col*=.35+.95*fall;gl_FragColor=vec4(fin(col,p),1.);}`;
  const p = gl.createProgram(), u = {}; for (const [ty, s] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, F3]]) { const o = gl.createShader(ty); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); }
  gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { D.classList.add('nogl'); return; } gl.useProgram(p); for (const n of ['r', 'm', 't', 'dim', 'sc', 'ph']) u[n] = gl.getUniformLocation(p, n);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  // a phone gets hot when it paints the whole screen 60 times a second: the silk is soft and slow, so fewer pixels and frames look the same
  const lite = matchMedia('(pointer:coarse),(max-width:860px)').matches;
  let done = 0, sy = -1, W = 0, H = 0, q = lite ? .7 : 1.35, slow = 0, last = 0, mx = 0, my = 0, tx = 0, ty = 0;
  const size = () => { const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(devicePixelRatio || 1, q, Math.sqrt(1.7e6 / Math.max(1, w * h))); W = cv.width = Math.round(w * d); H = cv.height = Math.round(h * d); };
  addEventListener('resize', size); size(); addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; } }, { passive: true });
  const loop = n => {
    if (last && n - last > (lite ? 42 : 30) && n - last < 400) slow++; else slow = Math.max(0, slow - 2); last = n; if (slow > 45 && q > (lite ? .5 : .55)) { q *= .8; slow = 0; size(); }
    const busy = scrollY !== sy || Math.abs(tx - mx) + Math.abs(ty - my) > .004, gap = lite ? (scrollY > innerHeight && !busy ? 66 : 33) : busy ? 0 : 33; if (!calm && n - done < gap - 5) return void requestAnimationFrame(loop);
    const k = done ? 1 - Math.pow(.965, Math.min(6, (n - done) / 16.7)) : .035; done = n; sy = scrollY; mx += (tx - mx) * k; my += (ty - my) * k; const s = scrollY / innerHeight; gl.viewport(0, 0, W, H); gl.uniform2f(u.r, W, H); gl.uniform2f(u.m, mx, my); gl.uniform1f(u.t, calm ? 8 : 8 + n / 1000 % 7200); gl.uniform1f(u.dim, page * (1 - Math.min(1, Math.max(0, s * 1.2 - .1)))); gl.uniform1f(u.sc, s); gl.uniform1f(u.ph, W < H ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!calm) requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop); if (calm) for (const n of ['scroll', 'resize']) addEventListener(n, () => requestAnimationFrame(loop), { passive: true });
})();
