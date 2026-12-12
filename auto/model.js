function build(c){
 const T=THREE, scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.05,60),renderer=new T.WebGLRenderer({antialias:true,alpha:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));stage.replaceChildren(renderer.domElement)
 const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
 const car=group(scene),id=c[0],h=c[8],l=c[9]/2,w=id===5?.79:.94, four=id===0||id===1
 // Unpack RGBE environment data for physically based lighting.
 const bytes=atob(studio),data=new Uint16Array(bytes.length)
 for(let i=0;i<bytes.length;i+=4){
  const k=2**(bytes.charCodeAt(i+3)-136)
  for(let j=0;j<3;j++)data[i+j]=T.DataUtils.toHalfFloat(bytes.charCodeAt(i+j)*k)
  data[i+3]=15360
 }
 const env=new T.DataTexture(data,512,256,T.RGBAFormat,T.HalfFloatType)
 env.mapping=T.EquirectangularReflectionMapping;env.flipY=true;env.needsUpdate=true
 scene.environment=env
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05
 const mat=(color,metalness=0,roughness=.45,opts={})=>new T.MeshPhysicalMaterial({color,side:T.DoubleSide,metalness,roughness,...opts})
 const paint=mat(c[7],.68,.23,{clearcoat:1,clearcoatRoughness:.065}),black=mat(0x101115,.1,.49),trim=mat(0x202126,.52,.29),metal=mat(0xd0d5df,.9,.16),glass=mat(0x132331,.45,.095,{transparent:true,opacity:.87,clearcoat:1}),red=mat(0xbe0612,.3,.2),light=mat(0xe4f6ff,.2,.14),leather=mat(0x592c21,.02,.57)
 function mesh(p,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);p.add(o);o.position.set(x,y,z);return o}
 function box(p,m,x,y,z,a,b,d){return mesh(p,new T.BoxGeometry(a,b,d),m,x,y,z)}
 function rod(p,m,a,b,r=.02){let u=new T.Vector3(...a),v=new T.Vector3(...b),o=mesh(p,new T.CylinderGeometry(r,r,u.distanceTo(v),10),m);o.position.lerpVectors(u,v,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize());return o}
 const moves=[]
 function control(label,apply){let b=document.createElement('button');b.textContent=label;parts.append(b);let target=0,t=0;b.onclick=()=>{target=1-target;b.classList.toggle('active',!!target);b.setAttribute('aria-pressed',!!target);draw()};moves.push(dt=>{t+=Math.sign(target-t)*Math.min(Math.abs(target-t),dt*2);apply(t*t*(3-2*t));return t!==target})}
 const mix=(a,b,t)=>a+(b-a)*t, sq=x=>x*x, gauss=x=>Math.exp(-sq(x))
 function skin(parent,m,n,k,fn){
  const coords=[],faces=[]
  for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){
   coords.push(...fn(i/n,j/k))
   let a=i*(k+1)+j,b=a+k+1
   if(i<n&&j<k)faces.push(a,b,a+1,b,b+1,a+1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));geo.setIndex(faces);geo.computeVertexNormals()
  return mesh(parent,geo,m)
 }
 function line(p,m,fn,r=.01,n=32){
  let path=new T.CatmullRomCurve3(Array.from({length:n+1},(_,i)=>new T.Vector3(...fn(i/n))))
  return mesh(p,new T.TubeGeometry(path,n,r,8,false),m)
 }
 function oval(p,m,x,y,z,a,b,d){
  const o=mesh(p,new T.SphereGeometry(1,32,20),m,x,y,z);o.scale.set(a,b,d);return o
 }
 function hinge(x,y,z,label,axis,angle){
  let g=group(car,x,y,z)
  control(label,t=>g.rotation[axis]=angle*t)
  return group(g,-x,-y,-z)
 }
 const mini=id===5,wagon=id===1,R=mini?.295:.356,A=l*(mini?.68:.637),F=A-R-.065,B=-F,
 H=mini?.94:four?.91:id===4?.94:.85,
 topF=F-({6:.7,3:.94,0:.74,1:.63,4:.83,5:.46}[id]),
 topB=B+({6:.16,3:-.06,0:-.19,1:-.79,4:.04,5:-.56}[id]),
 roofY=h-.062
 // Continuous fender, shoulder and hood contours.
 const width=x=>w*(.953+.047*gauss((Math.abs(x)-A)/.44)-.16*Math.pow(x/l,12))
 const shoulder=x=>H+.046*gauss((Math.abs(x)-A)/.37)-.065*(x/l)-(x>0?.19:.084)*Math.pow(x/l,8)
 const edge=x=>Math.abs(Math.abs(x)-A)
 function bottom(x){
  const d=edge(x),r=R+.032
  return d<r?R+Math.sqrt(r*r-d*d):.16+(R-.16)*gauss((d-r)/.019)
 }
 function side(x,v,s){
  let y=mix(bottom(x),shoulder(x),v),t=(y-.16)/(shoulder(x)-.16)
  let relief=.032*Math.sin(Math.PI*t)-.058*Math.pow(1-t,5)-.095*t**10+.02*gauss((t-.73)*17)-.046*gauss((t-.32)*5)*gauss(x/F)
  return [x,y,s*(width(x)+relief)]
 }
 const deck=(x,t)=>[x,shoulder(x)+.048*(1-t*t)-.042*gauss((Math.abs(x)-A)/.44)*(1-t*t)+.014*gauss((Math.abs(t)-.77)*14)*(1-t**8),t*(width(x)-.095)]
 const cab=(a,v)=>[mix(mix(B,topB,v),mix(F,topF,v),a),mix(shoulder(mix(B,F,a)),roofY,v)+.025*Math.sin(Math.PI*a)*v,mix(width(mix(B,F,a))-.095,w*.712,v)+.036*Math.sin(Math.PI*v)]
 function windowPoint(a,v,s){let p=cab(a,v);p[2]*=s;return p}
 skin(car,paint,36,32,(a,b)=>{
  const [x,y,z]=cab(a,1),t=b*2-1
  return [x+.058*(2*a-1)*(1-t*t),y+.045*(1-t*t),z*t]
 })
 box(car,black,0,.197,0,1.85*l,.11,1.67*w)
 for(let s of [-1,1]){
  const front=s>0,base=s*F,end=s*l
  const screen=(v,b)=>{
   const [x,y,z]=cab(front?1:0,v),t=b*2-1
   const d=deck(base,t)
   return [x+s*(.058*v+.085*Math.sin(Math.PI*v))*(1-t*t),y+(1-v)*(d[1]-shoulder(base))+.045*v*(1-t*t),z*t]
  }
  skin(car,glass,25,36,screen)
  for(let j of [0,1])line(car,paint,v=>screen(v,j),front?.036:.069)
  line(car,black,t=>screen(0,t),.016)
  const lid=hinge(base,shoulder(base),0,front?'Капот':'Багажник','z',s*1.14)
  skin(lid,paint,50,40,(a,b)=>deck(mix(base,end,a),b*1.64-.82))
  for(let j of [-1,1]){
   skin(car,paint,50,8,(a,b)=>deck(mix(base,end,a),j*(.82+.18*b)))
   line(lid,black,t=>deck(mix(base,end,t),j*.82),.005)
   skin(car,paint,150,30,(a,b)=>side(mix(base,end,a),b,j))
   line(car,black,t=>side(s*(A+(R+.034)*Math.cos(Math.PI*t)),0,j),.012,54)
  }
  // Wrap the nose and rear fascia around the outer corners.
  const face=(t,v)=>{
   const a=side(end,v,1),d=deck(end,t)
   return [end+s*(.093*(1-v**8)*(1-t**4)+.04*Math.sin(v*Math.PI)*(1-t**4)),a[1]+(d[1]-shoulder(end))*v**6,a[2]*t]
  }
  skin(car,paint,52,30,(a,b)=>face(a*2-1,b))
  skin(car,black,40,4,(a,b)=>{let p=face(a*2-1,.055*b);p[0]+=s*.035;return p})
  const grille=(t,v)=>{
   let p=face(t*(front?.59:.84)*(.87+.13*Math.sin(Math.PI*v)),.09+v*(front?.59:.28))
   p[0]+=s*.009;return p
  }
  skin(car,black,36,14,(a,b)=>grille(2*a-1,b))
  for(let i=1;i<9;i++)line(car,trim,t=>grille(2*t-1,i/9),.006)
  for(let j of [-1,1]){
   if(front)skin(car,trim,16,10,(a,b)=>{let p=face(j*(.64+.29*a),.12+.4*b);p[0]+=.009;return p})
   const lamp=(u,v)=>{
    let t=j*(.42+.54*u),p=face(t,.715+.09*u+(.18-.06*u)*v)
    p[0]+=s*.018;return p
   }
   skin(car,front?trim:red,24,8,lamp)
   line(car,front?light:red,u=>lamp(u,.24+.53*u**6),.015)
   for(let i of [.28,.58]){let p=lamp(i,.65);oval(car,front?metal:red,...p,.019,.027,.049)}
   if(!front){const p=face(j*.69,.19);oval(car,metal,...p,.056,.055,.105);p[0]-=.03;oval(car,black,...p,.04,.043,.088)}
  }
  box(car,black,s*(F+l)/2,.405,0,l-F,.41,w*1.35)
  if(front!==(id===6)){
   oval(car,trim,s*A,.63,0,.46,.107,.52)
   for(let i=-3;i<=3;i++)oval(car,metal,s*A+i*.089,.717,0,.024,.016,.32)
  }
 }
 for(let s of [-1,1]){
  const split=four?.412:0
  function door(a,b,label){
   let x=mix(B,F,b),g=hinge(x,.3,s*width(x),label,'y',s*1.12)
   const surface=(u,v)=>side(mix(B,F,mix(a,b,u)),v,s)
   skin(g,paint,36,32,surface)
   skin(g,black,20,10,(u,v)=>{let p=surface(u,v);p[2]-=s*.085;return p})
   for(let j of [0,1]){
    line(g,black,v=>surface(j,v),.006)
    skin(g,trim,16,2,(v,t)=>{let p=surface(j,v);p[2]-=t*s*.085;return p})
   }
   const glassPoint=(u,v)=>windowPoint(mix(a,b,u),v,s)
   skin(g,glass,24,16,glassPoint)
   for(let v of [0,1])line(g,trim,u=>glassPoint(u,v),.018)
   line(g,black,v=>glassPoint(0,v),.033)
   const handle=surface(.18,.72)
   oval(g,metal,...handle,.087,.018,.024)
   if(b===1){
    const p=surface(.91,.97)
    rod(g,black,p,[p[0]-.05,p[1]+.067,p[2]+s*.14],.032)
    oval(g,paint,p[0]-.05,p[1]+.08,p[2]+s*.18,.105,.06,.133)
    oval(g,metal,p[0]-.115,p[1]+.08,p[2]+s*.18,.047,.046,.11)
   }
  }
  door(split,1,s>0?'Правая дверь':'Левая дверь')
  if(four)door(0,split,s>0?'Задняя правая':'Задняя левая')
  line(car,trim,t=>[mix(B,F,t),.158,s*(width(mix(B,F,t))-.053)],.036)
  for(let x of four?[.14,-.64]:[-.17]){
   const z=s*w*.46
   oval(car,leather,x,.405,z,.314,.112,.274)
   oval(car,leather,x-.216,.641,z,.116,.346,.257).rotation.z=.21
   oval(car,black,x-.184,.68,z,.108,.26,.166).rotation.z=.21
   oval(car,leather,x-.29,.995,z,.099,.126,.159)
  }
  for(let j of [-1,1]){
   const wheel=group(car,j*A,R,s*(w-.103)),tire=mat(0x121214,.04,.68)
   function ring(m,r,d,z){mesh(wheel,new T.TorusGeometry(r,d,14,80),m,0,0,s*z)}
   function disk(m,r,d,z){mesh(wheel,new T.CylinderGeometry(r,r,d,80),m,0,0,s*z).rotation.x=Math.PI/2}
   disk(tire,R,.179,0)
   ring(tire,R*.872,R*.127,.077)
   for(let i=0;i<4;i++)ring(trim,R*(.845+i*.025),.002,.122)
   disk(black,R*.786,.032,.105)
   ring(metal,R*.754,.012,.124)
   disk(trim,R*.625,.018,.122)
   for(let i=1;i<=5;i++)ring(metal,R*(.39+i*.042),.0014,.132)
   oval(wheel,red,-.14,.033,s*.139,.041,.092,.012)
   const n=id===6?5:id===3?10:7
   for(let i=0;i<n;i++){
    const spoke=group(wheel);spoke.rotation.z=2*Math.PI*i/n
    for(let d of [-1,1]){
     skin(spoke,metal,12,6,(a,b)=>[d*(.008+a*a*.055)+(b-.5)*(.026-.013*a),mix(.042,.755*R,a),s*(.148+.009*Math.sin(Math.PI*b)-.021*a*a)])
    }
   }
   disk(metal,.066,.03,.137);disk(black,.039,.014,.156)
   for(let i=0;i<5;i++)oval(wheel,trim,.05*Math.cos(i*1.257),.05*Math.sin(i*1.257),s*.153,.009,.009,.007)
  }
 }
 oval(car,black,F-.05,.687,0,.26,.123,w*.875)
 mesh(car,new T.TorusGeometry(.155,.022,10,32),black,F-.32,.78,-.44).rotation.y=1.3
 control('Фары',t=>{light.emissive.setRGB(.42+t*4,.5+t*5,.56+t*6);red.emissive.setRGB(t*1.4,0,0)})
 light.emissive.setRGB(.42,.5,.56)
 scene.add(new T.HemisphereLight(0xffffff,0x9399a8,.46))
 const sun=new T.DirectionalLight(0xffffff,1.1);sun.position.set(4,6,2);scene.add(sun)
 const shadowMat=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v; void main(){vec2 a=abs(v*2.-1.);gl_FragColor=vec4(.02,.025,.04,.67*(1.-smoothstep(.2,1.,pow(a.x,3.)+pow(a.y,3.))));}'})
 mesh(car,new T.PlaneGeometry(l*2.85,w*3.1),shadowMat,0,-.01,0).rotation.x=-Math.PI/2
 let angle=.87,elevation=.19,zoom=1,frame=0,last=0,points=new Map()
 function draw(){if(!frame)frame=requestAnimationFrame(renderFrame)}
 function renderFrame(time){
  frame=0;let dt=Math.min(.05,(time-last)/1000);last=time
  let moving=false;for(let move of moves)if(move(dt))moving=true
  let r=(l+1.6)*Math.max(1.65,2.74/camera.aspect)*zoom
  camera.position.set(r*Math.cos(angle)*Math.cos(elevation),.7+r*Math.sin(elevation),r*Math.sin(angle)*Math.cos(elevation));camera.lookAt(0,.7,0);renderer.render(scene,camera)
  if(moving)draw()
 }
 const el=renderer.domElement,clamp=x=>Math.min(1.6,Math.max(.5,x))
 el.onpointerdown=e=>{points.set(e.pointerId,e);el.setPointerCapture(e.pointerId)}
 el.onlostpointercapture=e=>points.delete(e.pointerId)
 el.onpointermove=e=>{
  const old=points.get(e.pointerId);if(!old)return
  const other=[...points.values()].find(p=>p.pointerId!==e.pointerId)
  if(other){const dist=p=>Math.max(1,Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY));zoom=clamp(zoom*dist(old)/dist(e))}
  else{angle+=(e.clientX-old.clientX)*.011;elevation=Math.max(.02,Math.min(1.46,elevation+(e.clientY-old.clientY)*.008))}
  points.set(e.pointerId,e);draw()
 }
 el.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.001));draw()}
 let ro=new ResizeObserver(()=>{camera.aspect=stage.clientWidth/stage.clientHeight;camera.updateProjectionMatrix();renderer.setSize(stage.clientWidth,stage.clientHeight);draw()});ro.observe(stage)
 return ()=>{ro.disconnect();cancelAnimationFrame(frame);scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});env.dispose();renderer.dispose();renderer.forceContextLoss()}
}
