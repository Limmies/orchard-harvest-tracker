/* Export the supplied, blanked workbook layout using an uncompressed ZIP writer. */
(function(){
const encoder=new TextEncoder(),decoder=new TextDecoder();
function bytes64(s){return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
const crcTable=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
function crc32(a){let n=0xffffffff;for(const b of a)n=crcTable[(n^b)&255]^(n>>>8);return (n^0xffffffff)>>>0}
function zip(files){
 const locals=[],central=[];let offset=0,centralSize=0;
 for(const [name,data] of files){
  const filename=encoder.encode(name),crc=crc32(data),local=new Uint8Array(30+filename.length),lv=new DataView(local.buffer);
  lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x800,true);lv.setUint32(14,crc,true);lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,filename.length,true);local.set(filename,30);
  locals.push(local,data);
  const c=new Uint8Array(46+filename.length),cv=new DataView(c.buffer);
  cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x800,true);cv.setUint32(16,crc,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,filename.length,true);cv.setUint32(42,offset,true);c.set(filename,46);central.push(c);centralSize+=c.length;offset+=local.length+data.length;
 }
 const end=new Uint8Array(22),ev=new DataView(end.buffer);ev.setUint32(0,0x06054b50,true);ev.setUint16(8,files.length,true);ev.setUint16(10,files.length,true);ev.setUint32(12,centralSize,true);ev.setUint32(16,offset,true);
 return [...locals,...central,end];
}
function setCell(xml,ref,value){
 const pattern=new RegExp('<c\\b([^>]*\\br="'+ref+'"[^>]*?)(?:\\s*/>|>[\\s\\S]*?</c>)');
 if(!pattern.test(xml))throw Error('Template cell not found: '+ref);
 return xml.replace(pattern,(_,attrs)=>{attrs=attrs.replace(/\s+t="[^"]*"/g,'').replace(/\s*\/$/,'');return value===''?'<c'+attrs+' />':'<c'+attrs+'><v>'+value+'</v></c>'});
}
function workbookParts(template,state){
 return Object.entries(template).map(([name,base64])=>{
  let bytes=bytes64(base64);const match=name.match(/^xl\/worksheets\/sheet([123])\.xml$/);
  if(match){let xml=decoder.decode(bytes);const site=['KBL','MH','NGD'][Number(match[1])-1];
   for(const [id,values] of Object.entries(state.trees)){
    if(!id.startsWith(site+':'))continue;const row=id.split(':')[1];if(!/^\d+$/.test(row))throw Error('Invalid row');
    const count=values.count??'',weight=values.weight??'';
    for(const n of [count,weight])if(n!==''&&(!Number.isFinite(n)||n<0))throw Error('Invalid value');
    xml=setCell(xml,'G'+row,count);xml=setCell(xml,'H'+row,weight);xml=setCell(xml,'I'+row,count!==''&&weight!==''?count*weight:'');
   }
   bytes=encoder.encode(xml);
  }
  return [name,bytes];
 });
}
window.orchardExcelParts=(template,state)=>zip(workbookParts(template,state));
window.exportOrchardExcel=(template,state)=>{
 const blob=new Blob(window.orchardExcelParts(template,state),{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='orchard-harvest.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
})();
