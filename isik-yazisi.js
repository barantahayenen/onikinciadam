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
  // Tek çizgili 12.Adam; harfler soldan sağa devreye girer.
  'M-282 878 L-241 846 L-241 972 M-273 972 L-210 972',
  'M-177 878 C-173 829 -90 829 -94 875 Q-94 898 -120 919 L-178 972 L-88 972',
  'M-44 968 A5 5 0 1 0 -34 968 A5 5 0 1 0 -44 968 Z',
  'M-4 972 L46 838 L96 972 M13 926 L79 926',
  'M210 837 L210 972 M210 918 C201 878 132 886 132 932 C132 982 201 984 210 945',
  'M338 892 L338 972 M338 918 C330 879 260 884 260 930 C260 982 330 985 338 945',
  'M391 972 L391 892 M391 914 C404 878 450 880 450 914 L450 972 M450 914 C464 878 509 880 509 914 L509 972'
];

export const DOLGU_BASLA=7.4, DOLGU_SURE=4.8;

const OLCEK=0.058, Z_BAS=-31, GENISLIK=896, YUKSEKLIK=1000;
const METIN_BAS=9;

function dolguKur(THREE,odaklar,guc,beyaz){
  const maske=document.createElement('canvas');
  maske.width=GENISLIK; maske.height=YUKSEKLIK;
  const g=maske.getContext('2d');
  g.translate(GENISLIK/2-232,0);
  const kalkan=new Path2D(rotalar[0]+' Z '+rotalar[1]+' Z');
  g.fillStyle='#586073'; g.fill(kalkan);
  g.save(); g.clip(kalkan);
  g.fillStyle='#b6c3d1';
  g.fillRect(93,170,72,600); g.fillRect(299,170,72,600);
  g.restore();
  g.fillStyle='#dae5f2'; g.fill(new Path2D(rotalar[2]));
  g.fillStyle='#fa263e'; g.fill(new Path2D(rotalar[5]));
  g.fillStyle='#ffffff'; g.fill(new Path2D(rotalar[6]));
  g.translate(232-113.5,0);
  g.strokeStyle='#d6e5f4'; g.lineCap='round'; g.lineJoin='round'; g.lineWidth=13;
  for(const rota of rotalar.slice(METIN_BAS)) g.stroke(new Path2D(rota));

  const {data}=g.getImageData(0,0,GENISLIK,YUKSEKLIK);
  const bantlar=rotalar.map(()=>[]);
  const aralik=6;
  // Her projektör kendi bandını yukarıdan aşağıya tarar.
  for(let y=3;y<YUKSEKLIK;y+=aralik){
    const ters=Math.floor(y/aralik)%2!==0;
    for(let s=3;s<GENISLIK;s+=aralik){
      const x=ters ? GENISLIK-s : s, piksel=(y*GENISLIK+x)*4;
      if(data[piksel+3]<180) continue;
      const i=y<800 ? Math.min(9,Math.max(0,Math.floor((x-216)/46.4)))
        : 10+Math.min(5,Math.max(0,Math.floor((x-42)/136)));
      bantlar[i].push({x,y,piksel});
    }
  }
  const taramalar=bantlar.map((noktalar,i)=>{
    // Dolgu tamamlanınca hüzme, dolu bir satır boyunca geri döner.
    const hedefSatir=i<10 ? 275+(i*127)%390 : 900+((i-10)*17)%60;
    let satirBas=0, gezintiBas=0, gezintiSon=0, enIyiPuan=0;
    noktalar.forEach(({x,y},j)=>{
      if(j && (y!==noktalar[j-1].y || Math.abs(x-noktalar[j-1].x)>aralik)) satirBas=j;
      const puan=(j-satirBas+1)/(1+Math.abs(y-hedefSatir)/80);
      if(puan>enIyiPuan){ enIyiPuan=puan; gezintiBas=satirBas; gezintiSon=j; }
    });
    return {noktalar,gezintiBas,gezintiSon};
  });
  const doku=new THREE.CanvasTexture(maske);
  const malzeme=new THREE.ShaderMaterial({
    uniforms:{doku:{value:doku},odak:{value:odaklar},guc},
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
    vertexShader:`varying vec2 vUv;
      void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader:`uniform sampler2D doku; uniform vec4 odak[16]; uniform float guc;
      varying vec2 vUv;
      void main(){
        vec4 boya=texture2D(doku,vUv);
        if(boya.a<0.003) discard;
        float x=vUv.x*${GENISLIK}.0, y=(1.0-vUv.y)*${YUKSEKLIK}.0;
        int bant=y<800.0 ? int(clamp(floor((x-216.0)/46.4),0.0,9.0))
                         : 10+int(clamp(floor((x-42.0)/136.0),0.0,5.0));
        vec4 isik=odak[bant];
        float dolgu=smoothstep(-13.0,1.0,isik.w-y);
        vec2 d=vec2(x,y)-isik.xy;
        float parlama=exp(-dot(d,d)/(y<800.0 ? 3800.0 : 3100.0))*isik.z;
        float parlaklik=(y<800.0 ? 0.19 : 0.09)+0.30*parlama;
        gl_FragColor=vec4(boya.rgb*boya.rgb*boya.a*dolgu*parlaklik*guc,1.0);
      }`
  });
  const dolgu=new THREE.Mesh(new THREE.PlaneGeometry(GENISLIK*OLCEK,YUKSEKLIK*OLCEK).rotateX(-Math.PI/2),malzeme);
  dolgu.position.set(0,0.10,Z_BAS+YUKSEKLIK*OLCEK/2);
  dolgu.renderOrder=2;
  function tara(i,t,hedef,renk){
    const {noktalar,gezintiBas,gezintiSon}=taramalar[i];
    const oran=THREE.MathUtils.clamp((t-DOLGU_BASLA)/DOLGU_SURE,0,1);
    const bitti=oran===1, tur=(t-DOLGU_BASLA-DOLGU_SURE)*(0.7+0.04*i)+i;
    const j=bitti ? THREE.MathUtils.lerp(gezintiBas,gezintiSon,0.5+0.5*Math.sin(tur)) : Math.round((noktalar.length-1)*oran);
    const a=noktalar[Math.floor(j)], b=noktalar[Math.ceil(j)];
    const x=THREE.MathUtils.lerp(a.x,b.x,j%1), y=a.y;
    hedef.set((x-GENISLIK/2)*OLCEK,0.11,Z_BAS+y*OLCEK);
    renk.setRGB(data[a.piksel]/255,data[a.piksel+1]/255,data[a.piksel+2]/255).lerp(beyaz,0.35);
    const etkin=!bitti || i%2===0;
    odaklar[i].set(x,y,etkin ? 1 : 0,bitti ? YUKSEKLIK+14 : y+3);
    return etkin;
  }
  return {dolgu,tara};
}

// Kesintisiz şerit, çok sayıda üst üste binen ışık noktasının yerini alır.
function izSeridiEkle(noktalar,p,renk,kapali,veri){
  const {konum,renkler,zamanlar,kenarlar,indeks}=veri;
  const ilk=zamanlar.length;
  const son=noktalar.length-1;
  const yarimGen=0.42;
  noktalar.forEach((nokta,i)=>{
    const once=noktalar[i-1] ?? noktalar[kapali ? son-1 : 0];
    const sonra=noktalar[i+1] ?? noktalar[kapali ? 1 : son];
    const dx=sonra.x-once.x, dz=sonra.z-once.z;
    const gen=yarimGen/Math.max(0.001,Math.hypot(dx,dz));
    const an=p.basla+(p.bitis-p.basla)*i/son;
    for(const taraf of [-1,1]){
      konum.push(nokta.x-dz*gen*taraf,0.12,nokta.z+dx*gen*taraf);
      renkler.push(renk.r,renk.g,renk.b);
      zamanlar.push(an); kenarlar.push(taraf);
    }
    if(i<son){
      const a=ilk+i*2;
      indeks.push(a,a+1,a+2,a+1,a+3,a+2);
    }
  });
}

export function isikYazisiKur(THREE) {
  const veri={konum:[],renkler:[],zamanlar:[],kenarlar:[],indeks:[]};
  const beyaz=new THREE.Color(0xf2f7ff), kirmizi=new THREE.Color(0xff1731);
  const yollar=rotalar.map((rota,i)=>{
    const metin=i>=METIN_BAS, renk=i===5 ? kirmizi : beyaz;
    const basla=metin ? 3.5+(i-METIN_BAS)*0.39 : i*0.12;
    const sure=metin ? 1.25 : 3.5;
    const parcalar=rota.match(/M[^M]+/g).map(d=>{
      const yol=document.createElementNS('http://www.w3.org/2000/svg','path');
      yol.setAttribute('d',d);
      return {yol,uzunluk:yol.getTotalLength(),kapali:d.endsWith('Z')};
    });
    const atlama=0.09;
    const cizimSuresi=sure-atlama*(parcalar.length-1);
    const toplam=parcalar.reduce((n,p)=>n+p.uzunluk,0);
    let an=basla;
    return parcalar.map(({yol,uzunluk,kapali})=>{
      const bitis=an+cizimSuresi*uzunluk/toplam;
      const adet=Math.max(2,Math.ceil(uzunluk/4)+1);
      const noktalar=Array.from({length:adet},(_,j)=>{
        const p=yol.getPointAtLength(uzunluk*j/(adet-1));
        return new THREE.Vector3((p.x-(metin?113.5:232))*OLCEK,0.115,p.y*OLCEK+Z_BAS);
      });
      const parca={noktalar,basla:an,bitis,renk};
      izSeridiEkle(noktalar,parca,renk,kapali,veri);
      an=bitis+atlama;
      return parca;
    });
  });
  const geometri=new THREE.BufferGeometry();
  geometri.setAttribute('position',new THREE.Float32BufferAttribute(veri.konum,3));
  geometri.setAttribute('color',new THREE.Float32BufferAttribute(veri.renkler,3));
  geometri.setAttribute('an',new THREE.Float32BufferAttribute(veri.zamanlar,1));
  geometri.setAttribute('kenar',new THREE.Float32BufferAttribute(veri.kenarlar,1));
  geometri.setIndex(veri.indeks);
  const uniforms={saat:{value:0},guc:{value:0}};
  const malzeme=new THREE.ShaderMaterial({uniforms,vertexColors:true,transparent:true,
    side:THREE.DoubleSide,forceSinglePass:true,blending:THREE.AdditiveBlending,depthWrite:false,
    vertexShader:`attribute float an,kenar; varying vec3 vRenk; varying vec2 vIz;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        vRenk=color; vIz=vec2(an,kenar);
      }`,
    fragmentShader:`uniform float saat,guc; varying vec3 vRenk; varying vec2 vIz;
      void main(){
        float yas=saat-vIz.x;
        float birikim=smoothstep(-0.02,0.02,yas);
        float d=abs(vIz.y);
        float iz=0.72*(1.0-smoothstep(0.10,0.40,d))+0.26*(1.0-smoothstep(0.0,1.0,d));
        gl_FragColor=vec4(vRenk*guc*birikim*iz,1.0);
      }`});
  const cizgi=new THREE.Mesh(geometri,malzeme);
  cizgi.renderOrder=3;
  const odaklar=rotalar.map(()=>new THREE.Vector4());
  const {dolgu,tara}=dolguKur(THREE,odaklar,uniforms.guc,beyaz);
  const iz=new THREE.Group();
  iz.add(cizgi,dolgu);
  iz.visible=false;
  function hedefle(i,t,hedef,renk){
    if(t>=DOLGU_BASLA) return tara(i,t,hedef,renk);
    const parcalar=yollar[i];
    const p=parcalar.find(p=>t<=p.bitis) || parcalar[parcalar.length-1];
    const son=p.noktalar.length-1;
    const adim=THREE.MathUtils.clamp((t-p.basla)/(p.bitis-p.basla),0,1)*son;
    const j=Math.floor(adim);
    hedef.copy(p.noktalar[j]).lerp(p.noktalar[Math.min(j+1,son)],adim-j);
    renk.copy(p.renk);
    return t>=p.basla && t<=p.bitis;
  }
  function guncelle(t,guc){
    iz.visible=guc>0.001;
    dolgu.visible=t>=DOLGU_BASLA;
    uniforms.saat.value=t;
    uniforms.guc.value=guc;
  }
  return {iz,guncelle,hedefle};
}
