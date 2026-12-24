import test from 'node:test';
import assert from 'node:assert/strict';
import {checkPrintedWorksheet} from '../scripts/pdf-check.mjs';
// A tiny one-page PDF with text at given positions, to show that the check can fail.
function pdf(texts,[width,height]=[595.28,841.89]){
 const stream=texts.map(([x,y,text])=>`BT /F1 10 Tf ${x} ${y} Td (${text}) Tj ET`).join('\n');
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>',`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>`,`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
 let body='%PDF-1.4\n';const at=objects.map((o,i)=>{const start=body.length;body+=`${i+1} 0 obj\n${o}\nendobj\n`;return start;}),xref=body.length;
 return Buffer.from(body+`xref\n0 6\n0000000000 65535 f \n${at.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
}
const good=[[40,700,'Rule'],[100,700,'Seen in Target'],[40,680,'1'],[100,680,'mobile']],options={paper:'A4',landscape:false,rows:[['Rule','Seen in Target'],['1','mobile']]};
test('a worksheet inside the margins passes',async()=>{assert.equal(await checkPrintedWorksheet(pdf(good),options),1);});
test('text off the paper, lost rows, narrow columns and wrong paper all fail',async()=>{
 const fails=(texts,pattern,changes={},size)=>assert.rejects(checkPrintedWorksheet(pdf(texts,size),{...options,...changes}),pattern);
 await fails([...good,[560,600,'cut off here']],/off the paper/);await fails([...good,[40,10,'too low']],/off the paper/);
 await fails(good,/missing or split/,{rows:[['2','tablet']]});
 await fails([[40,700,'Rule'],[480,700,'Seen in Target']],/no room to write/,{writingPoints:100});
 await fails([[40,700,'Rule']],/too narrow for one line/);
 await fails(good,/page is/,{paper:'Letter'});await fails(good,/page is/,{landscape:true});
});
