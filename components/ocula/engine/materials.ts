import * as THREE from 'three';

// One tissue shader for every scene: PBR base + object-space mottling and
// micro-relief + a cheap subsurface term, with optional histological patterns
// for cut faces. Distances are in the object's own units (mm for anatomy).

export type Pattern = 'none' | 'cornea' | 'lamella' | 'sclera' | 'choroid' | 'retina' | 'ciliary' | 'iris' | 'irisCut' | 'lensCut' | 'muscle' | 'nerve' | 'bone' | 'spongy' | 'epithelium' | 'texture' | 'gyrus' | 'limbus' | 'detached' | 'opacity' | 'skin' | 'disc';
export interface TissueOptions {
  color: string; color2?: string; mix?: number; scale?: number; bump?: number; bumpScale?: number;
  rough?: number; sss?: number; sssColor?: string; pattern?: Pattern; opacity?: number; map?: THREE.Texture | null;
  double?: boolean; coat?: number; len?: number; glass?: number; polygonOffset?: number; vertexAO?: boolean; env?: number;
}
export type Tissue = THREE.MeshStandardMaterial & { u: Record<string, THREE.IUniform> };

export const ACCENT = { value: new THREE.Color('#0e8f96') };

// Tiling noise baked once on the CPU: far cheaper to compile and to shade than
// hashing in every fragment. 3D: value noise fbm; 2D: cellular F1/F2.
let n3: THREE.Data3DTexture | null = null, n2: THREE.DataTexture | null = null; const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.colorSpace = THREE.SRGBColorSpace; white.needsUpdate = true;
function noiseTextures() {
  if (n3 && n2) return { n3, n2 }; let seed = 9; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, N = 32, a = new Uint8Array(N ** 3 * 2); for (let i = 0; i < a.length; i++) a[i] = R() * 255;
  n3 = new THREE.Data3DTexture(a, N, N, N); n3.format = THREE.RGFormat; n3.minFilter = THREE.LinearMipmapLinearFilter; n3.magFilter = THREE.LinearFilter; n3.wrapS = n3.wrapT = n3.wrapR = THREE.RepeatWrapping; n3.generateMipmaps = true; n3.unpackAlignment = 1; n3.needsUpdate = true;
  const C = 16, S = 256, pts = Array.from({ length: C * C }, () => [R(), R()]), d = new Uint8Array(S * S * 2); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S * C, v = y / S * C, i = Math.floor(u), j = Math.floor(v); let f = 9, e = 9; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const c = pts[((j + q + C) % C) * C + (i + p + C) % C], r = Math.hypot(i + p + c[0] - u, j + q + c[1] - v); if (r < f) { e = f; f = r; } else if (r < e) e = r; } d[(y * S + x) * 2] = Math.min(1, f / 1.4) * 255; d[(y * S + x) * 2 + 1] = Math.min(1, e / 1.4) * 255; }
  n2 = new THREE.DataTexture(d, S, S, THREE.RGFormat); n2.minFilter = THREE.LinearMipmapLinearFilter; n2.magFilter = THREE.LinearFilter; n2.wrapS = n2.wrapT = THREE.RepeatWrapping; n2.generateMipmaps = true; n2.unpackAlignment = 1; n2.needsUpdate = true; return { n3, n2 };
}
export const STUDIO = { uEnvK: { value: 1 }, uKeyV: { value: new THREE.Vector3(-.45, .75, .55) }, uSeed: { value: 0 }, /** 1 while the picture moves: one noise octave instead of three. */ uLive: { value: 0 } };
const NOISE = /* glsl */`
uniform mediump sampler3D uN3;uniform sampler2D uN2,uMap;uniform float uEnvK,uSpec,uLive;
float vn(vec3 p){return texture(uN3,p/32.).r;}
float fbm(vec3 p){if(uLive>.5)return texture(uN3,p/32.).r*.55+.225;return texture(uN3,p/32.).r*.55+texture(uN3,p*.0634+.22).g*.28+texture(uN3,p*.128+.11).r*.17;}
vec2 cell(vec2 p){return texture2D(uN2,p/16.).rg*1.4;}
vec3 studio(vec3 d,float r){float s=mix(90.,2.2,sqrt(r)),g=mix(1.,.34,r);vec3 c=mix(vec3(.30,.27,.25),vec3(.74,.78,.80),smoothstep(-.55,.75,d.y));
 c+=g*(vec3(3.4)*pow(max(dot(d,vec3(-.40,.80,.45)),0.),s)+vec3(1.25,1.12,.95)*pow(max(dot(d,vec3(-.95,.18,.24)),0.),s*.6)+vec3(.85,.98,1.18)*pow(max(dot(d,vec3(.96,.22,-.1)),0.),s*.6));return c;}
`;

