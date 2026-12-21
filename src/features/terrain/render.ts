import { flagVertices } from './flag';
import type { Ground, Land } from './land';
import { aerial } from './aerial';
import { Asset } from 'expo-asset';
import { Platform } from 'react-native';
import type { ExpoWebGLRenderingContext as GL } from 'expo-gl';
import { terrain } from './mesh';
import type { Frame } from './camera';

const vertex = `
 attribute vec3 position;
 attribute vec3 textureLight;
 uniform mat4 camera;
 uniform vec3 cup;
 uniform vec3 eye;
 uniform float foreground;
 uniform vec2 pixel;
 varying vec3 surface;
 varying float depth;
 varying vec2 ground;
 varying float altitude;
 void main(){
   ground=position.xz;
   altitude=position.y;
   if(textureLight.x < -8.5){
     gl_Position=camera*vec4(eye+position*100.,1.);
     gl_Position.z=gl_Position.w*.99997;
     depth=gl_Position.w;
   }else if(pixel.x>0.){
     gl_Position=camera*vec4(cup,1.);
     gl_Position.xy+=position.xy*pixel*gl_Position.w;
     depth=0.;
   }else{
     gl_Position=camera*vec4(position,1.);
     depth=gl_Position.w;
   }
   surface=textureLight;
   if(textureLight.x < -5. && textureLight.x > -6.5){
     // All vertices of a tree carry its root. Clear whole crowns between
     // the camera and player at low angles, never slice through the branches.
     vec2 branch=ground-textureLight.yz;
     if(distance(textureLight.yz,eye.xz)<foreground) gl_Position=vec4(2.,2.,2.,1.);
     if(textureLight.x > -6.){
       float rise=-textureLight.x-5.;
       float up=clamp(2.25*rise-1.06,-1.,1.);
       vec2 side=branch*inversesqrt(max(dot(branch,branch),.001))*sqrt(1.-up*up);
       vec3 normal=vec3(side.x,up,side.y);
       float light=dot(normal,vec3(-.52,.78,-.34));
       float tint=fract(dot(textureLight.yz,vec2(.213,.307)));
       surface.y=.30+.20*rise+.43*light+.15*(tint-.5);
       surface.z=dot(normal,normalize(eye-position));
     }
   }
 }
`;
const fragment = `
 precision highp float;
 uniform sampler2D aerial;
 uniform sampler2D cuts;
 uniform vec2 extent;
 uniform float hazeScale;
 uniform vec3 eye;
 varying vec3 surface;
 varying float depth;
 varying vec2 ground;
 varying float altitude;
 const vec3 horizon=vec3(.745,.853,.889);
 float grain(vec2 p) {
   vec3 v=fract(vec3(p.xyx)*vec3(.1271,.1137,.1099));
   v+=dot(v,v.yzx+19.19);
   return fract((v.x+v.y)*v.z);
 }
 float noiseAt(vec2 p) {
   vec2 a=floor(p), t=fract(p);
   t=t*t*(3.-2.*t);
   return mix(mix(grain(a),grain(a+vec2(1.,0.)),t.x),
     mix(grain(a+vec2(0.,1.)),grain(a+vec2(1.,1.)),t.x),t.y);
 }
 // Anchor the grain to the terrain so turning the camera never moves the cut.
 vec3 turfColor(vec3 photo,vec3 mask,float sand){
   float field=noiseAt(ground*.13);
   float sun=clamp(dot(photo,vec3(.26,.63,.11))*1.14+.42,.45,1.22);
   float green=smoothstep(.015,.13,photo.g-min(photo.r,photo.b));
   float closeUp=1.-smoothstep(70.,280.,depth);
   // Mown lanes on fairways, a finer crosscut and darker collar on short turf.
   float lane=dot(ground,vec2(.38,.29))+.4*sin(ground.y*.04);
   float stripe=smoothstep(-.34,.34,sin(lane))-.5;
   float putting=smoothstep(.63,.94,mask.r);
   float collar=smoothstep(.56,.73,mask.r)*(1.-smoothstep(.75,.95,mask.r));
   float crosscut=sin(dot(ground,vec2(1.44,-.94)))+.52*sin(lane*3.8);
   vec3 fairway=vec3(.305,.52,.225)*(.98+.075*field+.175*stripe);
   vec3 shortTurf=vec3(.449,.641,.336)*(.96+.072*field+.035*crosscut*closeUp);
   vec3 cut=mix(fairway,shortTurf,putting);
   cut*=mix(1.,sun,.69-.44*putting)*(1.-.14*collar);
   vec3 rgb=mix(photo,cut,smoothstep(.0,.51,mask.r)*(.72+.17*putting));
   float rough=mask.g*green;
   float tall=mask.b*green;
   if(rough+tall>.01 || sand>-1.5){
     float blades=noiseAt(ground*vec2(4.2,1.5)+field)*closeUp;
     float tuft=noiseAt(ground*.85);
     float variation=.78+.26*field+.16*tuft+(blades-.5*closeUp)*.37;
     vec3 grass=vec3(.175,.361,.172)*sun*variation;
     rgb=mix(rgb,grass,rough*.62);
     vec3 stems=mix(vec3(.24,.34,.145),vec3(.665,.569,.296),field*.55+tuft*.45);
     rgb=mix(rgb,stems*variation*sun,tall*.77);
     if(sand>-1.5){
       // Vary the cut edge, darken the inside wall and let the rake marks
       // disappear at distance. All three use the same mapped sand outline.
       float d=sand+(tuft-.5)*.24+(blades-.5*closeUp)*.19;
       rgb=mix(rgb,grass,smoothstep(-1.5,-.22,d)*.84);
       rgb=mix(rgb,vec3(.29,.26,.13),smoothstep(-.23,.04,d));
       float rake=sin(dot(ground,vec2(17.,6.))+field*9.);
       vec3 grains=vec3(.91,.816,.637)*(.945+.12*field+.019*rake*closeUp);
       float wall=smoothstep(.10,2.25,d);
       grains*=mix(vec3(.58,.535,.49),vec3(1.),wall);
       rgb=mix(rgb,grains,smoothstep(.0,.29,d));
     }
   }
   return rgb;
 }
 // Course-local metre coordinates keep the close-up grain fixed during a
 // pan. Fade finer frequencies first to avoid sparkling in the distance.
 vec3 surfaceDetail(vec3 base,vec3 mask,float sand){
   if(depth>130.) return base;
   float grass=smoothstep(.08,.8,dot(mask,vec3(1.)))*(1.-smoothstep(-.15,.2,sand));
   float proximity=1.-smoothstep(10.,95.,depth);
   vec2 q=mat2(.8,.6,-.6,.8)*ground;
   float clump=noiseAt(q*2.6)-.5;
   float grainLight=(noiseAt(q*8.2)-.5)*.15+clump*.10;
   if(depth<38.){
     float fine=1.-smoothstep(7.,38.,depth);
     float cut=smoothstep(.42,.96,mask.r);
     vec2 stem=q+clump*vec2(.08,.02);
     float blade=noiseAt(stem*vec2(47.,13.+17.*cut))-.5;
     float thatch=noiseAt((q.yx+clump*.05)*vec2(27.,15.))-.5;
     grainLight+=fine*(.33*blade+.21*thatch);
     if(depth<12.){
       float tips=noiseAt(stem*vec2(121.,49.))-.5;
       grainLight+=tips*.24*(1.-smoothstep(4.,12.,depth));
     }
   }
   float shortTurf=smoothstep(.6,.96,mask.r);
   float variation=mix(.4,1.-.36*shortTurf,grass)*grainLight;
   if(sand>.0) variation+=.13*(noiseAt(ground*27.)-.5);
   base*=1.+variation*(.31+.69*proximity)*(1.-smoothstep(70.,130.,depth));
   return base;
 }
 // Interpolate between slices instead of projecting a flat pattern through
 // the crown. This avoids long streaks when looking along a branch.
 float leafNoise(vec3 p){
   vec2 offset=vec2(19.7,33.1);
   float layer=floor(p.y);
   vec2 q=p.xz+mod(layer,128.)*offset;
   vec2 next=p.xz+mod(layer+1.,128.)*offset;
   float t=fract(p.y);
   return mix(noiseAt(q),noiseAt(next),t*t*(3.-2.*t));
 }
 // Three scales of world-space detail break up the silhouette, the clumps
 // inside it and the individual sunlit tips. Let distant foliage merge.
 vec3 foliage(){
   vec3 p=vec3(ground.x,altitude,ground.y);
   float nearDetail=1.-smoothstep(85.,285.,depth);
   float clump=leafNoise(p*.87);
   float leaves=leafNoise(p*2.55);
   float tips=nearDetail>.0?leafNoise(p*7.35):.5;
   float coverage=.48*clump+.32*leaves+.20*mix(.5,tips,nearDetail);
   float rim=abs(surface.z);
   if(coverage+.52*rim < .565) discard;
   float light=surface.y+.75*(clump-.5)+.66*(leaves-.5)+nearDetail*.48*(tips-.5);
   vec3 shade=vec3(.045,.151,.109);
   vec3 mid=vec3(.225,.388,.158);
   vec3 lit=vec3(.56,.67,.285);
   vec3 rgb=mix(shade,mid,smoothstep(-.1,.61,light));
   rgb=mix(rgb,lit,smoothstep(.52,1.29,light));
   return rgb+vec3(.11,.12,.041)*smoothstep(.68,.91,tips)*nearDetail;
 }
 // The sky moves with the compass bearing, independent of the golfer's
 // location. This is fixed illustrative lighting, with no weather input.
 vec3 skyColor(vec3 direction){
   float rise=max(0.,direction.y);
   vec2 p=direction.xz/(.11+rise);
   float wisps=.54*noiseAt(p*1.8)+.24*noiseAt(p*4.3)+.14*noiseAt(p*10.3)
     +.06*noiseAt(p*21.)+.02*noiseAt(p*48.);
   vec3 blue=mix(horizon,vec3(.225,.545,.818),smoothstep(0.,.36,rise));
   float scatter=smoothstep(.46,.74,wisps)*smoothstep(.0,.075,rise);
   return mix(blue,vec3(1.,.982,.935),scatter*.86);
 }
 void main(){
   if(surface.x < -8.5){
     gl_FragColor=vec4(skyColor(normalize(vec3(ground.x,altitude,ground.y))),1.);
     return;
   }
   if(depth==0.){
     gl_FragColor=vec4(-surface.x,surface.yz,1.);
     return;
   }
   bool stems=surface.x < -7.5;
   bool bunker=surface.x < -6.5 && !stems;
   bool groundLayer=surface.x>=0. || bunker;
   vec2 uv=surface.x>=0.?surface.xy:ground/extent;
   vec3 rgb;
   if(groundLayer || stems){
     vec2 texel=.47/extent;
     vec4 layers=.25*(texture2D(cuts,uv+texel)+texture2D(cuts,uv-texel)+
        texture2D(cuts,uv+vec2(texel.x,-texel.y))+texture2D(cuts,uv+vec2(-texel.x,texel.y)));
     vec3 mask=layers.rgb;
     rgb=texture2D(aerial,uv).rgb;
     // Restore contrast on the September aerial and cool the shadows.
     rgb=clamp((rgb-0.44)*1.36+0.37,0.,1.);
     float luma=dot(rgb,vec3(0.25,0.62,0.13));
     rgb=mix(vec3(luma),rgb,1.32)*vec3(0.94,1.06,0.98);
     rgb=min(vec3(0.94),rgb+vec3(0.008,0.022,0.035));
     if(stems){
       float t=surface.z;
       float blade=grain(floor(ground*19.+vec2(-2.28,1.52)*t));
       float height=(.26+.74*blade)*(1.-abs(surface.y*surface.y*surface.y));
       if(t>height || mask.b<.45 || depth>175.) discard;
       float seed=noiseAt(ground*.66);
       vec3 tips=mix(vec3(.42,.474,.213),vec3(.82,.737,.45),seed);
       vec3 stalk=mix(vec3(.27,.31,.12),tips,min(1.,t+.28*blade));
       rgb=mix(stalk,turfColor(rgb,mask,-2.),smoothstep(45.,160.,depth));
     }else{
       if(bunker || dot(mask,vec3(1.))>.01)
         rgb=turfColor(rgb,mask,bunker?surface.y:-2.);
       rgb=surfaceDetail(rgb,mask,bunker?surface.y:-2.)*surface.z;
     }
     if(layers.a>.001){
       float shade=layers.a*(.88+.22*noiseAt(ground*1.4));
       rgb*=1.-shade*vec3(.49,.41,.28);
     }
   }else if(surface.x <= -6.){
     rgb=vec3(.195,.145,.094)*(.76+.42*noiseAt(ground*3.+altitude*.24));
   }else if(surface.x < -5.){
     rgb=foliage();
   }else if(surface.x < -3.9){
     vec3 roof=mix(vec3(.245,.284,.313),vec3(.498,.421,.341),surface.y);
     rgb=mix(roof,texture2D(aerial,uv).rgb,.34)*surface.z;
   }else if(surface.x < -3.){
     float light=-surface.x-3.;
     vec2 section=abs(fract(surface.yz/vec2(3.7,3.15))-.5);
     float glass=(1.-smoothstep(.12,.21,section.x))*(1.-smoothstep(.13,.24,section.y));
     float siding=.97+.03*sin(surface.z*19.)*(1.-smoothstep(80.,200.,depth));
     vec3 window=mix(vec3(.095,.16,.2),vec3(.32,.44,.49),section.y*4.);
     rgb=mix(vec3(.95,.91,.84)*light*siding,window,glass*.88);
     rgb*=mix(.50,1.,smoothstep(.0,.65,surface.z));
   }else{
     // At shallow viewing angles water reflects more sky. Estimate reflected
     // banks from the same tree mask along the view direction across the pond.
     vec3 ray=normalize(vec3(ground.x,altitude,ground.y)-eye);
     float grazing=1.-clamp(-ray.y,0.,1.);
     float ripple=noiseAt(ground*vec2(.7,2.8))-.5;
     float wave=noiseAt(ground*vec2(.14,.68)+ripple*.18)-.5;
     float shore=smoothstep(.0,3.4,surface.y+wave*.76);
     vec2 across=ray.xz*min(38.,8./max(.1,-ray.y));
     vec2 reflection=ground+across*(.9+.26*wave+.12*ripple)+vec2(4.,2.6);
     float trees=texture2D(cuts,reflection/extent).a;
     vec3 sky=mix(vec3(.59,.76,.84),vec3(.091,.237,.168),trees);
     vec3 deep=mix(vec3(.164,.318,.261),vec3(.036,.223,.274),shore);
     float reflectance=.105+grazing*grazing*.67;
     rgb=mix(deep,sky,reflectance*(.94+.12*wave+.14*ripple));
     rgb+=vec3(.15,.18,.185)*smoothstep(.27,.53,ripple+wave*.45)*(1.-smoothstep(80.,280.,depth));
   }
   vec2 edges=groundLayer?min(uv,1.-uv):vec2(1.);
   float fade=1.-smoothstep(0.,0.068,min(edges.x,edges.y));
   float haze=smoothstep(175.,1250.,depth*hazeScale);
   gl_FragColor=vec4(mix(rgb,horizon,max(fade,haze)),1.);
 }
`;

