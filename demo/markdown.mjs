// Renders the small Markdown subset that SignalHarrier writes itself: headings, one-line
// paragraphs, lists, check boxes, tables, bold, code and links within the page.
// All text is escaped. Anything outside the subset is an error, never raw HTML.
const escape=text=>text.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const slug=text=>text.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
// Splits text into literal characters and Markdown marks, resolving backslash escapes.
function tokens(text){
 const out=[];
 for(let i=0;i<text.length;i++){
  if(text[i]==='\\'&&/[!-/:-@[-`{-~]/.test(text[i+1]??'')){out.push({text:text[++i]});continue;}
  out.push({text:text[i],mark:/[*`[|]/.test(text[i])});
 }
 return out;
}
function inline(list){
 let html='',bold=false;
 for(let i=0;i<list.length;i++){
  const {text,mark}=list[i];
  if(mark&&text==='*'&&list[i+1]?.mark&&list[i+1].text==='*'){html+=bold?'</strong>':'<strong>';bold=!bold;i++;continue;}
  if(mark&&text==='`'){
   const end=list.findIndex((t,j)=>j>i&&t.mark&&t.text==='`');if(end<0)throw Error('Unclosed code text.');
   html+='<code>'+escape(list.slice(i+1,end).map(t=>t.text).join(''))+'</code>';i=end;continue;
  }
  if(mark&&text==='['){
   const rest=list.slice(i).map(t=>t.text).join(''),link=/^\[([^\]]+)\]\(([^)]*)\)/.exec(rest);
   if(link){
    if(!/^#[a-z0-9-]+$/.test(link[2]))throw Error('Only links within the page are supported.');
    html+='<a href="'+link[2]+'">'+escape(link[1])+'</a>';i+=link[0].length-1;continue;
   }
  }
  html+=escape(text);
 }
 if(bold)throw Error('Unclosed bold text.');
 return html;
}
const render=text=>inline(tokens(text));
const plainText=text=>tokens(text).filter(t=>!t.mark).map(t=>t.text).join('');
function cells(line){
 const row=[[]];for(const token of tokens(line.trim()))if(token.mark&&token.text==='|')row.push([]);else row.at(-1).push(token);
 if(row[0].length||row.at(-1).length)throw Error('Table rows start and end with a bar.');
 return row.slice(1,-1).map(cell=>inline(cell).trim());
}
function table(lines,label){
 const [head,rule,...rows]=lines;
 if(!/^\|(---\|)+$/.test(rule??''))throw Error('Table without a header rule.');
 const heads=cells(head),body=rows.map(cells);
 if(body.some(row=>row.length!==heads.length))throw Error('Uneven table row.');
 // Focusable, because a wide table scrolls inside its own area.
 return '<div class="table" role="region" tabindex="0" aria-label="'+escape(label)+'"><table><thead><tr>'+heads.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'
  +body.map(row=>'<tr>'+row.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
const ITEM=/^( *)(- \[ \]|-|\d+\.) (.*)$/;
function list(lines){
 const parsed=lines.map(line=>{const [,space,mark,text]=ITEM.exec(line);return {depth:space.length/2,ordered:/\d/.test(mark),check:mark.includes('['),text};});
 let at=0;
 function level(depth){
  const tag=parsed[at].ordered?'ol':'ul';let html='<'+tag+'>';
  while(at<parsed.length&&parsed[at].depth>=depth){
   const item=parsed[at++];if(item.depth!==depth)throw Error('List items may only go one level deeper at a time.');
   const text=render(item.text);
   html+='<li>'+(item.check?'<label><input type="checkbox"> <span>'+text+'</span></label>':text)+(parsed[at]?.depth>depth?level(depth+1):'')+'</li>';
  }
  return html+'</'+tag+'>';
 }
 return level(0);
}
export function renderMarkdown(source){
 const lines=source.split('\n'),html=[],ids=new Set();let title='',section='Table';
 const take=test=>{const from=at;while(at<lines.length&&test(lines[at]))at++;return lines.slice(from,at);};
 let at=0;
 while(at<lines.length){
  const line=lines[at],heading=/^(#{1,3}) (.+)$/.exec(line);
  if(!line.trim()){at++;continue;}
  if(heading){
   const level=heading[1].length,text=plainText(heading[2]);let id=slug(text)||'section';while(ids.has(id))id+='-2';ids.add(id);
   if(level===1){if(title)throw Error('Only one title is allowed.');title=text;}else section=text;
   html.push('<h'+level+' id="'+id+'">'+render(heading[2])+'</h'+level+'>');at++;
  }else if(line.startsWith('|'))html.push(table(take(l=>l.startsWith('|')),section));
  else if(ITEM.test(line))html.push(list(take(l=>ITEM.test(l))));
  else if(/^[<>#~=]|^```/.test(line))throw Error('Unsupported Markdown.');
  else{html.push('<p>'+render(line)+'</p>');at++;}
 }
 return {title,html:html.join('\n')};
}
