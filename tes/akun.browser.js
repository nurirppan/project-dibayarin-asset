// Uji penyimpanan di akun: beberapa browser terpisah pakai satu server akun tiruan. Butuh Playwright.
// node tes/akun.browser.js [baru|dua|pindah|bentrok|putus|celah|tanpa|hp|lain], tanpa nama = semua.
const {chromium,devices}=require('playwright'),fs=require('fs'),A=require('assert/strict'),path=require('path');
const url='file://'+path.join(__dirname,'../index.html'),out=(process.env.FOTO||fs.mkdtempSync(require('os').tmpdir()+'/dibayarin-'))+'/';
const T0=Date.now(),B=process.argv[2]||'semua',main=x=>B==='semua'||B===x,KUNCI='dibayarin-aset-v1',UID='u_tes';
let lulus=0;const gagal=[],eror=[];
const cek=async(nama,f)=>{try{await f();lulus++;console.log('  ok   '+nama)}catch(e){gagal.push(nama);console.log('  GAGAL '+nama+'\n        '+String(e.stack||e).split('\n').slice(0,14).join('\n        '))}};
const klon=o=>JSON.parse(JSON.stringify(o)),objek=x=>x&&typeof x==='object'&&!Array.isArray(x),lebur=(a,p)=>{const o=objek(a)?{...a}:{};for(const[k,v]of Object.entries(p))o[k]=objek(v)?lebur(o[k],v):v;return o};
const punya=(t,...x)=>{for(const y of x)A.ok(t.replace(/\s+/g,' ').includes(y),`"${y}" nggak ada di: ${t.replace(/\s+/g,' ').slice(0,400)}`)};
const tunggu=async(f,apa,ms=3000)=>{const t=Date.now();for(;;){let r;try{r=await f()}catch(e){r=null}if(r)return r;if(Date.now()-t>ms)throw Error('Kelamaan nunggu: '+apa);await new Promise(r=>setTimeout(r,25))}};

