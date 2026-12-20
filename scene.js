/* Original still for the sample monitor. Draw once, without a network request. */
function drawScene(canvas) {
  const g = canvas.getContext('2d');
  let seed = 132135;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const W=canvas.width, H=canvas.height, water=487;
  const fill = (color,x,y,w,h) => {g.fillStyle=color;g.fillRect(x,y,w,h)};
  function colors(gradient, values) {
    values.forEach((v,i)=>gradient.addColorStop(i/(values.length-1),v));
    return gradient;
  }
  const sky=colors(g.createLinearGradient(0,0,0,water),['#263e60','#6f7794','#cf8c91','#ffae72','#ffe194']);
  fill(sky,0,0,W,H);
  const light=colors(g.createRadialGradient(902,347,20,902,347,520),['#ffec98','#ffae59a8','#ff7b4210','#fca96000']);
  fill(light,0,0,W,water);
  function path(points,color) {
    g.beginPath();
    for (const p of points) g.lineTo(...p);
    g.closePath(); g.fillStyle=color;g.fill();
  }
  for(let k=0;k<88;k++) {
    let x=rand()*W,y=rand()*310, w=rand()*420;
    for(let j=0;j<18;j++) {
      g.beginPath();g.ellipse(x+rand()*w,y+rand()*7,5+rand()*65,rand()*3+.2,-.055,0,Math.PI*2);
      g.fillStyle=k%3?'#ffcea612':'#56506c0b';g.fill();
    }
  }
  g.beginPath(); g.arc(902,347,55,0,2*Math.PI);g.fillStyle='#fff2b6';g.fill();
  // Non-repeating ridges with progressively darker atmospheric layers.
  function ridge(heights, color, trees=0) {
    const points=[[0,water]];
    let jitter=0;
    for(let x=0;x<W;x+=2) {
      const a=x/W*(heights.length-1), i=Math.floor(a);
      jitter=jitter*.89+(rand()-.5)*5;
      const y=heights[i]+(heights[i+1]-heights[i])*(a-i)+jitter+3*Math.sin(x*.05);
      points.push([x,y]);
      if(trees && rand()<.65) pine(x,y+5,trees*(.3+rand()),color);
    }
    points.push([W,water]);path(points,color);
  }
  function pine(x,y,h,c) {
    fill(c,x-h*.008,y-h,h*.016,h);
    for(let i=1;i<=8;i++) {
      const w=h*(.015+i*.014)*(.7+.5*rand()),top=y-h+i*h*.1;
      path([[x,top-.16*h],[x-w,top+.065*h],[x-.2*w,top+.04*h],[x,top+.09*h],[x+w,top+.065*h]],c);
    }
  }
  ridge([206,259,190,265,303,246,314,351,288,332,376,387,409,375,330,312,360,249,225,150],'#aa6570');
  ridge([224,287,322,252,330,355,328,370,382,422,393,423,365,339,308,270,306,227],'#82566a');
  ridge([234,323,362,329,391,425,407,446,457,435,416,414,382,319,277,233],'#55465c',10);
  ridge([281,357,350,413,458,469,477,461,442,403,359,322,273],'#383649',19);
  // Reflect the sky into a rippled lake.
  for(let y=water;y<H;y++) {
    const d=y-water;
    g.drawImage(canvas,0,water-1-d, W,1,Math.sin(y)*d*.02,y,W+8,1);
    fill('rgba(19,32,53,'+(.18+d/540)+')',0,y,W,1);
    for(let i=0;i<15;i++) fill(i%2?'#ffe2bf24':'#21243a45',rand()*W,y,rand()*65,1);
    if(d<206) fill('#ffdb8177',902+(rand()-.6)*(d+40),y,rand()*52,1);
  }
  const ink='#202333';
  for(let i=0;i<12;i++){
    const x=176+94*i;fill(ink,x,451,7,56);
    path([[x,484],[x,452],[x+36,452]],ink);path([[x,480],[x,452],[x-33,452]],ink);
    fill('#17192766',x,507,7,46);
  }
  fill(ink,130,444,1110,11);
  for(let i=0;i<5;i++){
    const x=370+86*i;
    fill(ink,x,422,83,23);fill(ink,x+4,420,75,3);
    for(let k=0;k<9;k++) fill(rand()<.17?'#8c6861':'#ffd080',x+6+k*8,427,5,7);
  }
  path([[799,444],[799,420],[822,420],[847,440],[847,444]],ink);
  path([[822,424],[830,431],[812,431],[812,424]],'#ffce7d');
  for(let k=0;k<2;k++){
    g.save();if(k){g.translate(W,0);g.scale(-1,1)}
    const c='#171e2c';
    path([[0,314],[164,431],[257,496],[463,539],[0,572]],c);
    for(let i=0;i<220;i++){
      const x=rand()*371;
      pine(x,360+x*.55,Math.max(16,126-x*.33)*(.4+rand()),c);
    }
    path([[0,523],[225,648],[653,762],[947,810],[0,810]],'#0e1520');
    for(let i=0;i<112;i++) {
      const x=rand()*650;
      pine(x,605+x*.39,Math.max(10,260-x*.41)*(.2+rand()),'#0e1520');
    }
    for(let i=0;i<9;i++)pine(rand()*160,690,306+rand()*315,'#0e1520');
    g.restore();
  }
  for(const [x,y,s] of [[488,211,1],[449,242,.7],[529,216,.68],[575,198,.44],[498,253,.42]]) {
    g.beginPath();g.moveTo(x-15*s,y-7*s);g.quadraticCurveTo(x-4*s,y-6*s,x,y);
    g.quadraticCurveTo(x+5*s,y-10*s,x+17*s,y-11*s);g.strokeStyle='#352c3b';g.lineWidth=2.7*s;g.stroke();
  }
  const pixels=g.getImageData(0,0,W,H);
  for(let i=0;i<pixels.data.length;i+=4) {
    const n=(rand()-.5)*11;
    for(let j=0;j<3;j++)pixels.data[i+j]+=n;
  }
  g.putImageData(pixels,0,0);
}
