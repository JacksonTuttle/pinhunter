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
 uniform vec3 foreground;
 uniform vec2 pixel;
 varying vec3 surface;
 varying float depth;
 varying vec2 ground;
 varying float altitude;
 void main(){
   ground=position.xz;
   altitude=position.y;
   if(pixel.x>0.){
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
     if(distance(textureLight.yz,foreground.xy)<foreground.z) gl_Position=vec4(2.,2.,2.,1.);
     float g=-textureLight.x-5.;
     surface=g>.9?vec3(-.23,.19,.1):vec3(-1.48*g*g,g,.07+.23*g);
   }
 }
`;
const fragment = `
 precision highp float;
 uniform sampler2D aerial;
 uniform sampler2D cuts;
 uniform vec2 extent;
 uniform float hazeScale;
 varying vec3 surface;
 varying float depth;
 varying vec2 ground;
 varying float altitude;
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
   float stripe=sin(dot(ground,vec2(.38,.29))+.4*sin(ground.y*.04));
   float putting=smoothstep(.65,.95,mask.r);
   vec3 cut=mix(vec3(.29,.51,.24),vec3(.48,.65,.31),putting);
   cut*=sun*(.97+.08*field+.105*stripe*(1.-putting));
   vec3 rgb=mix(photo,cut,smoothstep(0.,.54,mask.r)*.60);
   float rough=mask.g*green;
   float tall=mask.b*green;
   if(rough+tall>.01 || sand>-1.5){
     float blades=noiseAt(ground*vec2(4.2,1.5)+field)*closeUp;
     float tuft=noiseAt(ground*.85);
     float variation=.77+.33*field+.18*tuft+(blades-.5*closeUp)*.42;
     vec3 grass=vec3(.155,.355,.16)*sun*variation;
     rgb=mix(rgb,grass,rough*.56);
     vec3 stems=mix(vec3(.215,.315,.12),vec3(.68,.59,.27),field*.65+tuft*.35);
     rgb=mix(rgb,stems*variation*sun,tall*.82);
     if(sand>-1.5){
       // Dark grass at the lip, exposed earth on the cut face and lighter
       // raked sand at the bottom. Edge distance is in local metres.
       float d=sand+(tuft-.5)*.22;
       rgb=mix(rgb,grass,smoothstep(-1.5,-.22,d)*.84);
       rgb=mix(rgb,vec3(.38,.295,.17),smoothstep(-.26,.04,d));
       float rake=sin(dot(ground,vec2(16.,6.))+field*12.);
       vec3 grains=vec3(.88,.79,.61)*(.92+.12*field+.022*rake*closeUp);
       grains*=.65+.35*smoothstep(.0,2.8,d);
       rgb=mix(rgb,grains,smoothstep(.01,.41,d));
     }
   }
   return rgb;
 }
 void main(){
   bool stems=surface.x < -7.5;
   bool bunker=surface.x < -6.5 && !stems;
   vec2 uv=bunker||stems?ground/extent:surface.xy;
   vec3 rgb=texture2D(aerial,uv).rgb;
   vec2 texel=.47/extent;
   vec3 mask=.25*(texture2D(cuts,uv+texel).rgb+texture2D(cuts,uv-texel).rgb+
      texture2D(cuts,uv+vec2(texel.x,-texel.y)).rgb+texture2D(cuts,uv+vec2(-texel.x,texel.y)).rgb);
   // The September aerial has a warm haze. Restore contrast and cool the shadows.
   rgb=clamp((rgb-0.44)*1.36+0.37,0.,1.);
   float luma=dot(rgb,vec3(0.25,0.62,0.13));
   rgb=mix(vec3(luma),rgb,1.32)*vec3(0.94,1.06,0.98);
   rgb=min(vec3(0.94),rgb+vec3(0.008,0.022,0.035));
   bool solid=surface.x<0. && !bunker;
   if(solid && !stems)rgb=vec3(-surface.x,surface.yz);
   // Shore distance and fine, static highlights distinguish water from turf.
   if(stems){
     float t=surface.z;
     float blade=grain(floor(ground*19.+vec2(-2.28,1.52)*t));
     float height=(.26+.74*blade)*(1.-abs(surface.y*surface.y*surface.y));
     if(t>height || mask.b<.45 || depth>175.) discard;
     float seed=noiseAt(ground*.66);
     vec3 tips=mix(vec3(.49,.53,.23),vec3(.87,.79,.46),seed);
     vec3 stalk=mix(vec3(.27,.31,.12),tips,min(1.,t+.28*blade));
     rgb=mix(stalk,turfColor(rgb,mask,-2.),smoothstep(45.,160.,depth));
   }else if(!solid){
     if(bunker || dot(mask,vec3(1.))>.01)
       rgb=turfColor(rgb,mask,bunker?surface.y:-2.);
     rgb*=surface.z*(1.+(grain(floor(ground*10.))-.5)*.09*(1.-smoothstep(50.,190.,depth)));
   }else if(surface.x < -3.){
     float light=-surface.x-3.;
     vec2 section=abs(fract(surface.yz/vec2(3.7,3.15))-.5);
     float glass=(1.-smoothstep(.12,.21,section.x))*(1.-smoothstep(.13,.24,section.y));
     rgb=mix(vec3(.94,.9,.81)*light,vec3(.18,.26,.3),glass*.75);
     rgb*=mix(.62,1.,smoothstep(.0,.46,surface.z));
   }else if(surface.x < -1.5){
     float ripple=noiseAt(ground*vec2(.52,2.3))*.7+noiseAt(ground*vec2(.18,1.6))*.3;
     float shore=smoothstep(0.,2.6,surface.y);
     vec3 water=mix(vec3(.19,.35,.32),vec3(.055,.235,.29),shore);
     rgb=water+(.040+.06*ripple)*smoothstep(45.,290.,depth)
       +vec3(.15,.19,.2)*smoothstep(.62,.93,ripple)*(1.-smoothstep(70.,330.,depth));
   }else if(depth>0.){
     vec2 p=ground+altitude*vec2(.6,-.85);
     float leaves=noiseAt(p*1.28)*.48+noiseAt((ground-altitude*.71)*2.4)*.52;
     rgb*=.60+.82*leaves;
     rgb+=vec3(.06,.09,.026)*smoothstep(.62,.87,leaves);
   }
   vec2 edges=solid?vec2(1.):min(uv,1.-uv);
   float fade=1.-smoothstep(0.,0.068,min(edges.x,edges.y));
   float haze=smoothstep(230.,1450.,depth*hazeScale);
   gl_FragColor=vec4(mix(rgb,vec3(.58,.72,.77),max(fade,haze)),1.);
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
  gl.clearColor(0.58, 0.72, 0.77, 1);
  return {
    draw(frame: Frame, pin?: Ground) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(matrix, false, frame.matrix as Float32Array);
      gl.uniform3f(foreground, frame.eye[0], frame.eye[2], frame.foreground);
      // Keep the ground visible at whole-course zoom, including playable maps.
      gl.uniform1f(hazeScale, 460 / Math.max(460, frame.eye[1]));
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
