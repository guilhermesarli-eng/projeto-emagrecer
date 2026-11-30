// Envia a notificação do horário para o iPhone (Web Push).
import webpush from "web-push";

const MOTTO = "Ou você aumenta o esforço, ou você diminui o sonho.";
const VAPID_PUBLIC = "BMZmq-BAYt-LHxsT7n29pj_aCzehsRGRPk3udFYm2xgeIazte2_muhXjN49vReNuwhq79DUMIXsKXglUiJUp2Ic";
const URL_APP = "https://guilhermesarli-eng.github.io/projeto-emagrecer/";

const { VAPID_PRIVATE_KEY, PUSH_SUBSCRIPTION, CRON, TIPO } = process.env;
if (!VAPID_PRIVATE_KEY || !PUSH_SUBSCRIPTION) {
  console.error("Faltam os secrets VAPID_PRIVATE_KEY e/ou PUSH_SUBSCRIPTION.");
  process.exit(1);
}

// Data de hoje em Brasília
const hojeBR = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
const pad = n => String(n).padStart(2, "0");
const key = `${hojeBR.getFullYear()}-${pad(hojeBR.getMonth() + 1)}-${pad(hojeBR.getDate())}`;
const formatura = new Date(2027, 2, 10);
const diasFaltam = Math.round((new Date(2027, 2, 10) - new Date(hojeBR.getFullYear(), hojeBR.getMonth(), hojeBR.getDate())) / 864e5);
const diaN = Math.round((new Date(hojeBR.getFullYear(), hojeBR.getMonth(), hojeBR.getDate()) - new Date(2026, 10, 30)) / 864e5) + 1;

const FASES = [
  ["arrancada", "2026-11-30", "2026-12-23"], ["festas", "2026-12-24", "2027-01-01"],
  ["virada", "2027-01-02", "2027-02-14"], ["reta", "2027-02-15", "2027-03-10"],
];
const fase = (FASES.find(([, a, b]) => key >= a && key <= b) || ["arrancada"])[0];
const MSGS = {
  arrancada: ["Hoje é dia de dieta. Não amanhã, não segunda que vem. Hoje.",
    "O terno não vai alargar sozinho. Cada copo d'água e cada \"não\" pro doce contam.",
    "Vontade de doce passa em 10 minutos. O arrependimento dura o dia todo.",
    "Ninguém fica em forma num dia, mas todo mundo que ficou começou num dia como hoje.",
    "Disciplina é lembrar do que você quer mais, e não do que você quer agora.",
    "Treino feito vale mais que treino perfeito. Vai e faz.",
    "Você já pagou o terno sob medida. Agora é o corpo que tem que voltar à medida.",
    "Água primeiro, decisão depois. Bebe um copo e segue a missão.",
    "Até o Natal o doce está fora do cardápio. Fruta e café são seus aliados.",
    "Cada dia sem besteira é um tijolo. Não quebra a parede por um brigadeiro."],
  festas: ["Época de festa: aproveita a ceia, mas só a ceia. No resto do dia, a rotina manda.",
    "Um prato bem servido, sem repetir três vezes. Dá pra comemorar sem jogar o mês fora.",
    "Água entre um copo e outro. Caminhada de manhã. Festa à noite. Equilíbrio.",
    "Hoje pode ter exagero, mas amanhã cedo é água, salada e caminhada."],
  virada: ["Ano novo, foco renovado. A festa acabou e o terno continua esperando.",
    "O que você fez em dezembro já passou. O que importa é o que você faz hoje.",
    "Fevereiro chega rápido. Cada semana boa agora é meio quilo a menos no dia 10.",
    "Cansado? Normal. Faz o treino mais curto, mas faz.",
    "Quem pula a dieta \"só hoje\" todo dia não chega a lugar nenhum. Hoje é dia de dieta.",
    "Seu eu de março vai te agradecer pelo treino de hoje."],
  reta: ["Reta final. O terno está no armário esperando a sua versão de março.",
    "Faltam poucas semanas. Agora não é hora de afrouxar, é hora de apertar o passo.",
    "Imagina vestir o terno e ele cair perfeito. É isso que você está construindo hoje.",
    "Menos sal, mais água, treino feito. A foto da formatura agradece."],
};
const ESPECIAIS = {
  "2026-11-30": "Dia 1. Hoje começa a virada de chave. Bora mostrar pra você mesmo que é sério.",
  "2026-12-24": "Feliz Natal! Aproveita a ceia com a família. Amanhã a gente retoma, sem drama.",
  "2026-12-31": "Último dia do ano. Fecha 2026 orgulhoso do que você começou.",
  "2027-01-01": "Feliz Ano Novo! Hoje é dia de descansar e beber muita água. Amanhã é dia de dieta.",
  "2027-01-02": "Recomeço oficial. Zera o placar das festas e volta pro plano hoje.",
  "2027-03-01": "Dia de provar o terno. Seja qual for o resultado, ele te diz o que fazer nos últimos 9 dias.",
  "2027-03-10": "É hoje! Veste o terno com orgulho. Você fez o esforço e manteve o sonho.",
};
function mensagemDoDia() {
  if (ESPECIAIS[key]) return ESPECIAIS[key];
  const arr = MSGS[fase];
  let m = arr[((diaN - 1) % arr.length + arr.length) % arr.length];
  if (hojeBR.getDay() === 1 && fase !== "festas") m = "Segunda-feira: dia de começar, não de prometer. " + m;
  return m;
}

