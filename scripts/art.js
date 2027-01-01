// Draws the four wallpapers and the app icon. Run: npx electron scripts/art.js
const { app, BrowserWindow } = require('electron'), fs = require('node:fs'), path = require('node:path');
const A = path.join(__dirname, '../assets');
const page = `<canvas id=c></canvas><script>
const FS=\`precision highp float;uniform vec2 R;uniform vec2 O;uniform vec3 a,b,c,d;
float f(vec2 p,float k){float s=p.x*.5+.5;return p.y+.34-.62*pow(max(s+.12,0.),2.2)+.16*sin(p.x*1.5+k)+k*.02;}
void main(){vec3 sum=vec3(0.);for(int q=0;q<4;q++){vec2 u=(gl_FragCoord.xy+O+vec2(mod(float(q),2.),floor(float(q)/2.))*.5)/R;vec2 p=u*2.-1.;p.x*=R.x/R.y/1.78;
vec3 col=mix(b,a,smoothstep(-.9,1.1,p.y+p.x*.2));
float v=f(p,.3)/(.42+.2*p.x*p.x);
if(v<0.&&v>-1.){float t=-v;float n=cos(t*3.14159);float s=.5+.5*sin(t*19.+p.x*2.2+sin(p.x*1.7)*1.5);s=pow(s,1.6);float edge=pow(abs(2.*t-1.),9.);
vec3 m=mix(d,a,s);m=mix(m,c,smoothstep(.62,.98,t)*(.55+.45*sin(p.x*2.)));m+=vec3(1.)*pow(max(0.,sin(t*12.+p.x*3.)),26.)*.55*(a.r+.15);m=mix(m,a*1.06+.05,edge*.65);col=m*(.86+.14*n);}
else if(v<=-1.){float t=-v-1.;col=mix(col*.72,col,smoothstep(0.,.55,t));col+=c*.10*exp(-t*3.);}
else{col*=mix(.93,1.,smoothstep(0.,.25,v));}
col+=(fract(sin(dot(gl_FragCoord.xy+O,vec2(12.9898,78.233)))*43758.5453)-.5)/190.;sum+=col;}gl_FragColor=vec4(sum/4.,1.);}\`;
function draw(w,h,P){const c=document.getElementById('c');c.width=w;c.height=h;const g=c.getContext('webgl',{preserveDrawingBuffer:true});const p=g.createProgram();for(const [t,s] of [[g.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'],[g.FRAGMENT_SHADER,FS]]){const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(x));g.attachShader(p,x);}g.linkProgram(p);g.useProgram(p);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
const U=n=>g.getUniformLocation(p,n);g.uniform2f(U('R'),w,h);g.uniform2f(U('O'),0,0);['a','b','c','d'].forEach((k,i)=>g.uniform3fv(U(k),P[i].map(x=>x/255)));g.drawArrays(g.TRIANGLES,0,3);return c.toDataURL('image/jpeg',.93);}
function icon(){const s=512,c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d');let g=x.createLinearGradient(0,0,s,s);g.addColorStop(0,'#f7f8fc');g.addColorStop(1,'#a9b4dc');x.fillStyle=g;x.beginPath();x.roundRect(24,24,464,464,116);x.fill();g=x.createLinearGradient(150,90,360,420);g.addColorStop(0,'#8ea4ff');g.addColorStop(.55,'#3350d6');g.addColorStop(1,'#14205f');x.fillStyle=g;x.beginPath();x.moveTo(256,84);x.bezierCurveTo(300,176,398,222,398,314);x.bezierCurveTo(398,392,334,430,256,430);x.bezierCurveTo(178,430,114,392,114,314);x.bezierCurveTo(114,222,212,176,256,84);x.fill();x.strokeStyle='#ffffffd0';x.lineWidth=18;x.lineCap='round';x.beginPath();x.arc(256,300,98,2.5,3.6);x.stroke();return c.toDataURL();}
</script>`;
const P = { silver: [[226, 228, 238], [176, 184, 210], [96, 116, 214], [34, 38, 54]], blue: [[206, 226, 252], [122, 172, 238], [20, 92, 226], [6, 26, 78]], pink: [[249, 220, 218], [240, 168, 176], [226, 28, 84], [110, 4, 24]], black: [[44, 45, 52], [10, 10, 13], [92, 94, 108], [3, 3, 5]] };
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false }); await w.loadURL('data:text/html,' + encodeURIComponent(page)); const save = (f, u) => fs.writeFileSync(path.join(A, f), Buffer.from(u.split(',')[1], 'base64'));
  for (const k in P) save('walls/' + k + '.jpg', await w.webContents.executeJavaScript(`draw(2560,1440,${JSON.stringify(P[k])})`));
  save('icon.png', await w.webContents.executeJavaScript('icon()')); app.quit();
}).catch(e => { console.error(e); app.exit(1); });
