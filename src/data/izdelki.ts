import type { Izdelek, IzdelekId } from '../core/tipi';

const i = (x: Izdelek): Izdelek => x;

export const IZDELKI: Record<IzdelekId, Izdelek> = {
  kruh: i({ id: 'kruh', spol: 'm', imenovalnik: ['kruh', 'kruha', 'kruhi', 'kruhov'], tozilnik: ['kruh', 'kruha', 'kruhe', 'kruhov'], cena: 6, dan: 2, vrsta: 'jed', opis: 'Hrustljav hlebec s tremi zarezami.' }),
  zemlja: i({ id: 'zemlja', spol: 'ž', imenovalnik: ['žemlja', 'žemlji', 'žemlje', 'žemelj'], tozilnik: ['žemljo', 'žemlji', 'žemlje', 'žemelj'], cena: 3, dan: 1, vrsta: 'jed', opis: 'Mehka žemlja z zarezo na sredini.' }),
  rogljicek: i({ id: 'rogljicek', spol: 'm', imenovalnik: ['rogljiček', 'rogljička', 'rogljički', 'rogljičkov'], tozilnik: ['rogljiček', 'rogljička', 'rogljičke', 'rogljičkov'], cena: 4, dan: 7, vrsta: 'jed', opis: 'Maslen in listnat, zvit od roba do konice.' }),
  krof: i({ id: 'krof', spol: 'm', imenovalnik: ['krof', 'krofa', 'krofi', 'krofov'], tozilnik: ['krof', 'krofa', 'krofe', 'krofov'], cena: 4, dan: 4, vrsta: 'jed', opis: 'Zlat krof s svetlim obročem in marmelado.' }),
  piskot: i({ id: 'piskot', spol: 'm', imenovalnik: ['piškot', 'piškota', 'piškoti', 'piškotov'], tozilnik: ['piškot', 'piškota', 'piškote', 'piškotov'], cena: 2, dan: 3, vrsta: 'jed', opis: 'Hrustljav piškot s koščki čokolade.' }),
  mafin: i({ id: 'mafin', spol: 'm', imenovalnik: ['mafin', 'mafina', 'mafini', 'mafinov'], tozilnik: ['mafin', 'mafina', 'mafine', 'mafinov'], cena: 4, dan: 8, vrsta: 'jed', opis: 'Rahel mafin z borovnicami.' }),
  strudelj: i({ id: 'strudelj', spol: 'm', imenovalnik: ['štrudelj', 'štrudlja', 'štrudlji', 'štrudljev'], tozilnik: ['štrudelj', 'štrudlja', 'štrudlje', 'štrudljev'], cena: 6, dan: 9, vrsta: 'jed', opis: 'Tanko testo, polno sladkih jabolk.' }),
  potica: i({ id: 'potica', spol: 'ž', imenovalnik: ['potica', 'potici', 'potice', 'potic'], tozilnik: ['potico', 'potici', 'potice', 'potic'], cena: 7, dan: 15, vrsta: 'jed', opis: 'Praznična rezina z orehovo spiralo.' }),
  burek: i({ id: 'burek', spol: 'm', imenovalnik: ['burek', 'bureka', 'bureki', 'burekov'], tozilnik: ['burek', 'bureka', 'bureke', 'burekov'], cena: 7, dan: 25, vrsta: 'jed', opis: 'Sirov burek, zvit v polža.' }),
  pica: i({ id: 'pica', spol: 'ž', imenovalnik: ['pica', 'pici', 'pice', 'pic'], tozilnik: ['pico', 'pici', 'pice', 'pic'], cena: 10, dan: 21, vrsta: 'jed', opis: 'Pica s paradižnikom, sirom in baziliko.' }),
  pita: i({ id: 'pita', spol: 'ž', imenovalnik: ['pita', 'piti', 'pite', 'pit'], tozilnik: ['pito', 'piti', 'pite', 'pit'], cena: 9, dan: 10, vrsta: 'jed', opis: 'Sadna pita z mrežo iz testa.' }),
  palacinka: i({ id: 'palacinka', spol: 'ž', imenovalnik: ['palačinka', 'palačinki', 'palačinke', 'palačink'], tozilnik: ['palačinko', 'palačinki', 'palačinke', 'palačink'], cena: 5, dan: 16, vrsta: 'jed', opis: 'Tanka palačinka z marmelado.' }),
  torta: i({ id: 'torta', spol: 'ž', imenovalnik: ['torta', 'torti', 'torte', 'tort'], tozilnik: ['torto', 'torti', 'torte', 'tort'], cena: 24, dan: 26, vrsta: 'jed', opis: 'Torta po tvoji zamisli.' }),
  vafelj: i({ id: 'vafelj', spol: 'm', imenovalnik: ['vafelj', 'vaflja', 'vaflji', 'vafljev'], tozilnik: ['vafelj', 'vaflja', 'vaflje', 'vafljev'], cena: 5, dan: 22, vrsta: 'jed', opis: 'Zlat vafelj z globokimi kvadratki.' }),
  presta: i({ id: 'presta', spol: 'ž', imenovalnik: ['presta', 'presti', 'preste', 'prest'], tozilnik: ['presto', 'presti', 'preste', 'prest'], cena: 4, dan: 14, vrsta: 'jed', opis: 'Prekrižana presta z grobo soljo.' }),
  sendvic: i({ id: 'sendvic', spol: 'm', imenovalnik: ['sendvič', 'sendviča', 'sendviči', 'sendvičev'], tozilnik: ['sendvič', 'sendviča', 'sendviče', 'sendvičev'], cena: 8, dan: 20, vrsta: 'jed', opis: 'Žemlja s solato, sirom in paradižnikom.' }),
  kakav: i({ id: 'kakav', spol: 'm', imenovalnik: ['kakav', 'kakava', 'kakavi', 'kakavov'], tozilnik: ['kakav', 'kakava', 'kakave', 'kakavov'], cena: 5, dan: 13, vrsta: 'pijaca', opis: 'Topel kakav s smetano.' }),
  sok: i({ id: 'sok', spol: 'm', imenovalnik: ['sok', 'soka', 'sokovi', 'sokov'], tozilnik: ['sok', 'soka', 'sokove', 'sokov'], cena: 4, dan: 19, vrsta: 'pijaca', opis: 'Sveže stisnjen pomarančni sok.' }),
  caj: i({ id: 'caj', spol: 'm', imenovalnik: ['čaj', 'čaja', 'čaji', 'čajev'], tozilnik: ['čaj', 'čaja', 'čaje', 'čajev'], cena: 3, dan: 5, vrsta: 'pijaca', opis: 'Dišeč čaj, po želji z limono.' }),
};

export const IZDELEK_IDS = Object.keys(IZDELKI) as IzdelekId[];
