// What happens in front of the camera. Each take: how the board starts, then actions at times (ms).
export const css='.sidebar,.chants-column,.concentrate-banner,.conc-intro,.conc-intro-back,.pile-empty{display:none!important}';
const L='Leyline of Divinity',M='Leyline of Corruption';
const P1={name:'Lumoria',lord:'Seris, the Radiant',focus:1,filler:[L]},P2={name:'The Western Army',lord:'Valthorian, the Dark Oath',focus:2,filler:[M]};
const A=[['Faithbound Sister','a1'],['Knight of the Final Light','a2'],['Vindicator of Seris','a3'],['Angel of Evershine','a4']];
const B=[['Oathbound Skirmisher','b1'],['Crimson Hierophant','b2'],['Bonefield Watcher','b3'],['Thornspire Wraith','b4']];
const leys=(x,n)=>Array(n).fill(x);
const play=(p,id)=>({type:'MOVE_CARD',player:p,cardId:id,toZone:'field',toOwner:p});
const tap=(p,id)=>({type:'TAP_CARD',player:p,cardId:id,exhausted:true});
const arrow=(p,a,b)=>({type:'CREATE_ARROW',player:p,fromCardId:a,toCardId:b});
const hp=(p,n)=>({type:'ADJUST_PLAYER_COUNTER',player:p,targetPlayer:p,counter:'health',delta:n});
const pass=p=>({type:'PASS_ACTION',player:p});const die=(p,id)=>({type:'MOVE_CARD',player:p,cardId:id,toZone:'dustrealm',toOwner:p});
const clear={clearArrows:1};
export const takes={
 armies:{ms:3700,set:{p1:{...P1,hand:[...A,['Holy Fire'],[L]],leys:leys(L,4)},p2:{...P2,hand:[...B,[M],[M]],leys:leys(M,4)}},
  act:[[200,play('p1','a1')],[200,{type:'TAP_CARD',player:'p1',cardId:'a1',exhausted:false}],[550,play('p2','b1')],[550,{type:'TAP_CARD',player:'p2',cardId:'b1',exhausted:false}],[950,play('p1','a2')],[950,{type:'TAP_CARD',player:'p1',cardId:'a2',exhausted:false}],[1300,play('p2','b2')],[1300,{type:'TAP_CARD',player:'p2',cardId:'b2',exhausted:false}],[1650,play('p1','a3')],[1650,{type:'TAP_CARD',player:'p1',cardId:'a3',exhausted:false}],[1950,play('p2','b3')],[1950,{type:'TAP_CARD',player:'p2',cardId:'b3',exhausted:false}],[2250,play('p1','a4')],[2250,{type:'TAP_CARD',player:'p1',cardId:'a4',exhausted:false}],[2500,play('p2','b4')],[2500,{type:'TAP_CARD',player:'p2',cardId:'b4',exhausted:false}]]},
 clash:{ms:4300,set:{p1:{...P1,hand:[['Holy Fire'],[L],[L]],field:A,leys:leys(L,4)},p2:{...P2,hand:[[M],[M],[M]],field:B,leys:leys(M,4)}},
  act:[[150,arrow('p1','a2','p2-lord')],[330,tap('p1','a2')],[480,arrow('p1','a4','b3')],[660,tap('p1','a4')],[1300,hp('p2',-2)],[1350,die('p2','b3')],[1500,clear],[1600,pass('p1')],[1950,arrow('p2','b1','p1-lord')],[2100,tap('p2','b1')],[2250,arrow('p2','b4','a1')],[2400,tap('p2','b4')],[3000,hp('p1',-3)],[3050,die('p1','a1')],[3200,clear],[3300,pass('p2')]]},
 // Valthorian strikes back: the Knight and the Angel fall. From 'hide' on, the film draws them itself.
 fall:{ms:3000,set:{p1:{...P1,hand:[['Holy Fire'],[L],[L]],field:[[...A[0]],[...A[1],{exhausted:true}],[...A[2]],[...A[3],{exhausted:true}]],leys:leys(L,4)},p2:{...P2,hand:[[M],[M]],field:[B[0],B[1],B[3]],leys:leys(M,4)}},
  act:[[150,arrow('p2','b1','a2')],[300,tap('p2','b1')],[420,arrow('p2','b4','a4')],[570,tap('p2','b4')],[1150,{hide:['a2','a4']}],[1260,clear]]},
 gather:{ms:4200,set:{p1:{...P1,focus:2,hand:[[L],[L]],field:[A[0],A[2]],leys:leys(L,5),dust:[A[1],A[3]]},p2:{...P2,hand:[[M],[M]],field:[B[0],B[1],B[3]],leys:leys(M,4),dust:[B[2]]}},
  act:[[100,pass('p1')],[200,pass('p2')],[1700,{...tap('p1','p1-ley-0')}],[2000,tap('p1','p1-ley-1')],[2300,tap('p1','p1-ley-2')],[2600,tap('p1','p1-ley-3')],[2900,tap('p1','p1-ley-4')]]},
 ascend:{ms:3200,set:{p1:{...P1,focus:7,hand:[[L],[L]],field:[A[0],A[2]],leys:leys(L,5),dust:[A[1],A[3]]},p2:{...P2,hand:[[M],[M]],field:[B[0],B[1],B[3]],leys:leys(M,4),dust:[B[2]]}},
  act:[[300,{type:'FLIP_CARD',player:'p1',cardId:'p1-lord',isFlipped:true}]]},
 // Her Ultimate brings two back. The film draws the two cards; the game makes room for them.
 rise:{ms:3600,flipped:['p1-lord'],hide:['a2','a4'],set:{p1:{...P1,focus:0,hand:[[L],[L]],field:[A[0],A[2]],leys:leys(L,5),dust:[A[1],A[3]]},p2:{...P2,hand:[[M],[M]],field:[B[0],B[1],B[3]],leys:leys(M,4),dust:[B[2]]}},
  act:[[1250,play('p1','a2')],[1600,play('p1','a4')]]},
 // The same board with everyone who fights in the last charge lifted off it.
 charge:{ms:40,flipped:['p1-lord'],hide:['a2','a4','b1','b4'],set:{p1:{...P1,focus:0,hand:[[L],[L]],field:[A[0],A[2],A[1],A[3]],leys:leys(L,5)},p2:{...P2,hand:[[M],[M]],field:[B[0],B[1],B[3]],leys:leys(M,4),dust:[B[2]]}},act:[]},
};
export async function begin(c,t){await c.ev(`__stage(${JSON.stringify(t.set)});${(t.flipped??[]).map(i=>`__do({type:'FLIP_CARD',player:'p1',cardId:'${i}',isFlipped:true});`).join('')}if(!document.getElementById('film')){const s=document.createElement('style');s.id='film';s.textContent=${JSON.stringify(css)};document.head.append(s)}`);await hide(c,t.hide??[]);await c.run(6000,60)}
export async function at(c,t,from,to){for(const[ms,a]of t.act)if(ms>from&&ms<=to)if(a.hide)await hide(c,a.hide);else await c.ev(a.clearArrows?`for(const x of Object.values(G.getState().state.arrows))__do({type:'REMOVE_ARROW',player:'p1',arrowId:x.id})`:`__do(${JSON.stringify(a)})`)}

export const hide=(c,ids)=>c.ev(`let s=document.getElementById('gone');if(!s){s=document.createElement('style');s.id='gone';document.head.append(s)}s.textContent=${JSON.stringify(ids.map(i=>`[data-card-id=${i}],[data-card-id=${i}] *{visibility:hidden!important}`).join(''))}`);
