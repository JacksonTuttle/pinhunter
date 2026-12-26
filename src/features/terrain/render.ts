import { flagVertices } from './flag';
import type { Land, MappedHole } from './land';
import { arrowSpacing, greenSpan, greenTexture } from './greenTexture';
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
 uniform vec3 foreground;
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
     vec2 root=textureLight.yz-eye.xz;
     float along=dot(root,foreground.xy);
     float crossTrack=dot(root,vec2(-foreground.y,foreground.x));
     float span=dot(foreground.xy,foreground.xy);
     bool inFront=along>0. && along<span && crossTrack*crossTrack<81.*span;
     if(inFront || dot(root,root)<foreground.z*foreground.z) gl_Position=vec4(2.,2.,2.,1.);
     if(textureLight.x > -6.){
       // Decode the three 5-bit normal components from trees.ts before
       // interpolation, so each branch is lit independently.
       float code=floor((-textureLight.x-5.)*32768.);
       vec3 digits=mod(floor(code/vec3(1024.,32.,1.)),32.);
       vec3 normal=normalize(digits-15.5);
       float light=dot(normal,vec3(-.52,.78,-.34));
       float tint=fract(dot(textureLight.yz,vec2(.213,.307)));
       surface.x=-5.2-.6*tint;
       surface.y=.41+.49*light+.14*(tint-.5);
       surface.z=dot(normal,normalize(eye-position));
     }
   }
 }
