// The exported model keeps its emissive coals and low-poly flame. For close
// viewing in the studio, layer flowing emissive noise on the actual iron grate.
import * as T from 'three'
function material(){
 return new T.ShaderMaterial({
  uniforms:{time:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
   varying vec2 st;
   void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
   varying vec2 st;
   uniform float time;
   float hash(vec2 p){
    vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
   }
   float noise(vec2 p){
    vec2 i=floor(p),u=fract(p);
    u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
   }
   float turbulence(vec2 p){
    return noise(p)*.55+noise(p*2.13)*.27+noise(p*4.25)*.13+noise(p*8.62)*.05;
   }
   void main(){
    float t=time*.88;
    float h=st.y;
    vec2 flow=vec2(st.x*5.8,h*3.5-t*2.5);
    float drift=turbulence(flow*.78+vec2(t*.32,0.))-.5;
    float x=(st.x-.5)*2.+drift*h*.63;
    flow.x+=drift*2.3;
    float n=turbulence(flow*vec2(1.98,.77));
    float n2=turbulence(flow*vec2(3.2,1.8)+7.6);
    float envelope=1.-pow(abs(x),1.6)*.8;
    float f=(n*.91+n2*.49-.25)*envelope-h*.79;
    float edge=smoothstep(.005,.065,f)*(1.-smoothstep(.71,.98,abs(x)));
    float ash=smoothstep(.09,.23,h);
    float power=pow(clamp(f*1.86,0.,1.),1.2);
    vec3 fire=mix(vec3(1.05,.058,.002),vec3(3.8,.61,.015),smoothstep(0.,.37,power));
    fire=mix(fire,vec3(7.,3.6,.48),smoothstep(.3,.85,power));
    float c=noise(st*vec2(34.,20.)+t*.32);
    vec3 coal=mix(vec3(.25,.009,0.),vec3(2.45,.19,.001),c*c);
    float alpha=edge*mix(.2+.8*c,1.,ash)*smoothstep(.0,.12,h)*(1.-smoothstep(.78,1.,h));
    gl_FragColor=vec4(mix(coal,fire,ash),alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
}
export function fireplaces(building,stacks,group=f=>'Floor'+f){
 const effects=[]
 const geom=new T.PlaneGeometry(1.01,1.06)
 for(const s of stacks)for(const h of s.fire){
  const layer=building.children.find(g=>g.userData.layer===group(h.floor))
  const [x,y,z]=h.light
  const v=({N:0,E:-Math.PI/2,S:Math.PI,W:Math.PI/2})[s.side]
  const mat=material(),sprite=new T.Mesh(geom,mat)
  sprite.userData.dynamic=true
  sprite.rotation.y=v
  sprite.position.set(x-Math.sin(v)*.224,z+.039,-y-Math.cos(v)*.224)
  sprite.renderOrder=7
  layer.add(sprite)
  layer.traverse(o=>{if(o.isMesh&&['Ember','Fire','Flame'].includes(o.material.name))o.visible=false})
  const light=new T.PointLight(0xff8222,6,4.4,2)
  light.position.set(x,z,-y);light.userData.room=h.floor;light.userData.fire=true
  if(effects.length<6)layer.add(light)
  effects.push({light,mat,sprite})
 }
 return {
  tick(t,cam){
   let near=false
   for(const [i,{mat,light,sprite}] of effects.entries()){
    const a=t+3.25*i
    if(sprite.position.distanceToSquared(cam.position)>100)continue
    mat.uniforms.time.value=a
    light.intensity=5.8+.47*Math.cos(a*11)+.32*Math.cos(a*23)+.72*Math.sin(a*3.6)
    near=true
   }
   return near
  },
  dispose(){geom.dispose();for(const f of effects)f.mat.dispose()}
 }
}
