// Her satır bir çatı projektörünün rotasıdır. Arma koordinatları 464 × 768'lik arma.png ile aynıdır.
// Ayrı M komutları arasında projektör kapanır, böylece harflerin arasında iz kalmaz.
const yildiz = (x,y,r) => {
  const noktalar = Array.from({length:10}, (_,i) => {
    const aci = -Math.PI/2 + i*Math.PI/5, boy = i%2 ? r*0.39 : r;
    return [x+Math.cos(aci)*boy, y+Math.sin(aci)*boy].join(' ');
  });
  return 'M'+noktalar.join(' L')+' Z';
};
const rotalar = [
  // Kalkanın sol ve sağ kenarı altta buluşur.
  'M232 196 C174 196 145 234 84 178 Q63 243 6 281 C81 393 -4 414 11 552 C23 685 151 664 232 762',
  'M232 196 C290 196 319 234 380 178 Q401 243 458 281 C383 393 468 414 453 552 C441 685 313 664 232 762',
  yildiz(125,105,66)+' '+yildiz(232,68,66)+' '+yildiz(339,105,66),
  'M93 203 L93 645 M165 221 L165 360 Q182 381 208 373 Q232 365 255 373 Q281 381 299 360 L299 221 M371 203 L371 645',
  'M108 337 L108 246 L131 246 C156 246 157 287 132 291 L108 291 L132 291 C164 291 158 337 133 337 Z M217 246 L242 246 L242 320 Q242 344 217 338 Q202 335 201 317 M313 246 L313 337 M353 246 L318 291 Q336 279 342 306 L351 337',
  'M165 372 Q183 384 207 378 Q232 371 255 378 Q279 385 299 372 Q306 392 322 405 Q303 432 317 465 C349 555 274 541 232 584 C189 542 115 554 147 465 Q160 430 141 405 Q157 391 165 372 Z',
  'M192 435 A62 62 0 1 0 272 435 A48 48 0 1 1 192 435 Z '+yildiz(232,417,24),
  'M124 612 L143 600 L143 656 M128 656 L155 656 M213 625 C196 645 177 626 184 607 C193 583 223 600 217 628 Q213 672 185 652',
  'M262 599 C234 599 234 657 262 657 C290 657 290 599 262 599 Z M311 610 C322 588 355 602 344 619 Q339 627 325 627 C356 624 355 656 331 657 Q316 658 311 646',
  // Tek çizgili 12.adam; harfler soldan sağa devreye girer.
  'M-282 878 L-241 846 L-241 972 M-273 972 L-210 972',
  'M-177 878 C-173 829 -90 829 -94 875 Q-94 898 -120 919 L-178 972 L-88 972',
  'M-44 968 A5 5 0 1 0 -34 968 A5 5 0 1 0 -44 968 Z',
  'M82 892 L82 972 M82 918 C78 879 7 883 7 930 C7 982 74 985 82 945',
  'M210 837 L210 972 M210 918 C201 878 132 886 132 932 C132 982 201 984 210 945',
  'M338 892 L338 972 M338 918 C330 879 260 884 260 930 C260 982 330 985 338 945',
  'M391 972 L391 892 L391 914 C404 878 450 880 450 914 L450 972 M450 914 C464 878 509 880 509 914 L509 972'
];

const DOLGU_BASLA=7.4, DOLGU_SURE=4.8;