`;
const fragment = `
 precision highp float;
 uniform vec3 cup;
 uniform float contours;
 uniform vec2 greenCenter;
 uniform float pixelScale;
 uniform sampler2D levels;
 uniform sampler2D aerial;
 uniform sampler2D cuts;
 uniform sampler2D paths;
 uniform vec2 extent;
 uniform float hazeScale;
 uniform vec3 eye;
 varying vec3 surface;
 varying float depth;
 varying vec2 ground;
 varying float altitude;
 // Fixed studio lighting, independent of the time or the weather feed.
 const vec3 lightDir=vec3(-.737,.472,-.484);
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
       float edgeGrain=noiseAt(ground*12.)-.5;
       float d=sand+(tuft-.5)*.24+(blades-.5*closeUp)*.19+.14*edgeGrain*closeUp;
       float lip=smoothstep(-1.45,-.14,d);
       rgb=mix(rgb,grass*(1.-.21*lip+.28*edgeGrain*closeUp),lip*.89);
       vec3 earth=mix(vec3(.255,.208,.115),vec3(.476,.357,.197),tuft);
       rgb=mix(rgb,earth,smoothstep(-.105,.04,d));
       // The rake follows the curved rim, then makes longer passes across
       // the floor. Blend the two grains before the edge distance saturates.
       float wall=smoothstep(.09,1.74,d);
       float grooves=sin(dot(ground,vec2(8.,19.))+field*5.);
       float rake=mix(sin(sand*21.+tuft*.9),grooves,smoothstep(1.1,3.15,sand));
       float rakeLight=(.047*rake+.019*grooves)*(1.-smoothstep(17.,85.,depth));
       vec3 grains=vec3(.885,.803,.655)*(.934+.125*field+rakeLight+.055*edgeGrain*closeUp);
       grains*=mix(vec3(.48,.414,.351),vec3(1.),wall);
       rgb=mix(rgb,grains,smoothstep(.025,.24,d));
     }
   }
   return rgb;
 }
 // Align each arrow with a fixed sample on the turf. Use a light stroke
 // with a dark edge so both ends of the elevation scale stay readable.
 vec3 downhill(vec3 rgb, vec2 offset) {
   const float spacing=${arrowSpacing}.;
   vec2 cell=floor((offset-.5)/spacing+.5)*spacing+.5;
   vec2 delta=offset-cell;
   if(dot(delta,delta)>2.89) return rgb;
   vec2 sampleBA=texture2D(levels,.5+cell/${greenSpan}.).ba;
   if(sampleBA.y<.002) return rgb;
   float angle=(sampleBA.y*255.-128.)*(3.14159265/127.);
   vec2 forward=vec2(cos(angle),sin(angle));
   vec2 p=vec2(dot(delta,forward),abs(dot(delta,vec2(-forward.y,forward.x))));
   float reach=mix(.7,1.17,smoothstep(.016,.14,sampleBA.x));
   float shaft=length(p-vec2(clamp(p.x,-reach,reach),0.));
   vec2 head=vec2(reach-p.x,p.y);
   float wing=clamp((head.x+head.y)*.5,0.,.5);
   float stroke=min(shaft,length(head-wing));
   float footprint=clamp(depth*pixelScale,.045,.21);
   float aa=footprint*.72;
   float ink=max(.095,footprint*.84);
   float edge=ink+max(.092,footprint*.7);
   // Leave room for the fixed-size flag on short viewports.
   float clearFlag=smoothstep(23.,28.,length(cell+greenCenter-cup.xz)/footprint);
   rgb=mix(rgb,vec3(.025,.10,.12),clearFlag*.9*(1.-smoothstep(edge-aa,edge+aa,stroke)));
   return mix(rgb,vec3(.985,.975,.885),clearFlag*(1.-smoothstep(ink-aa,ink+aa,stroke)));
 }
 // Keep the contour datum and arrow grid fixed when the golfer moves the flag.
 vec3 greenColor(vec3 rgb, float cut) {
   vec2 offset=ground-greenCenter;
   float cover=contours*smoothstep(.65,.94,cut)*(1.-smoothstep(625.,729.,dot(offset,offset)));
   vec3 field=texture2D(levels,.5+offset/${greenSpan}.).rgb;
   float feet=dot(field.rg,vec2(256.,1.))*(255./1024.)-32.;
   vec3 low=vec3(.035,.31,.30);
   vec3 mid=vec3(.415,.668,.322);
   vec3 high=vec3(.965,.865,.442);
   vec3 tone=mix(low,mid,smoothstep(-1.,.10,feet));
   tone=mix(tone,high,smoothstep(-.1,1.,feet));
   float width=clamp(field.b*depth*.0019,.002,.11);
   float line=1.-smoothstep(.26,1.24,abs(fract(feet+.5)-.5)/width);
   line*=smoothstep(.005,.025,field.b);
   vec3 shaded=mix(rgb,tone,.89);
   shaded=mix(shaded,vec3(.995,.986,.797),line*.76);
   return mix(rgb,downhill(shaded,offset),cover);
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
 // Let the local aerial tone show through the aggregate. Keep a worn, darker
 // shoulder up close and a continuous line on the long approach.
 vec3 cartPath(vec3 groundColor,float cover,float luma){
   float nearEdge=1.-smoothstep(45.,220.,depth);
   float weather=noiseAt(ground*.77)-.5;
   float chips=(noiseAt(ground*19.)-.5)*nearEdge;
   float edge=cover+.085*chips;
   float light=.82+.25*luma+.088*weather+.1*chips;
   if(depth<12.) light+=.12*(noiseAt(ground*72.)-.5)*(1.-smoothstep(4.,12.,depth));
   vec3 stone=vec3(.726,.706,.654)*light;
   vec3 shoulder=mix(groundColor,vec3(.29,.237,.161),.74);
   vec3 path=mix(shoulder,stone,mix(1.,smoothstep(.31,.58,edge),nearEdge));
   float opacity=mix(cover,smoothstep(.14,.46,edge),nearEdge);
   return mix(groundColor,path,opacity*.96);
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
   float clump=leafNoise(p*1.04);
   float leaves=leafNoise(p*2.55);
   float tips=nearDetail>.0?leafNoise(p*8.8):.5;
   if(depth<32.) tips=mix(tips,leafNoise(p*21.),.48*(1.-smoothstep(8.,32.,depth)));
   float coverage=.48*clump+.32*leaves+.20*mix(.5,tips,nearDetail);
   float rim=abs(surface.z);
   float closeUp=1.-smoothstep(10.,52.,depth);
   if(coverage+(.48-.065*closeUp)*rim < .598+.063*closeUp) discard;
   float light=surface.y+.75*(clump-.5)+.66*(leaves-.5)+nearDetail*.48*(tips-.5);
   float variety=clamp((-surface.x-5.2)/.6,0.,1.);
   vec3 shade=mix(vec3(.032,.125,.103),vec3(.087,.157,.068),variety);
   vec3 mid=mix(vec3(.119,.309,.192),vec3(.31,.415,.123),variety);
   vec3 lit=mix(vec3(.395,.614,.283),vec3(.64,.674,.25),variety);
   vec3 rgb=mix(shade,mid,smoothstep(-.1,.61,light));
   rgb=mix(rgb,lit,smoothstep(.52,1.29,light));
   float backLight=max(0.,dot(normalize(p-eye),lightDir));
   float edge=(1.-smoothstep(.18,.49,coverage))*smoothstep(.25,.82,rim);
   rgb+=vec3(.31,.238,.074)*edge*backLight*backLight*nearDetail;
   return rgb+vec3(.11,.12,.041)*smoothstep(.68,.91,tips)*nearDetail;
 }
 // Curve and taper a band of stalks on each of the two intersecting
 // planes. Their edges thin out first, so individual clumps blend together.
 vec3 seedGrass(vec3 photo,vec3 mask){
   if(mask.b<.48 || depth>168.) discard;
   float t=surface.z;
   float side=surface.y;
   float tuft=noiseAt(ground*.52);
   float edge=1.-smoothstep(.52,1.,abs(side));
   float bend=(4.7-9.8*side+8.*(tuft-.5))*t*t;
   float across=side*89.+bend+tuft*9.;
   float seed=grain(vec2(floor(across),12.3));
   float h=(.18+.82*seed)*(.29+.71*edge)*(.78+.22*tuft);
   h*=smoothstep(.42,.92,mask.b);
   float level=t/max(.001,h);
   float width=.54-.45*level*level;
   if(level>1. || abs(fract(across)-.5)>width) discard;
   float straw=clamp(.55*tuft+.33*seed+.22*t,0.,1.);
   vec3 tips=mix(vec3(.35,.446,.172),vec3(.789,.687,.391),straw);
   vec3 blade=mix(vec3(.205,.25,.09),tips,smoothstep(.04,1.,t+.22*seed));
   blade*=.76+.29*seed;
   float blend=(.24+.76*smoothstep(.04,.31,t))*(1.-smoothstep(32.,155.,depth));
   return mix(turfColor(photo,mask,-2.),blade,blend);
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
   float facing=max(.0,dot(direction,lightDir));
   vec3 clouds=mix(blue,vec3(1.,.982,.935),scatter*.86);
   return mix(clouds,vec3(1.,.88,.656),.26*pow(facing,9.)+.56*pow(facing,175.));
 }
 // Sample the projected canopy along the reflected ray, at several heights.
 // The waves are fixed in metres. The reflection moves only with the view.
 vec3 waterColor(float bank){
   vec3 view=normalize(vec3(ground.x,altitude,ground.y)-eye);
   float small=1.-smoothstep(35.,190.,depth);
   float swell=noiseAt(ground*vec2(.21,.8))-.5;
   float ripple=noiseAt(ground*vec2(1.06,3.1)+swell*.34)-.5;
   float glint=(noiseAt(ground*vec2(2.8,11.2)+ripple*.54)-.5)*small;
   float wave=.24*swell+.6*ripple+.36*glint;
   // Bound the reach at grazing angles. Distorting the slope with each
   // ripple would send neighbouring pixels to different texture levels.
   float slope=max(.064,-view.y);
   vec2 stepUV=view.xz/(extent*slope);
   vec2 start=(ground+wave*vec2(.82,.47))/extent;
   vec2 shadow=vec2(.38,.25)/extent;
   float lower=texture2D(cuts,start+3.5*(stepUV+shadow)).a;
   float middle=texture2D(cuts,start+6.5*(stepUV+shadow)).a;
   float upper=texture2D(cuts,start+10.*(stepUV+shadow)).a;
   float trees=max(lower*.87,max(middle,upper*.65))*(.92+.16*wave);
   float shore=smoothstep(.05,2.9,bank+wave*.53);
   vec3 shallows=mix(vec3(.19,.26,.148),vec3(.178,.338,.289),smoothstep(0.,.87,bank));
   vec3 deep=mix(shallows,vec3(.042,.222,.271),shore);
   float grazing=clamp(1.+view.y-.16*wave,0.,1.);
   vec3 sky=mix(vec3(.37,.607,.763),horizon,grazing*grazing);
   vec3 reflection=mix(sky,vec3(.075,.209,.148)+swell*.046,trees);
   float strength=(.092+.535*grazing*grazing)*(.52+.48*shore);
   vec3 water=mix(deep,reflection,strength);
   // Warm glints line up with the sky, fixed to the existing ripple field.
   float shine=max(.0,dot(reflect(view,vec3(0.,1.,0.)),lightDir));
   water+=vec3(.61,.493,.298)*pow(shine,48.)*smoothstep(.17,.47,wave)*shore*(1.-trees);
   water+=vec3(.12,.15,.16)*wave;
   water+=vec3(.139,.166,.176)*smoothstep(.25,.53,wave)*(.3+.7*small);
   return water*(.7+.3*smoothstep(.0,.54,bank));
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
     float path=texture2D(paths,uv,-.55).r;
     rgb=texture2D(aerial,uv).rgb;
     // Restore contrast on the September aerial and cool the shadows.
     rgb=clamp((rgb-0.44)*1.36+0.37,0.,1.);
     float luma=dot(rgb,vec3(0.25,0.62,0.13));
     rgb=mix(vec3(luma),rgb,1.32)*vec3(0.94,1.06,0.98);
     rgb=min(vec3(0.94),rgb+vec3(0.008,0.022,0.035));
     if(stems){
       if(path>.21) discard;
       rgb=seedGrass(rgb,mask);
     }else{
       if(bunker || dot(mask,vec3(1.))>.01)
         rgb=turfColor(rgb,mask,bunker?surface.y:-2.);
       if(contours>0. && mask.r>.65 && (!bunker || surface.y < -1.5))
         rgb=greenColor(rgb,mask.r);
       rgb=surfaceDetail(rgb,mask,bunker?surface.y:-2.);
       if(path>.01 && (!bunker || surface.y < -.25)) rgb=cartPath(rgb,path,luma);
       rgb*=surface.z;
     }
     if(layers.a>.001){
       float shade=layers.a*(.88+.22*noiseAt(ground*1.4));
       rgb*=1.-shade*vec3(.49,.41,.28);
     }
   }else if(surface.x <= -6.){
     vec2 bark=ground*vec2(22.,26.)+altitude*vec2(.38,-.6);
     float ridge=noiseAt(bark);
     rgb=mix(vec3(.145,.111,.085),vec3(.324,.269,.194),ridge);
     rgb*=.47+2.1*(-surface.x-6.);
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
     rgb=waterColor(surface.y);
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
  const { vertices, indices, mask, paths, size } = terrain(land);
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
  const greenCenter = gl.getUniformLocation(program, 'greenCenter');
  const pixelScale = gl.getUniformLocation(program, 'pixelScale');
  const contourStrength = gl.getUniformLocation(program, 'contours');
  const matrix = gl.getUniformLocation(program, 'camera');
  const foreground = gl.getUniformLocation(program, 'foreground');
  const eye = gl.getUniformLocation(program, 'eye');
  const hazeScale = gl.getUniformLocation(program, 'hazeScale');
  function filterTexture() {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.generateMipmap(gl.TEXTURE_2D);
  }
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo);
  filterTexture();
  const cuts = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, cuts);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, mask);
  filterTexture();
  gl.uniform1i(gl.getUniformLocation(program, 'cuts'), 1);
  const pavement = gl.createTexture();
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D, pavement);
  // A black fallback leaves sites without mapped paths unchanged.
  const span = paths ? size : 4;
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.LUMINANCE,
    span,
    span,
    0,
    gl.LUMINANCE,
    gl.UNSIGNED_BYTE,
    paths ?? new Uint8Array(16),
  );
  filterTexture();
  gl.uniform1i(gl.getUniformLocation(program, 'paths'), 2);
  // Keep a single small texture for the selected green. A camera gesture
  // only changes the fade, never the sampled heights.
  const levels = gl.createTexture();
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D, levels);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  gl.uniform1i(gl.getUniformLocation(program, 'levels'), 3);
  let green: MappedHole | undefined;
  gl.uniform2f(gl.getUniformLocation(program, 'extent'), land.area.width, land.area.depth);
  gl.activeTexture(gl.TEXTURE0);
  if (gl.getError() !== gl.NO_ERROR) throw new Error('Unable to load the course');
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0.745, 0.853, 0.889, 1);
  return {
    draw(frame: Frame, hole?: MappedHole, contours = 0) {
      const pin = hole?.pin;
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(matrix, false, frame.matrix as Float32Array);
      gl.uniform3f(eye, frame.eye[0], frame.eye[1], frame.eye[2]);
      gl.uniform3f(foreground, frame.sightX, frame.sightZ, frame.foreground);
      // At overview altitude reduce atmospheric wash across the entire map.
      gl.uniform1f(hazeScale, 270 / Math.max(270, frame.eye[1]));
      if (hole && contours > 0 && green?.boundary !== hole.boundary) {
        const center = hole.mappedCenter ?? hole.pin;
        gl.uniform2f(greenCenter, center.x, center.z);
        gl.activeTexture(gl.TEXTURE3);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          greenSpan,
          greenSpan,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          greenTexture(land, center, hole.boundary),
        );
        gl.activeTexture(gl.TEXTURE0);
        green = hole;
      }
      gl.uniform1f(contourStrength, pin ? contours : 0);
      gl.uniform1f(pixelScale, frame.pixelScale);
      if (pin) gl.uniform3f(cup, pin.x, land.surfaceAt(pin), pin.z);
      bind(position);
      gl.uniform2f(pixel, 0, 0);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
      // Keep the cup locked to the green during gestures, even if the native overlay is a frame behind.
      if (pin) {
        bind(flag);
        gl.uniform2f(pixel, 2 / frame.width, 2 / frame.height);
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
      gl.deleteTexture(pavement);
      gl.deleteTexture(levels);
      gl.deleteProgram(program);
    },
  };
}
export type Renderer = Awaited<ReturnType<typeof createRenderer>>;
