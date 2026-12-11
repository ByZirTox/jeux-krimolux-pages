// Ajoute / met à jour dans ../../testeurs/jeux.json les jeux du 11/12/2026 : Dice Realm, PRISE!, Trading Simulator, Realm Looters.
// Idempotent (relançable). Ne touche à aucun lien ni compteur des autres jeux.
// Usage : node outils/jeux-1112.mjs
//
// Statuts (sources : mémoires de Tedy, 11/12/2026) :
//  - Trading Simulator : test fermé « Alpha » ouvert, 12 inscrits atteints le 06/12 (project-real-time-trading), paquet com.byzirtox.tradingsimulator.
//  - Realm Looters : test interne + fermé « Alpha » ouverts depuis le 03/12 (project-realm-looters), paquet com.byzirtox.realmlooters.
//  - PRISE! : test interne seulement, test fermé en examen Google depuis le 11/12, mail testeurs prévu avec la 0.14 → « Bientôt ».
//  - Dice Realm : pas encore sur la Console, paquet pas décidé → « Bientôt », paquet vide.
// Pour ouvrir PRISE! aux testeurs : supprimer "bientot": true et ajouter "inscription" / "play".
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LANGUES } from '../langues.mjs';

const FICHIER = fileURLToPath(new URL('../../testeurs/jeux.json', import.meta.url));
const d = JSON.parse(readFileSync(FICHIER, 'utf8'));
const ORDRE = LANGUES.map(([c]) => c);

