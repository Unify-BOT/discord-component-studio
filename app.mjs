import {NAMES,TOP,CHILD,make,presets,validate,toPayload,fromPayload} from "./model.mjs";
const $=id=>document.getElementById(id);
const storageKey="component-studio-v1";
let state=presets.announcement();let timer;let pendingFrame=0;let latestJSON="";let blockMap=new WeakMap();
try{const saved=localStorage.getItem(storageKey);if(saved)state=fromPayload(saved)}catch{}
const create=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
function button(text,cls,handler,label){let e=create("button",cls,text);e.type="button";if(label)e.setAttribute("aria-label",label);e.addEventListener("click",handler);return e}
function notify(text){clearTimeout(timer);$("toast").textContent=text;$("toast").style.display="block";timer=setTimeout(()=>$("toast").style.display="none",2100)}
function field(label,element,wide=false){const l=create("label",wide?"wide":"");l.append(create("span","",label),element);return l}
function textField(label,value,change,area=false,max=4000){const el=create(area?"textarea":"input");if(!area)el.type="text";else el.rows=3;el.value=value??"";el.maxLength=max;el.addEventListener("input",()=>{change(el.value);scheduleRefresh()});return field(label,el,area)}
function selectField(label,value,options,change){const el=create("select");for(const [v,name]of options){const o=create("option","",name);o.value=v;el.append(o)}el.value=String(value);el.addEventListener("change",()=>{change(Number(el.value));render()});return field(label,el)}
function checkField(label,value,change){const el=create("input");el.type="checkbox";el.checked=value;el.addEventListener("change",()=>{change(el.checked);refresh()});const l=create("label","check");l.append(el,create("span","",label));return l}
function addButtons(list,types,max=40){const e=create("div","add-bar inside");for(const t of types){const b=button("+ "+NAMES[t],"",()=>{if(list.length>=max||validate(state).count>=40){notify("追加できる上限に達しています");return}const item=make(t);list.push(item);render(item)});b.disabled=list.length>=max;e.append(b)}return e}
function editBlock(c,list,index,accessory=false) {
 const block=create("article","block");block.dataset.component=String(c.type);blockMap.set(c,block);block.componentData=c;const header=create("div","block-header");const tag=create("span","type-badge",NAMES[c.type]);tag.append(create("small","",String(c.type)));header.append(tag);
 if(!accessory){const controls=create("div","block-controls");let up=button("↑","btn mini",()=>{[list[index-1],list[index]]=[list[index],list[index-1]];render()},"上に移動");up.disabled=index===0;let down=button("↓","btn mini",()=>{[list[index+1],list[index]]=[list[index],list[index+1]];render()},"下に移動");down.disabled=index===list.length-1;controls.append(up,down,button("削除","btn mini danger",()=>{list.splice(index,1);render(list[Math.min(index,list.length-1)]??null)},NAMES[c.type]+"を削除"));header.append(controls)}
 const body=create("div","block-body");block.append(header,body);
 switch(c.type){
 case 10:body.append(textField("本文（Markdown形式）",c.content,v=>c.content=v,true,4000));break;
 case 14:body.append(selectField("間隔",c.spacing??1,[[1,"小"],[2,"大"]],v=>c.spacing=v),checkField("線を表示",c.divider??true,v=>c.divider=v));break;
 case 2:
   body.append(textField("ラベル",c.label,v=>c.label=v,false,80),selectField("種類",c.style,[[1,"プライマリ"],[2,"セカンダリ"],[3,"成功"],[4,"危険"],[5,"リンク"]],v=>{c.style=v;if(v===5){delete c.custom_id;c.url="https://example.com"}else{delete c.url;c.custom_id??=make(2).custom_id}}));
   if(c.style===5)body.append(textField("リンク先（URL）",c.url,v=>c.url=v,false,512));else body.append(textField("ボタン識別名（custom_id）",c.custom_id,v=>c.custom_id=v,false,100));
   body.append(checkField("無効状態",c.disabled??false,v=>c.disabled=v));break;
 case 17:{
   const color=create("input");color.type="color";color.value="#"+(c.accent_color??0).toString(16).padStart(6,"0");color.disabled=c.accent_color==null;color.addEventListener("input",()=>{c.accent_color=parseInt(color.value.slice(1),16);scheduleRefresh()});body.append(field("アクセント色",color),checkField("色を使用",c.accent_color!=null,v=>{c.accent_color=v?5793266:null;render()}),checkField("内容を隠す（スポイラー）",c.spoiler??false,v=>c.spoiler=v));break;
 }
 }
 if(c.components){const child=create("div","children");child.append(create("p","sub-label","内側のブロック"));c.components.forEach((v,i)=>child.append(editBlock(v,c.components,i)));child.append(addButtons(c.components,c.type===1?[2]:c.type===9?[10]:CHILD,c.type===1?5:c.type===9?3:39));body.append(child)}
 if(c.accessory){const acc=create("div","children");acc.append(create("p","sub-label","右側のボタン"),editBlock(c.accessory,null,0,true));body.append(acc)}
 return block;
}
function markdown(target,text){
 // Only headings and bold are represented. No HTML, embeds, URL navigation, or external asset fetch.
 for(const [idx,line]of String(text??"").split("\n").entries()){
   if(idx)target.append(document.createElement("br"));
   const match=line.match(/^(#{1,3})\s+(.+)$/);const el=match?create(match[1].length===1?"h3":"h4"):create("span");const value=match?match[2]:line;
   let last=0;for(const m of value.matchAll(/\*\*([^*]+)\*\*/g)){el.append(document.createTextNode(value.slice(last,m.index)),create("strong","",m[1]));last=m.index+m[0].length}el.append(document.createTextNode(value.slice(last)));target.append(el);
 }
}
function preview(c){
 switch(c.type){
 case 10:{let e=create("div","pv text");markdown(e,c.content);return e}
 case 14:{let e=create("div","pv separator "+(c.spacing===2?"large":""));if(c.divider)e.append(create("hr"));return e}
 case 2:return create("span","fake-button s"+c.style+(c.disabled?" disabled":""),c.label||"ボタン");
 case 1:{let e=create("div","pv row");c.components.forEach(v=>e.append(preview(v)));return e}
 case 9:{let e=create("div","pv section");let inner=create("div");c.components.forEach(v=>inner.append(preview(v)));e.append(inner,preview(c.accessory));return e}
 case 17:{let e=create("div","pv container");if(Number.isInteger(c.accent_color))e.style.setProperty("--accent","#"+c.accent_color.toString(16).padStart(6,"0"));else e.style.borderLeftWidth="1px";if(c.spoiler)e.append(create("div","spoiler-note","スポイラー指定（実際の表示はDiscordで確認）"));c.components.forEach(v=>e.append(preview(v)));return e}
 default:return create("span","","未対応");
 }
}
function scheduleRefresh(){if(!pendingFrame)pendingFrame=requestAnimationFrame(()=>{pendingFrame=0;refresh()})}
function flushRefresh(){if(pendingFrame){cancelAnimationFrame(pendingFrame);pendingFrame=0;refresh()}}
function refresh(){
 const r=validate(state);$("component-count").textContent=r.count;$("text-count").textContent=r.text;
 const previewContent=$("preview-content");previewContent.replaceChildren(...state.map(preview));
 const val=$("validation");val.classList.toggle("invalid",!r.valid);const message=r.valid?"✓ 検証済み — JSONを使用できます":r.errors.join("\n");if(val.textContent!==message)val.textContent=message;
 $("copy").disabled=$("download").disabled=!r.valid;
 if(r.valid){const json=JSON.stringify(toPayload(state),null,2);if(json!==latestJSON){latestJSON=json;try{localStorage.setItem(storageKey,json)}catch{}}if($("json").textContent!==json)$("json").textContent=json}
 else $("json").textContent="入力エラーを修正するとJSONが生成されます（最後に検証済みの下書きは保持されます）。";
}
function render(preferred){flushRefresh();const active=document.activeElement;const oldBlock=active?.closest(".block");const component=preferred??oldBlock?.componentData;const key=active?.getAttribute("aria-label")??active?.closest("label")?.querySelector("span")?.textContent;blockMap=new WeakMap();$("tree").replaceChildren(...state.map((c,i)=>editBlock(c,state,i)));if(!state.length)$("tree").append(create("div","empty","下のボタンから追加してください。"));const top=addButtons(state,TOP);top.classList.remove("inside");$("add-top").replaceChildren(...top.childNodes);refresh();if(component){const node=blockMap.get(component);if(node){const controls=[...node.querySelectorAll("button,input,select,textarea")].filter(el=>!el.disabled&&el.closest(".block")===node);const same=controls.find(el=>(el.getAttribute("aria-label")??el.closest("label")?.querySelector("span")?.textContent)===key);(same??controls.find(el=>el.matches("textarea,input,select"))??controls[0])?.focus({preventScroll:!preferred})}else if(oldBlock)$("add-top").querySelector("button:not(:disabled)")?.focus()}}
$("preset").addEventListener("change",e=>{let key=e.target.value;if(key&&(!state.length||confirm("現在の構成をひな形で置き換えますか？"))){state=presets[key]();render()}e.target.value=""});
$("reset").addEventListener("click",()=>{if(confirm("現在の構成を消去しますか？")){state=[];latestJSON="";try{localStorage.removeItem(storageKey)}catch{}render()}});
$("theme").addEventListener("click",()=>{const light=$("preview").classList.toggle("light");$("theme").textContent=light?"暗い表示":"明るい表示";$("theme").setAttribute("aria-pressed",String(light))});
$("import").addEventListener("click",()=>{$("import-error").textContent="";$("import-text").value="";$("file").value="";$("import-dialog").showModal()});
$("file").addEventListener("change",async()=>{try{const f=$("file").files[0];if(!f)return;if(f.size>200000)throw Error("200KBを超えるファイルは読み込めません");$("import-text").value=await f.text();$("import-error").textContent=""}catch(e){$("import-error").textContent=e instanceof SyntaxError?"JSONの形式が正しくありません。括弧などを確認してください。":e.message}});
$("import-apply").addEventListener("click",()=>{try{state=fromPayload($("import-text").value);$("import-dialog").close();render();notify("JSONを読み込みました")}catch(e){$("import-error").textContent=e.message}});
$("copy").addEventListener("click",async()=>{flushRefresh();try{const t=JSON.stringify(toPayload(state),null,2);await navigator.clipboard.writeText(t);notify("JSONをコピーしました")}catch{const r=document.createRange();r.selectNodeContents($("json"));const s=window.getSelection();s.removeAllRanges();s.addRange(r);notify("出力を選択しました。手動でコピーしてください")}});
$("download").addEventListener("click",()=>{flushRefresh();try{const u=URL.createObjectURL(new Blob([JSON.stringify(toPayload(state),null,2)],{type:"application/json"}));const a=create("a");a.href=u;a.download="discord-message.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}catch{notify("保存できませんでした。入力内容を確認してください。")}});
window.addEventListener("pagehide",flushRefresh);render();
