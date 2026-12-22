// Uji alur di browser. Jalankan satu bagian: node tes/alur.browser.js contoh
// Bagian: contoh, kosong, aneh, claude, kepala, pendek, lebar360, lebar720, lebar1280, lebar1600. Tanpa nama = semua. Butuh Playwright.
const {chromium}=require('playwright'),fs=require('fs'),A=require('assert/strict');
const T0=Date.now();const url='file://'+require('path').join(__dirname,'../index.html'),out=(process.env.FOTO||fs.mkdtempSync(require('os').tmpdir()+'/dibayarin-'))+'/';
const proxy=process.env.HTTPS_PROXY||process.env.https_proxy;
let lulus=0;const gagal=[],eror=[];
const B=process.argv[2]||'semua',main=x=>B==='semua'||B===x;
const cek=async(nama,f)=>{if(gagal.length&&B==='kosong'){console.log('  lewat '+nama);return}try{await f();lulus++;console.log('  ok   '+nama)}catch(e){gagal.push(nama);console.log('  GAGAL '+nama+'\n        '+String(e.message).split('\n').slice(0,8).join('\n        '))}};
(async()=>{
  const b=await chromium.launch(proxy?{proxy:{server:proxy}}:{});
  const buka=async(o={})=>{
    const c=await b.newContext({viewport:{width:o.w||1280,height:o.h||800},colorScheme:o.skema||'light',ignoreHTTPSErrors:!!proxy,locale:'id-ID',timezoneId:'Asia/Jakarta',acceptDownloads:true});
    if(o.sebelum)await c.addInitScript(o.sebelum);
    const p=await c.newPage();p.setDefaultTimeout(4000);await p.clock.setFixedTime(new Date(o.jam||'2026-12-22T10:00:00+07:00'));
    p.on('pageerror',e=>eror.push((o.nama||'')+': '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/^https:\/\/fonts\.g/.test(m.location().url))eror.push((o.nama||'')+' [console] '+m.text())});
    p.on('dialog',d=>{eror.push('DIALOG BROWSER: '+d.message());d.dismiss()});
    await p.goto(url+(o.hash||''));await p.waitForTimeout(300);
    p.teks=s=>p.locator(s).innerText();p.data=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('dibayarin-aset-v1')));
    p.foto=n=>p.screenshot({path:out+n+'.png'});p.ke=async h=>{await p.click(`#nav a[href="#${h}"]`);await p.waitForTimeout(60)};
    return p;
  };
  const punya=(t,...x)=>{for(const y of x)A.ok(t.replace(/\s+/g,' ').includes(y),`"${y}" nggak ada di: ${t.replace(/\s+/g,' ').slice(0,500)}`)};

  let p;
  if(main('contoh')){console.log('Data contoh');
  p=await buka({nama:'contoh'});
  await cek('beranda contoh: angka utama',async()=>{
    punya(await p.teks('#isi'),'4 dari 11 tagihan udah dibayarin aset','Rp338.500 per bulan','6% dari pengeluaran rata-ratamu Rp5,5 juta','Naik 1 tagihan dari bulan lalu','Berikutnya: Pulsa dan kuota','Kurang Rp71.500 per bulan','Desember belum dicek','Target 2027 belum diisi');
    A.equal(await p.locator('.cap').count(),4);A.equal(await p.data(),null,'contoh jangan disimpan sebelum diubah');
  });
  await cek('batas jam 60: booth es teh jadi mesin uang, lalu diurungkan',async()=>{
    await p.ke('aset');punya(await p.teks('#z-kerjaan'),'Booth es teh','Rp25.000 per jam','4 tagihan lagi ketutup');
    await p.fill('#batas','60');await p.press('#batas','Tab');punya(await p.teks('#z-mesin'),'Booth es teh');punya(await p.teks('h1'),'4 dari 7');
    await p.click('#toast button');punya(await p.teks('#z-kerjaan'),'Booth es teh');A.equal(await p.inputValue('#batas'),'5');
  });
  await cek('uang pasif: judul, dan keterangan ikut berubah saat disentuh',async()=>{
    punya(await p.teks('#isi'),'Uang pasif naik dari Rp93.000 jadi Rp338.500 per bulan','62% uang pasifmu dari SBN ritel');A.ok(!(await p.teks('#isi')).includes('61%'));
    await p.hover('.tumbuh li:nth-child(5)');punya(await p.teks('#tb-info'),'Mei 2026: Rp197.000, nutup 3 tagihan');
  });
  await cek('cek bulanan Desember dari data contoh',async()=>{
    await p.ke('beranda');await p.click('text=Isi cek bulanan');
    A.equal(await p.inputValue('#ck-masuk'),'6.408.500');A.equal(await p.inputValue('#ck-keluar'),'3.181.000');
    await p.fill('#ck-masuk','8,05jt');await p.fill('#ck-keluar','5,5jt');punya(await p.teks('#ck-sisa'),'Sisa Rp2.550.000');
    await p.foto('d-cek');
    await p.fill('[id="ck-n-a2"]','lima belas');await p.click('#frm .b:has-text("Simpan cek")');punya(await p.teks('#ck-salah'),'Yang ditandai belum kebaca');A.equal(await p.locator('#toast').isVisible(),false);A.equal(await p.evaluate(()=>document.activeElement.id),'ck-n-a2');A.ok(!(await p.data()).cek['2026-12']);await p.fill('[id="ck-n-a2"]','15jt');
    await p.fill('[id="ck-m-a1"]','300rb');await p.click('#frm .b:has-text("Simpan cek")');
    punya(await p.teks('#dlg'),'Desember 2026 beres','Sisa Rp2.550.000','5 dari 11 tagihan dibayarin aset, naik 2 dari bulan sebelumnya','Rp27,9 juta dari Rp28 juta');await p.foto('d-hasil');
    await p.click('#frm .b:has-text("Selesai")');punya(await p.teks('#isi'),'5 dari 11 tagihan','Berikutnya: Listrik');A.ok(!(await p.teks('#isi')).includes('belum dicek'));
    const d=await p.data();A.equal(d.cek['2026-12'].tutup,5);A.equal(d.contoh,true);
  });
  await cek('koreksi bulan lama nggak ngubah riwayat aset',async()=>{
    await p.ke('catatan');await p.click('[data-k="cek"][data-i="2026-10"]');A.equal(await p.locator('.cekas').count(),0);
    await p.fill('#ck-keluar','6jt');await p.click('#frm .b:has-text("Simpan cek")');A.ok(!(await p.teks('#dlg')).includes('tagihan dibayarin aset, '));await p.click('#frm .b:has-text("Selesai")');
    const d=await p.data();A.equal(d.cek['2026-10'].keluar,6e6);A.equal(d.cek['2026-10'].pasif,286000);A.equal(d.cek['2026-10'].tutup,3);
  });
  await p.context().close();}

  if(main('kosong')){console.log('Mulai dari kosong');
  p=await buka({nama:'kosong'});
  await cek('target wajib: nggak bisa lanjut tanpa pilih',async()=>{
    await p.click('text=Mulai dengan dataku');punya(await p.teks('#isi'),'Langkah 1 dari 3','Mulai dari target');A.equal(await p.locator('#nav').isVisible(),false);await p.foto('m1-kosong');
    await p.click('#frm-mulai .b:has-text("Lanjut")');punya(await p.teks('#tg-kata'),'Pilih dulu jenis targetnya');A.equal((await p.data()).target.length,0);
  });
  await cek('isi target 60 juta buat 2027',async()=>{
    await p.check('#jt-tabungan');await p.fill('#tg-tuju','abc');await p.click('#frm-mulai .b:has-text("Lanjut")');punya(await p.teks('#tg-tuju-k'),'Tulis angkanya');
    await p.fill('#tg-tuju','60jt');A.equal(await p.teks('#tg-kata'),'Perlu Rp5 juta per bulan mulai Januari.');A.equal(await p.inputValue('#tg-th'),'2027');await p.waitForTimeout(100);await p.foto('m1');
    await p.click('#frm-mulai .b:has-text("Lanjut")');punya(await p.teks('#isi'),'Langkah 2 dari 3');punya(await p.teks('#toast'),'Nabung Rp60 juta disimpan');
  });
  await cek('urungkan balik ke langkah 1, lalu muat ulang tetap di langkah yang sama',async()=>{
    await p.click('#toast button');punya(await p.teks('#isi'),'Langkah 1 dari 3');
    await p.check('#jt-tabungan');await p.fill('#tg-tuju','60jt');await p.click('#frm-mulai .b:has-text("Lanjut")');await p.reload();await p.waitForTimeout(200);punya(await p.teks('#isi'),'Langkah 2 dari 3');
  });
  await cek('isi tagihan, yang salah ketik ditandai',async()=>{
    await p.getByLabel('Internet rumah').fill('350rb');await p.getByLabel('Pulsa dan kuota').fill('1oo');await p.click('#frm-mulai .b:has-text("Lanjut")');punya(await p.teks('#pr-k'),'Jumlah Pulsa dan kuota belum kebaca');
    await p.getByLabel('Pulsa dan kuota').fill('100rb');await p.getByLabel('Makan').fill('1,5jt');punya(await p.teks('#pr-k'),'Total Rp1.950.000 per bulan');await p.foto('m2');await p.click('#frm-mulai .b:has-text("Lanjut")');punya(await p.teks('#isi'),'Langkah 3 dari 3');punya(await p.teks('#toast'),'3 tagihan disimpan');
  });
  await cek('aset: hasil uji langsung kelihatan',async()=>{
    await p.fill('#as-nama','Kos 2 kamar');await p.selectOption('#as-jenis','properti');await p.fill('#as-masuk','500rb');await p.fill('#as-keluar','100rb');
    punya(await p.teks('#as-uji'),'Mesin uang','+Rp400.000 per bulan','jadi 1 dari 3');
    await p.fill('#as-jam','20');punya(await p.teks('#as-uji'),'Kerjaan terselubung','lewat batas 5 jam');await p.fill('#as-jam','2');await p.fill('#as-nilai','80jt');await p.foto('m3');
    await p.click('text=Simpan aset ini');punya(await p.teks('#frm-mulai'),'Kos 2 kamar','Mesin uang');await p.click('#frm-mulai .b:has-text("Selesai")');
  });
  await cek('beranda dari data sendiri',async()=>{
    punya(await p.teks('#isi'),'1 dari 3 tagihan udah dibayarin aset','Rp400.000 per bulan','21% dari total tagihanmu','Kurang Rp50.000 per bulan','Setara naik 13% dari uang pasifmu sekarang','Desember belum dicek','Target 2027','Nabung Rp60 juta');
    A.equal(await p.locator('#tanda .nk').count(),0);A.ok(!(await p.teks('#isi')).includes('bulan lalu'));await p.foto('beranda-sendiri');
  });
  await cek('tambah, ubah, hapus, urungkan tagihan',async()=>{
    await p.click('.tb');await p.click('#frm .b:has-text("Simpan")');punya(await p.teks('#tb-nama-k'),'Kasih nama tagihannya');
    await p.fill('#tb-nama','Netflix');await p.fill('#tb-jumlah','54rb');punya(await p.teks('#tb-jumlah-k'),'= Rp54.000');await p.press('#tb-jumlah','Enter');
    punya(await p.teks('#isi'),'2 dari 4 tagihan','Netflix');A.ok(await p.locator('li.baru').count()>0,'cap baru harus ada');
    await p.click('button:has-text("Netflix")');await p.fill('#tb-jumlah','60rb');await p.click('#frm .b:has-text("Simpan")');punya(await p.teks('.wall'),'Rp60.000');
    await p.click('button:has-text("Netflix")');await p.click('#frm .b:has-text("Hapus")');A.ok(!(await p.teks('.wall')).includes('Netflix'));await p.click('#toast button');punya(await p.teks('.wall'),'Netflix','Rp60.000');
  });
  await cek('nama isi kode jahat cuma jadi teks',async()=>{
    const x='<img src=x onerror=alert(1)>"\'';
    await p.click('.tb');await p.fill('#tb-nama',x);await p.fill('#tb-jumlah','1rb');await p.click('#frm .b:has-text("Simpan")');punya(await p.teks('.wall'),x);
    await p.click('.wall button >> nth=0');A.equal(await p.inputValue('#tb-nama'),x);await p.click('#frm .b:has-text("Batal")');
    await p.ke('aset');await p.click('.band .b:has-text("Tambah aset")');await p.fill('#as-nama',x);await p.fill('#as-masuk','2rb');await p.click('#frm .b:has-text("Simpan")');punya(await p.teks('#z-mesin'),x);
    await p.ke('target');await p.click('text=Tambah target');await p.check('#jt-tujuan');await p.fill('#tg-nama',x);await p.fill('#tg-tuju','5jt');await p.click('#frm .b:has-text("Simpan")');punya(await p.teks('.slot'),x);
    await p.click('.slot li:has-text("onerror") >> text=Ubah');A.equal(await p.inputValue('#tg-nama'),x);A.equal(await p.inputValue('#tg-tuju'),'5.000.000');await p.click('#frm .b:has-text("Batal")');
    await p.ke('catatan');await p.fill('#q',x+' 10rb');await p.press('#q','Enter');punya(await p.teks('#daftar'),x);A.equal(await p.locator('#isi img').count(),0);
    await p.ke('beranda');A.equal(await p.locator('#isi img').count(),0);
  });
  await cek('target: maksimal 3, dan yang terakhir nggak bisa dihapus',async()=>{
    await p.ke('target');await p.click('text=Tambah target');await p.check('#jt-darurat');await p.fill('#tg-tuju','6');await p.click('#frm .b:has-text("Simpan")');
    A.equal(await p.locator('.slot li').count(),3);A.equal(await p.locator('.slot >> text=Tambah target').count(),0);await p.foto('target-3');
    await p.evaluate(()=>{location.hash='beranda'});await p.waitForTimeout(80);await p.ke('target');
    await p.click('label:has-text("2026")');punya(await p.teks('#isi'),'Target 2026 belum ada');await p.click('label:has-text("2027")');
    await p.click('.slot li:nth-child(3) >> text=Hapus');await p.click('.slot li:nth-child(2) >> text=Hapus');await p.click('.slot li:nth-child(1) >> text=Hapus');punya(await p.teks('#toast'),'Minimal harus ada satu target');
    await p.click('.slot >> text=Ubah');await p.click('#dlg .b:has-text("Hapus")');punya(await p.teks('#tg-kata'),'Minimal harus ada satu target');await p.click('#dlg .b:has-text("Batal")');A.equal((await p.data()).target.length,1);
  });
  await cek('catatan: catat, cari, ubah, hapus',async()=>{
    await p.ke('catatan');await p.fill('#q','kopi');await p.click('#frm-cepat .b');punya(await p.teks('#q-k'),'Jumlahnya belum ada');
    await p.fill('#q','kopi 25rb');punya(await p.teks('#q-k'),'kopi: Rp25.000');await p.press('#q','Enter');A.equal(await p.evaluate(()=>document.activeElement.id),'q');
    await p.check('#q-masuk',{force:true});await p.fill('#q','gaji 7,5jt');await p.fill('#q-tgl','2026-12-01');await p.click('#frm-cepat .b');punya(await p.teks('#daftar'),'kopi','−Rp25.000','gaji','+Rp7.500.000','1 Des','Hari ini','Masuk Rp7.500.000, keluar Rp35.000');
    await p.fill('#q','salah tahun 5rb');await p.fill('#q-tgl','2062-12-01');await p.click('#frm-cepat .b');punya(await p.teks('#q-k'),'Tanggal ini belum lewat');A.equal((await p.data()).catat.length,3);await p.fill('#q','');
    await p.fill('#cari','kopi');A.equal(await p.locator('#daftar li').count(),1);A.equal(await p.evaluate(()=>document.activeElement.id),'cari');await p.click('#daftar button');await p.fill('#ct-jumlah','30rb');await p.click('#frm .b:has-text("Simpan")');punya(await p.teks('#daftar'),'Rp30.000');
    await p.click('#daftar button');await p.click('#frm .b:has-text("Hapus")');punya(await p.teks('#daftar'),'Nggak ada catatan yang cocok');await p.click('#toast button');punya(await p.teks('#daftar'),'Rp30.000');await p.fill('#cari','');
  });
  await cek('cek bulanan diisi dari catatan, dan target tahun depan nggak ikut naik',async()=>{
    await p.ke('beranda');await p.click('text=Isi cek bulanan');A.equal(await p.inputValue('#ck-masuk'),'7.500.000');A.equal(await p.inputValue('#ck-keluar'),'40.000');punya(await p.teks('#dlg'),'Cocokin sama mutasi rekening');
    await p.fill('#ck-masuk','');await p.click('#frm .b:has-text("Simpan cek")');punya(await p.teks('#ck-masuk-k'),'Isi totalnya');await p.fill('#ck-masuk','7,5jt');await p.fill('#ck-keluar','8jt');punya(await p.teks('#ck-sisa'),'Minus Rp500.000');
    await p.click('#frm .b:has-text("Simpan cek")');punya(await p.teks('#dlg'),'Minus Rp500.000');await p.click('#frm .b:has-text("Selesai")');await p.ke('catatan');punya(await p.teks('#isi'),'Minus rata-rata Rp500.000 per bulan');await p.foto('catatan-minus');
    await p.ke('target');punya(await p.teks('.slot'),'Rp0 dari Rp60 juta');
  });
  await cek('cek bulanan sekalian ngisi tujuan yang butuh biaya dan sisa utang',async()=>{
    await p.click('.slot >> text=Tambah target');await p.check('#jt-tujuan');await p.fill('#tg-nama','Umrah bareng ibu');await p.fill('#tg-tuju','35jt');await p.fill('#tg-kini','4jt');await p.click('#frm .b:has-text("Simpan")');punya(await p.teks('.slot'),'Umrah bareng ibu','Rp4 juta dari Rp35 juta');
    await p.ke('aset');await p.click('.band .b:has-text("Tambah aset")');await p.fill('#as-nama','Paylater');await p.selectOption('#as-jenis','utang');await p.fill('#as-keluar','200rb');await p.fill('#as-utang','2jt');punya(await p.teks('#as-uji'),'Beban');await p.click('#frm .b:has-text("Simpan")');punya(await p.teks('#z-beban'),'Paylater','sisa utang Rp2 juta');
    await p.ke('catatan');await p.click('text=Ubah cek Desember');const t=(await p.data()).target.find(t=>t.jenis==='tujuan').id,u=(await p.data()).aset.find(a=>a.jenis==='utang').id;
    await p.fill('#ck-t-'+t,'5,5jt');await p.fill('#ck-u-'+u,'1,8jt');await p.foto('d-cek-lengkap');await p.click('#frm .b:has-text("Simpan cek")');punya(await p.teks('#dlg'),'Desember 2026 beres','Rp5,5 juta dari Rp35 juta');await p.click('#frm .b:has-text("Selesai")');
    const d=await p.data();A.equal(d.target.find(x=>x.id===t).kini,5.5e6);A.equal(d.aset.find(x=>x.id===u).utang,1.8e6);
  });
  let file;
  await cek('unduh cadangan, hapus semua, lalu pulihkan persis',async()=>{
    await p.click('#tb-data');await p.waitForTimeout(80);await p.foto('d-cadangan');const[d]=await Promise.all([p.waitForEvent('download'),p.click('#dlg .b:has-text("Unduh cadangan")')]);
    A.equal(d.suggestedFilename(),'dibayarin-aset-2026-12-22.json');file=out+'cadangan-tes.json';await d.saveAs(file);const lama=await p.data();
    await p.click('text=Hapus semua data');punya(await p.teks('#dlg'),'bakal dihapus');await p.click('#dlg .b:has-text("Hapus semua")');punya(await p.teks('#isi'),'Langkah 1 dari 3');A.equal((await p.data()).tagihan.length,0);
    await p.click('#tb-data');await p.setInputFiles('#berkas',file);await p.waitForTimeout(150);A.deepEqual(await p.data(),lama);punya(await p.teks('#toast'),'Data dipulihkan');await p.ke('target');punya(await p.teks('#isi'),'Nabung Rp60 juta');
  });
  await cek('cadangan rusak ditolak, data lama aman',async()=>{
    const lama=await p.data();
    for(const[isi,pesan]of[['bukan json','nggak kebaca'],['{"v":1}','Ini bukan file cadangan'],['[]','Ini bukan file cadangan'],['null','Ini bukan file cadangan']]){
      fs.writeFileSync(out+'rusak.json',isi);if(!await p.locator('#dlg').isVisible())await p.click('#tb-data');await p.setInputFiles('#berkas',out+'rusak.json');await p.waitForTimeout(80);punya(await p.teks('#dt-k'),pesan);
    }
    A.deepEqual(await p.data(),lama);await p.press('body','Escape');
  });
  await p.context().close();}

  if(main('aneh')){console.log('Kondisi aneh');
  p=await buka({nama:'rusak',sebelum:()=>{if(!sessionStorage.x){localStorage.setItem('dibayarin-aset-v1','{"v":1,rusak');sessionStorage.x=1}}});
  await cek('data rusak: dikasih tau, salinannya disimpan',async()=>{punya(await p.teks('#tanda'),'nggak kebaca','Pulihkan cadangan');A.equal(await p.evaluate(()=>localStorage.getItem('dibayarin-aset-v1-rusak')),'{"v":1,rusak');
    await p.click('text=Pulihkan cadangan');A.equal(await p.locator('text=Hapus semua data').count(),0);await p.press('body','Escape');await p.evaluate(()=>{location.hash='constructor'});await p.waitForTimeout(60);punya(await p.teks('h1'),'4 dari 11')});
  await p.context().close();
  p=await buka({nama:'blokir',sebelum:()=>Object.defineProperty(window,'localStorage',{get(){throw new DOMException('x','SecurityError')}})});
  await cek('penyimpanan diblokir: tetap jalan dan dikasih tau',async()=>{punya(await p.teks('#tanda'),'nggak ngizinin nyimpen data');await p.click('.tb');await p.fill('#tb-nama','X');await p.fill('#tb-jumlah','5rb');await p.click('#frm .b:has-text("Simpan")');punya(await p.teks('.wall'),'X')});
  await p.context().close();
  p=await buka({nama:'lewati'});
  await cek('lewatin tagihan dan aset: semua halaman tetap jelas',async()=>{
    await p.click('text=Mulai dengan dataku');await p.check('#jt-sumber');await p.fill('#tg-tuju','3');punya(await p.teks('#tg-kata'),'Kurang 3 sumber');await p.click('#frm-mulai .b:has-text("Lanjut")');await p.click('text=Lewati');await p.click('text=Belum punya aset');
    punya(await p.teks('#isi'),'Tagihan apa yang mau dibayarin aset duluan?','Belum ada aset yang ngasih uang','0 dari 3 sumber');await p.screenshot({path:out+'kosong-beranda.png',fullPage:true});
    for(const x of['catatan','target','aset']){await p.ke(x);await p.waitForTimeout(40);await p.screenshot({path:out+'kosong-'+x+'.png',fullPage:true})}
    punya(await p.teks('#isi'),'Aset mana yang beneran kerja buat kamu?','Belum ada.');
    await p.ke('beranda');await p.click('#isi .em .b');await p.fill('#tb-nama','Listrik');await p.fill('#tb-jumlah','300rb');await p.press('#tb-jumlah','Enter');punya(await p.teks('#isi'),'Belum ada tagihan yang dibayarin aset','Mulai dari aset kecil','Kurang Rp300.000 per bulan');
  });
  await p.context().close();
  p=await buka({nama:'contoh diedit'});
  await cek('contoh yang udah diedit bisa dibalikin, dan hapus semua beneran bersih',async()=>{
    await p.click('.tb');await p.fill('#tb-nama','Punyaku');await p.fill('#tb-jumlah','7rb');await p.press('#tb-jumlah','Enter');await p.click('text=Mulai dengan dataku');punya(await p.teks('#isi'),'Langkah 1 dari 3');await p.click('#toast button');punya(await p.teks('.wall'),'Punyaku');
    await p.click('text=Mulai dengan dataku');await p.evaluate(()=>localStorage.setItem('dibayarin-aset-v1-rusak','x'));await p.click('#tb-data');await p.click('text=Hapus semua data');await p.click('#dlg .b:has-text("Hapus semua")');A.equal(await p.evaluate(()=>localStorage.getItem('dibayarin-aset-v1-rusak')),null);
  });
  await p.context().close();
  const lama=()=>{const c={};for(let m=1;m<=11;m++)c['2026-'+String(m).padStart(2,'0')]={masuk:5e6,keluar:3e6,nm:0,nk:0,pasif:1e5,tutup:1};if(!localStorage.getItem('dibayarin-aset-v1'))localStorage.setItem('dibayarin-aset-v1',JSON.stringify({v:1,contoh:false,batas:5,langkah:0,cek:c,tagihan:[{id:'a',nama:'Air',jumlah:1e5}],aset:[{id:'s',nama:'SBN',jenis:'sbn',nilai:2e7,utang:0,masuk:1e5,keluar:0,jam:0}],target:[{id:'t',jenis:'kekayaan',tuju:3e7,tahun:2026},{id:'n',jenis:'tabungan',tuju:22e6,tahun:2026}],catat:[]}))};
  p=await buka({nama:'2027',jam:'2027-01-03T10:00:00+07:00',sebelum:lama});
  await cek('3 Januari 2027: nagih cek Desember dan target baru',async()=>{
    punya(await p.teks('#isi'),'Desember belum dicek','Target 2027 belum ada','Tagihanmu udah dibayarin aset','Semua ketutup','Pas, belum ada lebihnya');await p.click('text=Isi cek bulanan');A.equal(await p.inputValue('#ck-bln'),'2026-12');
    await p.fill('#ck-masuk','5jt');await p.fill('#ck-keluar','4jt');await p.fill('[id="ck-n-s"]','25jt');await p.click('#frm .b:has-text("Simpan cek")');await p.click('#frm .b:has-text("Selesai")');A.ok(!(await p.teks('#isi')).includes('belum dicek'));
    const d=await p.data();A.equal(d.target[0].akhir,25e6);await p.ke('target');await p.click('label:has-text("2026")');punya(await p.teks('#isi'),'1 dari 2 tercapai','Rp23 juta dari Rp22 juta','2026 udah ditutup, kurang Rp5 juta');
  });
  await p.context().close();}

  if(main('claude')){console.log('Tiruan lingkungan claude.ai');
  const tiru=(kode)=>`window.claude={use:async n=>${kode}}`;
  for(const[kode,nama,label,pesan]of[
    ['({save:async r=>{window.__r=r;return{status:"saved"}}})','unduhan diterima','Unduh cadangan','Cadangan diunduh.'],
    ['({save:async()=>{throw{code:"declined"}}})','unduhan ditolak orangnya','Unduh cadangan','Unduhan dibatalkan.'],
    ['({save:async()=>{throw{code:"rate_limited"}}})','unduhan kebanyakan','Unduh cadangan','Coba lagi sebentar'],
    ['({save:async()=>{throw{code:"host_unavailable"}}})','unduhan nggak didukung','Salin cadangan','Unduhan nggak bisa di sini']]){
    p=await buka({nama,sebelum:tiru(kode)});
    await cek(nama,async()=>{await p.click('#tb-data');A.equal(await p.teks('#dlg [data-a=unduh]'),'Unduh cadangan');await p.click('#dlg [data-a=unduh]');await p.waitForTimeout(60);punya(await p.teks('#dt-k'),pesan);A.equal(await p.teks('#dlg [data-a=unduh]'),label);
      if(kode.includes('__r')){const r=await p.evaluate(()=>window.__r);A.equal(r.filename,'dibayarin-aset-2026-12-22.json');A.equal(JSON.parse(r.data).aset.length,7)}});
    await p.context().close();
  }
  p=await buka({nama:'null',sebelum:tiru('null')});
  await cek('unduhan nggak ada: jadi tombol salin, dan salinannya bisa dipulihkan',async()=>{await p.context().grantPermissions(['clipboard-read','clipboard-write']);await p.click('#tb-data');await p.click('text=Salin cadangan');await p.waitForTimeout(120);punya(await p.teks('#dt-k'),'Udah disalin');const t=await p.evaluate(()=>navigator.clipboard.readText());A.equal(JSON.parse(t).tagihan.length,11)});
  await p.context().close();
  p=await buka({nama:'bingkai'});
  await cek('di dalam bingkai tanpa dukungan: nggak pernah bohong bilang udah diunduh',async()=>{await p.evaluate(u=>{document.body.innerHTML='<iframe id="f" sandbox="allow-scripts allow-same-origin" style="width:100%;height:700px" src="'+u+'"></iframe>'},url);const f=p.frameLocator('#f');await f.locator('#tb-data').click();A.equal(await f.locator('#dlg [data-a=unduh]').innerText(),'Salin cadangan')});
  await p.context().close();
  p=await buka({nama:'segar',sebelum:()=>{window.claude={use:async()=>null,hot:{snapshot(f){window.__snap=f},ready(f){f(JSON.parse(sessionStorage.__d||'{}'))}}}}});
  await cek('halaman diperbarui di tengah ngisi: isian nggak hilang',async()=>{
    const ulang=async()=>{await p.evaluate(()=>{sessionStorage.__d=JSON.stringify(window.__snap())});await p.reload();await p.waitForTimeout(200)};
    await p.ke('aset');await p.click('.band .b:has-text("Tambah aset")');await p.fill('#as-nama','Kos');await p.selectOption('#as-jenis','properti');await p.fill('#as-masuk','900rb');await p.fill('#as-jam','40');await ulang();
    A.equal(await p.inputValue('#as-nama'),'Kos');A.equal(await p.inputValue('#as-jenis'),'properti');punya(await p.teks('#as-uji'),'Kerjaan terselubung');await p.press('body','Escape');
    await p.ke('target');await p.click('label:has-text("2027")');await p.click('text=Tambah target');await p.check('#jt-tujuan');await p.fill('#tg-nama','Nikah');await p.fill('#tg-tuju','50jt');await ulang();
    A.equal(await p.isChecked('#jt-tujuan'),true);A.equal(await p.inputValue('#tg-nama'),'Nikah');A.equal(await p.inputValue('#tg-tuju'),'50jt');punya(await p.teks('#tg-kata'),'per bulan mulai Januari');await p.press('body','Escape');
    await p.ke('catatan');await p.fill('#q','bakso 20rb');await ulang();A.equal(await p.inputValue('#q'),'bakso 20rb');
    await p.click('text=Mulai dengan dataku');await p.check('#jt-pemasukan');await p.fill('#tg-tuju','120jt');await ulang();A.equal(await p.inputValue('#tg-tuju'),'120jt');punya(await p.teks('#tg-kata'),'Perlu Rp10 juta per bulan');
  });
  await p.context().close();
  }
  if(main('kepala')){
  for(const[w,maks]of[[360,112],[720,112],[1000,112],[1280,72]]){
    p=await buka({nama:'kepala'+w,w});
    await cek(`kepala halaman muat di ${w}px bareng 3 tombol claude.ai`,async()=>{
      await p.evaluate(()=>{const h=document.getElementById('atas');for(let i=0;i<3;i++){const b=document.createElement('button');b.style.cssText='width:36px;height:36px;flex:none';b.textContent='x';h.append(b)}});
      const r=await p.evaluate(()=>{const h=document.getElementById('atas').getBoundingClientRect();return{t:h.height,l:document.documentElement.scrollWidth-innerWidth,baris:new Set([...document.querySelectorAll('#atas>*')].filter(e=>e.offsetParent).map(e=>{const b=e.getBoundingClientRect();return Math.round((b.top+b.bottom)/2/12)})).size}});
      A.ok(r.t<=maks&&r.l<=0,JSON.stringify(r));await p.foto('kepala-'+w);
    });
    await p.context().close();
  }}

  // Layar pendek: kolom yang lagi diisi nggak boleh ketutup baris tombol yang nempel di bawah.
  if(main('pendek')){console.log('Layar pendek');await Promise.all([[1280,609],[1366,560],[390,664],[360,560]].map(([w,h])=>cek(`isian nggak ketutup tombol di ${w}x${h}`,async()=>{
    const p=await buka({nama:`pendek${w}`,w,h}),jelas=async(sel,kapan)=>{await p.waitForTimeout(kapan?500:80);const o=await p.evaluate(sel=>{const e=document.querySelector(sel),r=e.getBoundingClientRect(),x=r.left+r.width/2,kena=y=>{const t=document.elementFromPoint(x,y);return t===e||e.contains(t)};return[kena(r.top+3)&&kena(r.bottom-3),Math.round(r.top),Math.round(r.bottom)]},sel);A.ok(o[0],`${sel} ketutup ${kapan||'waktu difokus'} (${o[1]} sampai ${o[2]} dari ${h})`)};
    await p.click('text=Mulai dengan dataku');await p.click('label:has(#jt-tabungan)');await jelas('#tg-tuju','sesudah pilih jenis');
    await p.click('#frm-mulai .b:has-text("Lanjut")');await jelas('#tg-tuju','sesudah salah isi');await jelas('#tg-tuju-k','sesudah salah isi');await p.foto(`pendek-${w}`);
    await p.click('label:has(#jt-tujuan)');await jelas('#tg-nama','sesudah ganti jenis');await p.fill('#tg-nama','Umrah');await p.press('#tg-nama','Tab');await jelas('#tg-tuju');await p.fill('#tg-tuju','30jt');await p.press('#tg-tuju','Tab');await jelas('#tg-kini');await p.press('#tg-kini','Tab');await jelas('#tg-th');
    await p.click('#frm-mulai .b:has-text("Lanjut")');for(let i=0;i<10;i++){await p.focus('#pr-'+i);await jelas('#pr-'+i)}await p.click('text=Lewati');
    for(const i of['nama','masuk','keluar','jam','nilai','utang']){await p.focus('#as-'+i);await jelas('#as-'+i)}
    await p.fill('#as-nama','Deposito');await p.fill('#as-masuk','50rb');await p.fill('#as-nilai','10jt');await p.click('#frm-mulai .b:has-text("Simpan aset ini")');await p.click('#frm-mulai .b:has-text("Selesai")');
    await p.click('text=Isi cek bulanan');for(const e of await p.locator('#frm input').all()){const id=await e.getAttribute('id');await e.focus();await jelas(`[id="${id}"]`)}await p.click('#frm .b:has-text("Batal")');
    await p.ke('target');await p.click('text=Tambah target');await p.click('#dlg label:has(#jt-pemasukan)');await jelas('#tg-tuju','sesudah pilih jenis di jendela');await p.click('#dlg .b:has-text("Simpan")');await jelas('#tg-tuju-k','sesudah salah isi di jendela');
    await p.context().close();
  })))}
  for(const[w,h]of[[360,760],[720,900],[1280,800],[1600,950]].filter(x=>main('lebar'+x[0])))for(const skema of['light','dark']){
    p=await buka({nama:w+skema,w,h,skema});
    await cek(`${w}px ${skema}: nggak geser ke samping`,async()=>{
      for(const x of['beranda','catatan','target','aset']){await p.evaluate(y=>{location.hash=y},x);await p.waitForTimeout(80);const l=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);A.ok(l<=0,x+' lebih '+l);
        if((w===360&&skema==='light')||(w===1280)||(w===720&&skema==='dark'))await p.screenshot({path:`${out}${x}-${w}-${skema}.png`,fullPage:true})}
      for(const[k,i]of[['tagihan',''],['aset','a1'],['target',''],['cek','2026-12'],['data','']]){
        await p.evaluate(([k,i])=>{const b=document.createElement('button');b.dataset.a='buka';b.dataset.k=k;b.dataset.i=i;document.body.append(b);b.click();b.remove()},[k,i]);
        if(k==='target')await p.check('#jt-tabungan');await p.waitForTimeout(60);
        const o=await p.evaluate(()=>{const d=document.getElementById('dlg');return[d.scrollWidth-d.clientWidth,[...d.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>d.getBoundingClientRect().right+1&&!e.matches('[type=radio]')).length]});A.ok(o[0]<=0&&o[1]===0,k+' '+o);
        if((w===360&&skema==='light')||(w===1280&&skema==='dark'))await p.foto(`d-${k}-${w}-${skema}`);await p.press('body','Escape');await p.waitForTimeout(40);
      }
    });
    await p.context().close();
  }
  await b.close();
  console.log(`[${B}] ${lulus} lolos, ${gagal.length} gagal`,gagal);console.log(((Date.now()-T0)/1e3).toFixed(1)+' detik. Eror halaman:',eror.length?[...new Set(eror)]:'tidak ada');process.exitCode=gagal.length||eror.length?1:0;
})();