// [bourse, donjons, escalade, cartes et dés, accroche Trading, accroche Realm Looters, accroche PRISE!, accroche Dice Realm]
const T = {
  en: ['Stock market', 'Dungeons', 'Climbing', 'Cards & dice', 'Mine, invest on the stock market and build your empire, one tap at a time.', 'Pick your hero, raid the dungeons and bring the loot home.', 'Chain the holds and climb from gyms to cliffs, ever higher.', 'Roll the die, summon your monsters and break the seven seals.'],
  fr: ['Bourse', 'Donjons', 'Escalade', 'Cartes et dés', 'Mine, investis en Bourse et bâtis ton empire, un clic à la fois.', 'Choisis ton héros, pille les donjons et ramène le butin.', 'Enchaîne les prises et grimpe des salles aux falaises, toujours plus haut.', 'Lance le dé, invoque tes monstres et brise les sept sceaux.'],
  de: ['Börse', 'Dungeons', 'Klettern', 'Karten & Würfel', 'Schürfe, investiere an der Börse und baue dein Imperium auf, Klick für Klick.', 'Wähle deinen Helden, plündere die Dungeons und bring die Beute heim.', 'Greif Griff um Griff und klettere von der Halle bis zur Felswand immer höher.', 'Wirf den Würfel, beschwöre deine Monster und brich die sieben Siegel.'],
  es: ['Bolsa', 'Mazmorras', 'Escalada', 'Cartas y dados', 'Mina, invierte en bolsa y construye tu imperio, un toque a la vez.', 'Elige a tu héroe, saquea mazmorras y vuelve con el botín.', 'Encadena presas y escala de rocódromos a acantilados, cada vez más alto.', 'Lanza el dado, invoca a tus monstruos y rompe los siete sellos.'],
  it: ['Borsa', 'Dungeon', 'Arrampicata', 'Carte e dadi', 'Estrai, investi in borsa e costruisci il tuo impero, un tocco alla volta.', 'Scegli il tuo eroe, saccheggia i dungeon e riporta a casa il bottino.', 'Concatena le prese e scala dalle palestre alle scogliere, sempre più in alto.', 'Lancia il dado, evoca i tuoi mostri e spezza i sette sigilli.'],
  'pt-BR': ['Bolsa', 'Masmorras', 'Escalada', 'Cartas e dados', 'Minere, invista na bolsa e construa seu império, um toque de cada vez.', 'Escolha seu herói, saqueie masmorras e volte com o butim.', 'Encadeie as agarras e escale de ginásios a falésias, cada vez mais alto.', 'Role o dado, invoque seus monstros e quebre os sete selos.'],
  'pt-PT': ['Bolsa', 'Masmorras', 'Escalada', 'Cartas e dados', 'Minera, investe na bolsa e constrói o teu império, um toque de cada vez.', 'Escolhe o teu herói, saqueia masmorras e volta com o saque.', 'Encadeia as presas e escala de ginásios a falésias, cada vez mais alto.', 'Lança o dado, invoca os teus monstros e quebra os sete selos.'],
  nl: ['Beurs', 'Dungeons', 'Klimmen', 'Kaarten en dobbelstenen', 'Delf, beleg op de beurs en bouw je imperium op, tik voor tik.', 'Kies je held, plunder dungeons en neem de buit mee naar huis.', 'Grijp greep na greep en klim van klimzaal tot rotswand, steeds hoger.', 'Gooi de dobbelsteen, roep je monsters op en breek de zeven zegels.'],
  pl: ['Giełda', 'Lochy', 'Wspinaczka', 'Karty i kości', 'Kop, inwestuj na giełdzie i zbuduj swoje imperium, jedno dotknięcie na raz.', 'Wybierz bohatera, łup lochy i wróć ze zdobyczą.', 'Łącz chwyty i wspinaj się od ścianek po klify, coraz wyżej.', 'Rzuć kością, przyzwij potwory i złam siedem pieczęci.'],
  ru: ['Биржа', 'Подземелья', 'Скалолазание', 'Карты и кости', 'Добывай, инвестируй на бирже и строй свою империю, касание за касанием.', 'Выбери героя, грабь подземелья и возвращайся с добычей.', 'Цепляйся за зацепы и поднимайся от залов до скал, всё выше и выше.', 'Брось кость, призови монстров и сломай семь печатей.'],
  uk: ['Біржа', 'Підземелля', 'Скелелазіння', 'Карти та кубики', 'Видобувай, інвестуй на біржі й будуй свою імперію, дотик за дотиком.', 'Обери героя, грабуй підземелля й повертайся зі здобиччю.', 'Чіпляйся за зачепи й піднімайся від залів до скель, дедалі вище.', 'Кинь кубик, прикличи монстрів і зламай сім печаток.'],
  tr: ['Borsa', 'Zindanlar', 'Tırmanış', 'Kart ve zar', 'Kaz, borsada yatırım yap ve imparatorluğunu kur, her dokunuşta biraz daha.', 'Kahramanını seç, zindanları yağmala ve ganimetle geri dön.', 'Tutuşları art arda yakala, salonlardan kayalıklara doğru hep daha yükseğe tırman.', 'Zarı at, canavarlarını çağır ve yedi mührü kır.'],
  ar: ['البورصة', 'الدهاليز', 'تسلّق', 'ورق ونرد', 'نقّب واستثمر في البورصة وابنِ إمبراطوريتك بلمسة تلو الأخرى.', 'اختر بطلك، انهب الدهاليز وعد بالغنائم.', 'تنقّل بين المقابض وتسلّق من الصالات إلى الجروف، أعلى وأعلى.', 'ارمِ النرد، استدعِ وحوشك واكسر الأختام السبعة.'],
  he: ['בורסה', 'מבוכים', 'טיפוס', 'קלפים וקוביות', 'כרו, השקיעו בבורסה ובנו את האימפריה שלכם, הקשה אחר הקשה.', 'בחרו את הגיבור שלכם, בזזו מבוכים וחזרו עם השלל.', 'שרשרו אחיזות וטפסו מאולמות אל צוקים, גבוה יותר ויותר.', 'הטילו את הקוביה, זמנו את המפלצות ושברו את שבעת החותמות.'],
  fa: ['بورس', 'سیاه‌چال‌ها', 'صخره‌نوردی', 'کارت و تاس', 'استخراج کن، در بورس سرمایه‌گذاری کن و امپراتوری‌ات را بساز، لمس به لمس.', 'قهرمانت را انتخاب کن، سیاه‌چال‌ها را غارت کن و با غنیمت برگرد.', 'گیره‌ها را پشت هم بگیر و از سالن‌ها تا صخره‌ها بالا برو، هر بار بالاتر.', 'تاس را بینداز، هیولاهایت را احضار کن و هفت مهر را بشکن.'],
  ur: ['اسٹاک مارکیٹ', 'ڈنجن', 'چڑھائی', 'کارڈ اور پانسے', 'کان کنی کرو، اسٹاک مارکیٹ میں سرمایہ لگاؤ اور اپنی سلطنت بناؤ، ہر ٹیپ کے ساتھ۔', 'اپنا ہیرو چنو، ڈنجن لوٹو اور مالِ غنیمت کے ساتھ واپس آؤ۔', 'پکڑ در پکڑ جوڑتے جاؤ اور جم سے چٹانوں تک اونچے سے اونچے چڑھو۔', 'پانسہ پھینکو، اپنے عفریت بلاؤ اور سات مہریں توڑ دو۔'],
  hi: ['शेयर बाज़ार', 'डंजन', 'चढ़ाई', 'कार्ड और पासे', 'खनन करो, शेयर बाज़ार में निवेश करो और अपना साम्राज्य बनाओ, एक-एक टैप से।', 'अपना हीरो चुनो, डंजन लूटो और लूट का माल लेकर लौटो।', 'पकड़ें जोड़ते जाओ और जिम से चट्टानों तक और ऊँचा चढ़ते जाओ।', 'पासा फेंको, अपने राक्षस बुलाओ और सात मुहरें तोड़ दो।'],
  bn: ['শেয়ার বাজার', 'ডাঞ্জন', 'ক্লাইম্বিং', 'কার্ড ও পাশা', 'খনন করো, শেয়ার বাজারে বিনিয়োগ করো আর গড়ে তোলো নিজের সাম্রাজ্য, এক ট্যাপে এক ধাপ।', 'নিজের নায়ক বেছে নাও, ডাঞ্জন লুট করো আর লুটের মাল নিয়ে ফেরো।', 'একের পর এক ধরার জায়গা ধরে জিম থেকে খাড়া পাহাড় পর্যন্ত আরও ওপরে ওঠো।', 'পাশা ছোড়ো, তোমার দানবদের ডাকো আর সাতটি সিল ভেঙে ফেলো।'],
  ta: ['பங்குச் சந்தை', 'டன்ஜன்கள்', 'ஏறுதல்', 'அட்டை & பகடை', 'சுரங்கம் தோண்டு, பங்குச் சந்தையில் முதலீடு செய்து உன் சாம்ராஜ்யத்தை உருவாக்கு, ஒவ்வொரு தொடுதலாக.', 'உன் வீரனைத் தேர்ந்தெடு, டன்ஜன்களைக் கொள்ளையடித்து கொள்ளைப் பொருளுடன் திரும்பு.', 'பிடிகளை அடுத்தடுத்துப் பற்றி, உள்ளரங்குகளிலிருந்து பாறைகள் வரை இன்னும் உயரே ஏறு.', 'பகடையை உருட்டு, உன் அரக்கர்களை அழை, ஏழு முத்திரைகளை உடை.'],
  id: ['Bursa saham', 'Dungeon', 'Panjat tebing', 'Kartu & dadu', 'Menambang, berinvestasi di bursa saham, dan bangun kerajaanmu, satu ketukan demi satu.', 'Pilih pahlawanmu, jarah dungeon, lalu pulang membawa rampasan.', 'Rangkai pegangan dan panjat dari gym hingga tebing, makin lama makin tinggi.', 'Lempar dadu, panggil monstermu, dan hancurkan tujuh segel.'],
  ms: ['Bursa saham', 'Dungeon', 'Panjat', 'Kad & dadu', 'Melombong, melabur di bursa saham dan bina empayar kamu, satu ketukan demi satu ketukan.', 'Pilih wira kamu, rompak dungeon dan pulang dengan rampasan.', 'Sambung pegangan dan panjat dari gim hingga tebing, semakin tinggi.', 'Baling dadu, panggil raksasa kamu dan pecahkan tujuh meterai.'],
  fil: ['Stock market', 'Dungeon', 'Pag-akyat', 'Baraha at dice', 'Magmina, mamuhunan sa stock market at buuin ang iyong imperyo, isang tap sa bawat pagkakataon.', 'Piliin ang iyong bayani, lusubin ang mga dungeon at iuwi ang samsam.', 'Pagdugtong-dugtungin ang mga hawakan at umakyat mula sa gym hanggang bangin, palaki nang palaki ang taas.', 'Itapon ang dice, ipatawag ang iyong mga halimaw at basagin ang pitong selyo.'],
  vi: ['Chứng khoán', 'Hầm ngục', 'Leo tường', 'Bài & xúc xắc', 'Đào mỏ, đầu tư chứng khoán và xây dựng đế chế của bạn, từng chạm một.', 'Chọn anh hùng của bạn, càn quét hầm ngục và mang chiến lợi phẩm về.', 'Nối các điểm bám và leo từ phòng tập đến vách đá, ngày càng cao hơn.', 'Tung xúc xắc, triệu hồi quái vật và phá vỡ bảy phong ấn.'],
  th: ['ตลาดหุ้น', 'ดันเจียน', 'ปีนผา', 'การ์ดและลูกเต๋า', 'ขุดเหรียญ ลงทุนในตลาดหุ้น แล้วสร้างอาณาจักรของคุณ ทีละการแตะ', 'เลือกฮีโร่ของคุณ บุกตะลุยดันเจียน แล้วกลับมาพร้อมของที่ปล้นได้', 'จับเกาะต่อเนื่อง ปีนตั้งแต่ยิมไปจนถึงหน้าผา สูงขึ้นเรื่อย ๆ', 'ทอยลูกเต๋า อัญเชิญมอนสเตอร์ แล้วทำลายผนึกทั้งเจ็ด'],
  'zh-CN': ['股市', '地下城', '攀岩', '卡牌与骰子', '挖矿、炒股，一点一点打造你的商业帝国。', '选择你的英雄，洗劫地下城，带着战利品满载而归。', '接连抓住岩点，从室内岩馆攀到悬崖峭壁，越爬越高。', '掷出骰子，召唤你的怪物，打破七道封印。'],
  'zh-TW': ['股市', '地下城', '攀岩', '卡牌與骰子', '挖礦、炒股，一點一點打造你的商業帝國。', '選擇你的英雄，洗劫地下城，帶著戰利品滿載而歸。', '接連抓住岩點，從室內岩館攀到懸崖峭壁，越爬越高。', '擲出骰子，召喚你的怪物，打破七道封印。'],
  ja: ['株式', 'ダンジョン', 'クライミング', 'カードとダイス', '採掘して株に投資し、タップを重ねて自分の帝国を築こう。', 'ヒーローを選び、ダンジョンを略奪して戦利品を持ち帰ろう。', 'ホールドをつないで、ジムから断崖まで、どんどん高みへ登ろう。', 'ダイスを振り、モンスターを召喚して、七つの封印を打ち破れ。'],
  ko: ['주식', '던전', '클라이밍', '카드와 주사위', '채굴하고 주식에 투자하며, 탭 한 번 한 번으로 나만의 제국을 세워 보세요.', '영웅을 고르고 던전을 약탈해 전리품을 챙겨 돌아오세요.', '홀드를 이어 잡으며 실내 암장에서 절벽까지, 점점 더 높이 올라가세요.', '주사위를 굴려 몬스터를 소환하고 일곱 개의 봉인을 깨뜨리세요.'],
  sv: ['Börsen', 'Dungeons', 'Klättring', 'Kort och tärningar', 'Bryt, investera på börsen och bygg ditt imperium, ett tryck i taget.', 'Välj din hjälte, plundra dungeons och ta hem bytet.', 'Länka ihop greppen och klättra från klättergymmet till klipporna, allt högre.', 'Kasta tärningen, åkalla dina monster och bryt de sju sigillen.'],
  da: ['Børsen', 'Dungeons', 'Klatring', 'Kort og terninger', 'Grav, invester på børsen og byg dit imperium, ét tryk ad gangen.', 'Vælg din helt, plyndr dungeons og tag byttet med hjem.', 'Sæt grebene sammen og klatr fra klatrehallen til klipperne, stadig højere.', 'Kast terningen, tilkald dine monstre og bryd de syv segl.'],
  nb: ['Børsen', 'Dungeons', 'Klatring', 'Kort og terninger', 'Grav, invester på børsen og bygg imperiet ditt, ett trykk av gangen.', 'Velg helten din, plyndre dungeons og ta med byttet hjem.', 'Knytt grepene sammen og klatre fra klatrehallen til klippene, stadig høyere.', 'Kast terningen, tilkall monstrene dine og bryt de sju seglene.'],
  fi: ['Pörssi', 'Luolastot', 'Kiipeily', 'Kortit ja nopat', 'Louhi, sijoita pörssiin ja rakenna valtakuntasi, napautus kerrallaan.', 'Valitse sankarisi, ryöstä luolastoja ja tuo saalis kotiin.', 'Yhdistä otteet ja kiipeä saleista kallioille aina vain korkeammalle.', 'Heitä noppaa, kutsu hirviösi esiin ja murra seitsemän sinettiä.'],
  cs: ['Burza', 'Dungeony', 'Lezení', 'Karty a kostky', 'Těž, investuj na burze a buduj své impérium, jedno klepnutí za druhým.', 'Vyber si hrdinu, vyplen dungeony a přines domů kořist.', 'Řetěz chyty a lez od lezeckých stěn až ke skalám, stále výš.', 'Hoď kostkou, přivolej své příšery a zlom sedm pečetí.'],
  sk: ['Burza', 'Dungeony', 'Lezenie', 'Karty a kocky', 'Ťaž, investuj na burze a buduj svoje impérium, jedno ťuknutie za druhým.', 'Vyber si hrdinu, vyplieň dungeony a prines domov korisť.', 'Reť chyty a lez od lezeckých stien až po skaly, stále vyššie.', 'Hoď kockou, privolaj svoje príšery a zlom sedem pečatí.'],
  hu: ['Tőzsde', 'Kazamaták', 'Mászás', 'Kártyák és kockák', 'Bányássz, fektess be a tőzsdén, és építsd fel a birodalmadat, egy érintéssel egyszerre.', 'Válaszd ki a hősödet, fosztogasd a kazamatákat, és hozd haza a zsákmányt.', 'Kapaszkodj fogásról fogásra, a termektől a sziklákig, egyre feljebb.', 'Dobd el a kockát, idézd meg a szörnyeidet, és törd meg a hét pecsétet.'],
  ro: ['Bursă', 'Temnițe', 'Escaladă', 'Cărți și zaruri', 'Minează, investește la bursă și construiește-ți imperiul, o atingere câte una.', 'Alege-ți eroul, jefuiește temnițele și întoarce-te cu prada.', 'Înlănțuie prizele și urcă de la sălile de escaladă la stânci, tot mai sus.', 'Aruncă zarul, cheamă-ți monștrii și sparge cele șapte sigilii.'],
  el: ['Χρηματιστήριο', 'Μπουντρούμια', 'Αναρρίχηση', 'Χαρτιά και ζάρια', 'Εξόρυξε, επένδυσε στο χρηματιστήριο και χτίσε την αυτοκρατορία σου, ένα άγγιγμα τη φορά.', 'Διάλεξε τον ήρωά σου, λεηλάτησε μπουντρούμια και γύρνα με τα λάφυρα.', 'Πιάσε τη μία λαβή μετά την άλλη και ανέβα από τα γυμναστήρια στους γκρεμούς, όλο και πιο ψηλά.', 'Ρίξε το ζάρι, κάλεσε τα τέρατά σου και σπάσε τις επτά σφραγίδες.'],
  bg: ['Борса', 'Подземия', 'Катерене', 'Карти и зарове', 'Копай, инвестирай на борсата и изгради империята си, едно докосване след друго.', 'Избери своя герой, оплячкосай подземията и се върни с плячката.', 'Свързвай захватите и се катери от залите до скалите, все по-нагоре.', 'Хвърли зара, призови чудовищата си и разбий седемте печата.'],
  hr: ['Burza', 'Tamnice', 'Penjanje', 'Karte i kocke', 'Kopaj, ulaži na burzi i izgradi svoje carstvo, jedan dodir po jedan.', 'Odaberi svog heroja, opljačkaj tamnice i vrati se s plijenom.', 'Nizaj hvatišta i penji se od dvorana do litica, sve više.', 'Baci kocku, prizovi svoja čudovišta i razbij sedam pečata.'],
  sr: ['Берза', 'Тамнице', 'Пењање', 'Карте и коцке', 'Копај, улажи на берзи и изгради своје царство, један додир по један.', 'Изабери свог хероја, опљачкај тамнице и врати се са пленом.', 'Нижи хватишта и пењи се од сала до литица, све више.', 'Баци коцку, призови своја чудовишта и разбиј седам печата.'],
  sl: ['Borza', 'Ječe', 'Plezanje', 'Karte in kocke', 'Koplji, vlagaj na borzi in zgradi svoje cesarstvo, en dotik naenkrat.', 'Izberi junaka, oplenji ječe in se vrni s plenom.', 'Veriži oprimke in plezaj od telovadnic do skal, vedno više.', 'Vrzi kocko, prikliči svoje pošasti in zlomi sedem pečatov.'],
  lt: ['Birža', 'Požemiai', 'Laipiojimas', 'Kortos ir kauliukai', 'Kask, investuok biržoje ir kurk savo imperiją, po vieną prisilietimą.', 'Pasirink savo herojų, apiplėšk požemius ir grįžk su grobiu.', 'Junk kibimus ir kopk nuo salių iki uolų, vis aukščiau.', 'Mesk kauliuką, iškviesk savo monstrus ir sulaužyk septynis antspaudus.'],
  lv: ['Birža', 'Pazemes', 'Kāpšana', 'Kārtis un kauliņi', 'Racī, investē biržā un būvē savu impēriju, pieskārienu pa pieskārienam.', 'Izvēlies savu varoni, izlaupi pazemes un atgriezies ar laupījumu.', 'Savieno tvērienus un kāp no zālēm līdz klintīm, aizvien augstāk.', 'Met kauliņu, izsauc savus briesmoņus un salauz septiņus zīmogus.'],
  et: ['Börs', 'Dungeonid', 'Ronimine', 'Kaardid ja täringud', 'Kaeva, investeeri börsil ja ehita oma impeerium, puudutus korraga.', 'Vali oma kangelane, rüüsta dungeone ja too saak koju.', 'Seo haardepunktid kokku ja roni saalidest kaljudele, üha kõrgemale.', 'Veereta täringut, kutsu välja oma koletised ja murra seitse pitserit.'],
  ca: ['Borsa', 'Masmorres', 'Escalada', 'Cartes i daus', 'Mina, inverteix a la borsa i construeix el teu imperi, un toc cada vegada.', 'Tria el teu heroi, saqueja masmorres i torna amb el botí.', 'Encadena les preses i escala des dels gimnasos fins als penya-segats, cada cop més amunt.', 'Llança el dau, invoca els teus monstres i trenca els set segells.'],
  sw: ['Soko la hisa', 'Dungeon', 'Kupanda miamba', 'Karata na dadu', 'Chimba, wekeza kwenye soko la hisa na jenga himaya yako, mguso mmoja kwa wakati.', 'Chagua shujaa wako, vamia dungeon na urudi na nyara.', 'Unganisha vishikio na panda kutoka ukumbi wa mazoezi hadi miamba, juu zaidi na zaidi.', 'Tupa dadu, ita wanyama wako wakali na vunja mihuri saba.'],
};
const manque = ORDRE.filter((c) => !T[c]);
if (manque.length || Object.keys(T).length !== ORDRE.length) throw new Error('langues manquantes ou en trop : ' + manque.join(','));