// Maske yalnızca taranabilecek noktaları seçer. Sahada görünen dolgu projektör izleridir.
function dolguTaramasiKur(konumlar,renkler,zamanlar,kanallar) {
  const maske=document.createElement('canvas');
  maske.width=896; maske.height=1000;
  const g=maske.getContext('2d');
  g.translate(448-232,0);
  const kalkan=new Path2D(rotalar[0]+' Z '+rotalar[1]+' Z');
  g.fillStyle='#51586b'; g.fill(kalkan);
  g.save(); g.clip(kalkan);
  g.fillStyle='#b6c3d1';
  g.fillRect(93,170,72,600); g.fillRect(299,170,72,600);
  g.restore();
  g.fillStyle='#dae5f2'; g.fill(new Path2D(rotalar[2]));
  g.fillStyle='#fa263e'; g.fill(new Path2D(rotalar[5]));
  g.fillStyle='#ffffff'; g.fill(new Path2D(rotalar[6]));
  g.translate(232-113.5,0);
  g.strokeStyle='#d6e5f4'; g.lineCap='round'; g.lineJoin='round'; g.lineWidth=18;
  for(const rota of rotalar.slice(9)) g.stroke(new Path2D(rota));

  const {data}=g.getImageData(0,0,maske.width,maske.height);
  const bantlar=rotalar.map(()=>[]);
  const aralik=4;
  // On projektör armayı, altısı yazıyı soldan sağa bölüşür. Her banda zikzak tarama uygula.
  for(let y=2;y<maske.height;y+=aralik){
    const ters=Math.floor(y/aralik)%2!==0;
    for(let s=2;s<maske.width;s+=aralik){
      const x=ters ? maske.width-s : s, piksel=(y*maske.width+x)*4;
      if(data[piksel+3]<180) continue;
      const i=y<800 ? Math.min(9,Math.max(0,Math.floor((x-216)/46.4)))
        : 10+Math.min(5,Math.max(0,Math.floor((x-42)/136)));
      bantlar[i].push([x,y,piksel]);
    }
  }
  return bantlar.map((noktalar,i)=>{
    const ilk=zamanlar.length, adet=noktalar.length;
    // Tamamlandıktan sonra ışık aynı satırın kesintisiz bir bölümünde gidip gelir.
    const hedefSatir=i<10 ? 275+(i*127)%390 : 900+((i-10)*17)%60;
    let satirBas=0, gezintiBas=0, gezintiBoy=1, enIyiPuan=0;
    noktalar.forEach(([x,y,piksel],j)=>{
      konumlar.push((x-448)*0.058,0.11,y*0.058-31);
      renkler.push(data[piksel]/255,data[piksel+1]/255,data[piksel+2]/255);
      zamanlar.push(DOLGU_BASLA+DOLGU_SURE*j/(adet-1)); kanallar.push(i);
      if(j && (y!==noktalar[j-1][1] || Math.abs(x-noktalar[j-1][0])>aralik)) satirBas=j;
      const boy=j-satirBas+1, puan=boy/(1+Math.abs(y-hedefSatir)/80);
      if(puan>enIyiPuan){ enIyiPuan=puan; gezintiBoy=boy; gezintiBas=satirBas; }
    });
    return {ilk,adet,gezintiBas:ilk+gezintiBas,gezintiBoy};
  });
}