// Server: aturan mainnya ngikutin penyimpanan akun yang asli
class Akun{
  constructor(isi={}){this.dok=klon(isi);this.hlm=new Set();this.tulis=[];this.gagal=null;this.jeda=12;this.tahan=null;this.salinan=false}
  async terima(op,p,data){
    await new Promise(r=>setTimeout(r,this.jeda));if(op!=='get'&&this.tahan)await this.tahan;
    const g=typeof this.gagal==='function'?this.gagal(op,p,data):this.gagal;this.tulis.push([op,p,klon(data??null),g||'ok']);if(g)return{gagal:g};
    const n=p.split('/');if(!p.startsWith(`data/users/${UID}/`)||n.length!==4)return{gagal:'invalid_argument'};
    if(op==='get')return this.salinan?{ada:false,cache:true}:{ada:n[3]in this.dok,data:this.dok[n[3]]};
    if(!objek(data)||JSON.stringify(data).length>262144)return{gagal:'invalid_argument'};
    if(op==='update'&&!(n[3]in this.dok))return{gagal:'invalid_argument'};
    this.dok[n[3]]=klon(op==='set'?data:lebur(this.dok[n[3]],data));await this.siar();return{};
  }
  async siar(){await Promise.all([...this.hlm].map(h=>h.evaluate(d=>window.__segar?.(d),this.dok).catch(()=>{})))}
  get utama(){return this.dok.utama||{}}
  isi(k){return Object.values(this.utama[k]||{}).filter(Boolean)}
}
// Bagian di dalam halaman: claude.use('db') dan claude.use('user')
const TIRUAN=o=>{
  const beku=x=>{if(x&&typeof x==='object'){Object.freeze(x);Object.values(x).forEach(beku)}return x},obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
  const lebur=(a,p)=>{const r=obj(a)?{...a}:{};for(const[k,v]of Object.entries(p))r[k]=obj(v)?lebur(r[k],v):v;return r};
  let dok=null,dariSalinan=true;const jalan=[],dengar=new Set();
  const potret=()=>{let d=structuredClone(dok);for(const[op,id,x]of jalan)d[id]=op==='set'?structuredClone(x):lebur(d[id],x);
    const docs=Object.keys(d).sort().map(id=>({id,exists:true,data:()=>beku(structuredClone(d[id])),metadata:{fromCache:dariSalinan,hasPendingWrites:!!jalan.length}}));
    return{docs,size:docs.length,empty:!docs.length,docChanges:()=>[],metadata:{fromCache:dariSalinan,hasPendingWrites:!!jalan.length}}};
  const kabar=()=>{if(dok)for(const[f]of dengar)f(potret())};
  window.__segar=d=>{dok=d;dariSalinan=false;kabar()};window.__putus=k=>{for(const x of[...dengar]){dengar.delete(x);x[1]?.({code:k,message:'x'})}};
  const kirim=async(op,p,data)=>{const r=await window.__akun(op,p,data===undefined?null:structuredClone(data));if(r.gagal)throw{code:r.gagal,message:'tiruan'};return r};
  const ref=p=>{const id=p.split('/').pop(),tulis=op=>async x=>{const j=[op,id,structuredClone(x)];jalan.push(j);queueMicrotask(kabar);try{await kirim(op,p,x)}finally{jalan.splice(jalan.indexOf(j),1);kabar()}};
    return{id,path:p,set:tulis('set'),update:tulis('update'),async get(){const r=await kirim('get',p);return{id,exists:r.ada,data:()=>beku(r.data),metadata:{fromCache:!!r.cache,hasPendingWrites:false}}}}};
  const db={collection(k){if(k.split('/').length%2===0)throw TypeError('jumlah bagian salah');return{path:k,doc:id=>ref(k+'/'+id),onSnapshot(f,g){const x=[f,g];dengar.add(x);
    if(o.salinan){dok=o.salinan;setTimeout(kabar)}setTimeout(async()=>{if(!o.nggakJawab)window.__segar(await window.__semua())},o.lama??20);return()=>dengar.delete(x)}}}};
  const user={id:async()=>o.uid??'u_tes',can:async()=>o.bolehTulis??true};
  const nihil=()=>o.gantung?new Promise(()=>{}):null;
  window.claude={use:async n=>o.gantung||o.tanpa?nihil():{db:o.telat?new Promise(r=>setTimeout(()=>r(db),o.telat)):db,user}[n]??null,
    ...(o.segar?{hot:{snapshot(f){window.__snap=f},ready(f){f(JSON.parse(sessionStorage.__d||'{}'))}}}:{})};
  new MutationObserver(()=>{if(document.body?.textContent.includes('4 dari 11'))window.__contohKelihatan=true}).observe(document,{childList:true,subtree:true});
};
(async()=>{
  const b=await chromium.launch();
  const buka=async(akun,o={})=>{
    const c=o.c||await b.newContext({...(o.hp?devices[o.hp]:{viewport:{width:o.w||1280,height:o.h||800}}),colorScheme:o.skema||'light',locale:'id-ID',timezoneId:'Asia/Jakarta'});
    const p=await c.newPage();p.setDefaultTimeout(4000);
    if(o.jamPalsu)await p.clock.install({time:new Date('2026-12-22T10:00:00+07:00')});else await p.clock.setFixedTime(new Date('2026-12-22T10:00:00+07:00'));
    p.on('pageerror',e=>eror.push((o.nama||'')+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('ERR_'))eror.push((o.nama||'')+' [console] '+m.text())});
    await p.exposeFunction('__akun',(op,q,d)=>akun.terima(op,q,d));await p.exposeFunction('__semua',()=>akun.dok);
    if(o.lokal)await p.addInitScript(([k,v])=>{if(!sessionStorage.__isi){sessionStorage.__isi=1;localStorage.setItem(k,v)}},[KUNCI,JSON.stringify(o.lokal)]);
    if(o.sebelum)await p.addInitScript(o.sebelum);
    await p.addInitScript(TIRUAN,o);akun.hlm.add(p);p.on('close',()=>akun.hlm.delete(p));
    await p.goto(url+(o.hash||''));if(!o.jamPalsu&&!o.jangan)await p.waitForSelector('#isi h1');
    p.teks=s=>p.locator(s).innerText();p.ke=async h=>{await p.click(`#nav a[href="#${h}"]`);await p.waitForTimeout(50)};p.foto=n=>p.screenshot({path:out+n+'.png'});
    p.simpanan=()=>p.evaluate(()=>Object.fromEntries(Object.entries(localStorage)));
    p.tagihan=async(n,j)=>{await p.ke('beranda');await p.click('.tb, .hero .b:has-text("Tambah tagihan")');await p.fill('#tb-nama',n);await p.fill('#tb-jumlah',j);await p.press('#tb-jumlah','Enter')};
    p.aset=async(n,j)=>{await p.ke('aset');await p.click('.band .b:has-text("Tambah aset")');await p.fill('#as-nama',n);await p.fill('#as-masuk',j);await p.click('#dlg .b:has-text("Simpan")')};
    return p;
  };
  // data milik orangnya, bentuk simpanan versi lama di browser
  const milik=(x='')=>({v:1,contoh:false,batas:5,langkah:0,cek:{'2026-11':{masuk:8e6,keluar:55e5,nm:0,nk:0,pasif:2e5,tutup:1}},target:[{id:'t1'+x,jenis:'tabungan',nama:'',tuju:24e6,awal:0,kini:0,tahun:2026}],
    tagihan:[{id:'b1'+x,nama:'Internet'+x,jumlah:35e4},{id:'b2'+x,nama:'Listrik'+x,jumlah:2e5}],aset:[{id:'s1'+x,nama:'SBN'+x,jenis:'sbn',nilai:4e7,utang:0,masuk:21e4,keluar:0,jam:0}],catat:[{id:'n1'+x,tgl:'2026-12-20',arah:'keluar',ket:'bakso'+x,jumlah:2e4},{id:'n0'+x,tgl:'2026-11-03',arah:'keluar',ket:'bensin'+x,jumlah:5e4}]});
  const kamar=s=>{const peta=a=>Object.fromEntries(a.map(({id,...y})=>[id,y])),d={utama:{v:1,batas:s.batas,langkah:s.langkah,cek:s.cek,target:peta(s.target),tagihan:peta(s.tagihan),aset:peta(s.aset)}};for(const{id,...c}of s.catat)(d['catat-'+c.tgl.slice(0,7)]??={isi:{}}).isi[id]=c;return d};
  const kerja=[];const bagian=(n,f)=>{if(main(n))kerja.push(f())};

  bagian('baru',()=>cek('akun baru: contoh nggak ikut disimpan, data sendiri masuk akun dan kebuka lagi',async()=>{
    const akun=new Akun(),p=await buka(akun,{nama:'baru'});
    punya(await p.teks('#tanda'),'Ini data contoh');punya(await p.teks('.kaki'),'Data contoh ini nggak disimpan ke akunmu');
    await p.tagihan('Coba coba','9rb');await p.waitForTimeout(80);A.deepEqual(akun.dok,{});A.equal(akun.tulis.length,0);
    await p.click('text=Mulai dengan dataku');punya(await p.teks('#isi'),'Langkah 1 dari 3');A.deepEqual(akun.dok,{});
    await p.check('#jt-tabungan');await p.fill('#tg-tuju','24jt');await p.click('#frm-mulai .b:has-text("Lanjut")');await tunggu(()=>akun.isi('target').length===1,'target masuk akun');A.equal(akun.utama.langkah,2);
    await p.fill('#pr-0','350rb');await p.fill('#pr-1','200rb');await p.click('#frm-mulai .b:has-text("Lanjut")');await p.fill('#as-nama','SBN');await p.fill('#as-masuk','210rb');await p.click('#frm-mulai .b:has-text("Simpan aset ini")');await p.click('#frm-mulai .b:has-text("Selesai")');
    await tunggu(async()=>(await p.teks('.kaki')).includes('Tersimpan di akun Claude kamu.'),'status tersimpan');
    A.equal(akun.isi('tagihan').length,2);A.equal(akun.isi('aset')[0].masuk,21e4);A.equal(akun.utama.langkah,0);A.ok(!JSON.stringify(akun.dok).includes('Coba coba'));
    A.deepEqual(await p.simpanan(),{},'nggak ada data uang yang ketinggalan di browser');
    await p.click('#tb-data');punya(await p.teks('#dlg'),'di akun Claude kamu','HP atau laptop mana pun','Kalau halaman ini dihapus dari Claude');await p.foto('akun-cadangan');await p.press('body','Escape');
    const n=akun.tulis.length;await p.reload();await p.waitForSelector('#isi h1');punya(await p.teks('#isi'),'1 dari 2 tagihan udah dibayarin aset');A.equal(await p.evaluate(()=>!!window.__contohKelihatan),false,'contoh sempat kelihatan');
    await p.waitForTimeout(150);A.equal(akun.tulis.length,n,'buka halaman nggak boleh nulis apa-apa');await p.foto('akun-beranda');
    await p.context().close();
  }));

  bagian('dua',()=>cek('HP dan laptop: ubahan langsung nyambung, nggak saling nimpa, dan ketikan aman',async()=>{
    const akun=new Akun(kamar(milik())),l=await buka(akun,{nama:'laptop'}),h=await buka(akun,{nama:'hp',w:390,h:780});
    A.equal(await h.teks('h1'),await l.teks('h1'));
    await h.tagihan('Air','80rb');await tunggu(async()=>(await l.teks('.wall')).includes('Air'),'tagihan dari HP muncul di laptop');
    akun.jeda=120;await Promise.all([l.aset('Deposito','45rb'),h.tagihan('Pulsa','60rb')]);akun.jeda=12;await tunggu(()=>akun.isi('aset').length===2&&akun.isi('tagihan').length===4,'dua ubahan barengan sama-sama masuk');
    // lagi ngetik di laptop waktu HP nyimpan
    await l.ke('catatan');await h.ke('catatan');await l.click('#q');await l.keyboard.type('kopi 25');
    await h.fill('#q','parkir 5rb');await h.click('#frm-cepat .b');await tunggu(()=>Object.keys(akun.dok['catat-2026-12'].isi).length===2,'catatan HP masuk');await l.waitForTimeout(120);
    A.equal(await l.inputValue('#q'),'kopi 25');A.equal(await l.evaluate(()=>document.activeElement.id),'q');await l.keyboard.type('rb');await l.click('#frm-cepat .b');
    await tunggu(()=>Object.keys(akun.dok['catat-2026-12'].isi).length===3,'catatan laptop masuk');for(const p of[l,h])await tunggu(async()=>{const t=await p.teks('#daftar');return['kopi','parkir','bakso'].every(x=>t.includes(x))},'semua catatan kelihatan');A.equal(await h.evaluate(()=>document.activeElement.id),'q','kursor HP tetap di kolomnya');A.equal(await h.inputValue('#q-tgl'),'2026-12-22');
    // ketikan yang belum dikirim tetap ada walau kolomnya udah nggak aktif
    await l.fill('#q','sate 30rb');await l.press('#q','Tab');await l.evaluate(()=>document.activeElement.blur());await l.waitForTimeout(550);await h.fill('#q','tol 12rb');await h.click('#frm-cepat .b');await tunggu(async()=>(await l.teks('#daftar')).includes('tol'),'catatan tol muncul');A.equal(await l.inputValue('#q'),'sate 30rb');
    // urungkan di laptop nggak ngebatalin ubahan HP
    await l.ke('beranda');await l.click('.wall button:has-text("Air")');await l.click('#dlg .b:has-text("Hapus")');await tunggu(()=>!akun.isi('tagihan').some(b=>b.nama==='Air'),'air kehapus');
    await h.aset('Emas','0');await tunggu(()=>akun.isi('aset').length===3,'emas dari HP');await l.click('#toast button');await tunggu(()=>akun.isi('tagihan').some(b=>b.nama==='Air'),'air balik');A.equal(akun.isi('aset').length,3);
    await tunggu(async()=>(await h.ke('beranda'),(await h.teks('.wall')).includes('Air')),'air balik di HP');
    // jendela kebuka di laptop, tagihannya dihapus di HP
    await l.click('.wall button:has-text("Pulsa")');await h.click('.wall button:has-text("Pulsa")');await h.click('#dlg .b:has-text("Hapus")');await tunggu(()=>!akun.isi('tagihan').some(b=>b.nama==='Pulsa'),'pulsa kehapus');await l.waitForTimeout(80);
    A.equal(await l.inputValue('#tb-nama'),'Pulsa');await l.click('#dlg .b:has-text("Hapus")');A.equal(await l.locator('#dlg[open]').count(),0);
    // hapus semua, lalu diurungkan
    await l.click('#tb-data');await l.click('text=Hapus semua data');punya(await l.teks('#dt-hapus'),'di akunmu bakal dihapus, termasuk yang tampil di perangkat lain');await l.click('#dlg .b:has-text("Hapus semua")');
    await tunggu(async()=>(await h.teks('#isi')).includes('Langkah 1 dari 3'),'HP ikut kosong');await tunggu(()=>!['Internet','SBN','kopi','bakso','Listrik'].some(x=>JSON.stringify(akun.dok).includes(x)),'isi beneran hilang dari akun');
    await l.click('#toast button');await tunggu(async()=>(await h.teks('#isi')).includes('Internet'),'semua balik di HP');await tunggu(()=>akun.isi('aset').length===3&&Object.values(akun.dok['catat-2026-12'].isi).filter(Boolean).length===4&&Object.values(akun.dok['catat-2026-11'].isi).filter(Boolean).length===1,'semua balik di akun');await tunggu(async()=>!Object.keys(await l.simpanan()).length,'titipan laptop habis');
    A.deepEqual(await l.simpanan(),{});await l.context().close();await h.context().close();
  }));

  bagian('pindah',()=>cek('data lama di browser pindah ke akun, juga kalau keputus di tengah jalan',async()=>{
    const akun=new Akun();akun.jeda=60;const p=await buka(akun,{nama:'pindah',lokal:milik()});
    punya(await p.teks('#isi'),'1 dari 2 tagihan udah dibayarin aset');await tunggu(async()=>(await p.teks('#toast')).includes('Data dari browser ini udah pindah ke akunmu.'),'kabar pindahan');
    A.deepEqual(akun.dok,kamar(milik()));A.deepEqual(await p.simpanan(),{});await p.context().close();
    const a2=new Akun();a2.gagal=(op,q)=>q.includes('catat-')?'unavailable':null;const q=await buka(a2,{nama:'keputus',lokal:milik()});
    await tunggu(()=>a2.dok.utama&&a2.tulis.some(t=>t[3]!=='ok'),'sebagian masuk');const s=await q.simpanan();A.ok(s[KUNCI],'data asli jangan dihapus dulu');A.ok(Object.keys(s).some(k=>k.includes('titipan')));
    const c=q.context();await q.close();a2.gagal=null;const r=await buka(a2,{nama:'lanjutan',c});await tunggu(()=>a2.dok['catat-2026-11']&&a2.dok['catat-2026-12'],'sisanya nyusul');
    A.deepEqual(a2.dok,kamar(milik()));await tunggu(async()=>!Object.keys(await r.simpanan()).length,'browser bersih');A.equal(await r.teks('#tanda'),'');await c.close();
  }));

  bagian('bentrok',()=>cek('akun dan browser sama-sama ada isi: ditanya dulu, bisa digabung atau dibuang',async()=>{
    const akun=new Akun(kamar(milik())),p=await buka(akun,{nama:'bentrok',lokal:milik('X')});
    punya(await p.teks('#tanda'),'Browser ini masih nyimpen data yang belum masuk akunmu: 1 target, 2 tagihan, 1 aset, 2 catatan.');punya(await p.teks('.wall'),'Internet');A.ok(!(await p.teks('.wall')).includes('InternetX'));A.equal(akun.tulis.length,0);await p.foto('akun-sisa');
    await p.tagihan('Tambahan','10rb');await tunggu(()=>akun.isi('tagihan').length===3,'ubahan biasa tetap jalan');A.ok((await p.simpanan())[KUNCI],'data lama jangan ketimpa');
    await p.click('text=Gabungin ke akun');await tunggu(()=>akun.isi('tagihan').length===5&&akun.isi('aset').length===2&&akun.dok['catat-2026-11'].isi.n0X,'gabungan masuk');A.equal(await p.teks('#tanda'),'');await tunggu(async()=>!(await p.simpanan())[KUNCI],'browser bersih');
    await p.click('#toast button');await tunggu(()=>akun.isi('tagihan').length===3&&akun.isi('aset').length===1,'urungkan gabungan');punya(await p.teks('#tanda'),'belum masuk akunmu');A.ok((await p.simpanan())[KUNCI]);
    await p.click('#tanda .b:has-text("Buang")');A.equal(await p.teks('#tanda'),'');A.ok(!(await p.simpanan())[KUNCI]);await p.click('#toast button');punya(await p.teks('#tanda'),'belum masuk akunmu');A.ok((await p.simpanan())[KUNCI]);await p.context().close();
    const q=await buka(new Akun(kamar(milik())),{nama:'kembar',lokal:milik()});await q.waitForTimeout(60);A.equal(await q.teks('#tanda'),'');await tunggu(async()=>!Object.keys(await q.simpanan()).length,'salinan kembar dibersihkan');await q.context().close();
    const k=await buka(new Akun(kamar(milik())),{nama:'sisa kecil',lokal:milik('X'),w:360,h:700,skema:'dark'});A.ok(await k.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await k.foto('akun-sisa-hp');await k.context().close();
  }));

  bagian('putus',()=>Promise.all([
    cek('koneksi putus: ubahan dititip, dikabarin, dan nyusul masuk walau tabnya ditutup',async()=>{
      const akun=new Akun(kamar(milik())),p=await buka(akun,{nama:'putus'});akun.gagal='unavailable';
      await p.tagihan('Waktu putus','15rb');punya(await p.teks('.wall'),'Waktu putus');punya(await p.teks('.kaki'),'Menyimpan ke akunmu');await tunggu(async()=>(await p.teks('#tanda')).includes('Perubahan terakhir belum masuk akunmu, tapi masih aman di browser ini. Dicoba lagi otomatis.'),'kabar gagal',6000);await p.foto('akun-putus');
      await p.tagihan('Kedua','16rb');await p.waitForTimeout(150);akun.gagal=null;await p.click('text=Coba sekarang');await tunggu(()=>akun.isi('tagihan').length===4,'nyusul masuk');await tunggu(async()=>await p.teks('#tanda')==='','kabar hilang');punya(await p.teks('.kaki'),'Tersimpan di akun');
      akun.gagal='unavailable';await p.tagihan('Sebelum ditutup','17rb');await tunggu(async()=>Object.keys(await p.simpanan()).some(k=>k.includes('titipan')),'dititip');const c=p.context();await p.close();akun.gagal=null;
      await akun.terima('update',`data/users/${UID}/utama`,{tagihan:{hp:{nama:'Dari HP',jumlah:5e3}}});
      const q=await buka(akun,{nama:'balik',c});punya(await q.teks('.wall'),'Sebelum ditutup','Dari HP');await tunggu(()=>akun.isi('tagihan').length===6,'titipan masuk akun');A.deepEqual(await q.simpanan(),{});await c.close();
    }),
    cek('ditolak akun: nggak ngulang terus, dikabarin, dan bisa diunduh',async()=>{
      for(const[kode,kata]of[['invalid_argument','Akunmu nolak simpanan ini. Perubahan terakhir belum masuk akunmu, tapi masih aman di browser ini. Unduh cadangan biar nggak hilang.'],['quota_exceeded','Tempat simpan di akunmu penuh. Perubahan terakhir belum masuk'],['revoked','Sambungan ke akunmu putus. Perubahan terakhir belum masuk akunmu, tapi masih aman di browser ini. Muat ulang halaman']]){
        const akun=new Akun(kamar(milik())),p=await buka(akun,{nama:kode});akun.gagal=kode;await p.tagihan('Ditolak','15rb');await tunggu(async()=>(await p.teks('#tanda')).includes(kata),kode,7000);const n=akun.tulis.length;A.ok(n<=5,n+' kali');punya(await p.teks('.wall'),'Ditolak');A.ok(Object.keys(await p.simpanan()).some(k=>k.includes('titipan')));await p.waitForTimeout(300);A.equal(akun.tulis.length,n);await p.context().close();
      }
    }),
    cek('langganan putus di tengah jalan: nyambung lagi sendiri, atau dikabarin',async()=>{
      const akun=new Akun(kamar(milik())),p=await buka(akun,{nama:'langganan',jamPalsu:true});await p.clock.runFor(100);await p.waitForSelector('#isi h1');await p.evaluate(()=>window.__putus('unavailable'));akun.dok.utama.tagihan.b9={nama:'Pas putus',jumlah:1e3};A.ok(!(await p.teks('.wall')).includes('Pas putus'));await p.clock.runFor(6000);await tunggu(async()=>(await p.teks('.wall')).includes('Pas putus'),'nyambung lagi');A.equal(await p.teks('#tanda'),'');
      await p.evaluate(()=>window.__putus('revoked'));punya(await p.teks('#tanda'),'Sambungan ke akunmu putus. Muat ulang halaman');await p.context().close();
    })]));

  bagian('celah',()=>Promise.all([
    cek('catatan pertama bulan ini dibikin barengan di dua perangkat: dua-duanya selamat',async()=>{
      const s=milik();s.catat=[];const akun=new Akun(kamar(s)),a=await buka(akun,{nama:'barengan a',hash:'#catatan'}),b2=await buka(akun,{nama:'barengan b',hash:'#catatan'});akun.jeda=250;
      await a.fill('#q','kopi 25rb');await b2.fill('#q','parkir 5rb');await Promise.all([a.click('#frm-cepat .b'),b2.click('#frm-cepat .b')]);
      const ket=()=>Object.values(akun.dok['catat-2026-12']?.isi||{}).filter(Boolean).map(c=>c.ket).sort().join();
      await tunggu(()=>akun.tulis.filter(t=>t[0]==='set'&&t[3]==='ok').length===2,'dua perangkat sama-sama bikin dokumennya');await tunggu(()=>ket()==='kopi,parkir','yang ketimpa dikirim ulang',8000);
      for(const p of[a,b2])await tunggu(async()=>{const t=await p.teks('#daftar');return t.includes('kopi')&&t.includes('parkir')},'kelihatan di dua-duanya');
      const n=akun.tulis.length;await a.waitForTimeout(3300);A.ok(akun.tulis.slice(n).every(t=>t[0]==='get'),'nggak nulis lagi');await a.context().close();await b2.context().close();
    }),
    cek('catatan yang keburu dihapus nggak hidup lagi waktu dicek ulang',async()=>{
      const s=milik();s.catat=[];const akun=new Akun(kamar(s)),p=await buka(akun,{nama:'hapus cepat',hash:'#catatan'});await p.fill('#q','kopi 25rb');await p.click('#frm-cepat .b');await tunggu(()=>akun.dok['catat-2026-12'],'masuk');await p.click('#toast button');
      await tunggu(()=>Object.values(akun.dok['catat-2026-12'].isi).every(x=>x===null),'kehapus');await p.waitForTimeout(3400);A.ok(Object.values(akun.dok['catat-2026-12'].isi).every(x=>x===null));A.ok(akun.tulis.some(t=>t[0]==='get'));await p.context().close();
    }),
    cek('salinan lama di perangkat bilang kosong: catatan sebulan di akun nggak ketimpa',async()=>{
      const akun=new Akun(kamar(milik())),lamaDok={utama:kamar(milik()).utama},p=await buka(akun,{nama:'salinan bohong',salinan:lamaDok,nggakJawab:true,jamPalsu:true,jangan:true,hash:'#catatan'});akun.salinan=true;
      await p.clock.runFor(200);await p.waitForSelector('#q');await p.fill('#q','kopi 25rb');await p.click('#frm-cepat .b');await p.clock.runFor(500);A.equal(akun.tulis.length,0);
      await p.clock.runFor(10000);await tunggu(()=>akun.tulis.length>0,'mulai dicoba');A.ok(akun.tulis.every(t=>t[0]==='get'),'jangan bikin dokumen baru dari salinan lama');await p.clock.runFor(8500);punya(await p.teks('#tanda'),'Perubahan terakhir belum masuk akunmu, tapi masih aman di browser ini. Dicoba lagi otomatis.');
      akun.salinan=false;await p.evaluate(()=>document.querySelector('[data-a=kirim]')?.click());await tunggu(()=>Object.keys(akun.dok['catat-2026-12'].isi).length===2,'kopi nyusul, bakso tetap ada');A.ok(akun.tulis.every(t=>t[0]!=='set'));punya(await p.teks('#daftar'),'kopi','bakso');await p.context().close();
    }),
    cek('yang kebaca cuma salinan lama: dikabarin setelah 10 detik, ubahan tetap dikirim',async()=>{
      const akun=new Akun(kamar(milik())),p=await buka(akun,{nama:'basi',salinan:kamar(milik()),nggakJawab:true,jamPalsu:true,jangan:true});await p.clock.runFor(300);await p.waitForSelector('.wall');A.equal(await p.teks('#tanda'),'');punya(await p.teks('.kaki'),'Ngecek data terbaru');
      await p.clock.runFor(10000);punya(await p.teks('#tanda'),'Data terbaru dari akunmu belum kebaca, jadi yang tampil mungkin belum yang paling baru.');await p.foto('akun-basi');await p.tagihan('Tetap dikirim','15rb');await tunggu(()=>akun.isi('tagihan').length===3,'dikirim');
      await akun.siar();await tunggu(async()=>await p.teks('#tanda')==='','kabarnya hilang');punya(await p.teks('.kaki'),'Tersimpan di akun');await p.context().close();
    }),
    cek('kiriman lambat: dikabarin setelah 8 detik, hilang sendiri kalau udah sampai',async()=>{
      const akun=new Akun(kamar(milik())),p=await buka(akun,{nama:'lambat',jamPalsu:true,jangan:true});await p.clock.runFor(300);await p.waitForSelector('.wall');let lepas;akun.tahan=new Promise(r=>lepas=r);await p.tagihan('Lambat','15rb');
      await p.clock.runFor(5000);A.equal(await p.teks('#tanda'),'');punya(await p.teks('.kaki'),'Menyimpan ke akunmu');await p.clock.runFor(4000);punya(await p.teks('#tanda'),'belum masuk akunmu, tapi masih aman');lepas();akun.tahan=null;await tunggu(async()=>await p.teks('#tanda')==='','kabarnya hilang');punya(await p.teks('.kaki'),'Tersimpan di akun');
      await p.tagihan('Cepat','16rb');await tunggu(()=>akun.isi('tagihan').length===4,'masuk');await p.clock.runFor(9000);A.equal(await p.teks('#tanda'),'');await p.context().close();
    })]));

  bagian('tanpa',()=>Promise.all([
    cek('akun nggak ada: pakai browser dulu, lalu pindah begitu kebaca',async()=>{
      const akun=new Akun(),p=await buka(akun,{nama:'tanpa',tanpa:true});punya(await p.teks('#tanda'),'Akunmu belum kebaca dari sini, jadi yang tampil data contoh');punya(await p.teks('.kaki'),'di browser ini dulu');
      await p.click('text=Mulai dengan dataku');await p.check('#jt-tabungan');await p.fill('#tg-tuju','12jt');await p.click('#frm-mulai .b:has-text("Lanjut")');await p.click('text=Lewati');await p.click('text=Belum punya aset');punya(await p.teks('#tanda'),'Perubahan disimpan di browser ini dulu');A.equal(JSON.parse((await p.simpanan())[KUNCI]).target.length,1);await p.foto('akun-tanpa');
      const c=p.context();await p.close();const q=await buka(akun,{nama:'kebaca',c});await tunggu(()=>akun.isi('target').length===1,'pindah');await tunggu(async()=>!(await q.simpanan())[KUNCI],'bersih');A.equal(await q.teks('#tanda'),'');await c.close();
    }),
    cek('cuma boleh lihat: datanya di browser, nggak nyoba nulis ke akun',async()=>{const akun=new Akun(),p=await buka(akun,{nama:'lihat',bolehTulis:false});punya(await p.teks('#tanda'),'Akunmu belum kebaca');A.equal(akun.tulis.length,0);await p.context().close()}),
    cek('akun kelamaan jawab: 10 detik lalu pakai browser, dan nyusul kalau udah kebaca',async()=>{
      const akun=new Akun(kamar(milik())),p=await buka(akun,{nama:'gantung',jamPalsu:true,telat:14000});await p.clock.runFor(1500);punya(await p.teks('#isi'),'Ngambil datamu dari akun');A.equal(await p.locator('#nav').isVisible(),false);A.equal(await p.locator('#tb-data').isVisible(),false);await p.foto('akun-muat');const tinggi=()=>p.evaluate(()=>document.getElementById('isi').getBoundingClientRect().top+scrollY),t0=await tinggi();
      await p.clock.runFor(9000);punya(await p.teks('#tanda'),'Akunmu belum kebaca');punya(await p.teks('h1'),'4 dari 11');await p.clock.runFor(4000);await tunggu(async()=>(await p.teks('.wall')).includes('Internet'),'data akun muncul');A.equal(await p.teks('#tanda'),'');A.equal(await tinggi(),t0,'kepala halaman loncat');A.equal(akun.tulis.length,0);await p.context().close();
      const g=await buka(akun,{nama:'gantung selamanya',jamPalsu:true,gantung:true});await g.clock.runFor(10500);punya(await g.teks('#tanda'),'Akunmu belum kebaca');await g.context().close();
    }),
    cek('salinan lama tampil duluan: ubahan nunggu kepastian, nggak ada yang ketimpa',async()=>{
      const baru=milik();baru.tagihan.push({id:'b7',nama:'Dari HP tadi',jumlah:11e4});const akun=new Akun(kamar(baru)),p=await buka(akun,{nama:'salinan',salinan:kamar(milik()),nggakJawab:true});
      punya(await p.teks('.kaki'),'Ngecek data terbaru');A.ok(!(await p.teks('.wall')).includes('Dari HP tadi'));await p.tagihan('Buru buru','12rb');punya(await p.teks('.kaki'),'Menyimpan ke akunmu');A.equal(akun.tulis.length,0);await akun.siar();await tunggu(async()=>{const t=await p.teks('.wall');return t.includes('Dari HP tadi')&&t.includes('Buru buru')},'dua-duanya ada');await tunggu(()=>akun.isi('tagihan').length===4,'masuk akun');await p.context().close();
      const k=new Akun(kamar(milik())),q=await buka(k,{nama:'salinan kosong',salinan:{},nggakJawab:true,jangan:true});await q.waitForSelector('.muat');await q.waitForTimeout(250);A.equal(await q.locator('#isi h1').count(),0,'salinan kosong jangan dianggap akun kosong');await k.siar();await q.waitForSelector('.wall');punya(await q.teks('.wall'),'Internet');A.equal(await q.evaluate(()=>!!window.__contohKelihatan),false);await q.context().close();
    })]));

  bagian('hp',()=>Promise.all([['iPhone 13'],['iPhone SE'],['Galaxy S9+'],['Pixel 7'],['Pixel 7','dark']].map(([hp,skema])=>cek(`${hp}${skema?' gelap':''}: tiga langkah awal pakai sentuhan, sampai masuk akun`,async()=>{
    const akun=new Akun(),p=await buka(akun,{nama:hp,hp,skema});await p.tap('text=Mulai dengan dataku');await p.tap('label:has(#jt-tabungan)');await p.waitForTimeout(400);await p.tap('#tg-tuju');await p.keyboard.type('24jt');await p.tap('#frm-mulai .b:has-text("Lanjut")');
    await p.tap('#pr-1');await p.keyboard.type('200rb');await p.tap('#frm-mulai .b:has-text("Lanjut")');await p.tap('text=Belum punya aset');await tunggu(async()=>(await p.teks('.kaki')).includes('Tersimpan di akun Claude kamu.'),'tersimpan');
    A.equal(akun.isi('target')[0].tuju,24e6);A.equal(akun.isi('tagihan')[0].jumlah,2e5);A.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.context().close();
  }))));

  bagian('lain',()=>Promise.all([
    cek('nama berisi kode dari akun nggak dijalanin',async()=>{const s=milik(),x='<img src=x onerror="window.__jebol=1">';s.tagihan[0].nama=s.aset[0].nama=s.catat[0].ket=x;s.target[0]={...s.target[0],jenis:'tujuan',nama:x};const akun=new Akun(kamar(s)),p=await buka(akun,{nama:'xss'});for(const h of['beranda','catatan','target','aset'])await p.ke(h);await p.click('#z-mesin button');A.equal(await p.evaluate(()=>window.__jebol),undefined);A.equal(await p.locator('#isi img').count(),0);await p.context().close()}),
    cek('titipan akun lain di browser yang sama nggak ikut kekirim',async()=>{const akun=new Akun(kamar(milik())),p=await buka(akun,{nama:'gantian',sebelum:()=>localStorage.setItem('dibayarin-aset-v1-titipan-lain',JSON.stringify({id:'u_lain',dok:{utama:{tagihan:{z:{nama:'Punya orang',jumlah:5}}}}}))});await p.waitForTimeout(150);A.ok(!(await p.teks('.wall')).includes('Punya orang'));A.equal(akun.tulis.length,0);A.ok((await p.simpanan())['dibayarin-aset-v1-titipan-lain']);await p.context().close()}),
    cek('halaman diperbarui waktu lagi ngisi, browser nggak ngizinin nyimpen: nggak ada yang hilang',async()=>{
      const blokir=()=>{for(const k of['getItem','setItem','removeItem'])Storage.prototype['_'+k]=Storage.prototype[k];const as=(k,f)=>{Storage.prototype[k]=function(...a){if(this===window.localStorage)throw Error('diblokir');return this['_'+k](...a)}};as('getItem');as('setItem');as('removeItem')};
      const akun=new Akun(kamar(milik())),p=await buka(akun,{nama:'segar',segar:true,sebelum:blokir});akun.gagal='unavailable';await p.tagihan('Belum masuk','13rb');await p.ke('aset');await p.click('.band .b:has-text("Tambah aset")');await p.fill('#as-nama','Kos');await p.fill('#as-masuk','900rb');
      await tunggu(async()=>(await p.teks('#tanda')).includes('Jangan tutup halaman ini dulu.'),'kabar jangan ditutup',6000);
      await p.evaluate(()=>{sessionStorage.__d=JSON.stringify(window.__snap())});akun.gagal=null;await p.reload();await p.waitForSelector('#as-nama');A.equal(await p.inputValue('#as-nama'),'Kos');A.equal(await p.inputValue('#as-masuk'),'900rb');await p.click('#dlg .b:has-text("Simpan")');await tunggu(()=>akun.isi('tagihan').some(b=>b.nama==='Belum masuk')&&akun.isi('aset').length===2,'dua-duanya masuk');A.equal(await p.teks('#tanda'),'');await p.context().close();
    }),
    cek('contoh yang dibuka dari data sendiri nggak nimpa akun',async()=>{const s=milik();s.target=[];s.langkah=1;const akun=new Akun(kamar(s)),p=await buka(akun,{nama:'intip'});await p.click('text=Lihat data contoh');punya(await p.teks('h1'),'4 dari 11');await p.tagihan('Di contoh','5rb');await akun.siar();await p.waitForTimeout(100);punya(await p.teks('.wall'),'Di contoh');A.equal(akun.tulis.length,0);await p.click('text=Balik ke dataku');punya(await p.teks('#isi'),'Langkah 1 dari 3');A.equal(akun.isi('tagihan').length,2);await p.context().close()}),
    cek('cadangan dipulihkan ke akun, lalu diurungkan',async()=>{const akun=new Akun(),p=await buka(akun,{nama:'pulih'});await p.click('#tb-data');await p.setInputFiles('#berkas',{name:'c.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...milik(),contoh:true}))});await tunggu(()=>akun.isi('tagihan').length===2,'cadangan masuk akun');punya(await p.teks('.wall'),'Internet');A.equal(await p.teks('#tanda'),'');await p.click('#toast button');await tunggu(()=>!akun.isi('tagihan').length,'akun kosong lagi');punya(await p.teks('h1'),'4 dari 11');await p.waitForTimeout(80);punya(await p.teks('h1'),'4 dari 11');await p.context().close()}),
    cek('tahun baru: target tahun lalu dikunci sekali, di akun',async()=>{const s=milik();s.target.push({id:'t2',jenis:'tagihan',nama:'',tuju:5,awal:0,kini:0,tahun:2025});const akun=new Akun(kamar(s)),p=await buka(akun,{nama:'kunci'});await tunggu(()=>akun.utama.target.t2.akhir===1,'terkunci');const n=akun.tulis.length;await p.reload();await p.waitForSelector('#isi h1');await p.waitForTimeout(120);A.equal(akun.tulis.length,n);await p.context().close()})]));

  await Promise.all(kerja);await b.close();
  console.log(`[akun ${B}] ${lulus} lolos, ${gagal.length} gagal`,gagal);console.log(((Date.now()-T0)/1e3).toFixed(1)+' detik. Eror halaman:',eror.length?[...new Set(eror)]:'tidak ada');process.exitCode=gagal.length||eror.length?1:0;
})();
