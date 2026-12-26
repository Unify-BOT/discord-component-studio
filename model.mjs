// Discord Components V2 supported subset: 1, 2, 9, 10, 14, 17.
// All data is validated before export; no API calls or credential handling.
export const FLAG=32768;
export const NAMES={1:"ボタン行",2:"ボタン",9:"セクション",10:"テキスト",14:"区切り線",17:"コンテナ"};
export const TOP=[10,14,1,9,17], CHILD=[10,14,1,9];
const plain=x=>x!==null&&typeof x==="object"&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
export function make(type){
 switch(type){
 case 10:return {type,content:"ここに文章を入力"};
 case 14:return {type,divider:true,spacing:1};
 case 1:return {type,components:[make(2)]};
 case 2:return {type,style:1,label:"ボタン",custom_id:"action_"+Math.random().toString(36).slice(2,10),disabled:false};
 case 9:return {type,components:[make(10)],accessory:make(2)};
 case 17:return {type,accent_color:5793266,spoiler:false,components:[make(10)]};
 default:throw Error("未対応のコンポーネント");
 }
}
export const presets={
 announcement:()=>[{type:17,accent_color:5793266,spoiler:false,components:[{type:10,content:"# サーバーからのお知らせ\n最新情報をご確認ください。"},make(14),{type:1,components:[{type:2,style:5,label:"詳細を読む",url:"https://example.com",disabled:false}]}]}],
 support:()=>[{type:17,accent_color:3397575,spoiler:false,components:[{type:10,content:"# サポート窓口\n質問やご相談はこちらから。"},{type:9,components:[{type:10,content:"**お問い合わせ**\n担当者が順番に対応します。"}],accessory:{type:2,style:1,label:"チケットを作成",custom_id:"support_open",disabled:false}}]}],
 rules:()=>[{type:10,content:"# サーバールール\n参加前に必ずお読みください。"},make(14),{type:10,content:"1. 他の参加者を尊重する\n2. スパムを禁止する\n3. 個人情報を公開しない"},{type:1,components:[{type:2,style:3,label:"同意する",custom_id:"rules_agree",disabled:false}]}]
};
const len=s=>typeof s==="string"?[...s].length:-1;
const within=(x,min,max)=>len(x)>=min&&len(x)<=max;
const known={1:["type","components"],2:["type","style","label","custom_id","url","disabled"],9:["type","components","accessory"],10:["type","content"],14:["type","divider","spacing"],17:["type","accent_color","spoiler","components"]};
function urlOK(s){try{return typeof s==="string"&&s.length<=512&&/^https?:\/\//i.test(s)&&!new URL(s).username&&!new URL(s).password&&["https:","http:"].includes(new URL(s).protocol)}catch{return false}}
export function validate(components){
 const errors=[];let count=0,text=0;const ids=new Set();
 const fail=(path,msg)=>errors.push(path+"： "+msg);
 function walk(c,allowed,path,depth){
   if(depth>4){fail(path,"階層が深すぎます");return}
   if(!plain(c)||!allowed.includes(c.type)){fail(path,"未対応、または配置できない種類です");return}
   count++;
   for(const k of Object.keys(c))if(!known[c.type].includes(k))fail(path,"未対応の項目 "+k);
   const list=(ls,min,max,types)=>{
     if(!Array.isArray(ls)||ls.length<min||ls.length>max){fail(path,"子要素は "+min+"〜"+max+" 件です");return}
     ls.forEach((v,i)=>walk(v,types,path+" / "+(i+1),depth+1))
   };
   switch(c.type){
   case 10:
     if(!within(c.content,1,4000)||!c.content.trim())fail(path,"テキストは 1〜4000 文字の空白以外です");
     if(typeof c.content==="string")text+=c.content.length;break;
   case 14:if(typeof c.divider!=="boolean"||![1,2].includes(c.spacing))fail(path,"区切り線設定が不正です");break;
   case 1:list(c.components,1,5,[2]);break;
   case 9:list(c.components,1,3,[10]);walk(c.accessory,[2],path+" / 右側のボタン",depth+1);break;
   case 17:
     if(c.accent_color!==undefined&&c.accent_color!==null&&(!Number.isInteger(c.accent_color)||c.accent_color<0||c.accent_color>0xffffff))fail(path,"アクセント色が範囲外です");
     if(c.spoiler!==undefined&&typeof c.spoiler!=="boolean")fail(path,"内容を隠す設定（spoiler）は true または false にしてください");
     list(c.components,1,39,CHILD);break;
   case 2:
     if(![1,2,3,4,5].includes(c.style))fail(path,"ボタンのスタイルが不正です");
     if(!within(c.label,1,80)||!c.label.trim())fail(path,"ラベルは1〜80文字です");
     if(c.disabled!==undefined&&typeof c.disabled!=="boolean")fail(path,"無効設定（disabled）は true または false にしてください");
     if(c.style===5){if(!urlOK(c.url))fail(path,"リンクは HTTP(S)、512文字以内です");if("custom_id"in c)fail(path,"リンクボタンに識別名（custom_id）は指定できません")}
     else{if(!within(c.custom_id,1,100)||!c.custom_id.trim())fail(path,"ボタン識別名（custom_id）は1〜100文字です");else if(ids.has(c.custom_id))fail(path,"ボタン識別名（custom_id）が重複しています");else ids.add(c.custom_id);if("url"in c)fail(path,"通常ボタンにリンク先（url）は指定できません")}
     break;
   }
 }
 if(!Array.isArray(components)||components.length===0)fail("メッセージ","コンポーネントを追加してください");
 else components.forEach((v,i)=>walk(v,TOP,String(i+1),0));
 if(count>40)fail("メッセージ","合計40ブロックまでです");
 if(text>4000)fail("メッセージ","テキストの合計は4000 UTF-16単位までです（Unicodeは保守的に計算）");
 return {valid:errors.length===0,errors,count,text};
}
export function toPayload(components){
 const report=validate(components);if(!report.valid)throw Error(report.errors.join("\n"));
 return {flags:FLAG,allowed_mentions:{parse:[],replied_user:false},components:JSON.parse(JSON.stringify(components))};
}
export function fromPayload(input){
 if(typeof input==="string"&&input.length>200000)throw Error("200KBを超える入力は読み込めません");
 let x;try{x=typeof input==="string"?JSON.parse(input):input}catch{throw new Error("JSONの形式が正しくありません。括弧や引用符を確認してください。")}
 if(!plain(x)||x.flags!==FLAG||!Array.isArray(x.components))throw Error("新しいメッセージ形式（flags:32768）のJSONが必要です");
 for(const k of Object.keys(x))if(!["flags","components","allowed_mentions"].includes(k))throw Error("未対応のルート項目: "+k);
 const result=validate(x.components);if(!result.valid)throw Error(result.errors.join("\n"));
 return JSON.parse(JSON.stringify(x.components));
}
