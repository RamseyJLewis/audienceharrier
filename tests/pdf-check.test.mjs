import test from 'node:test';
import assert from 'node:assert/strict';
import {checkPrintedWorksheet} from '../scripts/pdf-check.mjs';
// A tiny one-page PDF with a drawn table, to show that each check can fail.
function pdf({rows,edges=[40,100,220],top=700,height=20,extra=[],size=[595.28,841.89]}){
 const bottom=top-rows.length*height,box=(x,y,w,h)=>`${x} ${y} ${w} ${h} re f`,text=([x,y,s])=>`BT /F1 8 Tf ${x} ${y} Td (${s}) Tj ET`;
 const stream=[...Array.from({length:rows.length+1},(_,i)=>box(edges[0],top-i*height,edges.at(-1)-edges[0]+.7,.7)),...edges.map(x=>box(x,bottom,.7,top-bottom)),
  ...rows.flatMap((row,r)=>row.flatMap((s,c)=>s?[text([edges[c]+4,top-r*height-13,s])]:[])),...extra.map(e=>e.length===4?box(...e):text(e))].join('\n');
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${size.join(' ')}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>`,`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
 let body='%PDF-1.4\n';const at=objects.map((o,i)=>{const start=body.length;body+=`${i+1} 0 obj\n${o}\nendobj\n`;return start;}),xref=body.length;
 return Buffer.from(body+`xref\n0 6\n0000000000 65535 f \n${at.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
}
const rows=[['Device','Seen in Target'],['mobile',''],['tablet',''],['mobile','']],options={paper:'A4',landscape:false,tables:[rows]};
const fails=(drawn,pattern,changes={})=>assert.rejects(checkPrintedWorksheet(pdf({rows,...drawn}),{...options,...changes}),pattern);
test('a table inside the margins passes',async()=>{assert.equal(await checkPrintedWorksheet(pdf({rows}),options),1);});
test('text, tall letters or borders off the paper fail',async()=>{
 await fails({extra:[[540,600,'cut off here']]},/off the paper/);await fails({extra:[[40,34.5,'too low']]},/off the paper/);
 await fails({extra:[[300,500,400,.7]]},/border or background/);await fails({edges:[40,100,580]},/border or background/);
});
test('lost, repeated, reordered and extra rows fail',async()=>{
 await fails({rows:rows.slice(0,3)},/missing row "mobile/);
 await fails({rows:[rows[0],rows[1],rows[3],rows[2]]},/expected row "tablet/);
 await fails({rows:[...rows,rows[1]]},/expected row "none/);
 // The missing row's words elsewhere on the page do not count.
 await fails({rows:rows.slice(0,3),extra:[[40,500,'mobile']]},/missing row/);
});
test('text in the wrong cell, across a border or in the writing space fails',async()=>{
 await fails({rows:[rows[0],['','mobile'],...rows.slice(2)]},/expected row "mobile/);
 await fails({edges:[40,60,220]},/crosses the border/);
 await fails({extra:[[150,667,'note']]},/expected row "mobile/);
});
test('a narrow writing column and the wrong paper fail',async()=>{
 await fails({edges:[40,100,165]},/no room to write/);
 await fails({},/the paper is/,{paper:'Letter'});await fails({},/the paper is/,{landscape:true});
});