const evasion = d.jeux.find((j) => j.paquet === 'com.krimolux.evasionidle');
const lockdown = d.jeux.find((j) => j.paquet === 'com.byzirtox.lockdown');
const avant = (o, c) => String(o[c] ?? o.en).split(' · ')[0];
const multi = (f) => Object.fromEntries(ORDRE.map((c) => [c, f(c, T[c])]));

const genreTrading = multi((c, t) => `${avant(evasion.genre, c)} · ${t[0]}`);
const genreRealm = multi((c, t) => `${avant(lockdown.genre, c)} · ${t[1]}`);
const genrePrise = multi((c, t) => t[2]);
const genreDice = multi((c, t) => t[3]);

const play = (p) => `https://play.google.com/store/apps/details?id=${p}`;
const test = (p) => `https://play.google.com/apps/testing/${p}`;
const NOUVEAUX = [
  { nom: 'Dice Realm', paquet: '', inscription: null, play: null, web: null, testeurs: 0, age: null, icone: 'icones/dice.webp', image: 'images/dice-800.webp', vedette: true, bientot: true, genre: genreDice, accroche: multi((c, t) => t[7]) },
  { nom: 'Trading Simulator', paquet: 'com.byzirtox.tradingsimulator', inscription: test('com.byzirtox.tradingsimulator'), play: play('com.byzirtox.tradingsimulator'), web: null, testeurs: 12, age: null, icone: 'icones/trading.webp', image: 'images/trading-800.webp', vedette: true, genre: genreTrading, accroche: multi((c, t) => t[4]) },
  { nom: 'Realm Looters', paquet: 'com.byzirtox.realmlooters', inscription: test('com.byzirtox.realmlooters'), play: play('com.byzirtox.realmlooters'), web: null, testeurs: 12, age: null, icone: 'icones/realm.webp', image: 'images/realm-800.webp', vedette: true, genre: genreRealm, accroche: multi((c, t) => t[5]) },
  { nom: 'PRISE!', paquet: 'com.krimolux.prise', inscription: null, play: null, web: null, testeurs: 0, age: '13+', icone: 'icones/prise.webp', image: 'images/prise-800.webp', bientot: true, genre: genrePrise, accroche: multi((c, t) => t[6]) },
];

const cle = (j) => j.paquet || j.nom;
const restants = d.jeux.filter((j) => !NOUVEAUX.some((n) => cle(n) === cle(j)));
// Les autres jeux gardent leur ordre ; leur visuel Lockdown devient la vraie bannière.
const lock = restants.find((j) => j.paquet === 'com.byzirtox.lockdown');
lock.image = 'images/lockdown-800.webp';
lock.vedette = true;
const autres = restants.filter((j) => j !== lock);
d.jeux = [lock, ...NOUVEAUX.filter((n) => n.vedette), ...autres, ...NOUVEAUX.filter((n) => !n.vedette)];
// Casino Bylux : décision de Tedy en attente. Pour le masquer : "masque": true dans son bloc de jeux.json (false = affiché).
const casino = d.jeux.find((j) => j.paquet === 'com.krimolux.casinobylux');
if (casino && casino.masque === undefined) casino.masque = false;
d.maj = '2026-12-11';
writeFileSync(FICHIER, JSON.stringify(d, null, 2) + '\n');
console.log('jeux.json :', d.jeux.map((j) => j.nom + (j.bientot ? ' (bientôt)' : '')).join(' | '));