const PATTERN: Record<Pattern, string> = {
  none: '', texture: `col=texture2D(uMap,vUvT).rgb;`,
  bone: `float pores=smoothstep(.18,.0,cell(vP.xy*1.7+vP.z*.7).x);col*=1.-.22*pores;hgt-=pores*.5;`,
  skin: `float se=length(vec2(vP.y/17.5,(vP.z+.8)/20.5));float sh2=fract(52.9829189*fract(dot(gl_FragCoord.xy+uSeed*5.588238,vec2(.06711056,.00583715))));if(1.-smoothstep(.66,.93,se)<sh2)discard;col=mix(col,vec3(.80,.50,.42),.35*(1.-smoothstep(.0,1.4,abs(vP.y))));`,
  gyrus: `col*=.55+.6*vAO.x;`,
  // optic disc: vAO.x > 0 rim, < 0 nerve-fibre sheen around the disc; vAO.y cup; vAO.z how far the lamina is laid bare
  disc: `col=texture2D(uMap,vUvT).rgb;float an=atan(vP.y,vP.x),rd=length(vP.xy),s1=vn(vec3(cos(an)*9.,sin(an)*9.,rd*.7)),s2=vn(vec3(cos(an)*31.,sin(an)*31.,rd*1.3));float sh=max(0.,-vAO.x);
   col*=1.+sh*(.10+.62*s1*s2);col+=vec3(.10,.085,.05)*sh*(.2+1.1*s1);col*=vec3(.74,.68,.60);hgt+=(s1*.7+s2*.5)*sh*.35;vec3 rc=mix(vec3(.70,.27,.13),vec3(.80,.42,.22),smoothstep(-.1,.85,-vP.x));rc*=.90+.20*s2;col=mix(col,rc,smoothstep(0.,1.,max(0.,vAO.x)));
   float po=smoothstep(.20,.06,cell(vP.xy*vec2(8.4,7.2)+3.).x);vec3 cp=vec3(1.02,.86,.62)*(1.-.62*po*vAO.z);col=mix(col,cp,vAO.y);hgt-=po*vAO.z*vAO.y*.8;`,
  detached: `col=texture2D(uMap,vUvT).rgb;float lm=dot(col,vec3(.4,.45,.15));vec3 gy=vec3(.93,.84,.77)*(.62+1.5*lm);col=mix(col,gy,vAO.x*.88);if(vAO.y>.5)discard;`,
  opacity: `float n1=fbm(vP*uLen);col=mix(uCol,uCol2,n1);`,
  limbus: `limb=smoothstep(.86,.985,vUvT.x+.012*vn(vec3(vUvT.y*40.,1.,1.)));col=mix(col,vec3(.90,.865,.82),limb);`,
  cornea: `float ln=vn(vec3(vUvT.x*uLen*1.1,vUvT.y*26.,1.));col=mix(col,col*1.09,smoothstep(.45,.8,ln));col*=.965+.07*vn(vec3(vUvT.x*uLen*3.,vUvT.y*60.,4.));
   float ep=1.-smoothstep(.085,.115,vUvT.y);col=mix(col,vec3(.80,.66,.62),ep*.85);col=mix(col,vec3(.93,.95,.95),smoothstep(.105,.115,vUvT.y)*(1.-smoothstep(.13,.145,vUvT.y)));
   col=mix(col,vec3(.42,.58,.66),smoothstep(.955,.975,vUvT.y)*.8);col=mix(col,vec3(.60,.62,.58),smoothstep(.93,1.,vUvT.x)*.55);`,
  lamella: `float ln=vn(vec3(vUvT.x*uLen*.9,vUvT.y*20.,1.));col*=.90+.17*ln;hgt+=ln*.35;`,
  sclera: `float ln=vn(vec3(vUvT.x*uLen*.8+vUvT.y*2.,vUvT.y*17.,1.)),l2=vn(vec3(vUvT.x*uLen*2.4,vUvT.y*38.,5.));col*=.86+.17*ln+.09*l2;hgt+=ln*.5;col=mix(vec3(.43,.60,.65),col,smoothstep(.0,.035,vUvT.x+(vUvT.y-.5)*.02));`,
  choroid: `vec2 c=cell(vec2(vUvT.x*uLen*2.6,vUvT.y*2.6));float lum=1.-smoothstep(.20,.34,c.x);col=mix(col,vec3(.30,.045,.05),lum*.85);col*=.92+.2*vn(vec3(vUvT*vec2(uLen*6.,8.),2.));`,
  retina: `float v=vUvT.y;float b=smoothstep(.08,.12,v)-smoothstep(.17,.21,v)+smoothstep(.36,.40,v)-smoothstep(.52,.56,v)+smoothstep(.66,.70,v)-smoothstep(.79,.83,v);col=mix(col,vec3(.60,.33,.42),b*.55);col=mix(col,vec3(.20,.10,.08),1.-smoothstep(.03,.06,v));`,
  ciliary: `float u=vUvT.x,v=vUvT.y;float outer=1.-smoothstep(.45,.7,v);float f1=vn(vec3(u*uLen*.9,v*26.,1.));float f2=cell(vec2(u*uLen*2.2,v*7.)).x;
   vec3 m=mix(vec3(.52,.19,.17),vec3(.70,.35,.30),f1);vec3 s=mix(vec3(.58,.28,.26),vec3(.76,.48,.42),f2);col=mix(s,m,outer*(1.-smoothstep(.5,.75,u)));
   float pe=smoothstep(.93,.965,v)*smoothstep(.02,.06,u);col=mix(col,vec3(.16,.08,.07),pe*.9);hgt+=f1*.6*outer;`,
  irisCut: `float u=vUvT.x,v=vUvT.y;float st=cell(vec2(u*24.,v*4.)).x;col=mix(vec3(.38,.21,.13),vec3(.62,.40,.27),st);col=mix(col,vec3(.36,.20,.12),1.-smoothstep(.04,.12,v));
   vec2 q=vec2((u-.10)/.085,(v-.66)/.17);float sp=1.-smoothstep(.8,1.05,length(q));col=mix(col,mix(vec3(.80,.45,.42),vec3(.90,.60,.55),vn(vec3(u*90.,v*30.,1.))),sp);
   float dl=smoothstep(.80,.83,v)*(1.-smoothstep(.87,.89,v))*smoothstep(.12,.2,u);col=mix(col,vec3(.74,.40,.37),dl*.8);col=mix(col,vec3(.075,.045,.04),smoothstep(.885,.91,v));`,
  iris: `float u=vUvT.x,a=vUvT.y*6.2831853;float w=vn(vec3(cos(a)*3.,sin(a)*3.,u*2.))*.9;
   float col1=smoothstep(.24,.30,u);float fa=a*46.+w*5.+sin(u*7.+w*4.)*1.1;float fib=vn(vec3(fa,u*2.6,1.)),fib2=vn(vec3(fa*2.7+9.,u*5.,3.));
   float ridge=pow(1.-abs(fib*2.-1.),1.6);vec3 deep=uIrisA,mid=uIrisB,lite=uIrisC;
   col=mix(deep,mid,smoothstep(.12,.85,ridge*.75+fib2*.35));col=mix(col,lite,ridge*.55*(1.-smoothstep(.22,.62,u)));
   float cr=vn(vec3(a*5.2+3.,u*6.5,7.));float cry=smoothstep(.66,.80,cr)*smoothstep(.20,.32,u)*(1.-smoothstep(.55,.75,u));col=mix(col,deep*.55,cry*.75);
   float clr=exp(-pow((u-.29-.02*sin(a*9.+w*6.))/.03,2.));col=mix(col,lite*1.08,clr*.5);
   float fur=.5+.5*sin(u*62.);col*=1.-.13*smoothstep(.55,.75,u)*fur;col=mix(col,deep*.42,smoothstep(.86,1.,u)*.85);col=mix(col,vec3(.05,.03,.025),1.-smoothstep(.015,.045,u));
   hgt+=ridge*1.5+clr*1.6-cry*2.4+smoothstep(.5,.8,u)*fur*.8;`,
  lensCut: `float w=sin(vUvT.x*1.5707963),ed=sqrt(max(0.,1.-w*w));float e=length(vec2(w,(1.-2.*vUvT.y)*ed));vec3 cx=mix(vec3(.83,.80,.67),vec3(.85,.74,.48),1.-smoothstep(.50,.66,e));
   col=mix(cx,uCol2,uMix*(1.-smoothstep(uNuc-.12,uNuc+.10,e)));float sh=vn(vec3(e*46.,w*1.5,2.));col*=.95+.08*sh;col=mix(col,vec3(.70,.66,.50),smoothstep(.975,.992,e)*.8);`,
  muscle: `float f1=vn(vec3(vUvT.x*uLen*.35,vUvT.y*52.,1.)),f2=vn(vec3(vUvT.x*uLen*1.2,vUvT.y*120.,6.));col*=.80+.32*f1+.10*f2;hgt+=f1*1.7+f2*.5;
   float td=smoothstep(uTend.x,uTend.x-.08,vUvT.x)+smoothstep(1.-uTend.y,1.-uTend.y+.09,vUvT.x);col=mix(col,vec3(.90,.86,.79)*(.88+.16*f1),clamp(td,0.,1.));`,
  nerve: `float f1=vn(vec3(vUvT.x*uLen*.3,vUvT.y*40.,1.));col*=.90+.16*f1;hgt+=f1*.8;`,
  spongy: `vec2 c=cell(vec2(vUvT.x*uLen,vUvT.y*6.));float hole=1.-smoothstep(.14,.30,c.x);col=mix(col,col*.5,hole);hgt-=hole;`,
  epithelium: `vec2 c=cell(vP.xz*uLen);float edge=1.-smoothstep(.0,.09,c.y-c.x);col*=1.-.22*edge;hgt-=edge*.8;`,
};

