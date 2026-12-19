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
 uniform vec2 pixel;
 varying vec3 surface;
 varying float depth;
 void main(){
   if(pixel.x>0.){
     gl_Position=camera*vec4(cup,1.);
     gl_Position.xy+=position.xy*pixel*gl_Position.w;
     depth=0.;
   }else{
     gl_Position=camera*vec4(position,1.);
     depth=gl_Position.w;
   }
   surface=textureLight;
 }
`;
const fragment = `
 precision highp float;
 uniform sampler2D aerial;
 varying vec3 surface;
 varying float depth;
 void main(){
   vec3 rgb=texture2D(aerial,surface.xy).rgb;
   // The September aerial has a warm haze. Restore contrast and cool the shadows.
   rgb=clamp((rgb-0.44)*1.36+0.37,0.,1.);
   float luma=dot(rgb,vec3(0.25,0.62,0.13));
   rgb=mix(vec3(luma),rgb,1.32)*vec3(0.94,1.06,0.98);
   rgb=min(vec3(0.94),rgb+vec3(0.008,0.022,0.035))*surface.z;
   bool solid=surface.x<0.;
   if(solid)rgb=vec3(-surface.x,surface.yz);
   vec2 edges=solid?vec2(1.):min(surface.xy,1.-surface.xy);
   float fade=1.-smoothstep(0.,0.068,min(edges.x,edges.y));
   float haze=smoothstep(460.,1650.,depth);
   gl_FragColor=vec4(mix(rgb,vec3(.044,.103,.147),max(fade,haze)),1.);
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
  const { vertices, indices } = terrain(land);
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
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D);
  if (gl.getError() !== gl.NO_ERROR) throw new Error('Unable to load the course');
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0.044, 0.103, 0.147, 1);
  return {
    draw(frame: Frame, pin: Ground) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(matrix, false, frame.matrix as Float32Array);
      bind(position);
      gl.uniform2f(pixel, 0, 0);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
      // Keep the cup locked to the green during gestures, even if the native overlay is a frame behind.
      bind(flag);
      gl.uniform2f(pixel, 2 / frame.width, 2 / frame.height);
      gl.uniform3f(cup, pin.x, land.heightAt(pin), pin.z);
      gl.disable(gl.DEPTH_TEST);
      gl.drawArrays(gl.TRIANGLES, 0, offsets.length / 6);
      gl.enable(gl.DEPTH_TEST);
      gl.endFrameEXP();
    },
    dispose() {
      gl.deleteBuffer(flag);
      gl.deleteBuffer(position);
      gl.deleteBuffer(elements);
      gl.deleteTexture(texture);
      gl.deleteProgram(program);
    },
  };
}
export type Renderer = Awaited<ReturnType<typeof createRenderer>>;
