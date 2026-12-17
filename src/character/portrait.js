import { Color, Vector4 } from 'three';

// All cosmetic masks are defined on the undeformed surface, in millimetres.
// This keeps the pigment anchored to the mesh at different head angles.
const common = `
varying vec3 portraitPoint;
uniform vec3 irisTint, hairTint, lipTint, sportTop, sportBottom;
uniform vec4 eyes, complexion, cosmetics;
uniform float male,fringe;
float sq(float a){return a*a;}
float g(float d,float w){return exp(-sq(d/w));}
float smudge(vec2 p,vec2 r){return exp(-dot(p/r,p/r));}
float hash21(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float grain(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),
    mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y);
}
`;
const pigment = `
  vec3 q=portraitPoint;
  float x=abs(q.x),y=q.y;
  float face=smoothstep(75.,115.,q.z);
  float tone=complexion.x, age=complexion.z;
  vec3 skin=mix(diffuseColor.rgb,vec3(.943,.701,.619),.713-.12*age);
  skin*=mix(vec3(1.),vec3(.224,.11,.072),max(-tone,0.));
  skin*=1.+.24*max(tone,0.);
  skin*=1.+vec3(.058,-.025,-.17)*complexion.y;
  vec2 st=q.xy+.23*q.z;
  float pores=grain(st*2.4)-.5;
  skin*=1.+(.082+.056*age)*pores+.04*(grain(st*.44)-.5);
  vec2 eye=vec2(x-30.,y);
  float flush=smudge(vec2(x-44.,y+26.),vec2(19.,14.))+.38*smudge(vec2(x,y+37.),vec2(12.,9.));
  skin*=1.+vec3(.05,-.124,-.111)*flush*face*(1.+complexion.w);
  vec2 dots=st*.31, id=floor(dots);
  vec2 offset=vec2(hash21(id),hash21(id+8.));
  float spots=g(length(fract(dots)-.2-.6*offset),.128)*step(.69,hash21(id+94.));
  skin*=1.-face*max(0.,cosmetics.x)*.72*spots*smudge(vec2(x-26.,y+23.),vec2(33.,11.));
  float ear=smoothstep(68.,80.,x)*(1.-smoothstep(53.,76.,q.z))*(1.-smoothstep(25.,46.,abs(y+24.)));
  skin*=1.-vec3(.292,.542,.63)*ear;
  skin*=1.-.33*smoothstep(56.,72.,x)*g(y+8.,46.);
  float orbit=smudge(eye-vec2(0.,3.),vec2(20.,10.));
  float outer=smudge(eye-vec2(12.,3.),vec2(8.,7.));
  skin*=1.-face*((1.-.41*male)*(vec3(.179,.362,.33)*orbit+vec3(.19,.24,.18)*outer));
  float lid=4.15-.023*sq(eye.x-1.);
  float liner=(1.-.65*male)*g(y-lid+male*2.,1.42)*smoothstep(14.,28.,x)*(1.-smoothstep(42.,49.,x));
  float fold=g(y-lid-3.6,.69)*g(eye.x,13.);
  float lower=g(y+5.-.022*sq(eye.x),.85)*g(eye.x,12.);
  skin*=1.-face*(liner*(.75+.22*eyes.w)+fold*.43+lower*.16);
  skin*=1.-face*vec3(.032,.369,.36)*smudge(eye,vec2(20.,7.1));
  skin*=1.-face*.43*g(y+4.85-.018*sq(eye.x),.45)*g(eye.x,12.);
  // Individual brow strokes taper at both ends of an asymmetric arch.
  float u=clamp((x-10.)/46.,0.,1.);
  float arch=13.1-1.3*male+eyes.x*6.+(4.2+eyes.y*4.)*sin(u*2.95)-6.*pow(u,5.);
  float h=(2.38+1.02*male)*(1.-.7*smoothstep(.54,1.,u));
  float v=(y-arch)/h;
  float fiber=grain(vec2((x-(y-arch)*(.37+u*2.3))*2.05,y*.29));
  fiber=.7*fiber+.3*grain(vec2((x-v*(1.+3.*u))*4.4,y*.73));
  float brow=g(v,1.05)*smoothstep(8.,19.,x)*(1.-smoothstep(46.,57.,x));
  skin=mix(skin,hairTint*.6,face*min(.98,brow*(.66+.54*fiber+.37*eyes.z)));
  float ly=y+71.5+8.*male;
  float lipEdge=ly-(.72*sin(x*.235)-.11*smoothstep(14.,22.,x));
  float lipH=mix(11.35,8.85+1.91*g(x-6.,4.),smoothstep(-2.,2.,lipEdge));
  float feather=1.-smoothstep(.54,1.21,sq(lipEdge/lipH)+pow(x/22.,2.7));
  float lips=feather*face;
  float grooves=grain(vec2(x*1.62-.08*ly+.24*sin(ly*.4+x),y*.36));
  vec3 lip=lipTint*(1.25+.087*tanh(lipEdge*.65)+.44*(grooves-.36));
  skin=mix(skin,lip*(1.+min(0.,tone)*.59),lips*(.77+.25*cosmetics.y));
  skin*=1.-vec3(.75,.81,.79)*face*g(lipEdge,1.42)*(1.-smoothstep(17.,23.,x));
  skin+=face*vec3(.139,.078,.058)*smudge(vec2(x,ly+5.4),vec2(13.,3.5))*(.2+.9*grooves);
  skin+=face*vec3(.46,.4,.41)*(1.-.74*male)*smudge(vec2(x-5.,ly+6.7),vec2(7.5,1.73))*pow(grooves,3.)*(.1+1.48*grain(st*3.));
  skin*=1.-face*.29*smudge(vec2(x-21.,ly+1.),vec2(2.9,2.));
  skin*=1.-face*vec3(.86,.95,.92)*smudge(vec2(x-9.,y+43.18+male*6.6-.15*(x-9.)),vec2(4.07,1.92));
  skin*=1.-face*vec3(.048,.193,.183)*smudge(vec2(x,y+44.+male*6.),vec2(16.,4.));
  skin*=1.-face*.26*smudge(vec2(x-13.,y+2.),vec2(4.,3.));
  skin*=1.-face*.067*g(ly+14.,4.)*g(x,12.);
  skin*=1.-.36*smoothstep(20.,67.,y)*face;
  skin*=1.-.28*smoothstep(48.,75.,x)*face;
  skin*=1.-.30*smudge(vec2(x,y+120.),vec2(48.,18.))*(1.-smoothstep(86.,143.,q.z));
  skin*=1.-.22*face*smudge(vec2(x-32.,y-7.),vec2(23.,8.));
  skin*=1.-.29*face*g(ly,1.41)*g(x,19.);
  skin*=1.-.36*face*smoothstep(1.,38.,y)*smoothstep(-14.,30.,q.x);
  skin*=1.-.14*face*smoothstep(1.,39.,y)*smoothstep(11.,39.,-q.x);
  skin*=1.-.22*face*smudge(vec2(x-42.,y),vec2(8.,4.));
  skin*=1.-.28*face*smudge(vec2(x-27.,y+5.1),vec2(14.,1.1));
  skin*=1.-.27*face*smudge(vec2(x-53.,y+2.),vec2(10.,45.));
  skin*=1.-.11*face*smudge(vec2(x-28.,y-15.),vec2(36.,28.));
  // Broad penumbra beneath the parted fringe and the side locks.
  float hairline=smudge(vec2(q.x-39., y-21.),vec2(30.,28.))+
                smudge(vec2(q.x+51., y-25.),vec2(22.,29.));
  float templeAO=smudge(vec2(x-57., y+18.),vec2(14.,31.));
  skin*=1.-vec3(.57,.64,.65)*face*fringe*min(.87,.79*hairline+.63*templeAO);
  skin*=1.-vec3(.12,.18,.2)*face*smudge(vec2(x-45.,y+48.),vec2(14.,35.));
  skin*=1.-vec3(.19,.35,.41)*face*smudge(vec2(x-15.8,y+2.),vec2(4.9,3.6));
  skin*=1.-vec3(.31,.37,.41)*face*g(y+5.01-.014*sq(eye.x),.89)*g(eye.x,16.);
  skin*=1.-vec3(.21,.3,.32)*face*g(y-7.48+.022*sq(eye.x),.5)*g(eye.x,11.);
  skin*=1.-vec3(.24,.36,.4)*face*smudge(vec2(x-9.,y+43.8+male*6.2),vec2(3.5,1.1));
  skin*=1.-(.23+.37*fringe)*g(y+120.,26.)*(1.-smoothstep(39.,132.,q.z));
  if(male>.5){
    float jaw=smoothstep(44.,84.,-y+21.*smoothstep(32.,67.,x))*(1.-smoothstep(115.,142.,-y));
    float beard=jaw*face*(1.-lips);
    float stubble=smoothstep(.47,.87,grain(st*2.25));
    skin=mix(skin,hairTint*.58,beard*(.11+.39*stubble));
  }
  { // TRAINING_KIT
  }
  diffuseColor.rgb=skin;
`;
const iris = `
  vec2 e=vec2(portraitPoint.x-sign(portraitPoint.x)*(29.64-.19*male),portraitPoint.y-.03+male*1.1);
  float r=length(e)/(6.55+.92*cosmetics.z);
  float a=atan(e.y,e.x);
  vec2 dir=vec2(cos(a),sin(a));
  float ray=grain(dir*34.+r*1.9)+.63*grain(dir*79.-r*.7);
  ray*=.74+.55*grain(dir*13.+r*3.);
  ray+=.4*grain(e*2.)*g(r-.63,.17);
  vec3 c=irisTint*(.52+ray*1.02)*(.45+smoothstep(.1,.94,r)*.52);
  c+=vec3(.073,.034,.018)*g(r-.64,.174)*ray*ray;
  c=mix(vec3(.008,.004,.006),c,smoothstep(.461,.54,r));
  c*=1.-.91*smoothstep(.695,.981,r);
  float shade=.063+.66*smoothstep(-4.05,3.2,-e.y);
  shade*=1.-.48*smoothstep(1.3,4.4,e.y+.022*sq(e.x));
  vec3 white=vec3(.913,.844,.799)*(1.09-.76*smoothstep(5.8,15.,abs(e.x)));
  c=mix(c,white,smoothstep(.94,1.065,r))*shade;
  c*=1.-.41*fringe*smoothstep(-44.,44.,portraitPoint.x);
  c*=1.-.54*smoothstep(8.,13.3,abs(e.x));
  c*=1.-.42*smoothstep(2.7,5.1,-e.y+.019*sq(e.x));
  float corner=smoothstep(9.,13.55,abs(e.x));
  c=mix(c,vec3(.44,.146,.099)*shade,corner*.75);
  float water=g(e.y+4.61-.017*sq(e.x),.17)*g(e.x,10.);
  c+=.32*water*vec3(.73,.56,.48);
  float glint=grain(e*3.14);
  c+=vec3(.12,.083,.073)*sq(glint)*g(r-.82,.115);
  c+=vec3(.087,.078,.07)*smudge(e-vec2(1.3,-2.59),vec2(1.17,.52));
  diffuseColor.rgb=c;
`;
const shine = `
  vec3 N=normalize(normal);
  vec3 V=normalize(vViewPosition);
  vec3 refl=reflect(-V,N);
  vec2 d=refl.xy-vec2(-.26,.27);
  float windowLight=smudge(d,vec2(.115,.13))+.57*smudge(d+vec2(-.176,.023),vec2(.035,.1));
  float point=g(length(refl.xy-vec2(.47,-.125)),.055);
  // A curved softbox reflection remains visible on the near cornea in profile.
  float catchLight=smudge(e-vec2(-2.15,1.36),vec2(1.04,.74));
  outgoingLight+=vec3(.51,.49,.48)*catchLight*(1.-smoothstep(.1,.72,refl.z));
  outgoingLight+=vec3(1.,.98,.95)*(1.31*windowLight+.32*point+.023*g(refl.y-.29,.35)+.18*smudge(refl.xy-vec2(.22,-.46),vec2(.29,.055)))*smoothstep(0.,.43,refl.z);
`;