async function textureSource(land: Land): Promise<TexImageSource> {
  const asset = Asset.fromModule(aerial(land));
  if (Platform.OS === 'web') {
    const photo = new Image();
    photo.src = asset.uri;
    await photo.decode();
    return photo;
  }
  await asset.downloadAsync();
  if (!asset.localUri) throw new Error('Aerial unavailable');
  // Expo GL accepts file-backed assets in the native texImage2D overload.
  return asset as unknown as TexImageSource;
}

export async function createRenderer(gl: GL, cancelled: () => boolean, land: Land) {
  const photo = await textureSource(land);
  if (cancelled()) return null;
  const program = gl.createProgram()!;
  function attach(kind: number, src: string) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error('Terrain shader unavailable');
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, vertex);
  attach(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error('Terrain program unavailable');
  gl.useProgram(program);
  if (
    Platform.OS === 'web' &&
    !gl.getParameter(gl.VERSION).includes('WebGL 2') &&
    !gl.getExtension('OES_element_index_uint')
  )
    throw new Error('32-bit indices unavailable');
  const { vertices, indices, mask, size } = terrain(land);
  const count = indices.length;
  const flag = gl.createBuffer(),
    offsets = flagVertices();
  gl.bindBuffer(gl.ARRAY_BUFFER, flag);
  gl.bufferData(gl.ARRAY_BUFFER, offsets, gl.STATIC_DRAW);
  const position = gl.createBuffer(),
    elements = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, position);
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elements);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(program, 'position');
  const color = gl.getAttribLocation(program, 'textureLight');
  gl.enableVertexAttribArray(pos);
  gl.enableVertexAttribArray(color);
  function bind(buffer: WebGLBuffer | null) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.vertexAttribPointer(pos, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(color, 3, gl.FLOAT, false, 24, 12);
  }
  const pixel = gl.getUniformLocation(program, 'pixel');
  const cup = gl.getUniformLocation(program, 'cup');
  const matrix = gl.getUniformLocation(program, 'camera');
  const foreground = gl.getUniformLocation(program, 'foreground');
  const eye = gl.getUniformLocation(program, 'eye');
  const hazeScale = gl.getUniformLocation(program, 'hazeScale');
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);
  const cuts = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, cuts);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, mask);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform1i(gl.getUniformLocation(program, 'cuts'), 1);
  gl.uniform2f(gl.getUniformLocation(program, 'extent'), land.area.width, land.area.depth);
  gl.activeTexture(gl.TEXTURE0);
  if (gl.getError() !== gl.NO_ERROR) throw new Error('Unable to load the course');
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0.745, 0.853, 0.889, 1);
  return {
    draw(frame: Frame, pin?: Ground) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(matrix, false, frame.matrix as Float32Array);
      gl.uniform3f(eye, frame.eye[0], frame.eye[1], frame.eye[2]);
      gl.uniform1f(foreground, frame.foreground);
      // At overview altitude reduce atmospheric wash across the entire map.
      gl.uniform1f(hazeScale, 270 / Math.max(270, frame.eye[1]));
      bind(position);
      gl.uniform2f(pixel, 0, 0);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
      // Keep the cup locked to the green during gestures, even if the native overlay is a frame behind.
      if (pin) {
        bind(flag);
        gl.uniform2f(pixel, 2 / frame.width, 2 / frame.height);
        gl.uniform3f(cup, pin.x, land.surfaceAt(pin), pin.z);
        gl.disable(gl.DEPTH_TEST);
        gl.drawArrays(gl.TRIANGLES, 0, offsets.length / 6);
        gl.enable(gl.DEPTH_TEST);
      }
      gl.endFrameEXP();
    },
    dispose() {
      gl.deleteBuffer(flag);
      gl.deleteBuffer(position);
      gl.deleteBuffer(elements);
      gl.deleteTexture(texture);
      gl.deleteTexture(cuts);
      gl.deleteProgram(program);
    },
  };
}
export type Renderer = Awaited<ReturnType<typeof createRenderer>>;
