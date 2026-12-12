// A single shared GL surface refracts movie textures for the glass portals.
// The HTML video beneath is the fallback in a browser without WebGL.
const lenses=(()=>{
 let canvas=document.createElement('canvas'),gl=canvas.getContext('webgl',{alpha:true,preserveDrawingBuffer:true,antialias:false}),prog,uv,light;
 const xys={x:0,y:0},animate={x:0,y:0}; let all=[],job,t0=0;
 if(gl)try{
  const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
  prog=gl.createProgram();
  gl.attachShader(prog,shader(gl.VERTEX_SHADER,'attribute vec2 pt;varying vec2 v;void main(){v=pt;gl_Position=vec4(pt,0.,1.);}'));
  gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`
   precision highp float;
   varying vec2 v;uniform sampler2D film;uniform vec2 tilt;uniform vec3 L;uniform float harbor;
   void main(){
    float r=length(v);
    if(r>1.){gl_FragColor=vec4(0.);return;}
    vec3 N=vec3(v,sqrt(max(.0,1.-r*r)));
    vec3 I=vec3(0.,0.,-1.);
    vec3 ref=refract(I,N,0.742);
    vec3 ray=reflect(I,N);
    vec2 u=(v-ref.xy*0.94)*.302+tilt*.044;
    vec2 st=vec2(.5)+u*vec2(.68,-.93);
    if(harbor>.5){st.y=.306+u.y*(-.63);st.x=.5+u.x*.57;}
    vec3 c=texture2D(film,st).rgb;
    float F=.035+.965*pow(1.-N.z,3.);
    vec3 env=mix(vec3(.05,.12,.21),vec3(.74,.87,.99),smoothstep(-.34,.9,ray.y));
    float ribs=pow(max(.0,cos(14.*atan(ray.x,ray.z)+tilt.x*.4)),24.)*smoothstep(.44,.9,r);
    vec3 gold=vec3(1.,.77,.41);
    c=mix(c,env,F*.74)+gold*ribs*(.13+.26*F);
    float ring=exp(-pow(abs(r-.917)*78.,2.))*.25+exp(-pow(abs(r-.986)*150.,2.))*.65;
    float glint=max(.0,dot(ray,L));
    c+=gold*ring+vec3(.77,.92,1.)*(pow(glint,14.)*.23+pow(glint,300.)*.95);
    c+=gold*pow(max(0.,dot(N,normalize(vec3(.26,-.91,.29)))),92.)*.56;
    gl_FragColor=vec4(c,1.);
   }`));
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('No program');gl.useProgram(prog);
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(prog,'pt');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  for(let k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
  uv=gl.getUniformLocation(prog,'tilt');light=gl.getUniformLocation(prog,'L')
 }catch(e){gl=null}
 const paint=(obj,time)=>{
  if(!gl||obj.blocked)return;
  const {vid,ctx,still}=obj,src=vid.readyState>=2?vid:still;
  if(src===still&&(!still.complete||!still.naturalWidth))return;
  try{
   if(canvas.width!==ctx.canvas.width){canvas.width=canvas.height=ctx.canvas.width;gl.viewport(0,0,canvas.width,canvas.height)}
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
   const x=animate.x*.3+Math.sin(time*.00045+obj.id)*.13,y=animate.y*.28;
   gl.uniform1f(gl.getUniformLocation(prog,'harbor'),vid.getAttribute('src').endsWith('/iona.mp4')?1:0);
   gl.uniform2f(uv,x+(vid.getAttribute("src").includes("gem.mp4")?1.45:0),y);gl.uniform3f(light,...unit([-.54+x*.42,.83-y*.21,.27]));
   gl.drawArrays(gl.TRIANGLE_STRIP,0,4);ctx.drawImage(canvas,0,0);
  }catch(e){obj.blocked=true;ctx.canvas.hidden=true}
 };
 function unit(a){const d=Math.hypot(...a);return a.map(q=>q/d)}
 const dust=document.getElementById('stars'),paintDust=dust.getContext('2d');let dots=[];
 function resize(){
  dust.width=dust.clientWidth;dust.height=dust.clientHeight;
  dots=Array.from({length:Math.min(82,dust.width/16)},(_,k)=>({x:Math.random(),y:Math.random(),size:.4+Math.random()*1.15,speed:.005+Math.random()*.009}))
 }
 function render(t){
  if(t-t0>49&&!document.hidden){
   t0=t;animate.x+=(xys.x-animate.x)*.09;animate.y+=(xys.y-animate.y)*.09;
   for(let obj of all)paint(obj,t);
   let c=paintDust;c.clearRect(0,0,dust.width,dust.height);
   dots.forEach(({x,y,size,speed},k)=>{
    c.fillStyle='rgba(255,229,172,'+(.33+Math.sin(t*.0016+k)*.27)+')';
    c.beginPath();c.arc(x*dust.width+Math.sin(t*.00025+k)*16,((1+y-t*speed*.001)%1+1)%1*dust.height,size,0,7);c.fill()
   })
  }
  job=requestAnimationFrame(render)
 }
 addEventListener('resize',resize);resize();
 addEventListener('pointermove',e=>{xys.x=e.clientX/innerWidth*2-1;xys.y=e.clientY/innerHeight*2-1});
 function stop(){cancelAnimationFrame(job);for(const o of all)o.vid.pause();paintDust.clearRect(0,0,dust.width,dust.height)}
 function start(enabled){stop();if(enabled){for(const o of all)o.vid.play().catch(()=>{});job=requestAnimationFrame(render)}}
 function bind(root,enabled){
  stop();all=[...root.querySelectorAll('.bowl')].map((el,id)=>{
   const c=el.querySelector('canvas');c.width=c.height=innerWidth<700?260:420;
   return {id,ctx:c.getContext('2d'),vid:el.querySelector('video'),still:el.querySelector('img')}
  });start(enabled)
 }
 return {bind,start,stop}
})();