// Opaque raglan jersey and running tights. The seam lines are evaluated
// on the rig's reference surface, so they stay aligned when shaping limbs.
const tracksuit = `
  float h=(q.y+1530.+110.*male)*1650./(1650.+110.*male);
  float a=x*1650./(1650.+110.*male);
  float neckline=1329.+min(42.,.0075*a*a);
  float cuff=h-1150.+.81*(240.-a);
  float sleeve=smoothstep(-2.,1.,cuff);
  float chest=1.-smoothstep(184.,205.,a-.49*max(0.,1080.-h));
  float torso=max(sleeve,chest)*(1.-smoothstep(-1.,1.,h-neckline));
  float belt=h-994.+.00084*a*a;
  float seam=a-(87.+.00046*sq(h-1010.)+.04*(h-1010.));
  float leg=a-(143.+.076*(744.-h)+19.*g(h-794.,81.));
  float panel=mix(leg,seam,smoothstep(-8.,6.,belt));
  vec3 textile=mix(sportBottom,sportTop,smoothstep(-1.,1.,belt));
  textile*=1.-.38*smoothstep(0.,15.,panel);
  float stitch=1.-smoothstep(1.,2.+fwidth(panel),abs(panel));
  float collar=smoothstep(-16.,-14.,h-neckline);
  float band=1.-smoothstep(22.,24.,abs(belt+23.));
  float hem=(1.-smoothstep(15.,17.,cuff))*(1.-chest);
  textile*=1.-.33*max(collar,max(band,hem));
  float piping=max(max(g(h-neckline+15.,1.7),g(cuff-15.,1.8)*(1.-chest)),g(belt+45.,1.45));
  textile=mix(textile,vec3(.74,.69,.57),piping*.78+.29*stitch);
  float mark=(1.-smoothstep(7.,9.,abs(q.x-65.)))*g(h-1242.-.38*(q.x-65.),2.3)*step(64.,q.z);
  textile=mix(textile,vec3(.95,.66,.29),mark);
  textile*=.98+.055*pores+.056*sin(a*2.)*sin(h*2.)*(1.-smoothstep(.7,1.2,fwidth(h)));
  skin=mix(skin,textile,torso);
`;
export function portrait(scene, male, training) {
  const u = { male: { value: +male }, fringe: { value: 0 } };
  for (const key of ['eyes', 'complexion', 'cosmetics']) u[key] = { value: new Vector4() };
  for (const key of ['irisTint', 'hairTint', 'lipTint', 'sportTop', 'sportBottom']) u[key] = { value: new Color() };
  const body = scene.getObjectByName('Body').material;
  for (const name of ['Corneas', 'Upper_eyelashes', 'Eyebrows']) scene.getObjectByName(name).visible = false;
  for (const name of ['Upper_teeth', 'Lower_teeth', 'Tongue']) {
    const mesh = scene.getObjectByName(name);
    mesh.material = mesh.material.clone();
    mesh.material.color.set('#57403e');
  }
  const pupil = scene.getObjectByName('Inner_eyes').material;
  body.sheen = 0.095;
  body.specularIntensity = 0.33;
  pupil.roughness = 0.68;
  pupil.specularIntensity = 0.06;
  for (const mat of [body, pupil]) {
    const skin = mat === body;
    const before = mat.onBeforeCompile.bind(mat);
    mat.onBeforeCompile = (shader, r) => {
      before(shader, r);
      Object.assign(shader.uniforms, u);
      shader.vertexShader =
        'attribute vec3 bindPoint; varying vec3 portraitPoint; uniform float male;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          portraitPoint=bindPoint*1000.-vec3(0.,1530.+male*110.,male*12.);`
        );
      shader.fragmentShader =
        common +
        shader.fragmentShader
          .replace(
            '#include <map_fragment>',
            '#include <map_fragment>\n' + (skin ? pigment.replace('// TRAINING_KIT', training ? tracksuit : '') : iris)
          )
          .replace(
            '#include <roughnessmap_fragment>',
            skin
              ? 'float roughnessFactor=mix(.68,.4,lips)-.18*lips*(grooves-.23)-.12*cosmetics.w;'
              : '#include <roughnessmap_fragment>'
          )
          .replace('#include <opaque_fragment>', (skin ? '' : shine) + '\n#include <opaque_fragment>');
    };
    mat.customProgramCacheKey = () => (skin ? 'cs-skin-' + training : 'cs-iris');
  }
  const dyes = [],
    seen = new Set();
  scene.traverse((mesh) => {
    const slot = mesh.userData.foundrySlot;
    if (!slot || mesh.material.name === 'Pleats') return;

    const m = mesh.material;
    if (seen.has(m)) return;
    seen.add(m);
    const knit = mesh.userData.foundryItem === 'knitted-top';
    const suit = mesh.userData.foundryItem === 'blazer',
      tee = mesh.name.includes('t-shirt');
    const apron = mesh.name.includes('worksuit');
    if (knit) {
      m.sheen = 0.33;
      m.sheenColor.set('#908581');
      m.sheenRoughness = 0.86;
    }
    const tint = { value: new Color() };
    dyes.push([slot, tint]);
    const before = m.onBeforeCompile.bind(m);
    m.onBeforeCompile = (shader, r) => {
      before(shader, r);
      shader.uniforms.dye = tint;
      shader.vertexShader =
        'attribute vec3 bindPoint;varying vec3 clothPoint;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n clothPoint=bindPoint;');
      shader.fragmentShader =
        'varying vec3 clothPoint;uniform vec3 dye;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
        float l=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
        vec3 base=diffuseColor.rgb;
        diffuseColor.rgb=dye*(.44+sqrt(l)*1.25);
        ${
          knit
            ? `
          vec3 p=clothPoint;
          float h=p.y*1000.;
          float phi=atan(p.x,p.z-.02);
          float rib=sin(102.*phi+.08*sin(h*1.4));
          float warp=sin(h*2.+sin(164.*phi))*cos(p.x*744.);
          float freq=1.-smoothstep(.8,3.,fwidth(h));
          diffuseColor.rgb*=1.+freq*(.059*warp+.043*rib);
          float hem=1.-smoothstep(887.,915.,h);
          float collar=smoothstep(1316.,1360.,h)*(1.-smoothstep(.079,.136,abs(p.x)));
          float stripe=smoothstep(891.,896.,h)*(1.-smoothstep(923.,928.,h));
          diffuseColor.rgb*=1.-.21*(collar+hem);
          diffuseColor.rgb*=1.-stripe*(.12+.055*sin(191.*phi));
          diffuseColor.rgb*=1.-.16*collar*rib;
        `
            : ''
        }
        ${
          tee
            ? `
          float chest=abs(clothPoint.x);
          float belt=1.-smoothstep(1.027,1.029,clothPoint.y);
          float strap=(1.-smoothstep(.014,.016,abs(chest-.072)))*smoothstep(1.196,1.217,clothPoint.y);
          if(clothPoint.z<.015)strap=(1.-smoothstep(.014,.016,abs(chest-.072)))*smoothstep(.995,1.015,clothPoint.y);
          vec3 cotton=vec3(.90,.798,.644)*(.55+.62*sqrt(l));
          diffuseColor.rgb=mix(cotton,dye*.92,max(strap,belt));
        `
            : ''
        }
        ${
          apron
            ? `
          float h=clothPoint.y;
          float x=abs(clothPoint.x);
          float rivet=1.-smoothstep(.005,.006,length(vec2(x-.072,h-1.219)));
          diffuseColor.rgb=dye*(.91+.05*sin(h*1650.)*sin(x*1711.));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.58,.21),rivet);
          float pocket=1.-smoothstep(.085,.087,abs(clothPoint.x));
          float seam=1.-smoothstep(.001,.002,abs(h-.981));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.57,.27),pocket*seam);
          diffuseColor.rgb*=1.+.18*pocket*smoothstep(.851,.86,h)*(1.-smoothstep(.979,.985,h));
        `
            : ''
        }
        ${suit ? `diffuseColor.rgb=mix(diffuseColor.rgb,base,smoothstep(.16,.52,l));` : ''}`
        );
    };
    m.customProgramCacheKey = () => 'cs-cloth-' + mesh.name;
  });
  return ({ values: v, dyes: d, items }) => {
    u.fringe.value = male ? 0 : ['silk-up', 'low-pony'].includes(items.hair) ? 0.23 : 1;
    u.eyes.value.set(v.browHeight, v.browCurve, v.browWeight, v.liner);
    u.complexion.value.set(v.skinTone, v.warmth, v.ageDetail, v.blush);
    u.cosmetics.value.set(v.freckles, v.facialHairOrMakeup, v.irisSize, v.gloss);
    for (const k of ['iris', 'hair', 'lip']) u[k + 'Tint'].value.set(d[k]);
    u.sportTop.value.set(d.top);
    u.sportBottom.value.set(d.bottom);
    body.normalScale.setScalar(0.11 + 0.11 * v.ageDetail);
    for (const [slot, tint] of dyes) tint.value.set(d[slot]);
  };
}
