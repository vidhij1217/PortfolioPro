const { extractTextFromFile } = require('./extractText.cjs');
(async()=>{
  try{
    const file = process.argv[2];
    if(!file){ console.error('Usage: node test-extract.js /path/to/file.pdf'); process.exit(1); }
    const name = file.split('/').pop();
    const t = await extractTextFromFile(file, name, 'application/pdf');
    console.log('--- EXTRACTED CHARS:', (t||'').length, '---');
    console.log((t||'').slice(0,1200));
  }catch(e){
    console.error('ERROR:', e && e.message ? e.message : e);
    process.exit(2);
  }
})();