const PORCRON = {
  "3 10 * * *": "manha",
  "3 13 * * *": ["Água 💧", "Hora da água. 1 copo agora."],
  "3 14 * * *": ["Almoço chegando 🥗", "Pensa no prato agora: metade salada, proteína, um pouco de arroz e feijão. Nada de fritura nem refri."],
  "3 15 * * *": ["Água 💧", "1 copo agora. De preferência antes de comer."],
  "3 17 * * *": ["Água 💧", "Já bateu 1 litro e meio hoje? Mais um copo."],
  "3 18 * * *": ["Lanche da tarde 🍎", "Fruta, iogurte ou castanhas. Doce e salgadinho não. Vontade passa em 10 minutos."],
  "3 19 * * *": ["Água 💧", "Mais um copo d'água."],
  "3 21 * * *": ["Água + jantar 💧🍽️", "1 copo agora e já pensa no jantar: proteína e salada, sem besteira."],
  "3 23 * * *": ["Água 💧", "Faltam poucos copos pra meta. Bebe agora."],
  "3 1 * * *": ["Remédio + último copo 💊💧", "Minoxidil e o resto do cabelo, e o último copo d'água do dia. Depois marca no app."],
};

let item = CRON ? PORCRON[CRON] : (TIPO || "teste");
if (!item) { console.log("Horário sem lembrete:", CRON); process.exit(0); }
if (diasFaltam < 0) { console.log("Formatura já passou, nada a enviar."); process.exit(0); }

let title, body, tag;
const tipo = Array.isArray(item) ? item[0] : item;
if (Array.isArray(item)) { title = item[0]; body = item[1]; tag = CRON; }
else if (tipo === "manha") { title = diaN >= 1 ? `Dia ${diaN} · faltam ${diasFaltam} dias` : "Bom dia!"; body = "Hoje é dia de dieta. " + mensagemDoDia(); tag = "manha"; }
else if (tipo === "agua") { title = "Água 💧"; body = "Hora da água. 1 copo agora."; tag = "agua"; }
else if (tipo === "comida") { title = "Comer melhor 🥗"; body = "Próxima refeição: pensa no prato antes. Proteína, salada e nada de besteira."; tag = "comida"; }
else if (tipo === "remedio") { title = "Remédio do cabelo 💊"; body = "Minoxidil e o resto. Depois marca no app."; tag = "remedio"; }
else { title = "Mozão Saudável"; body = "Teste de notificação funcionando! 🎉"; tag = "teste"; }

body += " " + MOTTO;
console.log("Mensagem:", title, "|", body);

webpush.setVapidDetails("https://github.com/guilhermesarli-eng/projeto-emagrecer", VAPID_PUBLIC, VAPID_PRIVATE_KEY);
const subs = JSON.parse(PUSH_SUBSCRIPTION);
const lista = Array.isArray(subs) ? subs : [subs];
let falhas = 0;
for (const s of lista) {
  try {
    await webpush.sendNotification(s, JSON.stringify({ title, body, tag, url: URL_APP }), { TTL: 3600, urgency: "high" });
    console.log("Enviado:", title);
  } catch (e) {
    falhas++;
    console.error("Falhou:", e.statusCode, e.body || e.message);
  }
}
if (falhas === lista.length) process.exit(1);
