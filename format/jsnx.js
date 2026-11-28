/* JSNXSheets.Workbook — draft v1.0 reference implementation. No dependencies. */
(function (root) {
  'use strict';
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', {fatal:true, ignoreBOM:true});
  const MAX = 64 * 1024 * 1024, META = 64 * 1024, ARCH = MAX + META + 1024;
  const W = 'Workbook.json', M = 'Manifest.json', PROFILE = 'JSNXSheets.Workbook';
  const fail = s => { throw new Error('JSNX: ' + s); };
  const check = (v,s) => { if (!v) fail(s); };
  const bytes = x => typeof x === 'string' ? enc.encode(x) : x instanceof Uint8Array ? x : x instanceof ArrayBuffer ? new Uint8Array(x) : fail('Expected UTF-8 text or bytes');
  const view = b => new DataView(b.buffer,b.byteOffset,b.byteLength);
  const crcTable = Uint32Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++) i=(i>>>1)^((i&1)?0xedb88320:0);return i>>>0;});
  function crc(b){let c=0xffffffff;for(const x of b)c=(c>>>8)^crcTable[(c^x)&255];return (c^0xffffffff)>>>0;}
  async function hash(b){check(root.crypto?.subtle,'Web Crypto unavailable');return Array.from(new Uint8Array(await root.crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');}
  function json(b){return JSON.parse(dec.decode(b));}
  function workbook(b){const j=json(b);check(j && typeof j==='object' && Array.isArray(j.sheets),'Not a workbook');return j;}
  async function transform(b,mode,limit){
    const C=mode==='compress'?root.CompressionStream:root.DecompressionStream;
    check(typeof C==='function','Native compression unavailable');
    const reader=new Blob([b]).stream().pipeThrough(new C('deflate-raw')).getReader();
    const chunks=[];let n=0;
    try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>limit){await reader.cancel();fail('Compression/decompression limit exceeded');}chunks.push(value);}}
    finally{reader.releaseLock();}
    const result=new Uint8Array(n);let p=0;for(const c of chunks){result.set(c,p);p+=c.length;}return result;
  }
  function concat(parts){const out=new Uint8Array(parts.reduce((n,b)=>n+b.length,0));let p=0;for(const b of parts){out.set(b,p);p+=b.length;}return out;}
  function header(n){const b=new Uint8Array(n),d=view(b);return {b,u:(p,x)=>d.setUint16(p,x,true),v:(p,x)=>d.setUint32(p,x,true)};}
  function zip(entries){let offset=0;const locals=[],central=[];
    for(const e of entries){const name=enc.encode(e.name),c=crc(e.raw),h=header(30),k=header(46);
      h.v(0,0x04034b50);h.u(4,20);h.u(6,0x800);h.u(8,e.method);h.u(12,33);h.v(14,c);h.v(18,e.data.length);h.v(22,e.raw.length);h.u(26,name.length);
      k.v(0,0x02014b50);k.u(4,20);k.u(6,20);k.u(8,0x800);k.u(10,e.method);k.u(14,33);k.v(16,c);k.v(20,e.data.length);k.v(24,e.raw.length);k.u(28,name.length);k.v(42,offset);
      locals.push(h.b,name,e.data);central.push(k.b,name);offset+=30+name.length+e.data.length;
    }
    const cd=concat(central),end=header(22);end.v(0,0x06054b50);end.u(8,entries.length);end.u(10,entries.length);end.v(12,cd.length);end.v(16,offset);return concat([...locals,cd,end.b]);
  }
  async function pack(input,generator={application:'JSNXSheets',version:'draft'}){
    const raw=bytes(input).slice();check(raw.length>0&&raw.length<=MAX,'Workbook size limit');workbook(raw);
    check(typeof generator?.application==='string'&&typeof generator?.version==='string','Invalid generator');
    const compressed=await transform(raw,'compress',MAX+65536),method=compressed.length<raw.length?8:0;
    const manifest={format:'JSNX',formatVersion:'1.0',profile:PROFILE,documentType:'workbook',schema:'kendo-spreadsheet',content:W,encoding:'UTF-8',compression:method===8?'DEFLATE':'STORE',generator:{application:generator.application,version:generator.version},integrity:{algorithm:'SHA-256',entries:{[W]:{size:raw.length,sha256:await hash(raw)}}}};
    const meta=enc.encode(JSON.stringify(manifest));check(meta.length<=META,'Manifest size limit');
    return zip([{name:W,raw,data:method===8?compressed:raw,method},{name:M,raw:meta,data:meta,method:0}]);
  }
  async function unpack(input){
    const b=bytes(input).slice(),d=view(b),u=p=>d.getUint16(p,true),v=p=>d.getUint32(p,true),end=b.length-22;
    check(b.length>=22&&b.length<=ARCH,'Archive size limit');
    check(v(end)===0x06054b50&&u(end+4)===0&&u(end+6)===0&&u(end+8)===2&&u(end+10)===2&&u(end+20)===0,'Unsupported ZIP end record');
    const cd=v(end+16);check(cd+v(end+12)===end,'Invalid central directory');
    const entries=new Map(),ranges=[];let p=cd;
    for(let i=0;i<2;i++){
      check(p+46<=end&&v(p)===0x02014b50,'Invalid central entry');
      const flags=u(p+8),method=u(p+10),c=v(p+16),cs=v(p+20),rs=v(p+24),nl=u(p+28),off=v(p+42);
      check((flags===0||flags===0x800)&&(method===0||method===8)&&u(p+30)===0&&u(p+32)===0&&u(p+34)===0&&p+46+nl<=end,'Unsupported ZIP entry');
      const name=dec.decode(b.subarray(p+46,p+46+nl));check((name===W||name===M)&&!entries.has(name),'Unexpected or duplicate entry');
      check(rs<=(name===W?MAX:META)&&cs<=ARCH&&off+30<=cd&&v(off)===0x04034b50,'Invalid entry size or offset');
      check(u(off+6)===flags&&u(off+8)===method&&v(off+14)===c&&v(off+18)===cs&&v(off+22)===rs&&u(off+26)===nl&&u(off+28)===0,'Local/central header mismatch');
      const start=off+30+nl;check(start+cs<=cd&&dec.decode(b.subarray(off+30,start))===name,'Invalid local entry');
      check(method!==0||cs===rs,'Invalid stored size');ranges.push([off,start+cs]);entries.set(name,{method,c,cs,rs,start});p+=46+nl;
    }
    ranges.sort((a,b)=>a[0]-b[0]);check(p===end&&ranges[0][0]===0&&ranges[0][1]===ranges[1][0]&&ranges[1][1]===cd,'Overlapping or extraneous ZIP data');
    async function extract(name){const e=entries.get(name),data=b.subarray(e.start,e.start+e.cs),raw=e.method===0?data.slice():await transform(data,'decompress',e.rs);check(raw.length===e.rs&&crc(raw)===e.c,'ZIP integrity failure');return raw;}
    const manifest=json(await extract(M));check(manifest?.format==='JSNX'&&manifest.formatVersion==='1.0'&&manifest.profile===PROFILE&&manifest.documentType==='workbook'&&manifest.schema==='kendo-spreadsheet'&&manifest.content===W&&manifest.encoding==='UTF-8'&&manifest.compression===(entries.get(W).method===8?'DEFLATE':'STORE'),'Unsupported manifest/profile');
    check(typeof manifest.generator?.application==='string'&&typeof manifest.generator?.version==='string','Invalid generator');
    const proof=manifest.integrity?.entries?.[W];check(manifest.integrity?.algorithm==='SHA-256'&&proof?.size===entries.get(W).rs&&typeof proof.sha256==='string'&&/^[a-f0-9]{64}$/.test(proof.sha256),'Invalid manifest integrity');
    const raw=await extract(W);check(await hash(raw)===proof.sha256,'SHA-256 mismatch');workbook(raw);return {bytes:raw,text:dec.decode(raw),manifest};
  }
  root.JSNX=Object.freeze({pack,unpack,profile:PROFILE,version:'1.0'});
})(globalThis);
