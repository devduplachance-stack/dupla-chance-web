(function(){
"use strict";
var CREDIT=2000, ODD_CAP=20;
var $=function(s,r){return (r||document).querySelector(s)};
var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};

/* ================= DATA (fictional) ================= */
var SPORTS=[{id:"futebol",name:"Futebol",em:"⚽"},{id:"basquete",name:"Basquete",em:"🏀"},{id:"futamericano",name:"Fut. Americano",em:"🏈"},{id:"tenis",name:"Tênis",em:"🎾"}];
var PLAYERS={
  g1:["Pedro","Arrascaeta","Yuri Alberto","Luiz Henrique","Everaldo"],
  g2:["Hulk","Flaco López","Paulinho","Raphael Veiga","Gustavo Scarpa"],
  g3:["Cano","Luis Suárez","Ganso","Kannemann","Soteldo"],
  g4:["Kane","Olise","Musiala","Lookman","De Ketelaere"],
  g5:["Lewandowski","Raphinha","Yamal","Isak","Gordon"],
  def:["Jogador A","Jogador B","Jogador C","Jogador D"]
};
var MATCHES=[
  {id:"g1",sport:"futebol",league:"Brasileirão Série A",tag:"green",flag:"🇧🇷",live:false,time:"Hoje 16:00",home:"Flamengo",away:"Corinthians",odds:{"1":1.75,"X":3.40,"2":4.50},mk:214},
  {id:"g2",sport:"futebol",league:"Brasileirão Série A",tag:"green",flag:"🇧🇷",live:false,time:"Hoje 18:30",home:"At. Mineiro",away:"Palmeiras",odds:{"1":3.20,"X":3.10,"2":2.40},mk:198},
  {id:"g3",sport:"futebol",league:"Brasileirão Série A",tag:"green",flag:"🇧🇷",live:true,min:"62'",sc:["1","1"],home:"Fluminense",away:"Grêmio",odds:{"1":1.80,"X":3.50,"2":4.75},mk:142,stats:{pos:[58,42],sh:[9,6],cor:[5,3]},trk:62},
  {id:"g4",sport:"futebol",league:"Champions League",tag:"blue",flag:"🏆",live:false,time:"Ter 17:00",home:"Bayern",away:"Atalanta",odds:{"1":1.25,"X":6.50,"2":11.00},mk:231},
  {id:"g5",sport:"futebol",league:"Champions League",tag:"blue",flag:"🏆",live:false,time:"Ter 17:00",home:"Barcelona",away:"Newcastle",odds:{"1":1.35,"X":4.50,"2":5.25},mk:226},
  {id:"g6",sport:"futebol",league:"Champions League",tag:"blue",flag:"🏆",live:true,min:"28'",sc:["0","0"],home:"Tottenham",away:"Atl. Madrid",odds:{"1":2.35,"X":3.80,"2":2.80},mk:118,stats:{pos:[47,53],sh:[3,4],cor:[2,2]},trk:45},
  {id:"g7",sport:"futebol",league:"Premier League",tag:"amber",flag:"🏴",live:true,min:"74'",sc:["4","2"],home:"Man. United",away:"Man. City",odds:{"1":4.75,"X":4.10,"2":1.66},mk:96,stats:{pos:[39,61],sh:[7,13],cor:[4,8]},trk:30},
  {id:"b1",sport:"basquete",league:"NBA",tag:"amber",flag:"🏀",live:false,time:"Hoje 21:30",home:"Lakers",away:"Celtics",odds:{"1":2.10,"2":1.72},nd:true,mk:142},
  {id:"b2",sport:"basquete",league:"NBA",tag:"amber",flag:"🏀",live:true,min:"3º Q",sc:["68","71"],home:"Warriors",away:"Nuggets",odds:{"1":1.90,"2":1.90},nd:true,mk:88,stats:{pos:[50,50],sh:[0,0],cor:[0,0]},trk:50},
  {id:"f1",sport:"futamericano",league:"NFL",tag:"amber",flag:"🏈",live:false,time:"Dom 18:00",home:"Chiefs",away:"Bills",odds:{"1":1.60,"2":2.35},nd:true,mk:168},
  {id:"t1",sport:"tenis",league:"ATP Masters",tag:"amber",flag:"🎾",live:false,time:"Hoje 14:00",home:"Alcaraz",away:"Sinner",odds:{"1":1.85,"2":1.95},nd:true,mk:54},
  {id:"t2",sport:"tenis",league:"WTA",tag:"amber",flag:"🎾",live:true,min:"Set 2",sc:["1","0"],home:"Swiatek",away:"Sabalenka",odds:{"1":1.55,"2":2.45},nd:true,mk:46,stats:{pos:[0,0],sh:[0,0],cor:[0,0]},trk:60}
];
function gById(id){return MATCHES.find(function(m){return m.id===id})}
var BOOSTS=[
  {lg:"Brasileirão",sel:"Flamengo vence + Pedro marca",mt:"Flamengo x Corinthians",old:3.20,nw:4.50,gid:"g1"},
  {lg:"Champions",sel:"Bayern e Barcelona vencem",mt:"Dupla de favoritos",old:1.69,nw:2.10,gid:"g4"},
  {lg:"Premier League",sel:"Over 3.5 no clássico",mt:"Man. United x Man. City",old:2.40,nw:3.00,gid:"g7"},
  {lg:"NBA",sel:"Lakers vencem + 220.5 pts",mt:"Lakers x Celtics",old:3.60,nw:4.25,gid:"b1"}
];
var READY=[
  {n:"2,1 mil",legs:[{t:"Flamengo",m:"Resultado final"},{t:"Bayern",m:"Resultado final"},{t:"Barcelona",m:"Resultado final"}],od:2.95,gids:["g1","g4","g5"],ks:["1","1","1"]},
  {n:"1,4 mil",legs:[{t:"Over 2.5",m:"Flamengo x Corinthians"},{t:"Ambas marcam",m:"At. Mineiro x Palmeiras"}],od:3.10,gids:["g1","g2"],ks:["tot25|ov","btts|s"]},
  {n:"980",legs:[{t:"Palmeiras",m:"Resultado final"},{t:"Atl. Madrid",m:"Resultado final"},{t:"Alcaraz",m:"Vencedor"}],od:8.40,gids:["g2","g6","t1"],ks:["2","2","1"]}
];
var MY_BETS=[
  {code:"DC-8F3A21",date:"19/10 14:22",type:"Múltipla",status:"aberta",stake:100,odd:6.72,sels:[{nm:"Flamengo",mt:"Flamengo x Corinthians · 1X2",o:1.75},{nm:"Barcelona",mt:"Barcelona x Newcastle · 1X2",o:1.35},{nm:"Bayern",mt:"Bayern x Atalanta · 1X2",o:1.25},{nm:"Over 2.5",mt:"Lakers x Celtics · Total",o:2.28}]},
  {code:"DC-8F2E90",date:"19/10 12:05",type:"Criar Aposta",status:"aberta",stake:50,odd:5.80,ca:"Flamengo x Corinthians",sels:[{nm:"Flamengo vence",mt:"Resultado final",o:1.75},{nm:"Ambas marcam: Sim",mt:"Ambas marcam",o:1.72},{nm:"Mais de 2.5",mt:"Total de gols",o:1.90}]},
  {code:"DC-8F2C07",date:"18/10 20:10",type:"Simples",status:"ganha",stake:150,odd:1.80,sels:[{nm:"Fluminense",mt:"Fluminense x Grêmio · 1X2",o:1.80}]},
  {code:"DC-8F1B55",date:"18/10 16:40",type:"Simples",status:"perdida",stake:200,odd:2.40,sels:[{nm:"Palmeiras",mt:"At. Mineiro x Palmeiras · 1X2",o:2.40}]},
  {code:"DC-8E9F30",date:"17/10 21:05",type:"Cash-out",status:"cashout",stake:100,odd:3.10,cashout:214,sels:[{nm:"Empate",mt:"Corinthians x Bahia · 1X2",o:3.30}]}
];
var LEDGER=[{d:"19/10 14:22",desc:"Aposta DC-8F3A21",v:-100},{d:"18/10 20:48",desc:"Prêmio DC-8F2C07",v:+270},{d:"18/10 20:10",desc:"Aposta DC-8F2C07",v:-150},{d:"18/10 16:40",desc:"Aposta DC-8F1B55",v:-200},{d:"17/10 21:40",desc:"Cash-out DC-8E9F30",v:+214},{d:"13/10 10:02",desc:"Crédito liberado (gerente)",v:+2000}];
var WEEKS=[{w:"13–19 out",ap:550,pr:484,res:-66},{w:"06–12 out",ap:720,pr:540,res:+180},{w:"29 set–05 out",ap:480,pr:300,res:+180}];
var CLIENTS=[{nm:"Ricardo A.",cred:2000,saldo:-66,sit:"ativo",risco:false,ger:"João"},{nm:"Marcos T.",cred:1500,saldo:+320,sit:"ativo",risco:true,ger:"João"},{nm:"Pedro L.",cred:1000,saldo:-480,sit:"bloqueado",risco:false,ger:"João"},{nm:"Ana C.",cred:3000,saldo:+120,sit:"ativo",risco:false,ger:"João"},{nm:"Bruno S.",cred:800,saldo:-200,sit:"ativo",risco:false,ger:"João"},{nm:"Lucas M.",cred:2500,saldo:+760,sit:"ativo",risco:true,ger:"João"}];
var EXPOSURE=[{game:"Flamengo x Corinthians",res:"Flamengo vence",val:4200,lim:5000},{game:"Bayern x Atalanta",res:"Bayern vence",val:4700,lim:5000},{game:"Barcelona x Newcastle",res:"Barcelona vence",val:2600,lim:5000},{game:"Fluminense x Grêmio",res:"Empate",val:1800,lim:5000},{game:"Lakers x Celtics",res:"Lakers vence",val:900,lim:4000}];
var DESCARREGO=[{code:"DC-8F40A1",game:"Cremonese x Inter",sel:"Cremonese vence",odd:12.0,stake:400,motivo:"Odd acima de 20 (múltipla)",status:"pendente"},{code:"DC-8F3E88",game:"Barcelona x Copenhagen",sel:"Over 3.5",odd:4.2,stake:2800,motivo:"Valor acima de R$ 2.500",status:"pendente"},{code:"DC-8F3C10",game:"Bayern x Atalanta",sel:"Bayern vence",odd:1.25,stake:3000,motivo:"Exposição máxima no resultado",status:"replicada"}];
var AUDIT=[{d:"19/10 14:25",who:"Mateus (Admin)",act:"Registrou recebimento de R$ 480 — Pedro L."},{d:"19/10 11:02",who:"João (Gerente)",act:"Liberou crédito de R$ 2.500 — Lucas M."},{d:"19/10 10:40",who:"Caio T. (Admin)",act:"Alterou exposição máxima por resultado: R$ 4.000 → R$ 5.000"},{d:"18/10 22:10",who:"João (Gerente)",act:"Bloqueou cliente Pedro L. (inadimplência)"},{d:"18/10 20:48",who:"Sistema",act:"Apurou 46 bilhetes de Fluminense x Grêmio"}];
var PARAMS=[{nm:"Odd máxima da casa",desc:"Acima disso vai para descarrego (odd total do bilhete)",val:"20.00",on:true},{nm:"Valor máximo por aposta",desc:"Limite por bilhete",val:"2500",on:true,pre:"R$ "},{nm:"Prêmio máximo por bilhete",desc:"Teto de retorno de um único bilhete",val:"25000",on:true,pre:"R$ "},{nm:"Exposição máxima por resultado",desc:"Soma do que a casa paga num resultado",val:"5000",on:true,pre:"R$ "},{nm:"Atraso de aceite ao vivo",desc:"Segundos de espera antes de confirmar",val:"5",on:true,suf:" s"},{nm:"Limite individual por cliente",desc:"Para clientes com lucro anormal",val:"1000",on:false,pre:"R$ "}];
var SYS={3:[{n:"Trixie",b:4,s:false},{n:"Patent",b:7,s:true}],4:[{n:"Yankee",b:11,s:false},{n:"Lucky 15",b:15,s:true}],5:[{n:"Canadian",b:26,s:false},{n:"Lucky 31",b:31,s:true}],6:[{n:"Heinz",b:57,s:false},{n:"Lucky 63",b:63,s:true}]};

/* ================= STATE ================= */
var S={ctx:"client",route:"inicio",sport:"futebol",view:"pre",detailId:null,evTab:0,ca:false,mode:"simples",sys:null,stake:100,picks:[],betTab:"abertas",oddsAuto:false,showSet:false,carousel:0,mktCol:"1x2"};
function fmt(n){var s=n<0?"-":"";return s+"R$ "+Math.abs(n).toLocaleString("pt-BR",{minimumFractionDigits:0,maximumFractionDigits:2})}
function sgn(n){return (n>0?"+":"")+fmt(n)}
function od(o){return typeof o==="number"?o.toFixed(2):o}
function d2(x){return Math.round(x*100)/100}

/* ================= MARKET GENERATOR ================= */
function invSum(){var s=0;for(var i=0;i<arguments.length;i++)s+=1/arguments[i];return s}
function footballMarkets(g){
  var o=g.odds,h=g.home,a=g.away,P=PLAYERS[g.id]||PLAYERS.def;
  var dc1x=d2(1/invSum(o["1"],o["X"])*0.93),dc12=d2(1/invSum(o["1"],o["2"])*0.93),dcx2=d2(1/invSum(o["X"],o["2"])*0.93);
  var dnb1=d2(o["1"]*0.9),dnb2=d2(o["2"]*1.15);
  var totLines=[{ln:"0.5",ov:1.08,un:7.50},{ln:"1.5",ov:1.33,un:3.25},{ln:"2.5",ov:1.90,un:1.90,main:true},{ln:"3.5",ov:3.40,un:1.30},{ln:"4.5",ov:6.50,un:1.11}];
  var corLines=[{ln:"8.5",ov:1.70,un:2.05},{ln:"9.5",ov:2.05,un:1.72,main:true},{ln:"10.5",ov:2.60,un:1.48}];
  var ahLines=[{ln:"-1.5",h:2.70,a:1.45},{ln:"-1.0",h:2.05,a:1.72},{ln:"-0.5",h:o["1"],a:d2(1/(1-1/o["1"])),main:true},{ln:"+0.5",h:1.40,a:2.80}];
  function ps(f){return P.map(function(p,i){return {k:"ps"+i,label:p,odd:d2(f+i*0.9)}})}
  return [
    {tab:"Populares",items:[
      {id:"1x2",name:"Resultado final",type:"cols",sels:[{k:"1",label:h,odd:o["1"]},{k:"X",label:"Empate",odd:o["X"]},{k:"2",label:a,odd:o["2"]}]},
      {id:"dc",name:"Dupla chance",type:"cols",sels:[{k:"1x",label:h+" ou empate",odd:dc1x},{k:"12",label:h+" ou "+a,odd:dc12},{k:"x2",label:"Empate ou "+a,odd:dcx2}]},
      {id:"tot25",name:"Total de gols 2.5",type:"cols2",sels:[{k:"ov",label:"Mais de 2.5",odd:1.90},{k:"un",label:"Menos de 2.5",odd:1.90}]},
      {id:"btts",name:"Ambas marcam",type:"cols2",sels:[{k:"s",label:"Sim",odd:1.72},{k:"n",label:"Não",odd:2.02}]}
    ]},
    {tab:"Resultado",items:[
      {id:"1x2",name:"Resultado final",type:"cols",sels:[{k:"1",label:h,odd:o["1"]},{k:"X",label:"Empate",odd:o["X"]},{k:"2",label:a,odd:o["2"]}]},
      {id:"dc",name:"Dupla chance",type:"cols",sels:[{k:"1x",label:h+" ou empate",odd:dc1x},{k:"12",label:h+" ou "+a,odd:dc12},{k:"x2",label:"Empate ou "+a,odd:dcx2}]},
      {id:"dnb",name:"Empate anula aposta",type:"cols2",sels:[{k:"1",label:h,odd:dnb1},{k:"2",label:a,odd:dnb2}]},
      {id:"htft",name:"Intervalo / Final",type:"cols",sels:[{k:"11",label:h+" / "+h,odd:2.40},{k:"xx",label:"Empate / Empate",odd:5.50},{k:"22",label:a+" / "+a,odd:7.00}]},
      {id:"rbtts",name:"Resultado + Ambas marcam",type:"cols2",sels:[{k:"1s",label:h+" e sim",odd:3.75},{k:"2s",label:a+" e sim",odd:6.50}]}
    ]},
    {tab:"Gols",items:[
      {id:"tot",name:"Total de gols",type:"line",lines:totLines},
      {id:"toth",name:"Total do "+h,type:"cols2",sels:[{k:"ov",label:"Mais de 1.5",odd:2.10},{k:"un",label:"Menos de 1.5",odd:1.68}]},
      {id:"pi",name:"Gols par / ímpar",type:"cols2",sels:[{k:"par",label:"Par",odd:1.90},{k:"imp",label:"Ímpar",odd:1.90}]},
      {id:"first",name:"Primeiro a marcar",type:"cols",sels:[{k:"1",label:h,odd:1.80},{k:"no",label:"Nenhum",odd:9.00},{k:"2",label:a,odd:2.60}]},
      {id:"exact",name:"Placar exato",type:"grid",sels:[{k:"10",label:"1-0",odd:7.0},{k:"20",label:"2-0",odd:9.5},{k:"21",label:"2-1",odd:8.0},{k:"00",label:"0-0",odd:11},{k:"11",label:"1-1",odd:6.5},{k:"12",label:"1-2",odd:12}]}
    ]},
    {tab:"Handicaps",items:[
      {id:"ah",name:"Handicap asiático",type:"lineha",lines:ahLines,h:h,a:a},
      {id:"eh",name:"Handicap europeu (-1)",type:"cols",sels:[{k:"1",label:h+" -1",odd:2.70},{k:"X",label:"Empate (-1)",odd:3.80},{k:"2",label:a+" +1",odd:2.30}]}
    ]},
    {tab:"Jogadores",items:[
      {id:"scorer",name:"Marcador a qualquer momento",type:"list",sels:ps(2.2)},
      {id:"first_s",name:"Primeiro a marcar (jogador)",type:"list",sels:ps(5.0)},
      {id:"two",name:"Marcar 2 ou mais",type:"list",sels:ps(7.5)}
    ]},
    {tab:"Escanteios",items:[
      {id:"cor",name:"Total de escanteios",type:"line",lines:corLines},
      {id:"corh",name:"Handicap de escanteios",type:"cols2",sels:[{k:"1",label:h+" -2.5",odd:2.00},{k:"2",label:a+" +2.5",odd:1.75}]},
      {id:"cor1x2",name:"1X2 de escanteios",type:"cols",sels:[{k:"1",label:h,odd:1.85},{k:"X",label:"Igual",odd:7.0},{k:"2",label:a,odd:2.70}]}
    ]},
    {tab:"Cartões",items:[
      {id:"card",name:"Total de cartões",type:"cols2",sels:[{k:"ov",label:"Mais de 4.5",odd:1.95},{k:"un",label:"Menos de 4.5",odd:1.80}]},
      {id:"firstc",name:"Primeiro cartão",type:"cols2",sels:[{k:"1",label:h,odd:2.05},{k:"2",label:a,odd:1.78}]},
      {id:"red",name:"Cartão vermelho na partida",type:"cols2",sels:[{k:"s",label:"Sim",odd:3.75},{k:"n",label:"Não",odd:1.25}]}
    ]},
    {tab:"Tempos",items:[
      {id:"ht1x2",name:"Resultado 1º tempo",type:"cols",sels:[{k:"1",label:h,odd:2.40},{k:"X",label:"Empate",odd:2.10},{k:"2",label:a,odd:3.60}]},
      {id:"htot",name:"Total 1º tempo 1.5",type:"cols2",sels:[{k:"ov",label:"Mais de 1.5",odd:2.50},{k:"un",label:"Menos de 1.5",odd:1.52}]},
      {id:"mtime",name:"Tempo com mais gols",type:"cols",sels:[{k:"1",label:"1º tempo",odd:2.90},{k:"x",label:"Igual",odd:3.10},{k:"2",label:"2º tempo",odd:2.05}]}
    ]},
    {tab:"Especiais",items:[
      {id:"pen",name:"Pênalti na partida",type:"cols2",sels:[{k:"s",label:"Sim",odd:3.20},{k:"n",label:"Não",odd:1.33}]},
      {id:"og",name:"Gol contra",type:"cols2",sels:[{k:"s",label:"Sim",odd:7.50},{k:"n",label:"Não",odd:1.08}]}
    ]}
  ];
}
function genericMarkets(g){
  var o=g.odds,h=g.home,a=g.away;
  var ml=[{k:"1",label:h,odd:o["1"]},{k:"2",label:a,odd:o["2"]}];
  return [
    {tab:"Populares",items:[
      {id:"ml",name:"Vencedor",type:"cols2",sels:ml},
      {id:"sp",name:"Handicap",type:"cols2",sels:[{k:"1",label:h+" -4.5",odd:1.90},{k:"2",label:a+" +4.5",odd:1.90}]},
      {id:"tot",name:"Total de pontos",type:"line",lines:[{ln:"210.5",ov:1.95,un:1.85},{ln:"214.5",ov:1.90,un:1.90,main:true},{ln:"218.5",ov:1.85,un:1.95}]}
    ]},
    {tab:"Jogadores",items:[
      {id:"pts",name:"Pontos do jogador (over)",type:"list",sels:PLAYERS.def.map(function(p,i){return {k:"p"+i,label:p+" +19.5 pts",odd:d2(1.8+i*0.1)}})},
      {id:"pra",name:"P+R+A (over)",type:"list",sels:PLAYERS.def.map(function(p,i){return {k:"r"+i,label:p+" +29.5",odd:d2(1.85+i*0.1)}})}
    ]},
    {tab:"Tempos",items:[
      {id:"q1",name:"Vencedor 1º quarto",type:"cols2",sels:ml}
    ]}
  ];
}
function tennisMarkets(g){
  var o=g.odds,h=g.home,a=g.away;
  return [
    {tab:"Populares",items:[
      {id:"ml",name:"Vencedor da partida",type:"cols2",sels:[{k:"1",label:h,odd:o["1"]},{k:"2",label:a,odd:o["2"]}]},
      {id:"set",name:"Handicap de sets",type:"cols2",sels:[{k:"1",label:h+" -1.5",odd:1.70},{k:"2",label:a+" +1.5",odd:2.05}]},
      {id:"tg",name:"Total de games 22.5",type:"cols2",sels:[{k:"ov",label:"Mais de 22.5",odd:1.90},{k:"un",label:"Menos de 22.5",odd:1.90}]}
    ]},
    {tab:"Sets",items:[
      {id:"cs",name:"Placar correto (sets)",type:"cols",sels:[{k:"20",label:"2-0 "+h,odd:2.20},{k:"21",label:"2-1",odd:3.80},{k:"02",label:"0-2 "+a,odd:3.10}]},
      {id:"w1",name:"Vencedor do 1º set",type:"cols2",sels:[{k:"1",label:h,odd:1.75},{k:"2",label:a,odd:2.10}]}
    ]}
  ];
}
function marketsFor(g){return g.sport==="tenis"?tennisMarkets(g):(g.sport==="futebol"?footballMarkets(g):genericMarkets(g))}
function marketCount(g){var n=0;marketsFor(g).forEach(function(grp){grp.items.forEach(function(m){n+=(m.type==="line"||m.type==="lineha")?m.lines.length*2:m.sels.length})});return g.mk||n}

/* ================= PICKS ================= */
function pickUid(gid,mid,k){return gid+"|"+mid+"|"+k}
function isPicked(gid,mid,k){return S.picks.some(function(p){return p.uid===pickUid(gid,mid,k)})}
function addPick(g,mid,mname,k,label,odd,asCa){
  var uid=pickUid(g.id,mid,k),i=S.picks.findIndex(function(p){return p.uid===uid});
  if(i>=0){S.picks.splice(i,1);render();return;}
  S.picks=S.picks.filter(function(p){return !(p.gid===g.id&&p.mid===mid)}); // 1 por mercado
  S.picks.push({uid:uid,gid:g.id,mid:mid,k:k,odd:odd,name:label,match:g.home+" x "+g.away,mkt:mname,ca:!!asCa});
  render();
}
function totalOdd(list){return (list||S.picks).reduce(function(a,p){return a*p.odd},1)}
function caCorr(n){return n<=1?1:n===2?0.82:n===3?0.74:n===4?0.67:0.60}
/* group picks: returns [{type:'single'|'ca', ...}] */
function slipGroups(){
  var groups=[],caByGame={},order=[];
  S.picks.forEach(function(p){
    if(p.ca){ if(!caByGame[p.gid]){caByGame[p.gid]={type:"ca",gid:p.gid,match:p.match,legs:[]};order.push(caByGame[p.gid]);} caByGame[p.gid].legs.push(p); }
    else { var o={type:"single",pick:p}; order.push(o); }
  });
  order.forEach(function(gr){ if(gr.type==="ca"){ gr.odd=d2(totalOdd(gr.legs)*caCorr(gr.legs.length)); } });
  return order;
}
/* múltipla clash: 2+ non-ca picks same game */
function nonCaClashGames(){
  var byG={}; S.picks.forEach(function(p){if(!p.ca){byG[p.gid]=(byG[p.gid]||0)+1}});
  return Object.keys(byG).filter(function(k){return byG[k]>1});
}

/* ================= RENDER ROOT ================= */
function render(){
  var _sy=(document.getElementById("main")||{}).scrollTop||0;
  syncChrome();
  if(S.ctx==="admin"){renderAdmin();restoreScroll(_sy);return;}
  var hasSlip=S.picks.length>0;
  $("#app").innerHTML='<div class="shell client'+(hasSlip?" withslip":"")+'">'+
    '<aside class="sidebar" id="sidebar">'+clientSidebar()+'</aside>'+
    '<main class="main" id="main"></main>'+
    (hasSlip?'<aside class="slip" id="slip"></aside>':'')+'</div>';
  bindSidebar(); renderRoute(); if(hasSlip)renderSlip(); bindMobile(); restoreScroll(_sy);
}
function restoreScroll(y){var m=document.getElementById("main");if(m)m.scrollTop=y}
function syncChrome(){
  $$("#ctxSwitch button").forEach(function(b){b.classList.toggle("on",b.dataset.ctx===S.ctx)});
  $("#clientNav").classList.toggle("hide",S.ctx==="admin");
  $("#creditPill").classList.toggle("hide",S.ctx==="admin");
  $$("#clientNav button").forEach(function(b){b.classList.toggle("on",b.dataset.nav===S.route&&S.ctx==="client")});
  $("#creditTop").textContent=fmt(CREDIT);
}
function clientSidebar(){
  var items=[["inicio","🏠","Início",""],["aovivo","⚡","Ao Vivo",String(MATCHES.filter(function(m){return m.live}).length)],["apostas","🎫","Minhas apostas",""],["saldo","💳","Saldo",""]];
  var h='<div class="side-group">';
  items.forEach(function(it){h+='<button class="side-item'+(S.route===it[0]?" active":"")+'" data-nav="'+it[0]+'"><span class="ico">'+it[1]+'</span><span class="lbl">'+it[2]+'</span>'+(it[3]?'<span class="count">'+it[3]+'</span>':'')+'</button>'});
  h+='</div><div class="side-group"><div class="side-label">Esportes</div>';
  SPORTS.forEach(function(sp){var c=MATCHES.filter(function(m){return m.sport===sp.id}).length;
    h+='<button class="side-item'+((S.route==="inicio"||S.route==="aovivo"||S.route==="esporte")&&S.sport===sp.id?" active":"")+'" data-sport="'+sp.id+'"><span class="ico">'+sp.em+'</span><span class="lbl">'+sp.name+'</span><span class="count">'+c+'</span></button>'});
  h+='</div><div class="side-group"><div class="side-label">Ligas populares</div>';
  ["Brasileirão Série A","Champions League","Premier League","NBA"].forEach(function(l){h+='<button class="side-item" data-sport="futebol"><span class="ico">⭐</span><span class="lbl">'+l+'</span></button>'});
  h+='</div>';
  return h;
}
function bindSidebar(){
  $$("#sidebar [data-nav]").forEach(function(b){b.onclick=function(){go(b.dataset.nav)}});
  $$("#sidebar [data-sport]").forEach(function(b){b.onclick=function(){S.sport=b.dataset.sport;S.route="esporte";closeMobile();render()}});
}
function go(r){S.route=r;S.detailId=null;closeMobile();render()}

/* ================= ROUTES ================= */
function renderRoute(){
  var m=$("#main");
  if(S.route==="inicio"){m.innerHTML=viewLobby();bindLobby();startCarousel();}
  else if(S.route==="aovivo"){m.innerHTML=viewLive();bindGames();}
  else if(S.route==="esporte"){m.innerHTML=viewSport();bindGames();}
  else if(S.route==="detail"){m.innerHTML=viewDetail();bindDetail();}
  else if(S.route==="apostas"){m.innerHTML=viewBets();bindBets();}
  else if(S.route==="saldo"){m.innerHTML=viewSaldo();}
}

/* ---- LOBBY ---- */
function viewLobby(){
  var h='<div class="carousel" id="carousel"><div class="slides" id="slides">'+
    '<div class="slide s1"><h2>Viemos pra simplificar seu jogo</h2><p>Futebol, basquete, futebol americano e tênis num só lugar.</p><button class="cta" data-go="esporte">Ver jogos do dia</button></div>'+
    '<div class="slide s2"><h2>Oitavas da Champions</h2><p>Os maiores jogos da Europa com Super Odds todo dia.</p><button class="cta" data-go="esporte">Apostar na Champions</button></div>'+
    '<div class="slide s3"><h2>Brasileirão rodada completa</h2><p>Todos os jogos da Série A e B, ao vivo e pré-jogo.</p><button class="cta" data-go="esporte">Ver a rodada</button></div>'+
    '</div><div class="dots" id="dots"></div></div>';
  // sport chips
  h+='<div class="chip-row">';
  SPORTS.forEach(function(sp){var c=MATCHES.filter(function(m){return m.sport===sp.id}).length;h+='<button class="chip'+(S.sport===sp.id?" active":"")+'" data-sp="'+sp.id+'"><span class="em">'+sp.em+'</span>'+sp.name+' <span class="c">'+c+'</span></button>'});
  h+='</div>';
  // Super Odds
  h+='<div class="section-title"><span class="ic">🔥</span>Super Odds<span class="see">Ver todas</span></div><div class="hscroll">';
  BOOSTS.forEach(function(b,i){h+='<div class="boost"><span class="so">SO</span><div class="lg">'+b.lg+'</div><div class="sel">'+b.sel+'</div><div class="mt">'+b.mt+'</div><div class="odds-b"><span class="old">'+b.old.toFixed(2)+'</span><span class="new">'+b.nw.toFixed(2)+'</span><button class="add" data-boost="'+i+'">Apostar</button></div></div>'});
  h+='</div>';
  // Ao vivo agora
  var lives=MATCHES.filter(function(m){return m.live});
  h+='<div class="section-title"><span class="ic" style="color:var(--live)">●</span>Ao vivo agora<span class="see" data-go="aovivo">Ver tudo ('+lives.length+')</span></div><div class="hscroll">';
  lives.forEach(function(g){
    h+='<div class="live-card" data-open="'+g.id+'"><div class="lh"><span class="badge-live"><span class="b"></span>AO VIVO</span><span class="match-min">'+g.min+'</span><span class="lg" style="margin-left:auto">'+g.league+'</span></div>'+
      '<div class="tm"><span>'+g.home+'</span><span class="sc">'+g.sc[0]+'</span></div><div class="tm"><span>'+g.away+'</span><span class="sc">'+g.sc[1]+'</span></div>'+
      '<div class="od3">'+oddButtons(g,"1x2","Resultado final",["1",g.nd?null:"X","2"],true)+'</div></div>';
  });
  h+='</div>';
  // Mais apostados
  h+='<div class="section-title"><span class="ic">📋</span>Mais apostados<span class="see">Bilhetes prontos</span></div><div class="hscroll">';
  READY.forEach(function(r,i){
    h+='<div class="ready"><div class="top"><span class="fire">🔥</span>'+r.n+' apostaram</div>';
    r.legs.forEach(function(l){h+='<div class="leg"><span class="ck">✓</span><div><b>'+l.t+'</b><div class="lm">'+l.m+'</div></div></div>'});
    h+='<div class="ft"><span class="od">'+r.od.toFixed(2)+'</span><button class="add" data-ready="'+i+'">Adicionar</button></div></div>';
  });
  h+='</div>';
  // Próximos jogos
  h+='<div class="section-title"><span class="ic">📅</span>Próximos jogos</div>';
  h+=gamesByLeague(MATCHES.filter(function(m){return m.sport===S.sport&&!m.live}));
  return h;
}
function startCarousel(){
  var dots=$("#dots");if(!dots)return;dots.innerHTML="";
  for(var i=0;i<3;i++){(function(i){var d=document.createElement("i");if(i===S.carousel)d.className="on";d.onclick=function(){S.carousel=i;moveCar()};dots.appendChild(d)})(i)}
  moveCar();
  if(window._carT)clearInterval(window._carT);
  window._carT=setInterval(function(){var sl=$("#slides");if(!sl){clearInterval(window._carT);return;}S.carousel=(S.carousel+1)%3;moveCar()},5000);
}
function moveCar(){var sl=$("#slides");if(!sl)return;sl.style.transform="translateX(-"+(S.carousel*100)+"%)";$$("#dots i").forEach(function(d,i){d.classList.toggle("on",i===S.carousel)})}
function bindLobby(){
  $$("[data-go]").forEach(function(b){b.onclick=function(){go(b.dataset.go)}});
  $$("[data-sp]").forEach(function(b){b.onclick=function(){S.sport=b.dataset.sp;render()}});
  $$("[data-boost]").forEach(function(b){b.onclick=function(){var bo=BOOSTS[+b.dataset.boost];var g=gById(bo.gid);S.picks=S.picks.filter(function(p){return p.mid!=="boost"});S.picks.push({uid:pickUid(bo.gid,"boost",b.dataset.boost),gid:bo.gid,mid:"boost",k:"b",odd:bo.nw,name:bo.sel,match:bo.mt,mkt:"Super Odd",ca:false});toast("Super Odd adicionada ao boletim.");render()}});
  $$("[data-ready]").forEach(function(b){b.onclick=function(){loadReady(+b.dataset.ready)}});
  bindGames();
}
function loadReady(i){
  var r=READY[i];S.picks=[];S.mode="multipla";
  r.gids.forEach(function(gid,j){var g=gById(gid);var ks=r.ks[j];
    if(ks.indexOf("|")>=0){var pr=ks.split("|");var mm=findMarket(g,pr[0]);var sel=mm?mm.m.sels.find(function(s){return s.k===pr[1]}):null;if(sel)S.picks.push({uid:pickUid(gid,pr[0],pr[1]),gid:gid,mid:pr[0],k:pr[1],odd:sel.odd,name:sel.label,match:g.home+" x "+g.away,mkt:mm.m.name,ca:false});}
    else{S.picks.push({uid:pickUid(gid,"1x2",ks),gid:gid,mid:"1x2",k:ks,odd:g.odds[ks],name:ks==="1"?g.home:ks==="2"?g.away:"Empate",match:g.home+" x "+g.away,mkt:"Resultado final",ca:false});}
  });
  toast("Bilhete pronto adicionado. Ajuste como quiser.");render();
}
function findMarket(g,mid){var r=null;marketsFor(g).forEach(function(grp){grp.items.forEach(function(m){if(m.id===mid)r={m:m}})});return r}

/* ---- odd buttons for list rows ---- */
function oddButtons(g,mid,mname,keys,live){
  var h="";keys.forEach(function(k){ if(!k){return;} var o=g.odds[k]; var sel=isPicked(g.id,mid,k);
    h+='<button class="odd'+(sel?" sel":"")+'" data-odd="'+g.id+"|"+mid+"|"+k+'|'+mname+'"'+(live?' data-live="1"':'')+'><span class="k">'+k+'</span><span class="v">'+od(o)+'</span></button>';
  });
  return h;
}

/* ---- games list ---- */
function gamesByLeague(games){
  if(!games.length)return '<div class="card faint" style="text-align:center;padding:36px">Nenhum jogo nesse filtro agora.</div>';
  var leagues=[];games.forEach(function(g){if(leagues.indexOf(g.league)<0)leagues.push(g.league)});
  var h="";
  leagues.forEach(function(lg){
    var s=games.find(function(g){return g.league===lg});
    h+='<div class="league-block"><div class="league-head"><span class="tagline tag-'+s.tag+'"></span><span class="flag">'+s.flag+'</span><span class="name">'+lg+'</span><span class="star">☆</span></div>';
    games.filter(function(g){return g.league===lg}).forEach(function(g){h+=matchRow(g)});
    h+='</div>';
  });
  return h;
}
function matchRow(g){
  var meta=g.live?'<span class="match-min">● '+g.min+'</span>':'<span class="match-time">'+g.time+'</span>';
  var cols=S.mktCol, mid, mname, keys;
  if(cols==="ou"){mid="tot25";mname="Total 2.5";keys=null;}
  else if(cols==="btts"){mid="btts";mname="Ambas marcam";keys=null;}
  else{mid="1x2";mname="Resultado final";keys=["1",g.nd?null:"X","2"];}
  var h='<div class="match"><div class="match-info" data-open="'+g.id+'"><div class="match-meta">'+meta+'<span class="match-mk">+'+(g.mk||marketCount(g))+' mercados</span></div>'+
    '<div class="team"><span class="crest">'+g.home.slice(0,2).toUpperCase()+'</span>'+g.home+(g.live?'<span class="sc">'+g.sc[0]+'</span>':'')+'</div>'+
    '<div class="team"><span class="crest">'+g.away.slice(0,2).toUpperCase()+'</span>'+g.away+(g.live?'<span class="sc">'+g.sc[1]+'</span>':'')+'</div></div><div class="odds">';
  if(cols==="ou"){["ov","un"].forEach(function(k){var sel=isPicked(g.id,"tot25",k);h+='<button class="odd'+(sel?" sel":"")+'" data-odd="'+g.id+'|tot25|'+k+'|Total 2.5" data-live="1"><span class="k">'+(k==="ov"?"+2.5":"-2.5")+'</span><span class="v">1.90</span></button>'});}
  else if(cols==="btts"){[["s","Sim",1.72],["n","Não",2.02]].forEach(function(x){var sel=isPicked(g.id,"btts",x[0]);h+='<button class="odd'+(sel?" sel":"")+'" data-odd="'+g.id+'|btts|'+x[0]+'|Ambas marcam" data-live="1"><span class="k">'+x[1]+'</span><span class="v">'+x[2].toFixed(2)+'</span></button>'});}
  else{h+=oddButtons(g,"1x2","Resultado final",keys,true);}
  h+='<button class="odd more" data-open="'+g.id+'"><span class="v">+'+(g.mk||marketCount(g))+'</span></button></div></div>';
  return h;
}
function viewSport(){
  var sp=SPORTS.find(function(s){return s.id===S.sport});
  var h='<div class="page-head"><h1>'+sp.name+'</h1></div>';
  h+='<div class="chip-row">';
  SPORTS.forEach(function(s){var c=MATCHES.filter(function(m){return m.sport===s.id}).length;h+='<button class="chip'+(S.sport===s.id?" active":"")+'" data-sp="'+s.id+'"><span class="em">'+s.em+'</span>'+s.name+' <span class="c">'+c+'</span></button>'});
  h+='</div>';
  h+='<div class="league-head" style="margin-top:8px"><span class="name faint">Mostrar colunas:</span><div class="mkt-switch">'+
    '<button class="'+(S.mktCol==="1x2"?"on":"")+'" data-col="1x2">Resultado</button>'+
    (sp.id==="futebol"?'<button class="'+(S.mktCol==="ou"?"on":"")+'" data-col="ou">Mais/Menos</button><button class="'+(S.mktCol==="btts"?"on":"")+'" data-col="btts">Ambas marcam</button>':'')+
    '</div></div>';
  h+=gamesByLeague(MATCHES.filter(function(m){return m.sport===S.sport}));
  return h;
}
function viewLive(){
  var h='<div class="page-head"><h1><span style="color:var(--live)">●</span> Ao vivo</h1></div>';
  h+='<div class="chip-row">';
  SPORTS.forEach(function(s){var c=MATCHES.filter(function(m){return m.sport===s.id&&m.live}).length;h+='<button class="chip'+(S.sport===s.id?" active":"")+'" data-sp="'+s.id+'"><span class="em">'+s.em+'</span>'+s.name+' <span class="c">'+c+'</span></button>'});
  h+='</div>';
  h+=gamesByLeague(MATCHES.filter(function(m){return m.sport===S.sport&&m.live}));
  return h;
}
function bindGames(){
  $$("[data-sp]").forEach(function(b){b.onclick=function(){S.sport=b.dataset.sp;if(S.route==="inicio"){render()}else{render()}}});
  $$("[data-col]").forEach(function(b){b.onclick=function(){S.mktCol=b.dataset.col;render()}});
  $$("[data-open]").forEach(function(b){b.onclick=function(){S.detailId=b.dataset.open;S.route="detail";S.evTab=0;S.ca=false;window.scrollTo(0,0);render()}});
  $$(".match [data-odd], .od3 [data-odd]").forEach(function(b){b.onclick=function(e){e.stopPropagation();var p=b.dataset.odd.split("|");var g=gById(p[0]);
    var label=p[1]==="1x2"?(p[2]==="1"?g.home:p[2]==="2"?g.away:"Empate"):(p[1]==="tot25"?(p[2]==="ov"?"Mais de 2.5":"Menos de 2.5"):(p[2]==="s"?"Sim":"Não"));
    var odd=p[1]==="1x2"?g.odds[p[2]]:(p[1]==="tot25"?1.90:(p[2]==="s"?1.72:2.02));
    addPick(g,p[1],p[3],p[2],label,odd,false);}});
}

/* ---- EVENT DETAIL ---- */
function viewDetail(){
  var g=gById(S.detailId);if(!g)return"";
  var groups=marketsFor(g);
  var tabs=groups.map(function(x){return x.tab});
  var h='<button class="back-btn" data-back>‹ Voltar</button>';
  // header
  h+='<div class="ev-head"><div class="ev-top"><span class="pill '+(g.live?"live":"neutral")+'">'+(g.live?"● AO VIVO "+g.min:g.time)+'</span><span class="faint">'+g.league+' · +'+(g.mk||marketCount(g))+' mercados</span></div>'+
    '<div class="ev-teams"><div class="t"><span class="crest">'+g.home.slice(0,2).toUpperCase()+'</span>'+g.home+'</div>'+
    (g.live?'<div class="vs live">'+g.sc[0]+" — "+g.sc[1]+'</div>':'<div class="vs">×</div>')+
    '<div class="t"><span class="crest">'+g.away.slice(0,2).toUpperCase()+'</span>'+g.away+'</div></div>';
  if(g.live&&g.stats){
    h+='<div class="tracker"><i class="h" style="width:'+g.trk+'%"></i><i class="a" style="width:'+(100-g.trk)+'%"></i></div>'+
      '<div class="ev-stats">'+
      '<div class="ev-stat"><b>'+g.stats.pos[0]+'% - '+g.stats.pos[1]+'%</b>Posse</div>'+
      '<div class="ev-stat"><b>'+g.stats.sh[0]+' - '+g.stats.sh[1]+'</b>Finalizações</div>'+
      '<div class="ev-stat"><b>'+g.stats.cor[0]+' - '+g.stats.cor[1]+'</b>Escanteios</div></div>';
  }
  h+='</div>';
  // tabs: inject Criar Aposta as 2nd
  h+='<div class="ev-tabs"><button class="ev-tab ca'+(S.ca?" on":"")+'" data-ca="1">✨ Criar Aposta</button>';
  tabs.forEach(function(t,i){h+='<button class="ev-tab'+(!S.ca&&S.evTab===i?" on":"")+'" data-tab="'+i+'">'+t+'</button>'});
  h+='</div>';
  if(S.ca){ h+=caView(g,groups); }
  else{
    var grp=groups[S.evTab]||groups[0];
    grp.items.forEach(function(m,i){h+=renderMarket(g,m,i<3)});
  }
  return h;
}
function caView(g,groups){
  var h='<div class="warn gold" style="margin-bottom:10px">✨ <div><b>Criar Aposta</b>: combine vários mercados <b>deste jogo</b> num único bilhete. A casa calcula uma odd ajustada pela relação entre as seleções. Opções incompatíveis ficam bloqueadas.</div></div>';
  var caPicks=S.picks.filter(function(p){return p.gid===g.id&&p.ca});
  // eligible markets: a curated subset
  var elig=[];
  groups.forEach(function(grp){ if(["Populares","Resultado","Gols","Escanteios","Cartões","Jogadores"].indexOf(grp.tab)>=0){ grp.items.forEach(function(m){ if(["cols","cols2","list","line"].indexOf(m.type)>=0 && ["dc","exact"].indexOf(m.id)<0) elig.push(m); }); } });
  // dedup by id
  var seen={},uniq=[];elig.forEach(function(m){if(!seen[m.id]){seen[m.id]=1;uniq.push(m)}});
  uniq.slice(0,9).forEach(function(m,i){h+=renderMarket(g,m,i<4,true)});
  if(caPicks.length){
    var comb=d2(totalOdd(caPicks)*caCorr(caPicks.length));
    h+='<div class="ca-bar"><div><div class="lbl">Criar Aposta · '+caPicks.length+' seleç'+(caPicks.length>1?"ões":"ão")+'</div><div class="faint" style="font-size:12px">neste jogo</div></div><div class="od">'+comb.toFixed(2)+'</div><button class="btn-add" data-cadd>Ver no boletim</button></div>';
  }
  return h;
}
/* incompatibility within CA (mock) */
function caConflict(g,m,selK){
  var chosen=S.picks.filter(function(p){return p.gid===g.id&&p.ca});
  // can't combine btts:n with scorer/over implicitly; simple rules:
  function has(mid,k){return chosen.some(function(p){return p.mid===mid&&p.k===k})}
  if(m.id==="btts"&&selK==="n"&&(has("tot","ov")||has("tot25","ov")))return true;
  if((m.id==="tot"||m.id==="tot25")&&selK==="ov"&&has("btts","n"))return true;
  if(m.id==="1x2"&&selK==="2"&&has("dc","1x"))return true;
  if(m.id==="first"&&selK==="no"&&(has("tot","ov")))return true;
  return false;
}
function renderMarket(g,m,open,ca){
  var h='<div class="mkt'+(open?"":" closed")+'" data-mkt="'+m.id+'"><div class="mkt-h" data-mkth="'+m.id+'"><span class="star">☆</span>'+m.name+'<span class="chev">⌄</span></div><div class="mkt-b">';
  if(m.type==="line"){
    var cur=m._cur||(m.lines.find(function(l){return l.main})||m.lines[0]).ln; m._cur=cur;
    h+='<div class="lines">';m.lines.forEach(function(l){h+='<button class="line-chip'+(l.ln===cur?" on":"")+'" data-line="'+m.id+'|'+l.ln+'">'+l.ln+'</button>'});h+='</div>';
    var L=m.lines.find(function(l){return l.ln===cur});
    h+='<div class="grid2">'+caBtn(g,m,"ov","Mais de "+cur,L.ov,ca)+caBtn(g,m,"un","Menos de "+cur,L.un,ca)+'</div>';
  } else if(m.type==="lineha"){
    var cur2=m._cur||(m.lines.find(function(l){return l.main})||m.lines[0]).ln; m._cur=cur2;
    h+='<div class="lines">';m.lines.forEach(function(l){h+='<button class="line-chip'+(l.ln===cur2?" on":"")+'" data-line="'+m.id+'|'+l.ln+'">'+l.ln+'</button>'});h+='</div>';
    var L2=m.lines.find(function(l){return l.ln===cur2});
    h+='<div class="grid2">'+caBtn(g,m,"h",m.h+" "+cur2,L2.h,ca)+caBtn(g,m,"a",m.a,L2.a,ca)+'</div>';
  } else {
    var cls=m.type==="cols"?"grid3":(m.type==="grid"?"grid3":(m.type==="list"?"":"grid2"));
    h+='<div class="'+(m.type==="list"?"":cls)+'" '+(m.type==="list"?'style="display:flex;flex-direction:column;gap:6px"':'')+'>';
    m.sels.forEach(function(s){h+=caBtn(g,m,s.k,s.label,s.odd,ca)});
    h+='</div>';
  }
  h+='</div></div>';return h;
}
function caBtn(g,m,k,label,odd,ca){
  var mid=m.id,uid=pickUid(g.id,mid,k),sel=S.picks.some(function(p){return p.uid===uid});
  var conflict=ca&&!sel&&caConflict(g,m,k);
  return '<button class="odd wide'+(sel?" sel":"")+(conflict?" susp":"")+'" '+(conflict?'disabled':'data-m="'+g.id+"||"+mid+"||"+k+"||"+encodeURIComponent(label)+"||"+odd+"||"+encodeURIComponent(m.name)+"||"+(ca?1:0)+'"')+'><span class="k">'+label+'</span><span class="v">'+(+odd).toFixed(2)+'</span></button>';
}
function bindDetail(){
  $("[data-back]").onclick=function(){S.route="esporte";S.detailId=null;render()};
  $$("[data-ca]").forEach(function(b){b.onclick=function(){S.ca=true;render()}});
  $$("[data-tab]").forEach(function(b){b.onclick=function(){S.ca=false;S.evTab=+b.dataset.tab;render()}});
  $$("[data-mkth]").forEach(function(b){b.onclick=function(){$('[data-mkt="'+b.dataset.mkth+'"]').classList.toggle("closed")}});
  $$("[data-line]").forEach(function(b){b.onclick=function(){var p=b.dataset.line.split("|");var g=gById(S.detailId);var mm=findMarket(g,p[0]);if(mm){mm.m._cur=p[1];render();}}});
  $$("[data-m]").forEach(function(b){b.onclick=function(){var p=b.dataset.m.split("||");var g=gById(p[0]);addPick(g,p[1],decodeURIComponent(p[5]),p[2],decodeURIComponent(p[3]),+p[4],p[6]==="1")}});
  var cadd=$("[data-cadd]");if(cadd)cadd.onclick=function(){var s=$("#slip");if(s){openSlip()}else{toast("Seleções adicionadas ao boletim.")}};
}

/* ---- MINHAS APOSTAS ---- */
function viewBets(){
  var h='<div class="page-head"><h1>Minhas apostas</h1></div><div class="chip-row" style="margin-bottom:14px">';
  [["abertas","Abertas"],["encerradas","Encerradas"]].forEach(function(t){h+='<button class="chip'+(S.betTab===t[0]?" active":"")+'" data-bt="'+t[0]+'">'+t[1]+'</button>'});
  h+='</div><div class="cards">';
  var list=MY_BETS.filter(function(b){return S.betTab==="abertas"?b.status==="aberta":b.status!=="aberta"});
  if(!list.length)h+='<div class="card faint" style="text-align:center;padding:36px">Nenhuma aposta '+S.betTab+'.</div>';
  list.forEach(function(b){
    var pill=b.status==="aberta"?'<span class="pill live">Em aberto</span>':b.status==="ganha"?'<span class="pill ok">Ganha</span>':b.status==="perdida"?'<span class="pill bad">Perdida</span>':'<span class="pill neutral">Cash-out</span>';
    var ret=b.status==="ganha"?b.stake*b.odd:b.status==="cashout"?b.cashout:b.status==="aberta"?b.stake*b.odd:0;
    h+='<div class="card" data-ticket="'+b.code+'" style="cursor:pointer"><div class="row-between" style="margin-bottom:10px"><div><b>'+b.type+'</b> · <span class="faint">'+b.code+'</span>'+(b.ca?' · <span class="faint">'+b.ca+'</span>':'')+'<div class="faint" style="font-size:12px">'+b.date+'</div></div>'+pill+'</div>';
    b.sels.forEach(function(s){h+='<div class="ticket-sel"><div class="nm">'+s.nm+' <span class="faint" style="font-weight:600">@ '+s.o.toFixed(2)+'</span></div><div class="mt">'+s.mt+'</div></div>'});
    h+='<div class="row-between" style="margin-top:10px"><span class="muted">Valor '+fmt(b.stake)+' · Odd '+b.odd.toFixed(2)+'</span><b>'+(b.status==="perdida"?'<span class="down">Retorno R$ 0</span>':(b.status==="aberta"?"Retorno possível ":"Retorno ")+fmt(ret))+'</b></div>'+
      (b.status==="aberta"?'<button class="btn sm" style="margin-top:10px" data-cashout="'+b.code+'">💸 Cash-out '+fmt(Math.round(ret*0.7))+'</button>':'')+'</div>';
  });
  return h+'</div>';
}
function bindBets(){
  $$("[data-bt]").forEach(function(b){b.onclick=function(){S.betTab=b.dataset.bt;render()}});
  $$("[data-ticket]").forEach(function(b){b.onclick=function(){openTicket(b.dataset.ticket)}});
  $$("[data-cashout]").forEach(function(b){b.onclick=function(e){e.stopPropagation();toast("Cash-out realizado (protótipo).")}});
}
function openTicket(code){
  var b=MY_BETS.find(function(x){return x.code===code});
  var ret=b.status==="ganha"?b.stake*b.odd:b.status==="cashout"?b.cashout:b.status==="aberta"?b.stake*b.odd:0;
  var h='<div class="ticket-head"><div class="code">'+b.code+'</div><div class="faint" style="font-size:12px">'+b.type+(b.ca?' · '+b.ca:'')+' · '+b.date+'</div></div>';
  b.sels.forEach(function(s){h+='<div class="ticket-sel"><div class="nm">'+s.nm+' <span class="faint" style="font-weight:600">@ '+s.o.toFixed(2)+'</span></div><div class="mt">'+s.mt+'</div></div>'});
  h+='<div class="ticket-row"><span class="muted">Valor</span><b>'+fmt(b.stake)+'</b></div><div class="ticket-row"><span class="muted">Odd total</span><b>'+b.odd.toFixed(2)+'</b></div><div class="ticket-row"><span class="muted">'+(b.status==="aberta"?"Retorno possível":"Retorno")+'</span><b class="'+(b.status==="perdida"?"down":"up")+'">'+(b.status==="perdida"?"R$ 0":fmt(ret))+'</b></div>';
  h+='<button class="btn primary" style="width:100%;justify-content:center;margin-top:14px" data-share>Compartilhar bilhete</button>';
  openModal(h);$("[data-share]").onclick=function(){toast("Bilhete copiado como imagem (protótipo).")};
}

/* ---- SALDO ---- */
function viewSaldo(){
  var ledger=LEDGER.map(function(l){return '<tr><td>'+l.d+'</td><td>'+l.desc+'</td><td class="num '+(l.v>0?"up":"down")+'">'+sgn(l.v)+'</td></tr>'}).join("");
  var wk=WEEKS.map(function(w){return '<tr><td>'+w.w+'</td><td class="num">'+fmt(w.ap)+'</td><td class="num">'+fmt(w.pr)+'</td><td class="num '+(w.res>=0?"up":"down")+'">'+sgn(w.res)+'</td></tr>'}).join("");
  return '<div class="page-head"><h1>Meu saldo</h1></div>'+
    '<div class="kpis"><div class="kpi"><div class="l">Crédito disponível</div><div class="v">'+fmt(CREDIT)+'</div><div class="d faint">Liberado pelo gerente</div></div>'+
    '<div class="kpi"><div class="l">Resultado da semana</div><div class="v down">-R$ 66</div><div class="d down">13–19 out</div></div>'+
    '<div class="kpi"><div class="l">Apostas abertas</div><div class="v">2</div><div class="d faint">R$ 150 em jogo</div></div>'+
    '<div class="kpi"><div class="l">Situação</div><div class="v" style="font-size:20px"><span class="pill ok">Em dia</span></div><div class="d faint">Sem pendências</div></div></div>'+
    '<div class="section-title">Histórico semanal</div><table class="tbl"><thead><tr><th>Semana</th><th class="num">Apostado</th><th class="num">Prêmios</th><th class="num">Resultado</th></tr></thead><tbody>'+wk+'</tbody></table>'+
    '<div class="section-title">Extrato (livro-caixa)</div><table class="tbl"><thead><tr><th>Data</th><th>Lançamento</th><th class="num">Valor</th></tr></thead><tbody>'+ledger+'</tbody></table>'+
    '<p class="faint" style="font-size:12px;margin-top:12px">Pagamentos e recebimentos são por Pix fora da plataforma e registrados aqui. Cada linha é um lançamento imutável.</p>';
}

/* ================= BET SLIP ================= */
function renderSlip(){
  var slip=$("#slip");if(!slip)return;
  var groups=slipGroups();
  var nUnits=groups.length;
  var clash=nonCaClashGames();
  var diffGameSingles=groups.filter(function(gr){return gr.type==="single"}).length;
  var canSys=S.mode!=="simples"&&clash.length===0&&diffGameSingles>=3&&!groups.some(function(gr){return gr.type==="ca"});
  // header
  var h='<div class="slip-head"><h2>Boletim</h2><span class="slip-count">'+S.picks.length+'</span><button class="slip-gear" id="slipGear">⚙️</button><button class="slip-clear" id="slipClear">Limpar</button></div>';
  if(S.showSet)h+='<div class="slip-set"><label><div class="toggle'+(S.oddsAuto?" on":"")+'" id="oddsAutoT"></div> Aceitar alterações de odds automaticamente</label></div>';
  h+='<div class="mode-toggle"><button id="mS"'+(S.mode==="simples"?' class="active"':'')+'>Simples</button><button id="mM"'+(S.mode==="multipla"?' class="active"':'')+'>Múltipla</button><button id="mY"'+(S.mode==="sistema"?' class="active"':'')+(canSys?'':' disabled')+'>Sistema</button></div>';
  h+='<div class="slip-body" id="slipBody"></div><div class="slip-foot" id="slipFoot"></div>';
  slip.innerHTML=h;
  $("#slipGear").onclick=function(){S.showSet=!S.showSet;renderSlip()};
  $("#slipClear").onclick=function(){S.picks=[];S.mode="simples";S.sys=null;render()};
  var ot=$("#oddsAutoT");if(ot)ot.onclick=function(){S.oddsAuto=!S.oddsAuto;if(S.oddsAuto){S.picks.forEach(function(p){delete p.changed})}renderSlip()};
  $("#mS").onclick=function(){S.mode="simples";renderSlip()};
  $("#mM").onclick=function(){S.mode="multipla";renderSlip()};
  $("#mY").onclick=function(){if(canSys){S.mode="sistema";if(!S.sys)S.sys=0;renderSlip()}};
  var body=$("#slipBody"),foot=$("#slipFoot");
  if(!S.picks.length){body.innerHTML='<div class="slip-empty"><div class="big">🎟️</div><p>Toque numa odd para começar.<br>Suas seleções aparecem aqui.</p></div>';foot.innerHTML="";return;}
  // body
  var bh="";
  groups.forEach(function(gr){
    if(gr.type==="ca"){
      bh+='<div class="pick ca"><div class="ca-tag">✨ CRIAR APOSTA</div><div class="mn">'+gr.match+'</div><div class="ca-legs">';
      gr.legs.forEach(function(p){bh+='<div class="ca-leg"><div><div class="ln">'+p.name+'</div><div class="lm">'+p.mkt+'</div></div><div class="lr">'+p.odd.toFixed(2)+'<button class="rm" data-rm="'+p.uid+'">✕</button></div></div>'});
      bh+='</div><div class="pr" style="margin-top:8px"><div class="mk">Odd combinada (ajustada)</div><div class="right"><span class="ov">'+gr.odd.toFixed(2)+'</span></div></div></div>';
    } else {
      var p=gr.pick,chg=p.changed;
      bh+='<div class="pick"><div class="pr"><div><div class="mn">'+p.match+'</div><div class="nm">'+p.name+'</div><div class="mk">'+p.mkt+'</div></div><div class="right"><button class="rm" data-rm="'+p.uid+'">✕</button>'+(chg?'<span class="old">'+chg.from.toFixed(2)+'</span>':'')+'<span class="ov'+(chg?" chg":"")+'">'+p.odd.toFixed(2)+(chg?(chg.dir>0?" ↑":" ↓"):"")+'</span></div></div></div>';
    }
  });
  body.innerHTML=bh;
  $$("#slipBody [data-rm]").forEach(function(b){b.onclick=function(){S.picks=S.picks.filter(function(p){return p.uid!==b.dataset.rm});render()}});
  // footer calc
  var pending=S.picks.filter(function(p){return p.changed}).length;
  var stake=S.stake||0, warnHtml="", retorno=0, empenhado=0, label="", descarrego=false;

  if(clash.length){
    warnHtml+='<div class="warn gold">⚠️ <div>Você tem seleções do <b>mesmo jogo</b>. Elas não combinam numa múltipla comum.<button class="cvt" id="cvtBtn">Transformar em Criar Aposta</button></div></div>';
  }
  if(S.mode==="simples"){
    var soma=0;S.picks.forEach(function(p){soma+=p.odd});
    retorno=stake*soma;empenhado=stake*S.picks.length;label=soma.toFixed(2);
    foot.innerHTML=warnHtml+stakeUI()+
      '<div class="sum"><span>Seleções</span><b>'+S.picks.length+' apostas simples</b></div>'+
      '<div class="sum"><span>Total empenhado</span><b id="sEmp">'+fmt(empenhado)+'</b></div>'+
      '<div class="sum ret"><span>Retorno possível</span><b id="sRet">'+fmt(retorno)+'</b></div>'+creditUI(empenhado)+placeUI(empenhado,pending);
  } else if(S.mode==="sistema"){
    var opts=SYS[Math.min(diffGameSingles,6)]||SYS[3];var sv=S.sys||0;var opt=opts[Math.min(sv,opts.length-1)];
    var sysH='<div class="sys-list">';opts.forEach(function(o,i){sysH+='<div class="sys-opt'+(i===sv?" on":"")+'" data-sys="'+i+'"><b>'+o.n+'</b><span class="sb">'+o.b+' apostas'+(o.s?" + simples":"")+'</span></div>'});sysH+='</div>';
    empenhado=stake*opt.b;
    foot.innerHTML=warnHtml+sysH+stakeUI()+
      '<div class="sum"><span>'+opt.n+'</span><b>'+opt.b+' apostas × '+fmt(stake)+'</b></div>'+
      '<div class="sum"><span>Total empenhado</span><b id="sEmp">'+fmt(empenhado)+'</b></div>'+
      '<div class="sum ret"><span>Retorno</span><b>depende dos acertos</b></div>'+creditUI(empenhado)+placeUI(empenhado,pending);
    $$("#slipFoot [data-sys]").forEach(function(b){b.onclick=function(){S.sys=+b.dataset.sys;renderSlip()}});
  } else { // múltipla
    var tOdd=totalOdd();empenhado=stake;retorno=stake*tOdd;label=tOdd.toFixed(2);descarrego=tOdd>ODD_CAP&&!clash.length;
    var dH=descarrego?'<div class="warn gold">⚠️ <div>Odd total '+tOdd.toFixed(2)+' acima de '+ODD_CAP.toFixed(2)+'. Iria para a <b>fila de descarrego</b>.</div></div>':"";
    foot.innerHTML=warnHtml+dH+stakeUI()+
      '<div class="sum"><span>Odd total</span><b>'+(clash.length?"—":label)+'</b></div>'+
      '<div class="sum"><span>Total empenhado</span><b id="sEmp">'+fmt(empenhado)+'</b></div>'+
      '<div class="sum ret"><span>Retorno possível</span><b id="sRet">'+(clash.length?"—":fmt(retorno))+'</b></div>'+creditUI(empenhado)+placeUI(empenhado,pending,clash.length>0);
  }
  var cvt=$("#cvtBtn");if(cvt)cvt.onclick=function(){clash.forEach(function(gid){S.picks.forEach(function(p){if(p.gid===gid)p.ca=true})});S.mode="multipla";render()};
  var si=$("#stakeInput");if(si){si.oninput=function(){S.stake=parseFloat(si.value)||0;liveSums()};si.onblur=function(){renderSlip()}}
  $$("#slipFoot [data-stake]").forEach(function(b){b.onclick=function(){S.stake=+b.dataset.stake;renderSlip()}});
  var pb=$("#placeBtn");if(pb)pb.onclick=function(){
    if(pending&&!S.oddsAuto){S.picks.forEach(function(p){delete p.changed});renderSlip();return;}
    toast('Aposta registrada no protótipo. <b>Nada real foi apostado.</b>');S.picks=[];S.mode="simples";S.sys=null;render();
  };
}
function stakeUI(){return '<div class="stake-row">'+[50,100,250,500].map(function(v){return '<button class="stake-chip'+(S.stake===v?" active":"")+'" data-stake="'+v+'">'+v+'</button>'}).join("")+'</div><div class="stake-input"><span>R$</span><input id="stakeInput" type="number" min="0" value="'+(S.stake||"")+'"></div>'}
function creditUI(emp){var over=emp>CREDIT;return '<div class="credit-note'+(over?" over":"")+'" id="cNote"><span>Crédito disponível</span><span>'+fmt(CREDIT)+'</span></div>'}
function placeUI(emp,pending,block){
  var over=emp>CREDIT;
  if(pending&&!S.oddsAuto)return '<button class="place-btn accept" id="placeBtn">Aceitar alterações ('+pending+')</button><div class="fineprint">Odds mudaram. Aceite para apostar.</div>';
  var dis=over||!S.stake||block;
  return '<button class="place-btn" id="placeBtn"'+(dis?" disabled":"")+'>'+(block?"Resolva as seleções":over?"Crédito insuficiente":"Confirmar aposta")+'</button><div class="fineprint">Odds sujeitas a alterações · 🔞 Jogo responsável</div>';
}
function liveSums(){
  var stake=S.stake||0,emp,ret;
  if(S.mode==="simples"){var soma=0;S.picks.forEach(function(p){soma+=p.odd});emp=stake*S.picks.length;ret=stake*soma;}
  else if(S.mode==="sistema"){var opts=SYS[Math.min(slipGroups().filter(function(g){return g.type==="single"}).length,6)]||SYS[3];var opt=opts[Math.min(S.sys||0,opts.length-1)];emp=stake*opt.b;ret=null;}
  else{var t=totalOdd();emp=stake;ret=stake*t;}
  if($("#sEmp"))$("#sEmp").textContent=fmt(emp);
  if($("#sRet")&&ret!=null)$("#sRet").textContent=fmt(ret);
  var over=emp>CREDIT;if($("#cNote"))$("#cNote").classList.toggle("over",over);
  var pb=$("#placeBtn");if(pb&&pb.textContent.indexOf("Aceitar")<0){pb.disabled=over||!S.stake;pb.textContent=over?"Crédito insuficiente":"Confirmar aposta"}
}

/* ================= ADMIN (kept) ================= */
function renderAdmin(){
  var items=[["resumo","📊","Resumo"],["fechamento","🧾","Fechamento"],["exposicao","📈","Exposição"],["descarrego","🔀","Descarrego"],["clientes","👥","Clientes"],["risco","🎚️","Parâmetros de risco"],["auditoria","🛡️","Auditoria"]];
  if(["resumo","fechamento","exposicao","descarrego","clientes","risco","auditoria"].indexOf(S.route)<0)S.route="resumo";
  var side='<div class="side-group"><div class="side-label">Administração</div>';
  items.forEach(function(it){side+='<button class="side-item'+(S.route===it[0]?" active":"")+'" data-admin="'+it[0]+'"><span class="ico">'+it[1]+'</span><span class="lbl">'+it[2]+'</span></button>'});side+='</div>';
  $("#app").innerHTML='<div class="shell admin"><aside class="sidebar" id="sidebar">'+side+'</aside><main class="main" id="main">'+adminView()+'</main></div>';
  $$("#sidebar [data-admin]").forEach(function(b){b.onclick=function(){S.route=b.dataset.admin;closeMobile();render()}});
  bindAdmin();bindMobile();
}
function adminView(){var r=S.route;return r==="resumo"?adminResumo():r==="fechamento"?adminFech():r==="exposicao"?adminExp():r==="descarrego"?adminDesc():r==="clientes"?adminCli():r==="risco"?adminRisco():adminAud()}
function adminResumo(){
  var bars=[9,14,11,17,13,19,16],chart=bars.map(function(v,i){return '<rect x="'+(i*40+10)+'" y="'+(140-v*6)+'" width="24" height="'+(v*6)+'" rx="4" fill="'+(i===bars.length-1?"#F5581E":"#312B27")+'"></rect>'}).join("");
  return '<div class="page-head"><h1>Resumo da casa</h1></div>'+
    '<div class="kpis"><div class="kpi"><div class="l">Movimento da semana</div><div class="v">R$ 48.200</div><div class="d up">+12%</div></div><div class="kpi"><div class="l">Resultado da casa</div><div class="v up">+R$ 6.140</div><div class="d up">Margem 12,7%</div></div><div class="kpi"><div class="l">Clientes ativos</div><div class="v">142</div><div class="d up">+8</div></div><div class="kpi"><div class="l">Exposição aberta</div><div class="v">R$ 14.200</div><div class="d down">1 no limite</div></div></div>'+
    '<div class="card"><div class="row-between" style="margin-bottom:8px"><b>Movimento por dia</b><span class="faint">7 dias</span></div><svg viewBox="0 0 290 150" width="100%" height="150">'+chart+'</svg></div>'+
    '<div class="section-title" style="font-size:16px">Atenção da semana</div><div class="cards"><div class="card row-between"><span>⚠️ <b>Bayern vence</b> a 94% do limite</span><button class="btn sm" data-ag="exposicao">Ver exposição</button></div><div class="card row-between"><span>🔀 2 apostas na fila de descarrego</span><button class="btn sm" data-ag="descarrego">Abrir fila</button></div><div class="card row-between"><span>👥 <b>Pedro L.</b> bloqueado (R$ 480)</span><button class="btn sm" data-ag="clientes">Ver clientes</button></div></div>';
}
function adminFech(){
  var rows=CLIENTS.map(function(c){var sit=c.sit==="bloqueado"?'<span class="pill bad">Bloqueado</span>':c.saldo<0?'<span class="pill wait">A receber</span>':'<span class="pill ok">A pagar</span>';return '<tr><td>'+c.nm+'</td><td class="num">'+fmt(Math.round(Math.abs(c.saldo)*4.2+300))+'</td><td class="num">'+fmt(Math.round(Math.abs(c.saldo)*3.1+180))+'</td><td class="num '+(c.saldo>=0?"up":"down")+'">'+sgn(c.saldo)+'</td><td>'+sit+'</td></tr>'}).join("");
  return '<div class="page-head"><h1>Fechamento semanal</h1></div><div class="row-between" style="margin-bottom:14px"><div><b>Semana 13–19 out</b> <span class="faint">· corte domingo 23:59</span></div><div style="display:flex;gap:8px"><button class="btn sm">Semana anterior</button><button class="btn primary sm" data-close>Fechar semana</button></div></div><table class="tbl"><thead><tr><th>Cliente</th><th class="num">Apostado</th><th class="num">Prêmios</th><th class="num">Resultado</th><th>Situação</th></tr></thead><tbody>'+rows+'</tbody></table>';
}
function adminExp(){
  var rows=EXPOSURE.map(function(e){var pct=Math.round(e.val/e.lim*100),hot=pct>=90;return '<tr><td>'+e.game+'</td><td>'+e.res+'</td><td class="num">'+fmt(e.val)+'</td><td class="num faint">'+fmt(e.lim)+'</td><td><div style="display:flex;align-items:center;gap:8px"><div class="bar'+(hot?" hot":"")+'" style="flex:1"><i style="width:'+pct+'%"></i></div><span class="'+(hot?"down":"muted")+'" style="font-size:12px;font-weight:700">'+pct+'%</span></div></td><td>'+(hot?'<span class="pill bad">No limite</span>':'<span class="pill ok">Ok</span>')+'</td></tr>'}).join("");
  return '<div class="page-head"><h1>Exposição em tempo real</h1></div><p class="faint" style="margin-bottom:14px">Quanto a casa paga se cada resultado acontecer.</p><table class="tbl"><thead><tr><th>Jogo</th><th>Resultado</th><th class="num">Exposição</th><th class="num">Limite</th><th style="width:220px">Uso</th><th>Status</th></tr></thead><tbody>'+rows+'</tbody></table>';
}
function adminDesc(){
  var rows=DESCARREGO.map(function(d,i){var st=d.status==="pendente"?'<span class="pill wait">Pendente</span>':'<span class="pill ok">Replicada</span>';return '<tr><td>'+d.code+'</td><td>'+d.game+'<div class="faint" style="font-size:12px">'+d.sel+'</div></td><td class="num">'+d.odd.toFixed(2)+'</td><td class="num">'+fmt(d.stake)+'</td><td><span class="faint" style="font-size:12px">'+d.motivo+'</span></td><td>'+st+'</td><td>'+(d.status==="pendente"?'<button class="btn sm primary" data-dreg="'+i+'">Registrar</button>':'<span class="faint" style="font-size:12px">Betano · 11.5</span>')+'</td></tr>'}).join("");
  return '<div class="page-head"><h1>Fila de descarrego</h1></div><p class="faint" style="margin-bottom:14px">Apostas acima dos limites. O gerente replica em outra casa e registra tudo.</p><table class="tbl"><thead><tr><th>Bilhete</th><th>Jogo</th><th class="num">Odd</th><th class="num">Valor</th><th>Motivo</th><th>Status</th><th>Ação</th></tr></thead><tbody>'+rows+'</tbody></table>';
}
function adminCli(){
  var rows=CLIENTS.map(function(c,i){var sit=c.sit==="bloqueado"?'<span class="pill bad">Bloqueado</span>':'<span class="pill ok">Ativo</span>';var risco=c.risco?'<span class="pill wait">Lucro anormal</span>':'<span class="faint" style="font-size:12px">—</span>';return '<tr><td>'+c.nm+'<div class="faint" style="font-size:12px">Gerente: '+c.ger+'</div></td><td class="num">'+fmt(c.cred)+'</td><td class="num '+(c.saldo>=0?"up":"down")+'">'+sgn(c.saldo)+'</td><td>'+risco+'</td><td>'+sit+'</td><td><button class="btn sm '+(c.sit==="bloqueado"?"":"ghost-bad")+'" data-block="'+i+'">'+(c.sit==="bloqueado"?"Desbloquear":"Bloquear")+'</button></td></tr>'}).join("");
  return '<div class="page-head"><h1>Clientes</h1></div><table class="tbl"><thead><tr><th>Cliente</th><th class="num">Crédito</th><th class="num">Saldo semana</th><th>Risco</th><th>Situação</th><th>Ação</th></tr></thead><tbody>'+rows+'</tbody></table>';
}
function adminRisco(){
  var rows=PARAMS.map(function(p,i){return '<div class="param"><div><div class="pname">'+p.nm+'</div><div class="pdesc">'+p.desc+'</div></div><div class="pval"><span class="faint">'+(p.pre||"")+'</span><input value="'+p.val+'" data-pv="'+i+'"><span class="faint">'+(p.suf||"")+'</span></div><div class="toggle'+(p.on?" on":"")+'" data-pt="'+i+'"></div></div>'}).join("");
  return '<div class="page-head"><h1>Parâmetros de risco</h1></div><p class="faint" style="margin-bottom:14px">Configurável pelos administradores sem mudar o sistema.</p><div class="card">'+rows+'</div><button class="btn primary" style="margin-top:14px" data-savep>Salvar alterações</button>';
}
function adminAud(){
  var rows=AUDIT.map(function(a){return '<tr><td class="faint" style="white-space:nowrap">'+a.d+'</td><td><b>'+a.who+'</b></td><td>'+a.act+'</td></tr>'}).join("");
  return '<div class="page-head"><h1>Log de auditoria</h1></div><table class="tbl"><thead><tr><th>Quando</th><th>Quem</th><th>Ação</th></tr></thead><tbody>'+rows+'</tbody></table>';
}
function bindAdmin(){
  $$("[data-ag]").forEach(function(b){b.onclick=function(){S.route=b.dataset.ag;render()}});
  $$("[data-block]").forEach(function(b){b.onclick=function(){var c=CLIENTS[+b.dataset.block];c.sit=c.sit==="bloqueado"?"ativo":"bloqueado";toast(c.nm+(c.sit==="bloqueado"?" bloqueado":" desbloqueado")+".");render()}});
  $$("[data-dreg]").forEach(function(b){b.onclick=function(){DESCARREGO[+b.dataset.dreg].status="replicada";toast("Descarrego registrado.");render()}});
  $$("[data-pt]").forEach(function(b){b.onclick=function(){PARAMS[+b.dataset.pt].on=!PARAMS[+b.dataset.pt].on;b.classList.toggle("on")}});
  $$("[data-pv]").forEach(function(b){b.onchange=function(){PARAMS[+b.dataset.pv].val=b.value}});
  var sp=$("[data-savep]");if(sp)sp.onclick=function(){toast("Parâmetros salvos.")};
  var cl=$("[data-close]");if(cl)cl.onclick=function(){toast("Semana fechada. Lançamentos gerados.")};
}

/* ================= LIVE TICKER ================= */
function tick(){
  // mutate a few visible live odds
  var live=$$('.odd[data-live]:not(.susp):not(.sel)');
  if(live.length){
    for(var i=0;i<Math.min(2,live.length);i++){
      var b=live[Math.floor(Math.random()*live.length)];var v=b.querySelector(".v");if(!v)continue;
      var cur=parseFloat(v.textContent);if(isNaN(cur))continue;
      var up=Math.random()>0.5;var nv=d2(Math.max(1.05,cur+(up?0.05:-0.05)*(1+Math.random())));
      v.textContent=nv.toFixed(2);b.classList.remove("up","down");void b.offsetWidth;b.classList.add(up?"up":"down");
      if(!b.querySelector(".arrow")){var ar=document.createElement("span");ar.className="arrow";b.appendChild(ar)}
      b.querySelector(".arrow").textContent=up?"▲":"▼";
      (function(bb){setTimeout(function(){bb.classList.remove("up","down");var a=bb.querySelector(".arrow");if(a)a.remove()},2500)})(b);
    }
    // occasional suspension
    if(Math.random()>0.7){var s=live[Math.floor(Math.random()*live.length)];s.classList.add("susp");(function(ss){setTimeout(function(){ss.classList.remove("susp")},4000)})(s)}
  }
  // occasionally change a slip pick's odd (odds change acceptance demo)
  if(S.ctx==="client"&&S.picks.length&&Math.random()>0.6){
    var singles=S.picks.filter(function(p){return !p.ca&&p.mid!=="boost"});
    if(singles.length){var p=singles[Math.floor(Math.random()*singles.length)];var up2=Math.random()>0.5;var from=p.odd;var to=d2(Math.max(1.05,from+(up2?0.08:-0.08)));
      if(to!==from){ if(S.oddsAuto){p.odd=to;} else {p.changed={from:from,to:to,dir:up2?1:-1};p.odd=to;} renderSlip(); }
    }
  }
}

/* ================= MODAL / TOAST / MOBILE ================= */
function openModal(h){$("#modalBox").innerHTML=h;$("#modalScrim").classList.add("show")}
$("#modalScrim").onclick=function(e){if(e.target===$("#modalScrim"))$("#modalScrim").classList.remove("show")};
var tT;function toast(m){var t=$("#toast");t.innerHTML=m;t.classList.add("show");clearTimeout(tT);tT=setTimeout(function(){t.classList.remove("show")},2500)}
function openSlip(){var s=$("#slip");if(s){s.classList.add("open");$("#scrim").classList.add("show")}}
function bindMobile(){
  var fab=$("#slipFab");fab.style.display=(S.ctx==="client"&&S.picks.length>0)?"":"none";$("#fabCount").textContent=S.picks.length;
  fab.onclick=openSlip;
  $("#menuBtn").onclick=function(){$("#sidebar").classList.add("open");$("#scrim").classList.add("show")};
  $("#scrim").onclick=closeMobile;
}
function closeMobile(){var s=$("#slip");if(s)s.classList.remove("open");var sb=$("#sidebar");if(sb)sb.classList.remove("open");$("#scrim").classList.remove("show")}

/* chrome */
$$("#ctxSwitch button").forEach(function(b){b.onclick=function(){S.ctx=b.dataset.ctx;S.route=S.ctx==="admin"?"resumo":"inicio";render()}});
$$("#clientNav button").forEach(function(b){b.onclick=function(){S.ctx="client";go(b.dataset.nav)}});
$("#brandHome").onclick=function(){S.ctx="client";go("inicio")};

render();
setInterval(tick,3200);
})();
