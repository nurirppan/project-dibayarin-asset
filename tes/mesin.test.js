// Jalankan: node --test tes/mesin.test.js
const {test}=require('node:test'),A=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const html=fs.readFileSync(process.env.MESIN||path.join(__dirname,'../index.html'),'utf8');
const src=process.env.MESIN?html:html.match(/<script id="mesin">([\s\S]*?)<\/script>/)[1];
const c=vm.createContext({});vm.runInContext(src,c);const M=c.Mesin;
const sama=(a,b)=>A.deepEqual(JSON.parse(JSON.stringify(a)),b);
const now=new Date(2026,11,22);
const S=o=>({...M.kosong(),...o});
const aset=o=>({id:'a',nama:'A',jenis:'lain',nilai:0,utang:0,masuk:0,keluar:0,jam:0,...o});
const tag=(...j)=>j.map((x,i)=>({id:'b'+i,nama:'T'+i,jumlah:x}));

test('baca nominal gaya Indonesia',()=>{
  const k={'350rb':350000,'1,5jt':1500000,'1.5jt':1500000,'1.500.000':1500000,'1500000':1500000,'Rp 2 juta':2000000,'1.500rb':1500000,'1,250jt':1250000,'2,5 m':2.5e9,'25k':25000,'0':0,'Rp1.234':1234};
  for(const[s,n]of Object.entries(k))A.equal(M.uang(s),n,s);
  for(const s of['','abc','-5','12x','1jt2','rb'])A.ok(Number.isNaN(M.uang(s)),s);
});
test('baca catatan cepat',()=>{
  sama(M.pecah('makan siang 35rb'),{jumlah:35000,ket:'makan siang'});
  sama(M.pecah('gaji 7,5jt november'),{jumlah:7500000,ket:'gaji november'});
  sama(M.pecah('token listrik 100rb 2 kali'),{jumlah:100000,ket:'token listrik 2 kali'});
  sama(M.pecah('beras 5kg 70rb'),{jumlah:70000,ket:'beras 5kg'});
  sama(M.pecah('2 kopi 50000'),{jumlah:50000,ket:'2 kopi'});
  sama(M.pecah('Rp 12.500 parkir'),{jumlah:12500,ket:'parkir'});
  A.equal(M.pecah('kopi'),null);A.equal(M.pecah(''),null);
});
test('uji aset: empat status dan batas jam',()=>{
  A.equal(M.uji(aset({masuk:100,jam:5}),5),'mesin');
  A.equal(M.uji(aset({masuk:100,jam:6}),5),'kerjaan');
  A.equal(M.uji(aset({nilai:9}),5),'simpanan');
  A.equal(M.uji(aset({masuk:100,keluar:101}),5),'beban');
  A.equal(M.uji(aset({jam:40}),5),'kerjaan');
  A.equal(M.uji(aset({masuk:100,jam:6}),10),'mesin');
  A.equal(M.uji(aset({jenis:'utang',utang:900}),5),'beban');
  A.equal(M.uji(aset({nilai:900,utang:300}),5),'simpanan');
});
test('tagihan ditutup dari yang paling kecil, jumlahnya pas',()=>{
  const s=S({tagihan:tag(300,100,200),aset:[aset({nama:'X',masuk:250}),aset({nama:'Y',masuk:100}),aset({nama:'Kerja',masuk:9999,jam:80})]});
  const t=M.tutup(s);
  A.equal(t.total,350);A.equal(t.n,2);A.equal(t.next.jumlah,300);A.equal(t.next.kurang,250);
  sama(t.baris.map(b=>b.jumlah),[100,200,300]);sama(t.baris.map(b=>b.di),[100,300,600]);
  sama(t.baris[1].oleh,['X','Y']);
  A.equal(t.baris.reduce((x,b)=>x+b.dapat,0),350);
});
test('tagihan: kosong, pas habis, dan berlebih',()=>{
  A.equal(M.tutup(S({})).next,null);
  const pas=M.tutup(S({tagihan:tag(100,200),aset:[aset({masuk:300})]}));A.equal(pas.n,2);A.equal(pas.next,null);A.equal(pas.lebih,0);
  const l=M.tutup(S({tagihan:tag(100),aset:[aset({masuk:300})]}));A.equal(l.lebih,200);
});
test('bulan: catatan setelah cek ikut dihitung, catatan sebelum cek tidak dobel',()=>{
  const s=S({catat:[{id:'1',tgl:'2026-12-01',arah:'masuk',ket:'',jumlah:100}]});
  sama(M.bulan(s,'2026-12'),{masuk:100,keluar:0,sisa:100,cek:false});
  s.cek['2026-12']={masuk:500,keluar:300,nm:100,nk:0};
  sama(M.bulan(s,'2026-12'),{masuk:500,keluar:300,sisa:200,cek:true});
  s.catat.push({id:'2',tgl:'2026-12-30',arah:'keluar',ket:'',jumlah:50});
  A.equal(M.bulan(s,'2026-12').sisa,150);
  A.equal(M.bulan(s,'2026-11'),null);
});
test('target tabungan: contoh di chat, 60 juta dan akhir Juni 21 juta',()=>{
  const cek={};for(let m=1;m<=6;m++)cek['2026-0'+m]={masuk:5e6,keluar:1.5e6,nm:0,nk:0};
  const p=M.progres(S({cek}),{jenis:'tabungan',tuju:60e6,awal:0,tahun:2026},new Date(2026,6,1));
  A.equal(p.kini,21e6);A.equal(p.sisa,6);A.equal(p.perBulan,6.5e6);
});
test('target tabungan: bulan berjalan baru masuk setelah cek',()=>{
  const s=S({catat:[{id:'1',tgl:'2026-12-01',arah:'masuk',ket:'gaji',jumlah:5e6}]}),t={jenis:'tabungan',tuju:10e6,awal:0,tahun:2026};
  A.equal(M.progres(s,t,now).kini,0);A.equal(M.progres(s,t,now).sisa,1);
  A.equal(M.progres(s,{...t,jenis:'pemasukan'},now).kini,5e6);
  s.cek['2026-12']={masuk:5e6,keluar:3e6,nm:5e6,nk:0};
  A.equal(M.progres(s,t,now).kini,2e6);A.equal(M.progres(s,t,now).sisa,0);
});
test('target tahun depan punya 12 bulan penuh, tahun lalu 0',()=>{
  A.equal(M.sisaBulan(2027,now),12);A.equal(M.sisaBulan(2025,now),0);A.equal(M.sisaBulan(2026,now),1);
  A.equal(M.progres(S({}),{jenis:'tabungan',tuju:60e6,awal:0,tahun:2027},now).perBulan,5e6);
});
test('target bukan uang dan utang',()=>{
  const s=S({tagihan:tag(100,200),aset:[aset({masuk:150,nilai:10,utang:4}),aset({jenis:'darurat',nilai:600,id:'d'})]});
  A.equal(M.progres(s,{jenis:'tagihan',tuju:2,tahun:2026},now).kini,1);
  A.equal(M.progres(s,{jenis:'sumber',tuju:3,tahun:2026},now).kini,1);
  A.equal(M.progres(s,{jenis:'darurat',tuju:6,tahun:2026},now).kini,2);
  A.equal(M.progres(s,{jenis:'kekayaan',tuju:1000,tahun:2026},now).kini,606);
  const u=M.progres(s,{jenis:'utang',tuju:0,awal:16,tahun:2026},now);A.equal(u.kini,4);A.equal(u.frac,.75);A.equal(u.selesai,false);
  A.equal(M.progres(S({}),{jenis:'utang',tuju:0,awal:16,tahun:2026},now).selesai,true);
});
test('rata-rata nggak ikut bulan berjalan, dan pakai tagihan kalau belum ada data',()=>{
  const s=S({tagihan:tag(100,200),cek:{'2026-12':{masuk:9,keluar:9,nm:0,nk:0},'2026-11':{masuk:500,keluar:300,nm:0,nk:0},'2026-09':{masuk:700,keluar:300,nm:0,nk:0}}});
  sama(M.rata(s,now),{n:2,masuk:600,keluar:300,sisa:300});
  A.equal(M.rata(S({tagihan:tag(100,200)}),now).keluar,300);
});
test('rata-rata pakai bulan yang udah dicek, bukan catatan harian yang bolong',()=>{
  const s=S({cek:{'2026-10':{masuk:500,keluar:300,nm:0,nk:0}},catat:[{id:'1',tgl:'2026-11-29',arah:'keluar',ket:'',jumlah:20}]});
  sama(M.rata(s,now),{n:1,masuk:500,keluar:300,sisa:200});
  s.cek={};sama(M.rata(s,now),{n:1,masuk:0,keluar:20,sisa:-20});
});
test('pengingat cek: nggak nagih kepagian, nggak lupa bulan lalu',()=>{
  const c={masuk:1,keluar:1,nm:0,nk:0},p=(cek,...d)=>M.perluCek(S({cek}),new Date(...d));
  A.equal(p({},2026,11,22),'2026-12');A.equal(p({},2026,11,12),'2026-12');
  A.equal(p({},2027,0,3),'2026-12');
  A.equal(p({'2026-12':c},2027,0,1),'');A.equal(p({'2026-12':c},2027,0,20),'2027-01');
  A.equal(p({'2026-10':c},2026,11,22),'2026-11');
  A.equal(p({'2026-11':c,'2026-12':c},2026,11,31),'');
  A.equal(M.perluCek(S({cek:{'2026-12':c},catat:[{tgl:'2026-11-29',arah:'keluar',jumlah:1}]}),now),'2026-11');
});
test('koreksi bulan lama nggak nyimpen kondisi aset sekarang',()=>{
  const s=S({cek:{'2026-11':{masuk:1,keluar:1,nm:0,nk:0}}});
  A.equal(M.cekDekat(s,'2026-12',now),true);A.equal(M.cekDekat(s,'2026-11',now),false);A.equal(M.cekDekat(s,'2026-05',now),false);
  A.equal(M.cekDekat(S({}),'2026-11',now),true);A.equal(M.cekDekat(s,'2026-11',new Date(2026,11,4)),true);
});
test('ganti tahun: target lama dikunci setelah cek Desember atau 10 Januari',()=>{
  const buat=()=>S({tagihan:tag(100,200),aset:[aset({masuk:100,nilai:50})],target:[{id:'k',jenis:'kekayaan',tuju:80,awal:0,kini:0,tahun:2026},{id:'n',jenis:'tabungan',tuju:80,awal:0,kini:0,tahun:2026},{id:'d',jenis:'kekayaan',tuju:80,awal:0,kini:0,tahun:2027}]});
  let s=buat();A.equal(M.kunciTahun(s,now),false);A.equal(M.kunciTahun(s,new Date(2027,0,10)),false);
  A.equal(M.kunciTahun(s,new Date(2027,0,11)),true);A.equal(s.target[0].akhir,50);A.equal(s.target[1].akhir,undefined);A.equal(s.target[2].akhir,undefined);
  s.aset[0].nilai=500;const j=new Date(2027,5,1);A.equal(M.progres(s,s.target[0],j).kini,50);A.equal(M.progres(s,s.target[2],j).kini,500);
  A.equal(M.kunciTahun(s,j),false);A.equal(M.rapi(JSON.parse(JSON.stringify(s))).target[0].akhir,50);
  s=buat();s.cek['2026-12']={masuk:1,keluar:1,nm:0,nk:0};A.equal(M.kunciTahun(s,new Date(2027,0,2)),true);
});
test('riwayat uang pasif: bulan yang bolong tetap kosong, bukan nol',()=>{
  const s=S({aset:[aset({masuk:90})],cek:{'2026-09':{masuk:1,keluar:1,nm:0,nk:0,pasif:40,tutup:0},'2026-10':{masuk:1,keluar:1,nm:0,nk:0}}});
  sama(M.tumbuh(M.rapi(JSON.parse(JSON.stringify(s))),now),[{k:'2026-09',pasif:40,tutup:0},{k:'2026-10',pasif:null,tutup:null},{k:'2026-11',pasif:null,tutup:null},{k:'2026-12',pasif:90,tutup:0}]);
  A.equal(M.tumbuh(S({}),now).length,1);A.equal(M.tumbuh(M.contoh(now),now).length,12);
});
test('data contoh konsisten di tanggal mana pun',()=>{
  for(const d of[now,new Date(2027,0,1),new Date(2027,1,28),new Date(2028,1,29),new Date(2027,6,15)]){
    const s=M.contoh(d),t=M.tutup(s),k=M.kunciBulan(d);
    A.equal(t.total,338500);A.equal(t.n,4);A.equal(t.baris.length,11);A.equal(t.next.nama,'Pulsa dan kuota');A.equal(t.next.kurang,71500);
    A.ok(s.catat.every(c=>c.tgl.startsWith(k)&&c.tgl<=M.kunciTgl(d)),String(d));
    A.equal(Object.keys(s.cek).length,11);A.ok(!s.cek[k]);
    sama(M.rapi(JSON.parse(JSON.stringify(s))),JSON.parse(JSON.stringify(s)));
    // jumlah tagihan tertutup di riwayat cocok dengan uang aset bulan itu
    const j=s.tagihan.map(b=>b.jumlah).sort((a,b)=>a-b);
    for(const c of Object.values(s.cek)){let x=c.pasif,n=0;for(const b of j){if(x<b)break;x-=b;n++}A.equal(c.tutup,n,JSON.stringify(c))}
  }
});
test('contoh: saran modal, uji tahan, dan lepas',()=>{
  const s=M.contoh(now),l=M.lanjut(s,now);
  A.ok(Math.abs(l.hasil-(253500*12/55e6))<1e-9);A.ok(Math.abs(l.modal-71500*12/l.hasil)<1);A.equal(l.bulan,7);
  sama(M.tahan(s).map(x=>[x.nama,x.jadi]),[['SBN ritel',2],['Template CV di marketplace',3],['Deposito',4]]);
  A.equal(M.lepas(s,s.aset[3]),4);
  A.equal(M.lanjut(S({tagihan:tag(5)}),now).modal,0);
});
test('cadangan rusak ditolak atau dibersihkan',()=>{
  for(const x of[null,{},{v:2,target:[],aset:[],tagihan:[]},'x',{v:1}])A.throws(()=>M.rapi(x));
  const r=M.rapi({v:1,target:[{jenis:'aneh'},{jenis:'tagihan',tuju:'3',tahun:'2026'}],aset:[{nama:'<img src=x onerror=1>',jenis:'zzz',nilai:-5,masuk:'NaN',jam:1e9}],tagihan:[{nama:'A',jumlah:'5'},{nama:'',jumlah:5},{nama:'B',jumlah:0}],cek:{'2026-13':{masuk:1},'2026-01':{masuk:1},__proto__:{}},catat:[{tgl:'kapan',jumlah:1},{tgl:'2026-01-01',arah:'x',jumlah:3}]});
  A.equal(r.target.length,1);A.equal(r.aset[0].jenis,'lain');A.equal(r.aset[0].nilai,0);A.equal(r.aset[0].masuk,0);A.equal(r.aset[0].jam,744);
  A.equal(r.tagihan.length,1);sama(Object.keys(r.cek),['2026-01']);A.equal(r.catat[0].arah,'keluar');
  const d=M.rapi({v:1,target:[],aset:[{id:'a',nama:'1'},{id:'a',nama:'2'}],tagihan:[]});A.notEqual(d.aset[0].id,d.aset[1].id);
});