const PAT = Object.keys(PATTERN) as Pattern[];
const SWITCH = PAT.filter(p => PATTERN[p]).map((p, i) => `${i ? 'else ' : ''}if(uPat==${PAT.indexOf(p)}){${PATTERN[p]}}`).join('\n');

export const IRIS = { a: '#4a2a18', b: '#93603a', c: '#d3a463' };

export function tissue(o: TissueOptions): Tissue {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: Math.max(.05, (o.rough ?? .55) - (o.coat ?? 0) * .12), metalness: 0, side: o.double ? THREE.DoubleSide : THREE.FrontSide, transparent: (o.opacity ?? 1) < 1 || !!o.glass, opacity: o.opacity ?? 1, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor }) as Tissue;
  m.depthWrite = !m.transparent; const tex = noiseTextures();
  if (o.polygonOffset) { m.polygonOffset = true; m.polygonOffsetFactor = m.polygonOffsetUnits = o.polygonOffset; }
  const c = new THREE.Color(o.color), p = o.pattern ?? 'none';
  m.u = {
    uN3: { value: tex.n3 }, uN2: { value: tex.n2 }, uMap: { value: o.map ?? white }, uPat: { value: PAT.indexOf(p) }, uAO: { value: o.vertexAO ? 1 : 0 }, uSpec: { value: o.env ?? 1 }, uEnvK: STUDIO.uEnvK, uKeyV: STUDIO.uKeyV, uSeed: STUDIO.uSeed, uLive: STUDIO.uLive, uEdge: { value: new THREE.Vector2(-999, -1000) },
    uCol: { value: c }, uCol2: { value: new THREE.Color(o.color2 ?? o.color) }, uMix: { value: o.mix ?? .5 }, uScale: { value: o.scale ?? .6 },
    uBump: { value: o.bump ?? .03 }, uBumpScale: { value: o.bumpScale ?? 3 }, uSss: { value: o.sss ?? .25 }, uSssCol: { value: new THREE.Color(o.sssColor ?? '#c8553d') },
    uLen: { value: o.len ?? 10 }, uGlass: { value: o.glass ?? 0 }, uSel: { value: 0 }, uFade: { value: 1 }, uGrey: { value: 0 }, uDim: { value: 1 }, uNuc: { value: .5 }, uTend: { value: new THREE.Vector2(.0, .0) }, uAccent: ACCENT,
    uIrisA: { value: new THREE.Color(IRIS.a) }, uIrisB: { value: new THREE.Color(IRIS.b) }, uIrisC: { value: new THREE.Color(IRIS.c) },
  };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, m.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 color;varying vec3 vP;varying vec2 vUvT;varying vec3 vAO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vUvT=uv;vAO=color.rgb;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vP;varying vec2 vUvT;varying vec3 vAO;uniform int uPat;uniform float uSeed;uniform vec2 uEdge;uniform float uAO;uniform vec3 uKeyV,uCol,uCol2,uSssCol,uAccent,uIrisA,uIrisB,uIrisC;uniform float uMix,uScale,uBump,uBumpScale,uSss,uLen,uGlass,uSel,uFade,uGrey,uDim,uNuc;uniform vec2 uTend;float gH=0.;float limb=0.;${NOISE}`)
      .replace('#include <map_fragment>', `
        if(vP.x<uEdge.x){float th=fract(52.9829189*fract(dot(gl_FragCoord.xy+uSeed*5.588238,vec2(.06711056,.00583715))));if(smoothstep(uEdge.y,uEdge.x,vP.x)<th)discard;}
        vec3 col=uCol;float hgt=0.;float mot=fbm(vP*uScale);
        if(uPat!=${PAT.indexOf('lensCut')})col=mix(col,uCol2,smoothstep(.30,.72,mot)*uMix);
        ${SWITCH}
        gH=hgt*uBump;diffuseColor.rgb*=col;`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.42,.27,.24),vec3(1.),vAO.x),uAO);')
      .replace('#include <normal_fragment_maps>', `
        float hh=gH+fbm(vP*uBumpScale)*uBump;vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);vec3 r1=cross(py,normal),r2=cross(normal,px);float dt=dot(px,r1);
        vec3 gr=sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2);normal=normalize(abs(dt)*normal-gr);`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        if(uGlass>0.)reflectedLight.directSpecular*=0.;vec3 vd=normalize(vViewPosition);float ndv=saturate(dot(normal,vd));vec3 rd=reflect(-vd,normal);float ff=.04+.96*pow(1.-ndv,5.)*(1.-roughnessFactor*.8);
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*studio(normal,1.)*uEnvK*.52;reflectedLight.indirectSpecular+=studio(rd,roughnessFactor)*ff*uSpec*mix(1.,.8,uEnvK);
        float wrap=.5+.5*dot(normal,normalize(uKeyV));
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*uSss*mix(uSssCol,vec3(1.),wrap)*wrap*.55+uSssCol*uSss*.10*pow(1.-ndv,2.);`)
      .replace('#include <opaque_fragment>', `
        float fr=pow(1.-ndv,2.2);
        outgoingLight=mix(outgoingLight,uAccent*(.55+.65*fr)+outgoingLight*.35,uSel*(.12+.62*fr));
        outgoingLight*=uDim;float gl=dot(outgoingLight,vec3(.3,.59,.11));outgoingLight=mix(outgoingLight,vec3(gl)*.9+.05,uGrey);
        if(uGlass>0.){float sp=dot(totalSpecular,vec3(.333));diffuseColor.a=clamp(mix(uGlass*.22,uGlass,fr)+sp*1.2,0.,.96);diffuseColor.a=max(diffuseColor.a,uSel*.30);diffuseColor.a=mix(diffuseColor.a,.97,limb);}
        diffuseColor.a*=uFade;
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'tissue';
  return m;
}

/** Fades a tissue; keeps opaque materials in the opaque queue at full strength. */
export function setFade(m: THREE.Material, f: number) {
  const t = m as Tissue; if (!t.u) { m.opacity = f; m.transparent = f < 1; return; }
  t.u.uFade.value = f; const base = t.u.uGlass.value > 0 || t.opacity < 1; const tr = base || f < .995; t.transparent = tr; t.depthWrite = !base && f > .6; t.visible = f > .01;
}

/** Palette shared by every scene so a tissue always has the same colour. */
export const C = {
  sclera: { color: '#efe9df', color2: '#e3d5c8', mix: .55, scale: .35, bump: .02, rough: .42, sss: .34, sssColor: '#d98a78', coat: .25 },
  scleraCut: { color: '#dcd2bf', pattern: 'sclera' as Pattern, len: 28, rough: .8, bump: .05, sss: .10 },
  corneaCut: { color: '#b4d3da', pattern: 'cornea' as Pattern, len: 7, rough: .45, bump: .01, sss: .14, sssColor: '#8fb9c4' },
  cornea: { color: '#cfe6ea', glass: .50, rough: .10, sss: .05, bump: 0, env: 1.5, pattern: 'limbus' as Pattern },
  choroid: { color: '#7d2f24', color2: '#4c1916', mix: .8, scale: 1.4, bump: .05, rough: .6, sss: .2 },
  choroidCut: { color: '#8f3a2c', pattern: 'choroid' as Pattern, len: 26, rough: .6 },
  retinaCut: { color: '#eab894', pattern: 'retina' as Pattern, len: 24, rough: .55, sss: .15 },
  ciliary: { color: '#6b3a30', color2: '#8d5648', mix: .7, scale: 2.2, bump: .05, rough: .5, sss: .25 },
  ciliaryCut: { color: '#b86a5e', pattern: 'ciliary' as Pattern, len: 7, rough: .66, bump: .04, sss: .08 },
  lens: { color: '#f1eacb', glass: .62, rough: .08, sss: .16, sssColor: '#e8cf8e', bump: 0, env: 1.3 },
  lensCut: { color: '#f3ecce', color2: '#e6c987', mix: .35, pattern: 'lensCut' as Pattern, rough: .34, bump: 0, sss: .16, sssColor: '#e9cf8a', coat: .25 },
  zonule: { color: '#f1ead9', rough: .4, sss: .3, opacity: .92 },
  vitreous: { color: '#dfeef2', glass: .13, rough: .3, sss: .02, bump: 0, env: .12 },
  meshwork: { color: '#c79a6a', pattern: 'spongy' as Pattern, len: 9, rough: .7, bump: .03, sss: .1 },
  schlemm: { color: '#3f86a8', rough: .3, coat: .5, sss: .2, sssColor: '#5aa8c8' },
  nerve: { color: '#f0d9a8', color2: '#e2c086', mix: .5, pattern: 'nerve' as Pattern, len: 20, rough: .5, bump: .04, sss: .3, sssColor: '#d9a050' },
  dura: { color: '#d9d3c6', color2: '#c6b9a8', rough: .55, bump: .03, sss: .25 },
  muscle: { color: '#a8443a', color2: '#8a2f2a', mix: .5, scale: .4, pattern: 'muscle' as Pattern, len: 40, rough: .48, bump: .09, sss: .30, coat: .15 },
  fat: { color: '#e9c46a', color2: '#d8a748', mix: .6, scale: .5, bump: .05, bumpScale: 1.6, rough: .42, sss: .42, sssColor: '#e2963e', coat: .25 },
  bone: { color: '#e6dac2', color2: '#cdb994', mix: .6, scale: .22, pattern: 'bone' as Pattern, bump: .10, rough: .72, sss: .18, sssColor: '#c79a6a' },
  artery: { color: '#b3261e', rough: .3, coat: .5, sss: .25 }, vein: { color: '#5a2b52', rough: .32, coat: .5, sss: .2 },
  skin: { color: '#dcb094', color2: '#cf9b80', mix: .5, scale: .35, bump: .018, bumpScale: 2.4, rough: .58, sss: .3, sssColor: '#c9674a' },
  gland: { color: '#d8a184', color2: '#c5836f', mix: .6, scale: .9, bump: .06, bumpScale: 1.5, rough: .42, sss: .35, coat: .3 },
  mucosa: { color: '#d98d86', color2: '#c4716c', mix: .5, rough: .3, coat: .5, sss: .4 },
} satisfies Record<string, TissueOptions>;

/** Fades a whole subject out along its local x axis (mm), e.g. behind the ciliary body. */
export function setEdge(root: THREE.Object3D, from: number, to: number) { root.traverse(o => { const m = (o as THREE.Mesh).material as Tissue; if (m?.u) m.u.uEdge.value.set(from, to); }); }