export function isikYazisiKur(THREE) {
  const konumlar=[], renkler=[], zamanlar=[];
  const beyaz=new THREE.Color(0xf2f7ff), kirmizi=new THREE.Color(0xff1731);
  const yollar=rotalar.map((rota,i)=>{
    const metin=i>=9, renk=i===5 ? kirmizi : beyaz;
    const basla=metin ? 3.5+(i-9)*0.39 : i*0.12;
    const sure=metin ? 1.25 : 3.5;
    const parcalar=rota.match(/M[^M]+/g).map(d=>{
      const yol=document.createElementNS('http://www.w3.org/2000/svg','path');
      yol.setAttribute('d',d);
      return {yol,uzunluk:yol.getTotalLength()};
    });
    const atlama=0.09;
    const cizimSuresi=sure-atlama*(parcalar.length-1);
    const toplam=parcalar.reduce((n,p)=>n+p.uzunluk,0);
    let an=basla;
    return parcalar.map(({yol,uzunluk})=>{
      const bitis=an+cizimSuresi*uzunluk/toplam;
      const ilk=zamanlar.length, adet=Math.max(2,Math.ceil(uzunluk/2.5)+1);
      for(let j=0;j<adet;j++){
        const oran=j/(adet-1), p=yol.getPointAtLength(uzunluk*oran);
        konumlar.push((p.x-(metin?113.5:232))*0.058,0.115,p.y*0.058-31);
        renkler.push(renk.r,renk.g,renk.b);
        zamanlar.push(an+(bitis-an)*oran);
      }
      const parca={ilk,adet,basla:an,bitis,renk};
      an=bitis+atlama;
      return parca;
    });
  });
  const kanallar=Array(zamanlar.length).fill(-1);
  const taramalar=dolguTaramasiKur(konumlar,renkler,zamanlar,kanallar);
  const geometri=new THREE.BufferGeometry();
  const konum=new THREE.Float32BufferAttribute(konumlar,3);
  geometri.setAttribute('position',konum);
  geometri.setAttribute('color',new THREE.Float32BufferAttribute(renkler,3));
  geometri.setAttribute('an',new THREE.Float32BufferAttribute(zamanlar,1));
  geometri.setAttribute('kanal',new THREE.Float32BufferAttribute(kanallar,1));
  const odaklar=rotalar.map(()=>new THREE.Vector2());
  const uniforms={saat:{value:0},guc:{value:0},yukseklik:{value:1},odak:{value:odaklar}};
  const malzeme=new THREE.ShaderMaterial({uniforms,vertexColors:true,transparent:true,
    blending:THREE.AdditiveBlending,depthWrite:false,
    vertexShader:`attribute float an,kanal; uniform float saat,guc,yukseklik;
      uniform vec2 odak[16]; varying vec3 vIsik;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.0);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(0.95*yukseklik*projectionMatrix[1][1]/(-2.0*p.z),1.0,64.0);
        float yas=saat-an;
        vIsik=color*guc*step(0.0,yas)*(0.56+0.44*exp(-4.0*max(0.0,yas)));
        if(kanal>=0.0){
          vec2 d=position.xz-odak[int(kanal)];
          float yansima=exp(-dot(d,d)/2.4);
          vIsik=color*color*guc*smoothstep(-0.004,0.035,yas)*(0.15+0.85*yansima);
        }
      }`,
    fragmentShader:`varying vec3 vIsik; void main(){
      vec2 d=2.0*gl_PointCoord-1.0; float r=dot(d,d);
      gl_FragColor=vec4(vIsik*(exp(-12.0*r)+0.16*exp(-4.0*r)),1.0);
    }`});
  const iz=new THREE.Points(geometri,malzeme);
  iz.visible=false; iz.renderOrder=3;
  const sonraki=new THREE.Vector3();
  function hedefle(i,t,hedef,renk){
    if(t>=DOLGU_BASLA){
      const tarama=taramalar[i], dolguAni=t-DOLGU_BASLA;
      let indeks;
      if(dolguAni<=DOLGU_SURE){
        indeks=tarama.ilk+Math.round((tarama.adet-1)*dolguAni/DOLGU_SURE);
      }else{
        const tur=(dolguAni-DOLGU_SURE)*(0.7+0.04*i)+i;
        indeks=tarama.gezintiBas+(tarama.gezintiBoy-1)*(0.5+0.5*Math.sin(tur));
      }
      const j=Math.floor(indeks);
      hedef.fromBufferAttribute(konum,j).lerp(sonraki.fromBufferAttribute(konum,Math.min(j+1,tarama.ilk+tarama.adet-1)),indeks-j);
      renk.fromBufferAttribute(geometri.getAttribute('color'),j).lerp(beyaz,0.18);
      odaklar[i].set(hedef.x,hedef.z);
      return true;
    }
    const parcalar=yollar[i];
    const p=parcalar.find(p=>t<=p.bitis) || parcalar[parcalar.length-1];
    const adim=THREE.MathUtils.clamp((t-p.basla)/(p.bitis-p.basla),0,1)*(p.adet-1);
    const j=Math.floor(adim);
    hedef.fromBufferAttribute(konum,p.ilk+j).lerp(
      sonraki.fromBufferAttribute(konum,p.ilk+Math.min(j+1,p.adet-1)),adim-j);
    renk.copy(p.renk);
    return t>=p.basla && t<=p.bitis;
  }
  return {iz,uniforms,hedefle};
}