// ---------- bentuk simpanan di akun ----------
const punya=()=>M.rapi(JSON.parse(JSON.stringify({...M.contoh(now),contoh:false}))),J=x=>JSON.parse(JSON.stringify(x));
test('dipecah lalu disatuin lagi: nggak ada yang berubah',()=>{
  const s=punya();s.catat.push({id:'zz',tgl:'2026-11-30',arah:'masuk',ket:'Bonus',jumlah:5e5});
  const d=J(M.pecahDok(s));sama(Object.keys(d).sort(),['catat-2026-11','catat-2026-12','utama']);
  sama(M.bedaDok(s,M.satukan(d)),{});sama(M.satukan({}),J(M.kosong()));sama(M.satukan({utama:null,'catat-2026-12':null,'catat-2026-11':{isi:{a:null}}}),J(M.kosong()));
});
test('yang dikirim cuma yang berubah, yang dihapus jadi null',()=>{
  const a=punya(),b=J(a);b.tagihan[2].jumlah=9e4;b.aset=b.aset.filter(x=>x.id!=='a5');b.catat=[];delete b.target[0].akhir;
  const p=J(M.bedaDok(a,b));sama(p.utama,{tagihan:{b2:{jumlah:9e4}},aset:{a5:null}});A.equal(Object.values(p['catat-2026-12'].isi).every(x=>x===null),true);
  sama(M.bedaDok(b,M.satukan(M.terap(M.pecahDok(a),p))),{});
  A.ok(!JSON.stringify(M.dokBaru('utama',{target:{t9:{jenis:'utang',tuju:0,akhir:null}},aset:{x:null}})).includes('null'));sama(M.dokBaru('catat-2027-01',{isi:{q:{ket:'a'}}}),{isi:{q:{ket:'a'}}});
});
test('ubahan dari HP dan laptop nyatu, urutan sampainya bebas',()=>{
  const a=punya(),hp=J(a),lap=J(a);
  hp.tagihan.push({id:'hp1',nama:'Dari HP',jumlah:7e4});hp.aset[0].nilai=41e6;hp.catat.push({id:'n1',tgl:'2026-12-22',arah:'keluar',ket:'kopi',jumlah:25e3});
  lap.tagihan=lap.tagihan.filter(x=>x.id!=='b3');lap.aset[0].masuk=21e4;lap.cek['2026-12']={masuk:8e6,keluar:5e6,nm:0,nk:0};lap.catat.push({id:'n2',tgl:'2026-12-22',arah:'keluar',ket:'bensin',jumlah:5e4});
  const p=M.bedaDok(a,hp),q=M.bedaDok(a,lap),x=M.satukan(M.terap(M.terap(M.pecahDok(a),p),q)),y=M.satukan(M.terap(M.terap(M.pecahDok(a),q),p));
  sama(M.bedaDok(x,y),{});A.ok(x.tagihan.some(b=>b.id==='hp1')&&!x.tagihan.some(b=>b.id==='b3'));A.equal(x.aset[0].nilai,41e6);A.equal(x.aset[0].masuk,21e4);A.equal(x.cek['2026-12'].masuk,8e6);A.equal(x.catat.length,a.catat.length+2);
});
test('dihapus di satu perangkat, diubah dikit di perangkat lain: tetap kehapus',()=>{
  const a=punya(),h=J(a),u=J(a);h.tagihan=h.tagihan.slice(1);u.tagihan[0].jumlah=1;h.aset=[];u.aset[0].nilai=5;h.catat=[];u.catat[0].jumlah=9;
  const x=M.satukan(M.terap(M.terap(M.pecahDok(a),M.bedaDok(a,h)),M.bedaDok(a,u)));A.ok(!x.tagihan.some(b=>b.id==='b0'));A.equal(x.aset.length,0);A.equal(x.catat.length,0);
});
test('catatan pindah bulan, dan target yang dibuka lagi kuncinya ikut hilang',()=>{
  const a=punya(),b=J(a);b.catat[0].tgl='2026-11-02';const x=M.satukan(M.terap(M.pecahDok(a),M.bedaDok(a,b)));A.equal(x.catat.length,a.catat.length);A.equal(x.catat.find(c=>c.id==='c0').tgl,'2026-11-02');
  const c=J(a);c.target[1].akhir=4;const d=J(c);delete d.target[1].akhir;sama(M.bedaDok(c,d).utama,{target:{t2:{akhir:null}}});A.equal('akhir'in M.satukan(M.terap(M.pecahDok(c),M.bedaDok(c,d))).target[1],false);
});
test('gabung data browser ke akun: yang sama pakai punya akun',()=>{
  const akun=punya(),l=J(akun);l.tagihan[0].jumlah=1;l.tagihan.push({id:'lama',nama:'Lama',jumlah:3e4});l.batas=9;
  const g=M.tambal(l,akun);A.equal(g.tagihan.find(b=>b.id==='b0').jumlah,5e4);A.ok(g.tagihan.some(b=>b.id==='lama'));A.equal(g.batas,5);A.equal(M.tercakup(l,akun),false);A.equal(M.tercakup(l,g),true);A.equal(M.tercakup(akun,akun),true);
  A.equal(M.adaIsi(M.kosong()),false);A.equal(M.adaIsi(akun),true);A.equal(M.adaIsi(S({cek:{'2026-01':{}}})),true);
});
test('nama id yang jahil nggak bikin isi hilang',()=>{
  const s=M.rapi({v:1,target:[],aset:[{id:'__proto__',nama:'Satu',masuk:5},{id:'constructor',nama:'Dua'},{id:'a.b/c',nama:'Tiga'}],tagihan:[]});
  const x=M.satukan(M.terap(M.pecahDok(M.kosong()),M.bedaDok(M.kosong(),s)));sama(x.aset.map(a=>a.nama).sort(),['Dua','Satu','Tiga']);
});
test('isi yang ketimpa ketahuan, yang sengaja dihapus nggak dibalikin',()=>{
  const p=J({isi:{a:{ket:'kopi',jumlah:5,arah:null},b:{ket:'teh',jumlah:6},c:null}});
  sama(M.kurang({isi:{z:{ket:'lain'}}},p),{isi:{a:{ket:'kopi',jumlah:5,arah:null},b:{ket:'teh',jumlah:6}}});sama(M.kurang({},p),J(p.isi?{isi:p.isi}:{}));
  sama(M.kurang({isi:{a:null,b:{jumlah:9}}},p),{isi:{b:{ket:'teh'}}});sama(M.kurang({isi:{a:{ket:'x',jumlah:1},b:{ket:'y',jumlah:2}}},p),{});sama(M.kurang({langkah:0},{langkah:2,batas:null}),{});
});
