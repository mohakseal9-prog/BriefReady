export type HighlightKind='budget'|'deadline'|'deliverable'|'requirement'|'vague'|'contact';
export interface Highlight{text:string;kind:HighlightKind;note:string;start:number;end:number}

function normalized(text:string){
 const chars:string[]=[];
 const offsets:number[]=[];
 let pending=false;
 for(let i=0;i<text.length;i++){
  if(/\s/.test(text[i])){
   if(!pending&&chars.length){chars.push(' ');offsets.push(i)}
   pending=true;
  }else{
   chars.push(text[i].toLowerCase());
   offsets.push(i);
   pending=false;
  }
 }
 return{text:chars.join(''),offsets};
}

export function findTextOffsets(email:string,quote:string):{start:number;end:number}|null{
 const source=normalized(email);
 const needle=normalized(quote).text;
 if(!needle)return null;
 const index=source.text.indexOf(needle);
 if(index<0)return null;
 const start=source.offsets[index];
 const end=source.offsets[index+needle.length-1];
 if(start===undefined||end===undefined)return null;
 return{start,end:end+1};
}

export function verifyEvidence(email:string,evidenceEvidence:{[field:string]:string|undefined}):Record<string,string>{
 const verified:Record<string,string>={};
 for(const [field,quote] of Object.entries(evidenceEvidence)){
  if(quote&&findTextOffsets(email,quote))verified[field]=quote;
 }
 return verified;
}

export function verifyHighlights(email:string,highlights:Array<{text:string;kind:HighlightKind;note:string}>):Highlight[]{
 return highlights.flatMap(highlight=>{
  const offsets=findTextOffsets(email,highlight.text);
  return offsets?[{...highlight,...offsets}]:[];
 });
}
