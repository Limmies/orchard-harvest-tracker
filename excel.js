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
 const files=Object.entries(template).map(([name,base64])=>{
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
 const xmlEscape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
 const sheet=(headers,rows)=>'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>'+[headers,...rows].map((row,i)=>'<row r="'+(i+1)+'">'+row.map((v,j)=>'<c r="'+String.fromCharCode(65+j)+(i+1)+'" s="'+(i===0?1:0)+'" t="inlineStr"><is><t>'+xmlEscape(v)+'</t></is></c>').join('')+'</row>').join('')+'</sheetData></worksheet>';
 const plusDays=(date,days)=>{if(!date||!Number.isFinite(days))return '';const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);};
 const protocol=window.ORCHARD_DATA?.protocol;
 const schedules=Object.entries(state.batches||{}).sort().map(([id,row])=>{
  const [site,code]=id.split(':'),weeks=protocol?.weeks[protocol?.cultivars[code]?.group];
  const transferDue=plusDays(row.cold||row.harvest||row.plan,weeks*7);
  const assessmentDue=plusDays(row.transfer||transferDue,protocol?.shelfDays);
  return [site,code,row.plan,row.harvest,row.cold,transferDue,row.transfer,assessmentDue,row.complete];
 });
 const extras=[['Harvest schedule',sheet(['Site','Cultivar','Expected harvest','Actual harvest','Cold-storage entry','Planned move to 20 C','Actual move to 20 C','PSL assessment due','Assessment completed'],schedules)],['Export details',sheet(['Item','Value'],[['Exported at',new Date().toISOString()],['Harvest season','2026'],['Pending browser uploads',(state.syncPending||[]).length],['Data','Latest saved counts and average weights. Blank means unrecorded; zero is recorded.'],['Watch uploads','Only counts acknowledged by the cloud can appear here. Check the watch sync status.']])]];
 const update=(name,find,replacement)=>{const part=files.find(p=>p[0]===name);part[1]=encoder.encode(decoder.decode(part[1]).replace(find,replacement));};
 extras.forEach(([name,xml],index)=>{
  const id=index+4;
  files.push(['xl/worksheets/sheet'+id+'.xml',encoder.encode(xml)]);
  update('xl/workbook.xml','</sheets>','<sheet name="'+name+'" sheetId="'+id+'" r:id="rIdExtra'+id+'"/></sheets>');
  update('xl/_rels/workbook.xml.rels','</Relationships>','<Relationship Id="rIdExtra'+id+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+id+'.xml"/></Relationships>');
  update('[Content_Types].xml','</Types>','<Override PartName="/xl/worksheets/sheet'+id+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
 });
 return files;
}
window.orchardExcelParts=(template,state)=>zip(workbookParts(template,state));
window.exportOrchardExcel=(template,state)=>{
 const blob=new Blob(window.orchardExcelParts(template,state),{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='orchard-harvest.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
})();
