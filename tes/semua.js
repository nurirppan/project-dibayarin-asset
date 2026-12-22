// Jalankan semua uji browser, beberapa bagian sekaligus. Satu bagian saja: node tes/alur.browser.js kosong
const {spawn}=require('child_process'),path=require('path'),os=require('os');
const antre=[['akun.browser.js','semua'],...['kosong','claude','pendek','aneh','lebar1280','lebar360','lebar720','lebar1600','kepala','contoh'].map(b=>['alur.browser.js',b])],gagal=[];
const jalan=([f,b])=>new Promise(r=>{let t='';const c=spawn(process.execPath,[path.join(__dirname,f),b]);for(const s of[c.stdout,c.stderr])s.on('data',d=>t+=d);c.on('close',k=>{console.log(t.trimEnd()+'\n');if(k)gagal.push(b);r()})});
const pekerja=async()=>{while(antre.length)await jalan(antre.shift())};
Promise.all(Array.from({length:Math.min(6,Math.max(2,os.cpus().length))},pekerja)).then(()=>{console.log(gagal.length?'Bagian yang gagal: '+gagal.join(', '):'Semua bagian lolos.');process.exitCode=gagal.length?1:0});
