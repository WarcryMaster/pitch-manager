// Datos fijos: países, selecciones, estilos de nombres de club, atributos, posiciones y formaciones.
(function (G) {
  const N = G.PM = G.PM || {};
  N.BASE_SEASON = 2026;

  // ---------- federaciones UEFA con liga propia ----------
  // código | nombre | puesto inicial en el coeficiente | equipos 1ª | equipos 2ª | estilo de nombres de club | nombre de la 1ª | nombre de la 2ª
  N.UEFA = `ENG|Inglaterra|1|20|24|en|Premier Division|Championship
ITA|Italia|2|20|20|it|Serie A|Serie B
ESP|España|3|20|22|es|Primera División|Segunda División
GER|Alemania|4|18|18|de|Bundesliga|2. Bundesliga
FRA|Francia|5|18|18|fr|Ligue 1|Ligue 2
NED|Países Bajos|6|18|20|nl|Eredivisie|Eerste Divisie
POR|Portugal|7|18|18|pt|Primeira Liga|Segunda Liga
BEL|Bélgica|8|16|16|nl|Pro League|Challenger League
TUR|Turquía|9|18|20|tr|Süper Lig|1. Lig
CZE|Chequia|10|16|16|ws|1. Liga|2. Liga
GRE|Grecia|11|14|16|gr|Super League|Super League 2
NOR|Noruega|12|16|16|nd|Eliteserien|1. divisjon
POL|Polonia|13|18|18|ws|Ekstraklasa|I liga
DEN|Dinamarca|14|12|12|nd|Superliga|1. division
AUT|Austria|15|12|16|de|Bundesliga|2. Liga
SUI|Suiza|16|12|10|de|Super League|Challenge League
SCO|Escocia|17|12|10|en|Premiership|Championship
SWE|Suecia|18|16|16|nd|Allsvenskan|Superettan
ISR|Israel|19|14|16|he|Liga Ha'Al|Liga Leumit
CYP|Chipre|20|14|16|gr|Primera División|Segunda División
CRO|Croacia|21|10|12|sl|HNL|Prva NL
SRB|Serbia|22|16|16|sl|Superliga|Prva liga
HUN|Hungría|23|12|12|hu|NB I|NB II
UKR|Ucrania|24|16|16|ru|Premier Liga|Persha Liga
ROU|Rumanía|25|16|16|ro|Liga I|Liga II
SVK|Eslovaquia|26|12|12|ws|Niké liga|2. liga
SVN|Eslovenia|27|10|10|sl|PrvaLiga|2. SNL
BUL|Bulgaria|28|16|16|sl|Primera Liga|Segunda Liga
RUS|Rusia|29|16|18|ru|Premier Liga|Primera Liga
AZE|Azerbaiyán|30|10|10|tr|Premyer Liqa|Birinci Divizion
KAZ|Kazajistán|31|12|14|ru|Premier Liga|Primera Liga
MDA|Moldavia|32|8|10|ro|Super Liga|Liga 1
LTU|Lituania|33|10|10|bt|A Lyga|Pirma Lyga
LVA|Letonia|34|10|10|bt|Virslīga|1. līga
EST|Estonia|35|10|10|fi|Meistriliiga|Esiliiga
BIH|Bosnia y Herzegovina|36|12|12|sl|Premijer Liga|Prva Liga
ARM|Armenia|37|10|10|cc|Premier League|First League
GEO|Georgia|38|10|10|cc|Erovnuli Liga|Erovnuli Liga 2
ALB|Albania|39|10|10|al|Superliga|Kategoria e Parë
MKD|Macedonia del Norte|40|12|10|sl|Prva Liga|Vtora Liga
MNE|Montenegro|41|10|10|sl|Prva Liga|Druga Liga
IRL|Irlanda|42|10|10|en|Premier Division|First Division
NIR|Irlanda del Norte|43|12|12|en|Premiership|Championship
WAL|Gales|44|12|12|en|Cymru Premier|Cymru North
ISL|Islandia|45|12|12|nd|Besta deild|1. deild
FIN|Finlandia|46|12|12|fi|Veikkausliiga|Ykkösliiga
BLR|Bielorrusia|47|16|16|ru|Vysshaya Liga|Pershaya Liga
LUX|Luxemburgo|48|16|16|fr|Division Nationale|Promotion d'Honneur
KOS|Kosovo|49|10|10|al|Superliga|Liga e Parë
MLT|Malta|50|12|12|it|Premier League|Challenge League
FRO|Islas Feroe|51|10|10|nd|Betri deildin|1. deild
GIB|Gibraltar|52|10|8|en|Football League|Intermediate League
AND|Andorra|53|8|8|es|Primera Divisió|Segona Divisió
SMR|San Marino|54|10|10|it|Campionato A|Campionato B
LIE|Liechtenstein|55|8|8|de|Landesliga|Verbandsliga`.split('\n').map(l => {
    const [c, n, rank, d1, d2, lang, n1, n2] = l.split('|');
    return { c, n, rank: +rank, d1: +d1, d2: +d2, lang, n1, n2 };
  });

  // ---------- las 211 selecciones FIFA ----------
  // código | nombre | confederación | nivel (media aproximada del once) | regiones de nombres
  N.NATIONS = `ENG|Inglaterra|UEFA|85|GBR,GBR,GBR,CAR
FRA|Francia|UEFA|87|FRA,FRA,AFF,ARAB
ESP|España|UEFA|87|ESP
ITA|Italia|UEFA|82|ITA
GER|Alemania|UEFA|83|DEU,DEU,DEU,TUR
NED|Países Bajos|UEFA|82|NLD,NLD,CAR
POR|Portugal|UEFA|84|POR,POR,BRA
BEL|Bélgica|UEFA|80|NLD,FRA,AFF
TUR|Turquía|UEFA|76|TUR
CZE|Chequia|UEFA|72|CZE
GRE|Grecia|UEFA|72|GRC
NOR|Noruega|UEFA|74|NOR
POL|Polonia|UEFA|74|POL
DEN|Dinamarca|UEFA|78|NOR
AUT|Austria|UEFA|77|DEU
SUI|Suiza|UEFA|77|DEU,FRA,ITA,ALB
SCO|Escocia|UEFA|71|GBR
SWE|Suecia|UEFA|73|NOR
ISR|Israel|UEFA|65|ISR,ISR,ARAB
CYP|Chipre|UEFA|58|GRC
CRO|Croacia|UEFA|80|HRV
SRB|Serbia|UEFA|75|SRB
HUN|Hungría|UEFA|72|HUN
UKR|Ucrania|UEFA|75|RUS
ROU|Rumanía|UEFA|71|ROU
SVK|Eslovaquia|UEFA|70|CZE
SVN|Eslovenia|UEFA|69|SVN
BUL|Bulgaria|UEFA|62|BUL
RUS|Rusia|UEFA|72|RUS
AZE|Azerbaiyán|UEFA|56|TUR,CAS
KAZ|Kazajistán|UEFA|58|CAS,RUS
MDA|Moldavia|UEFA|52|ROU,RUS
LTU|Lituania|UEFA|55|LTU
LVA|Letonia|UEFA|52|LVA,RUS
EST|Estonia|UEFA|50|EST,RUS
BIH|Bosnia y Herzegovina|UEFA|67|SRB,HRV
ARM|Armenia|UEFA|56|ARM
GEO|Georgia|UEFA|68|GEO
ALB|Albania|UEFA|67|ALB
MKD|Macedonia del Norte|UEFA|62|SRB,ALB
MNE|Montenegro|UEFA|62|SRB
IRL|Irlanda|UEFA|68|GBR
NIR|Irlanda del Norte|UEFA|63|GBR
WAL|Gales|UEFA|69|GBR
ISL|Islandia|UEFA|64|ISL
FIN|Finlandia|UEFA|65|FIN
BLR|Bielorrusia|UEFA|60|RUS
LUX|Luxemburgo|UEFA|57|FRA,DEU,POR
KOS|Kosovo|UEFA|60|ALB
MLT|Malta|UEFA|45|ITA,GBR
FRO|Islas Feroe|UEFA|48|ISL,NOR
GIB|Gibraltar|UEFA|38|GBR,ESP
AND|Andorra|UEFA|40|ESP,FRA
SMR|San Marino|UEFA|33|ITA
LIE|Liechtenstein|UEFA|40|DEU
ARG|Argentina|CONMEBOL|88|ARG
BRA|Brasil|CONMEBOL|87|BRA
URU|Uruguay|CONMEBOL|80|ARG,LAT
COL|Colombia|CONMEBOL|79|LAT
ECU|Ecuador|CONMEBOL|76|LAT
PAR|Paraguay|CONMEBOL|72|LAT
CHI|Chile|CONMEBOL|70|LAT
PER|Perú|CONMEBOL|68|LAT
VEN|Venezuela|CONMEBOL|68|LAT
BOL|Bolivia|CONMEBOL|60|LAT
MEX|México|CONCACAF|76|LAT
USA|Estados Unidos|CONCACAF|75|USA,USA,LAT
CAN|Canadá|CONCACAF|72|CAN,CAR
PAN|Panamá|CONCACAF|66|LAT,CAR
CRC|Costa Rica|CONCACAF|65|LAT
JAM|Jamaica|CONCACAF|64|CAR
HON|Honduras|CONCACAF|62|LAT
SLV|El Salvador|CONCACAF|58|LAT
HAI|Haití|CONCACAF|57|FRA,AFF
CUW|Curazao|CONCACAF|58|NLD,CAR
TRI|Trinidad y Tobago|CONCACAF|56|CAR,SAS
GUA|Guatemala|CONCACAF|58|LAT
SUR|Surinam|CONCACAF|55|NLD,CAR
NCA|Nicaragua|CONCACAF|50|LAT
DOM|República Dominicana|CONCACAF|50|LAT
CUB|Cuba|CONCACAF|48|LAT
GUY|Guyana|CONCACAF|46|CAR,SAS
ATG|Antigua y Barbuda|CONCACAF|42|CAR
BER|Bermudas|CONCACAF|44|CAR,GBR
SKN|San Cristóbal y Nieves|CONCACAF|42|CAR
GRN|Granada|CONCACAF|42|CAR
PUR|Puerto Rico|CONCACAF|44|LAT
VIN|San Vicente y las Granadinas|CONCACAF|40|CAR
BLZ|Belice|CONCACAF|40|LAT,CAR
LCA|Santa Lucía|CONCACAF|40|CAR
MSR|Montserrat|CONCACAF|36|CAR
DMA|Dominica|CONCACAF|38|CAR
BRB|Barbados|CONCACAF|38|CAR
CAY|Islas Caimán|CONCACAF|32|CAR
ARU|Aruba|CONCACAF|34|NLD,CAR
TCA|Islas Turcas y Caicos|CONCACAF|28|CAR
VGB|Islas Vírgenes Británicas|CONCACAF|28|CAR
VIR|Islas Vírgenes de EE. UU.|CONCACAF|28|CAR,USA
AIA|Anguila|CONCACAF|25|CAR
BAH|Bahamas|CONCACAF|30|CAR
MAR|Marruecos|CAF|82|ARAB
SEN|Senegal|CAF|80|AFF
EGY|Egipto|CAF|74|ARAB
NGA|Nigeria|CAF|76|NGA
CIV|Costa de Marfil|CAF|77|AFF
ALG|Argelia|CAF|75|ARAB
TUN|Túnez|CAF|70|ARAB
CMR|Camerún|CAF|73|CMR,AFF
MLI|Malí|CAF|71|AFF
RSA|Sudáfrica|CAF|68|SAF
GHA|Ghana|CAF|71|NGA
COD|RD del Congo|CAF|70|CMR,AFF
BFA|Burkina Faso|CAF|68|AFF
CPV|Cabo Verde|CAF|66|POR,AFF
GUI|Guinea|CAF|66|AFF
GAB|Gabón|CAF|64|CMR,AFF
ZAM|Zambia|CAF|63|SAF
BEN|Benín|CAF|62|AFF
UGA|Uganda|CAF|62|EAF
ANG|Angola|CAF|62|POR,AFF
EQG|Guinea Ecuatorial|CAF|60|LAT,AFF
KEN|Kenia|CAF|60|EAF
MAD|Madagascar|CAF|60|AFF
MTN|Mauritania|CAF|60|ARAB,AFF
GAM|Gambia|CAF|60|AFF
NAM|Namibia|CAF|57|SAF
TOG|Togo|CAF|58|AFF
MOZ|Mozambique|CAF|57|POR,SAF
SLE|Sierra Leona|CAF|57|NGA,CAR
TAN|Tanzania|CAF|58|EAF
GNB|Guinea-Bisáu|CAF|56|POR,AFF
LBY|Libia|CAF|58|ARAB
ZIM|Zimbabue|CAF|58|SAF
COM|Comoras|CAF|55|AFF,ARAB
SUD|Sudán|CAF|55|ARAB
NIG|Níger|CAF|56|AFF
RWA|Ruanda|CAF|54|EAF
MWI|Malaui|CAF|52|SAF
CGO|Congo|CAF|58|CMR,AFF
CTA|República Centroafricana|CAF|52|CMR,AFF
BDI|Burundi|CAF|52|EAF
LBR|Liberia|CAF|53|NGA,CAR
ETH|Etiopía|CAF|51|EAF
LES|Lesoto|CAF|48|SAF
BOT|Botsuana|CAF|50|SAF
SWZ|Esuatini|CAF|46|SAF
SSD|Sudán del Sur|CAF|46|EAF
MRI|Mauricio|CAF|42|AFF,SAS
CHA|Chad|CAF|46|AFF,ARAB
STP|Santo Tomé y Príncipe|CAF|40|POR
DJI|Yibuti|CAF|35|ARAB
SOM|Somalia|CAF|32|ARAB,EAF
SEY|Seychelles|CAF|36|AFF
ERI|Eritrea|CAF|35|EAF
JPN|Japón|AFC|80|JPN
IRN|Irán|AFC|74|PER
KOR|Corea del Sur|AFC|75|KOR
AUS|Australia|AFC|72|AUS
QAT|Catar|AFC|66|ARAB
KSA|Arabia Saudí|AFC|66|ARAB
IRQ|Irak|AFC|65|ARAB
UZB|Uzbekistán|AFC|67|CAS
JOR|Jordania|AFC|64|ARAB
UAE|Emiratos Árabes Unidos|AFC|64|ARAB
OMA|Omán|AFC|60|ARAB
CHN|China|AFC|58|CHN
SYR|Siria|AFC|60|ARAB
BHR|Baréin|AFC|58|ARAB
PLE|Palestina|AFC|58|ARAB
KGZ|Kirguistán|AFC|55|CAS
VIE|Vietnam|AFC|56|VIE
THA|Tailandia|AFC|57|THA
PRK|Corea del Norte|AFC|55|KOR
TJK|Tayikistán|AFC|55|CAS,PER
LBN|Líbano|AFC|55|ARAB
IDN|Indonesia|AFC|56|IDN,NLD
KUW|Kuwait|AFC|54|ARAB
IND|India|AFC|52|SAS
MAS|Malasia|AFC|52|IDN,CHN,SAS
HKG|Hong Kong|AFC|48|CHN
TKM|Turkmenistán|AFC|50|CAS
PHI|Filipinas|AFC|50|LAT,IDN,USA
YEM|Yemen|AFC|48|ARAB
MYA|Myanmar|AFC|46|THA
AFG|Afganistán|AFC|46|PER
SIN|Singapur|AFC|46|CHN,IDN,SAS
TPE|China Taipéi|AFC|44|CHN
NEP|Nepal|AFC|42|SAS
MDV|Maldivas|AFC|40|SAS
CAM|Camboya|AFC|40|THA
MNG|Mongolia|AFC|38|CAS
BAN|Bangladés|AFC|40|SAS
LAO|Laos|AFC|36|THA
BHU|Bután|AFC|30|SAS
SRI|Sri Lanka|AFC|32|SAS
BRU|Brunéi|AFC|32|IDN
MAC|Macao|AFC|30|CHN,POR
GUM|Guam|AFC|32|PAC,USA
TLS|Timor Oriental|AFC|30|POR,IDN
PAK|Pakistán|AFC|32|SAS
NZL|Nueva Zelanda|OFC|62|GBR,GBR,PAC
NCL|Nueva Caledonia|OFC|46|FRA,PAC
TAH|Tahití|OFC|44|PAC,FRA
SOL|Islas Salomón|OFC|45|PAC
FIJ|Fiyi|OFC|44|PAC,SAS
PNG|Papúa Nueva Guinea|OFC|40|PAC
VAN|Vanuatu|OFC|40|PAC
SAM|Samoa|OFC|32|PAC
TGA|Tonga|OFC|30|PAC
COK|Islas Cook|OFC|28|PAC
ASA|Samoa Americana|OFC|25|PAC,USA`.split('\n').map(l => {
    const [c, n, conf, lvl, reg] = l.split('|');
    return { c, n, conf, lvl: +lvl, reg: reg.split(',') };
  });
  N.CONF_NAME = { UEFA: 'Europa (UEFA)', CONMEBOL: 'Sudamérica (CONMEBOL)', CONCACAF: 'Norte, Centroamérica y Caribe (CONCACAF)', CAF: 'África (CAF)', AFC: 'Asia (AFC)', OFC: 'Oceanía (OFC)' };

  // ---------- estilos de nombres de club (topónimos inventados) ----------
  // pre/suf: se combinan para inventar la localidad; tpl: plantillas del nombre del club ({X} = localidad)
  const S = (pre, suf, tpl, join) => ({ pre: pre.split(' '), suf: suf.split(' '), tpl: tpl.split('|'), join: join || '' });
  N.CLUB_STYLE = {
    en: S('Ash Brook Black Wether Kings Stan Mar Har Thorn Wel Mill North South East West Ox Bram Hart Lang Fair Glen Rock Stone Elm Oak Red Grey Long High Ald Hamp Car Dun Bel Cran Stour Ever Penn Wil Tam Ross Kel Hal Brack Mor',
      'ford ton ham by field bury wick mouth ley worth stead well ridge vale gate port hurst borough dale combe minster thorpe',
      '{X} United|{X} City|{X} Town|{X} Rovers|{X} Athletic|{X} Wanderers|{X} Albion|{X} County|{X} Rangers|{X} FC|{X} Harriers|{X} Celtic|{X} Thistle|AFC {X}'),
    es: S('Villa Monte Val Torre Puerto Castel Fuente Peña Sierra Campo Alba Vega Mira Roca Llano Cuesta Arroyo Pinar Robles Alcor Bena Alma Cala Lora Solana Prado Navas Olmo',
      'rosa alta luna mar llano verde blanca nueva sol fría dorada clara mayor hermosa seca redonda serena',
      'Real {X}|Atlético {X}|Deportivo {X}|CD {X}|UD {X}|{X} CF|Racing de {X}|Sporting de {X}|CF {X}|SD {X}|Unión {X}|Club {X}'),
    it: S('Monte Castel Borgo Villa Porto Rocca Torre Pieve Val Ponte Fonte Colle Bel Campo Casal Lago Serra Sasso Prato Bosco',
      'verde rosso bello alto nuovo fiore mare luce chiaro franco lungo vecchio doro fino santo grande bianco',
      'AC {X}|{X} Calcio|US {X}|AS {X}|Virtus {X}|Pro {X}|SS {X}|FC {X}|Sporting {X}|Polisportiva {X}|Audace {X}'),
    de: S('Alt Neu Ober Unter Ross Kirch Stein Hohen Wald Berg Lichten Schön Rot Grün Hall Mühl Lind Eich Wolf Fried Sonn Hasel Tann Buch Lauen Walden',
      'burg heim hausen dorf stadt feld bach au tal berg hof wald furt brück stein felden',
      'FC {X}|SV {X}|VfB {X}|TSV {X}|SC {X}|Eintracht {X}|1. FC {X}|VfL {X}|SpVgg {X}|Union {X}|Fortuna {X}|Rot-Weiß {X}|Kickers {X}|Viktoria {X}'),
    fr: S('Mont Val Belle Beau Château Bourg Fontaine Roche Ville Clair Pont Grand Haut Rive Champ Saint-Aubin Fleur Bois Pierre',
      'lieu ville mont court fort bois mer lac val pierre roche fleur clair pré',
      'FC {X}|Olympique de {X}|AS {X}|Stade {X}|RC {X}|SC {X}|US {X}|En Avant {X}|AJ {X}|Racing {X}|Union {X}|{X} FC|SO {X}|ES {X}'),
    nl: S('Oost West Noord Zuid Hoog Groot Klein Oud Nieuw Ber Wal Brum Dor Hel Zwan Veen Raven Lin Eem Ter Wester Oster Blauw',
      'dam dijk hoven wijk veen berg horst stad rode loo burg sum broek woude haven',
      'FC {X}|SC {X}|VV {X}|{X} FC|Sparta {X}|Quick {X}|SV {X}|Excelsior {X}|Fortuna {X}|RFC {X}|KV {X}|Royal {X}|Racing {X}'),
    pt: S('Vila Monte Porto Vale Santa São Torre Rio Ponte Castelo Lagos Serra Campo Alto Bela Fonte Pedra',
      'nova verde alta mar real bela clara rosa franca dosol formosa velha',
      'SC {X}|FC {X}|CD {X}|Vitória de {X}|Académico de {X}|GD {X}|Sporting de {X}|Desportivo de {X}|Clube {X}|União de {X}|Atlético {X}'),
    tr: S('Kara Ak Yeşil Gök Demir Kızıl Göl Dağ Su Yıldız Bağ Kum Taş Altın Deniz Gül Ay Sarı Çam',
      'köy kent dere tepe pınar ova hisar kale yurt su ören dağ ırmak',
      '{X}spor|{X} SK|{X} Belediyespor|{X} Gençlik|{X} FK|{X} İdman Yurdu|{X} Gücü|Neftçi {X}|{X} Sport'),
    gr: S('Neo Palaio Kalo Agia Ano Kato Mega Mikro Ori Thal Lefk Ast Kypar Dafn Mavr Ilio Elaio Kryo',
      'chori poli kastro limni vrysi pyrgos nisi pigi kampos petra',
      '{X} FC|Aris {X}|Asteras {X}|Apollon {X}|Atromitos {X}|Iraklis {X}|Ethnikos {X}|AE {X}|PAS {X}|Doxa {X}|Anagennisi {X}|Nea Salamis {X}'),
    nd: S('Lunde Fjell Sjø Strand Nord Sør Øst Vest Bjør Elv Mos Hav Skog Ask Bryn Hol Lill Stor Sand Vik Ros Kvarn Lind Ek',
      'by vik dal sund stad heim fjord berg holm köping vall nes torp ås lund',
      '{X} IF|{X} BK|IFK {X}|{X} FF|{X} IL|{X} FK|{X} SK|{X} AIF|{X} Boldklub|{X} GIF'),
    fi: S('Järvi Koski Lahti Mäki Niemi Saari Vaara Kallio Kuusi Koivu Lumi Sini Kivi Haapa Tammi Kalla Pärna Kase',
      'nen la lä mäki joki salo pää vesi küla maa',
      'FC {X}|{X} JK|{X} PS|{X} Palloseura|{X} Kalev|Tulevik {X}|{X} IK|{X} Ilves|FC {X} United'),
    ws: S('Bělo Nové Staré Horní Dolní Červené Zelené Kamen Lipo Dub Brezo Bory Sobo Ples Rado Mod Wola Gór Kras Brzez',
      'ov ice any ín ec ná ów ice owo ec ík',
      'FK {X}|SK {X}|Slavia {X}|Viktoria {X}|Baník {X}|Dukla {X}|Polonia {X}|Górnik {X}|Ruch {X}|Pogoń {X}|Stal {X}|Zagłębie {X}|Odra {X}|Warta {X}|MKS {X}|Tatran {X}|Spartak {X}'),
    sl: S('Bel Crn Grad Kam Lip Mir Rad Slav Vid Zor Brest Topol Breg Dub Jasen Kos Novo Staro Gor Dol Bor Vran',
      'ovo evo ac ica grad ovac ište ane jevo ina ovci',
      'FK {X}|NK {X}|Dinamo {X}|Radnik {X}|Rudar {X}|Budućnost {X}|Sloga {X}|Borac {X}|Jedinstvo {X}|OFK {X}|Napredak {X}|Lokomotiva {X}|HNK {X}|Botev {X}|Spartak {X}|Slavija {X}'),
    ru: S('Belo Novo Staro Krasno Zeleno Kamen Lesno Bereg Svetlo Yasno Zarech Sosnov Ozer Topol Voron Lip Volgo Severo Yugo Dnipro',
      'grad gorsk ovsk insk evka sk yar dar opol ino ovo',
      'FK {X}|Dinamo {X}|Lokomotiv {X}|Torpedo {X}|Spartak {X}|Metallurg {X}|Krylya {X}|Rotor {X}|Avangard {X}|Volna {X}|Energiya {X}|Khimik {X}|Shakhtyor {X}|Neman {X}'),
    hu: S('Szent Nagy Kis Fehér Vörös Új Vár Hegy Kő Tó Mező Er Bükk Rét Sár Szil',
      'falva hegy vár egyháza háza szállás laka halom völgy',
      '{X} FC|{X} SE|{X}i ETO|{X} TE|{X}i Vasas|{X}i Haladás|{X}i Kinizsi|{X}i Dózsa|{X} AC|{X} SC'),
    ro: S('Valea Dealu Piatra Câmpu Târgu Cetatea Baia Turnu Lunca Poiana Izvoru Malu Codru',
      'Mare Nouă Veche Albă Verde Roșie Înaltă Lungă Seacă',
      'FC {X}|CS {X}|Universitatea {X}|Petrolul {X}|Gloria {X}|Rapid {X}|Farul {X}|Unirea {X}|CSM {X}|Sportul {X}|Zimbru {X}|Dacia {X}', ' '),
    he: S('Kfar Ramat Givat Nahal Ein Beit Kiryat Neve Migdal Maale Rosh Even',
      'Zahav Shalom Tikva Hadas Oren Gal Yam Shaked Nof Arava Ilan Dagan',
      'Maccabi {X}|Hapoel {X}|Beitar {X}|Bnei {X}|Ironi {X}|Sektzia {X}|FC {X}', ' '),
    cc: S('Dzvel Akhal Zemo Kvemo Tetri Mta Gor Kha Ru Sa Le Nor Hin Mets Ar Vard Lor Ashta',
      'kali shi eti uri ani ari avan ashen aberd shat dzor',
      'FC {X}|Dinamo {X}|Torpedo {X}|Lokomotivi {X}|Merani {X}|{X} FC|Shirak {X}|Ararat {X}|Kolkheti {X}|Guria {X}'),
    al: S('Shkall Bard Kodr Mal Fush Lum Gur Drin Vil Prrock Kalaj Ura Bregu Gjer',
      'aj i ë a ishte ova ina',
      'KF {X}|FK {X}|KS {X}|Besa {X}|Bashkimi {X}|Liria {X}|Ballkani {X}|Drita {X}|Trepça {X}|Tomori {X}'),
    bt: S('Žal Ąžuol Beržy Lin Pušy Upy Kalv Vilk Akmen Šil Mež Ozol Kalna Zaļ Lauk Priež',
      'ai ėnai iškiai onys ava ciems pils kalns',
      'FK {X}|{X} FK|Banga {X}|{X} FA|Metta {X}|FS {X}|{X} FS|Dainava {X}|Atlantas {X}')
  };

  // ---------- atributos (1-20) ----------
  N.ATTRS = [
    ['rem', 'Remate', 'Ata'], ['pas', 'Pase', 'Téc'], ['tec', 'Técnica y regate', 'Téc'], ['cab', 'Juego aéreo', 'Fís'],
    ['mar', 'Marcaje', 'Def'], ['ent', 'Entradas', 'Def'], ['vel', 'Velocidad', 'Fís'], ['res', 'Resistencia', 'Fís'],
    ['fue', 'Fuerza', 'Fís'], ['dec', 'Decisiones', 'Men'], ['por', 'Portería', 'Por']
  ];
  N.AK = N.ATTRS.map(a => a[0]);
  N.AI = Object.fromEntries(N.AK.map((k, i) => [k, i]));

  // ---------- posiciones ----------
  N.POS = ['POR', 'DFC', 'LD', 'LI', 'MCD', 'MC', 'MCO', 'ED', 'EI', 'DC'];
  N.POS_NAME = { POR: 'Portero', DFC: 'Defensa central', LD: 'Lateral derecho', LI: 'Lateral izquierdo', MCD: 'Mediocentro defensivo', MC: 'Centrocampista', MCO: 'Mediapunta', ED: 'Extremo derecho', EI: 'Extremo izquierdo', DC: 'Delantero centro' };
  N.POS_LINE = { POR: 0, DFC: 1, LD: 1, LI: 1, MCD: 2, MC: 2, MCO: 3, ED: 3, EI: 3, DC: 4 };
  // pesos de la media por posición (orden de N.AK)
  N.OVR_W = {
    POR: [0, 1, 0, 0, 0, 0, 0, 0, 0, 2, 12],
    DFC: [0, 1, 1, 4, 5, 5, 2, 1, 3, 3, 0],
    LD: [0, 2.5, 2, 1, 4, 4, 4, 3, 1, 2, 0],
    LI: [0, 2.5, 2, 1, 4, 4, 4, 3, 1, 2, 0],
    MCD: [0.5, 3.5, 2, 2, 3.5, 4.5, 1, 3, 2.5, 3.5, 0],
    MC: [1.5, 5, 3.5, 1, 1.5, 2, 1.5, 3, 1.5, 4.5, 0],
    MCO: [3, 5, 5, 0.5, 0, 0.5, 2, 1.5, 0.5, 4.5, 0],
    ED: [3, 3, 5, 0.5, 0.5, 0.5, 5, 2, 0.5, 2.5, 0],
    EI: [3, 3, 5, 0.5, 0.5, 0.5, 5, 2, 0.5, 2.5, 0],
    DC: [7, 1.5, 3, 3.5, 0, 0, 3, 1, 2.5, 3, 0]
  };
  // perfil: desviación típica de cada atributo respecto al nivel general del jugador
  N.PROFILE = {
    POR: [-9, -3, -5, -1, -6, -6, -4, -2, 0, 0, 1],
    DFC: [-6, -2, -3, 1.5, 1.5, 1.5, -1, 0, 1.5, 0, -12],
    LD: [-4, 0, 0, -2, 0.5, 0.5, 1.5, 1, -1.5, -0.5, -12],
    LI: [-4, 0, 0, -2, 0.5, 0.5, 1.5, 1, -1.5, -0.5, -12],
    MCD: [-4, 0.5, -0.5, 0, 1, 1.5, -1, 1, 0.5, 0.5, -12],
    MC: [-2, 1.5, 0.5, -2, -1.5, -1, -0.5, 1, -1, 1, -12],
    MCO: [0, 1.5, 1.5, -3, -4, -3.5, 0, 0, -2, 1, -12],
    ED: [0, 0, 1.5, -3, -4, -4, 2, 0.5, -2.5, -0.5, -12],
    EI: [0, 0, 1.5, -3, -4, -4, 2, 0.5, -2.5, -0.5, -12],
    DC: [2, -1.5, 0, 1, -5, -5, 0.5, -1, 1, 0, -12]
  };
  // afinidad entre posiciones: penalización (en puntos de media) por jugar fuera de sitio
  const ADJ = { POR: {}, DFC: { MCD: 6, LD: 7, LI: 7 }, LD: { LI: 5, DFC: 7, ED: 7, MCD: 10 }, LI: { LD: 5, DFC: 7, EI: 7, MCD: 10 },
    MCD: { MC: 3, DFC: 6 }, MC: { MCD: 3, MCO: 4, ED: 9, EI: 9 }, MCO: { MC: 4, ED: 6, EI: 6, DC: 7 },
    ED: { EI: 4, MCO: 6, LD: 8, DC: 8 }, EI: { ED: 4, MCO: 6, LI: 8, DC: 8 }, DC: { MCO: 7, ED: 8, EI: 8 } };
  N.posPen = (nat, slot) => nat === slot ? 0 : (ADJ[nat] && ADJ[nat][slot]) || (slot === 'POR' || nat === 'POR' ? 40 : 18);

  // ---------- formaciones ----------
  N.FORMATIONS = {
    '4-4-2': ['POR', 'LD', 'DFC', 'DFC', 'LI', 'ED', 'MC', 'MC', 'EI', 'DC', 'DC'],
    '4-3-3': ['POR', 'LD', 'DFC', 'DFC', 'LI', 'MCD', 'MC', 'MC', 'ED', 'EI', 'DC'],
    '4-2-3-1': ['POR', 'LD', 'DFC', 'DFC', 'LI', 'MCD', 'MC', 'ED', 'MCO', 'EI', 'DC'],
    '4-1-4-1': ['POR', 'LD', 'DFC', 'DFC', 'LI', 'MCD', 'ED', 'MC', 'MC', 'EI', 'DC'],
    '3-5-2': ['POR', 'DFC', 'DFC', 'DFC', 'LD', 'MCD', 'MC', 'MC', 'LI', 'DC', 'DC'],
    '3-4-3': ['POR', 'DFC', 'DFC', 'DFC', 'LD', 'MC', 'MC', 'LI', 'ED', 'EI', 'DC'],
    '5-3-2': ['POR', 'LD', 'DFC', 'DFC', 'DFC', 'LI', 'MC', 'MCD', 'MC', 'DC', 'DC'],
    '4-4-2 rombo': ['POR', 'LD', 'DFC', 'DFC', 'LI', 'MCD', 'MC', 'MC', 'MCO', 'DC', 'DC']
  };
  N.MENTALITY = [['def', 'Defensiva'], ['cau', 'Cauta'], ['equ', 'Equilibrada'], ['ofe', 'Ofensiva'], ['ata', 'Ataque total']];
  N.PRESS = [['baja', 'Baja'], ['media', 'Media'], ['alta', 'Alta']];
  N.TEMPO = [['lento', 'Lento'], ['normal', 'Normal'], ['rapido', 'Rápido']];

  // ---------- nombres de jugadores reales famosos que nunca se generan ----------
  N.NAME_BLOCK = new Set(('Lionel Messi|Cristiano Ronaldo|Kylian Mbappé|Erling Haaland|Robert Lewandowski|Mohamed Salah|Harry Kane|Kevin De Bruyne|Luka Modrić|' +
    'Vinícius Júnior|Jude Bellingham|Bukayo Saka|Phil Foden|Pedri González|Lamine Yamal|Rodri Hernández|Antoine Griezmann|Ousmane Dembélé|Karim Benzema|' +
    'Neymar Júnior|Sergio Ramos|Andrés Iniesta|Xavi Hernández|Gerard Piqué|Iker Casillas|David Silva|Fernando Torres|David Villa|Raúl González|' +
    'Thomas Müller|Manuel Neuer|Toni Kroos|Joshua Kimmich|Jamal Musiala|Florian Wirtz|Kai Havertz|Leroy Sané|Marco Reus|Mario Götze|' +
    'Virgil van Dijk|Frenkie de Jong|Memphis Depay|Arjen Robben|Robin van Persie|Bruno Fernandes|Bernardo Silva|Rúben Dias|João Félix|' +
    'Paulo Dybala|Ángel Di María|Lautaro Martínez|Julián Álvarez|Emiliano Martínez|Enzo Fernández|Alexis Mac Allister|Rodrigo De Paul|' +
    'Luis Suárez|Edinson Cavani|Federico Valverde|Darwin Núñez|James Rodríguez|Luis Díaz|Radamel Falcao|Alisson Becker|Gabriel Jesus|' +
    'Son Heung-min|Kim Min-jae|Takefusa Kubo|Kaoru Mitoma|Wataru Endo|Achraf Hakimi|Sadio Mané|Riyad Mahrez|Victor Osimhen|Mohamed Elneny|' +
    'Khvicha Kvaratskhelia|Granit Xhaka|Zlatan Ibrahimović|Martin Ødegaard|Alexander Isak|Viktor Gyökeres|Christian Eriksen|Kasper Schmeichel|' +
    'Gianluigi Buffon|Gianluigi Donnarumma|Francesco Totti|Andrea Pirlo|Nicolò Barella|Federico Chiesa|Marco Verratti|Ciro Immobile|' +
    'Wayne Rooney|Steven Gerrard|Frank Lampard|David Beckham|Marcus Rashford|Declan Rice|Jack Grealish|Raheem Sterling|Kyle Walker|' +
    'Paul Pogba|N\'Golo Kanté|Hugo Lloris|Olivier Giroud|Theo Hernández|Aurélien Tchouaméni|Eduardo Camavinga|William Saliba|' +
    'Dušan Vlahović|Aleksandar Mitrović|Dušan Tadić|Hakan Çalhanoğlu|Arda Güler|Kerem Aktürkoğlu|Piotr Zieliński|Wojciech Szczęsny|' +
    'Christian Pulisic|Weston McKennie|Alphonso Davies|Jonathan David|Hirving Lozano|Edson Álvarez|Raúl Jiménez|Guillermo Ochoa|' +
    'Kalidou Koulibaly|Ismaïla Sarr|Yves Bissouma|Thomas Partey|Mohammed Kudus|Bryan Mbeumo|André Onana|Didier Drogba|Yaya Touré|' +
    'Samuel Eto\'o|Michael Essien|Jay-Jay Okocha|Nwankwo Kanu|Hakim Ziyech|Yassine Bounou|Sofiane Boufal|Youssef En-Nesyri|Sardar Azmoun|' +
    'Mehdi Taremi|Ali Daei|Park Ji-sung|Lee Kang-in|Hwang Hee-chan|Wu Lei|Tim Cahill|Mathew Ryan|Ricardo Quaresma|Diogo Jota|Rafael Leão|' +
    'João Cancelo|Nuno Mendes|Gonçalo Ramos|Pepe Lima|Dani Carvajal|Dani Olmo|Álvaro Morata|Mikel Oyarzabal|Nico Williams|Unai Simón|Ferran Torres|' +
    'Marc Cucurella|Pau Cubarsí|Fermín López|Martin Zubimendi|Robin Le Normand|Aymeric Laporte|Jesús Navas|Iago Aspas|Santi Cazorla|Juan Mata').split('|'));
})(typeof window !== 'undefined' ? window : globalThis);
