// who: golu (darpok), pintu (phenku), lala (kanjoos), bablu (ladaku); others are strangers. spice 1 = halki gaali.
const L = (who, hi, ro, spice = 0) => ({ who, hi, ro, spice });
export const LINES = {
  intro: [L('pintu', 'आ गए भइया ब्लू वर्ल्ड! आज पूरा जलवा बिखेरेंगे!', 'Aa gaye bhaiya Blue World! Aaj poora jalwa bikherenge!')],
  line_join: [
    L('lala', 'छह सौ रुपइया? इत्ते में तो महीना भर समोसा खा लें!', 'Chhe sau rupaiya? Itte mein to mahina bhar samosa kha lein!'),
    L('bablu', 'लाइन बहुत लम्बी है बे, घुस जाओ आगे।', 'Line bahut lambi hai be, ghus jao aage.')],
  line_cut: [
    L('uncle', 'ओ भाईसाहब! हम का यहाँ भुट्टा भूनने आए हैं?', 'O bhaisahab! Hum ka yahan bhutta bhoonne aaye hain?'),
    L('aunty', 'अरे लाइन से आओ! घर में अम्मा ने सिखाया नहीं का?', 'Arre line se aao! Ghar mein amma ne sikhaya nahin ka?'),
    L('uncle', 'अबे साले, लाइन दिखाई नहीं देती का?', 'Abe saale, line dikhai nahin deti ka?', 1),
    L('ladka', 'भइया बड़े तेज हो, सीधा मालिक बन जाओ पार्क के।', 'Bhaiya bade tez ho, seedha maalik ban jao park ke.')],
  line_caught: [
    L('guard', 'ए हीरो! पीछे जाओ, सबसे पीछे!', 'Ae hero! Peechhe jao, sabse peechhe!'),
    L('guard', 'होशियारी नहीं! लाइन के आखिर में लगो।', 'Hoshiyari nahin! Line ke aakhir mein lago.')],
  ticket: [
    L('clerk', 'छह सौ रुपइया, छुट्टा देना। छुट्टा नहीं है हमारे पास।', 'Chhe sau rupaiya, chhutta dena. Chhutta nahin hai hamare paas.'),
    L('clerk', 'ये लो टिकट। खो गया तो दूसरा नहीं मिलेगा।', 'Ye lo ticket. Kho gaya to doosra nahin milega.')],
  gate_no: [
    L('guard', 'टिकट कहाँ है? बिना टिकट परिंदा भी नहीं घुसेगा।', 'Ticket kahan hai? Bina ticket parinda bhi nahin ghusega.'),
    L('guard', 'ससुराल समझे हो का? पहले टिकट लाओ।', 'Sasural samjhe ho ka? Pehle ticket lao.')],
  gate_ok: [L('guard', 'जाओ भइया, मौज करो। और झूले पे उल्टी मत करना।', 'Jao bhaiya, mauj karo. Aur jhoole pe ulti mat karna.')],
  park_in: [L('pintu', 'हम तो दुबई वाला पार्क घूमे हैं, ये तो बच्चा है।', 'Hum to Dubai wala park ghoome hain, ye to bachcha hai.')],
  board: [
    L('golu', 'भइया हमारा पेट ठीक नहीं है, हम नीचे से देख लें?', 'Bhaiya hamara pet theek nahin hai, hum neeche se dekh lein?'),
    L('pintu', 'इसमें तो हम आँख बंद करके चाय पी लें।', 'Isme to hum aankh band karke chai pee lein.'),
    L('lala', 'टिकट में शामिल है ना? तो दो बार बैठेंगे।', 'Ticket mein shaamil hai na? To do baar baithenge.'),
    L('bablu', 'बैठ बे! डर गया का?', 'Baith be! Dar gaya ka?')],
  golu_out: [L('golu', 'हम नहीं बैठेंगे! हमारी अम्मा का एक ही लड़का है!', 'Hum nahin baithenge! Hamari amma ka ek hi ladka hai!')],
  ride_wheel: [
    L('lala', 'अरे देखो! ऊपर से हमारा घर दिख रहा है!', 'Arre dekho! Oopar se hamara ghar dikh raha hai!'),
    L('golu', 'नीचे मत देखना, नीचे मत देखना... देख लिया।', 'Neeche mat dekhna, neeche mat dekhna... dekh liya.')],
  stuck: [
    L('golu', 'अबे ये रुक काहे गया? बिजली गई का?', 'Abe ye ruk kaahe gaya? Bijli gayi ka?'),
    L('pintu', 'हम फोन लगाएँ का? बिजली मंत्री हमारे फूफा हैं।', 'Hum phone lagayein ka? Bijli mantri hamare phoopha hain.')],
  ride_ship: [
    L('golu', 'अरे रोको बे! समोसा वापस आ रहा है!', 'Arre roko be! Samosa vapas aa raha hai!'),
    L('bablu', 'और तेज चलाओ! मजा नहीं आ रहा!', 'Aur tez chalao! Maza nahin aa raha!'),
    L('pintu', 'हम... हम डर नहीं रहे, ठंड लग रही है।', 'Hum... hum dar nahin rahe, thand lag rahi hai.')],
  ride_lift: [
    L('pintu', 'अभी तो चढ़ रहा है... अभी तो बस चढ़ रहा है...', 'Abhi to chadh raha hai... abhi to bas chadh raha hai...'),
    L('lala', 'हमारी चप्पल पकड़ो कोई, नई है!', 'Hamari chappal pakdo koi, nayi hai!')],
  ride_drop: [
    L('bablu', 'अरे दादा रे दादा! मर गए!', 'Arre dada re dada! Mar gaye!'),
    L('pintu', 'अम्मा! अम्मा! अब कभी झूठ नहीं बोलेंगे!', 'Amma! Amma! Ab kabhi jhooth nahin bolenge!'),
    L('bablu', 'किस साले ने बोला था इसमें बैठने को!', 'Kis saale ne bola tha isme baithne ko!', 1)],
  after_ok: [
    L('pintu', 'बस? इत्ता ही था? हम तो सो गए थे।', 'Bas? Itta hi tha? Hum to so gaye the.'),
    L('lala', 'पैसा वसूल! चलो फिर से बैठते हैं।', 'Paisa vasool! Chalo phir se baithte hain.')],
  after_dizzy: [
    L('golu', 'जमीन घूम रही है कि हम घूम रहे हैं?', 'Zameen ghoom rahi hai ki hum ghoom rahe hain?'),
    L('bablu', 'सीधा चल बे, दारू पी है का?', 'Seedha chal be, daaru pee hai ka?')],
  fall: [
    L('lala', 'अरे गिर गए! मोबाइल तो नहीं टूटा?', 'Arre gir gaye! Mobile to nahin toota?'),
    L('ladka', 'भइया जमीन पसंद आ गई का?', 'Bhaiya zameen pasand aa gayi ka?')],
  vomit: [
    L('aunty', 'छी छी छी! अभी तो पोंछा लगा था यहाँ!', 'Chhi chhi chhi! Abhi to ponchha laga tha yahan!'),
    L('bablu', 'निकाल दे भाई, पूरा नाश्ता निकाल दे।', 'Nikaal de bhai, poora naashta nikaal de.'),
    L('lala', 'चालीस रुपइया का नाश्ता था वो!', 'Chaalis rupaiya ka naashta tha vo!')],
  vomit_bin: [L('uncle', 'वाह बेटा, डस्टबिन में की। संस्कारी लड़का है।', 'Waah beta, dustbin mein ki. Sanskari ladka hai.')],
  faint: [
    L('pintu', 'भइया तो बेहोश हो गए! पानी मारो मुँह पे!', 'Bhaiya to behosh ho gaye! Paani maaro munh pe!'),
    L('bablu', 'हो गया जलवा? इत्ते में बेहोश?', 'Ho gaya jalwa? Itte mein behosh?')],
  nimbu: [
    L('nimbu', 'लो भइया, काला नमक मार के। पेट सेट हो जाएगा।', 'Lo bhaiya, kaala namak maar ke. Pet set ho jayega.')],
  nimbu_poor: [L('nimbu', 'उधार प्रेम की कैंची है भइया।', 'Udhaar prem ki kainchi hai bhaiya.')],
  sit: [L('lala', 'बैठ लो, बेंच का पैसा नहीं लगता।', 'Baith lo, bench ka paisa nahin lagta.')],
  taana: [
    L('player', 'अबे चश्मा तो बड़ा जोरदार है, सूरज से दुश्मनी है का?', 'Abe chashma to bada jordaar hai, sooraj se dushmani hai ka?'),
    L('player', 'का चचा, आज चाची को छोड़ के आए हो?', 'Ka chacha, aaj chachi ko chhod ke aaye ho?'),
    L('player', 'भइया झूला उधर है, इधर काहे टहल रहे हो?', 'Bhaiya jhoola udhar hai, idhar kaahe tahal rahe ho?'),
    L('player', 'अबे साले, रास्ता छोड़, जलवा आ रहा है!', 'Abe saale, raasta chhod, jalwa aa raha hai!', 1)],
  reply: [
    L('uncle', 'जादा बोलोगे तो एक रहपटा धरेंगे।', 'Jaada bologe to ek rehpata dharenge.'),
    L('aunty', 'अपने काम से काम रखो, समझे?', 'Apne kaam se kaam rakho, samjhe?'),
    L('ladka', 'पहले शकल देखो अपनी, उल्टी के दाग लगे हैं।', 'Pehle shakal dekho apni, ulti ke daag lage hain.'),
    L('uncle', 'नया खून है, उबाल मार रहा है। जाओ झूला झूलो।', 'Naya khoon hai, ubaal maar raha hai. Jao jhoola jhoolo.'),
    L('ladka', 'चल निकल बे, हवा आने दे!', 'Chal nikal be, hawa aane de!', 1)],
  bump: [
    L('uncle', 'अरे देख के चलो भइया!', 'Arre dekh ke chalo bhaiya!'),
    L('aunty', 'धक्का काहे मार रहे हो?', 'Dhakka kaahe maar rahe ho?')],
  dance: [
    L('bablu', 'हाँ भाई हाँ! नागिन बन जाओ!', 'Haan bhai haan! Naagin ban jao!'),
    L('aunty', 'देखो जी, शादी में ऐसे ही नचवाएँगे इसको।', 'Dekho ji, shaadi mein aise hi nachvayenge isko.')],
  win: [L('pintu', 'तीनों झूले फतह! जाओ, आज से ये पार्क तुम्हारा!', 'Teenon jhoole fatah! Jao, aaj se ye park tumhara!')],
  // people nearby talking among themselves
  chatter: [
    L('uncle', 'जादा बकैती मत करो, चुपचाप झूला देखो।', 'Jaada bakaiti mat karo, chupchaap jhoola dekho.'),
    L('ladka', 'गुरू एकदम चौकस पार्क है, मजा आ गया!', 'Guru ekdam chaukas park hai, maza aa gaya!'),
    L('ladka', 'अबे तुम फिर चिकाई ले रहे हो हमारी!', 'Abe tum phir chikaai le rahe ho hamari!'),
    L('aunty', 'पप्पू! इधर आओ, नहीं तो रहपटा पड़ेगा!', 'Pappu! Idhar aao, nahin to rehpata padega!'),
    L('uncle', 'हमारे जमाने में झूला पेड़ पे लगता था, मुफ्त में।', 'Hamare zamane mein jhoola ped pe lagta tha, muft mein.'),
    L('ladka', 'जादा रंगबाजी नहीं गुरू, हम भी कनपुरिया हैं।', 'Jaada rangbaazi nahin guru, hum bhi Kanpuriya hain.'),
    L('aunty', 'इत्ता महँगा टिकट! ये तो खलिया लिए हमको।', 'Itta mehnga ticket! Ye to khaliya liye humko.'),
    L('uncle', 'मुँह में मसाला है, रुको, थूक के बताते हैं।', 'Munh mein masala hai, ruko, thook ke batate hain.'),
    L('ladka', 'जलवा टाइट है भाई का, चश्मा देखो!', 'Jalwa tight hai bhai ka, chashma dekho!'),
    L('aunty', 'ये झूला है कि चक्की? आदमी पिस के निकल रहा है।', 'Ye jhoola hai ki chakki? Aadmi pis ke nikal raha hai.'),
    L('uncle', 'काहे लभेड़ फैला रहे हो बे? शांति रखो।', 'Kaahe labhed phaila rahe ho be? Shanti rakho.'),
    L('ladka', 'अबे चिरकुट, फोटो खींच, बाल देख मत!', 'Abe chirkut, photo kheench, baal dekh mat!', 1),
  L('ladka', 'भाई पाँच हजार फॉलोवर हैं, लाइक सिर्फ मम्मी करती हैं।', 'Bhai paanch hazaar follower hain, like sirf mummy karti hain.'), L('ladka', 'जिंदगी लोडिंग पे अटकी है, और डेटा खत्म!', 'Zindagi loading pe atki hai, aur data khatam!'), L('uncle', 'रील छोड़ो बेटा, रियल में नौकरी ढूँढो!', 'Reel chhodo beta, real mein naukri dhoondho!'), L('uncle', 'हमारे टाइम में वायरल मतलब बुखार होता था!', 'Hamare time mein viral matlab bukhaar hota tha!'), L('aunty', 'शर्मा जी का लड़का भी आया है, देखो वो रो नहीं रहा!', 'Sharma ji ka ladka bhi aaya hai, dekho wo ro nahin raha!'), L('aunty', 'पहले फोटो, फिर खाना, फिर झगड़ा!', 'Pehle photo, phir khaana, phir jhagda!')],
  shove: [L('uncle', 'अरे धक्का काहे दे रहे हो बे!', 'Arre dhakka kaahe de rahe ho be!'), L('ladka', 'अबे चप्पल टूट गई हमारी!', 'Abe chappal toot gayi hamari!'), L('aunty', 'हाय राम! पीछे हटो, दम घुट रहा है!', 'Haay Ram! Peechhe hato, dam ghut raha hai!')],
  jump: [L('golu', 'अबे कूद मत! हड्डी का चूरा हो जाएगा!', 'Abe kood mat! Haddi ka choora ho jayega!'), L('player', 'जय हो! हम चले!', 'Jai ho! Hum chale!')],
  dead: [L('lala', 'गया बेचारा। उधार हमारा लेके गया।', 'Gaya bechara. Udhaar hamara leke gaya.'), L('bablu', 'उड़ने चले थे, सीधा ऊपर पहुँच गए।', 'Udne chale the, seedha upar pahunch gaye.')],
  splash: [L('pintu', 'अरे बच गया! पानी में गिरा है!', 'Arre bach gaya! Paani mein gira hai!')],
  ride_dark: [L('golu', 'भइया पीछे कौन है? हमारी गर्दन पे हाथ किसका है?', 'Bhaiya peechhe kaun hai? Hamari gardan pe haath kiska hai?'), L('pintu', 'भूत से हम नहीं डरते... अम्मा!', 'Bhoot se hum nahin darte... Amma!')],
  ride_show: [L('lala', 'वाह! बिना टिकट के पूरी दुनिया घूम ली!', 'Waah! Bina ticket ke poori duniya ghoom li!'), L('pintu', 'ये सब तो हम पहले ही देख चुके हैं।', 'Ye sab to hum pehle hi dekh chuke hain.')],
  ride_spin: [L('golu', 'धीरे चलाओ भइया, दुनिया घूम रही है!', 'Dheere chalao bhaiya, duniya ghoom rahi hai!'), L('bablu', 'और तेज! और तेज घुमाओ!', 'Aur tez! Aur tez ghumao!')],
  ride_water: [L('bablu', 'हट जाओ! हम आ रहे हैं!', 'Hat jao! Hum aa rahe hain!'), L('golu', 'नाक में पानी चला गया!', 'Naak mein paani chala gaya!')],
  water_in: [L('lala', 'ठंडा है बे! पहले तुम जाओ।', 'Thanda hai be! Pehle tum jao.'), L('pintu', 'हम तो गंगा तैर के पार किए हैं।', 'Hum to Ganga tair ke paar kiye hain.')],
  wet: [L('golu', 'अरे कान में पानी भर दिया!', 'Arre kaan mein paani bhar diya!'), L('bablu', 'रुक जा बे, अब हमारी बारी!', 'Ruk ja be, ab hamari baari!')],
  pant: [L('golu', 'अरे पैंट! हमारी पैंट कहाँ गई?', 'Arre pant! Hamari pant kahan gayi?'), L('pintu', 'शुकर है चड्डी नई पहने थे!', 'Shukar hai chaddi nayi pehne the!'), L('lala', 'पैंट वापस दो, किराए की है!', 'Pant wapas do, kiraye ki hai!'), L('bablu', 'अबे ये कौन किया? रहपटा देंगे!', 'Abe ye kaun kiya? Rehpata denge!')],
  thrown: [L('golu', 'नीचे उतारो! हमको उल्टी आ रही है!', 'Neeche utaro! Humko ulti aa rahi hai!'), L('pintu', 'अरे हीरो! कमर टूट जाएगी तुम्हारी!', 'Arre hero! Kamar toot jayegi tumhari!'), L('lala', 'जेब में मोबाइल है बे!', 'Jeb mein mobile hai be!'), L('bablu', 'छोड़ बे! बाहर निकल के बताते हैं!', 'Chhod be! Bahar nikal ke batate hain!')],
  breath: [L('player', 'हाँफ... हाँफ... आज तो निकल ही लेते।', 'Haanf... haanf... Aaj to nikal hi lete.')],
  hi5: [L('ladka', 'दे ताली भाई! मजा आ गया!', 'De taali bhai! Maja aa gaya!'), L('uncle', 'जीते रहो बेटा, जीते रहो!', 'Jeete raho beta, jeete raho!'), L('aunty', 'अरे वाह बेटा! चलो साथ में घूमते हैं।', 'Arre waah beta! Chalo saath mein ghoomte hain.')],
  paan: [L('paan', 'का चाहिए भइया? गुटखा, सिगरेट, सब है। चुपके से ले जाओ।', 'Ka chahiye bhaiya? Gutka, cigarette, sab hai. Chupke se le jao.')],
  frisk: [L('guard', 'मोजे में का छुपाए हो? निकालो बाहर!', 'Moje mein ka chhupaye ho? Nikaalo bahar!'), L('guard', 'जेब में गुटखा? ये पार्क है कि पान की दुकान?', 'Jeb mein gutka? Ye park hai ki paan ki dukaan?')],
  staff_see: [L('guard', 'ए! उधर का हो रहा है? रुक जाओ!', 'Ae! Udhar ka ho raha hai? Ruk jao!'), L('guard', 'पकड़ो इसको! भागने ना पाए!', 'Pakdo isko! Bhaagne na paaye!')],
  caught: [L('guard', 'पकड़ लिया! अब बोलो, का सेवा करें तुम्हारी?', 'Pakad liya! Ab bolo, ka seva karein tumhari?'), L('guard', 'बहुत दौड़ा लिए। चलो, जुर्माना निकालो।', 'Bahut dauda liye. Chalo, jurmana nikaalo.')],
  bribe_ok: [L('guard', 'अरे इसकी का जरूरत थी। ठीक है, हमने कुछ नहीं देखा।', 'Arre iski ka zaroorat thi. Theek hai, humne kuchh nahin dekha.')],
  bribe_no: [L('guard', 'हमको खरीदोगे? अब दुगना लगेगा!', 'Humko khareedoge? Ab dugna lagega!')],
  murga: [L('bablu', 'वाह! असली मुर्गा लग रहे हो, बाँग भी दे दो!', 'Waah! Asli murga lag rahe ho, baang bhi de do!'), L('pintu', 'रुको रुको, फोटो खींच लें जरा!', 'Ruko ruko, photo kheench lein zara!')],
  escape: [L('pintu', 'निकल लिए! ये रफ्तार हमीं ने सिखाई है।', 'Nikal liye! Ye raftaar humin ne sikhayi hai.'), L('lala', 'जुर्माना बच गया! दो सौ रुपइया की बचत!', 'Jurmana bach gaya! Do sau rupaiya ki bachat!')],
  cough: [L('aunty', 'अरे बुझाओ इसको! पूरा धुआँ मुँह पे आ रहा है!', 'Arre bujhao isko! Poora dhuaan munh pe aa raha hai!'), L('uncle', 'बेटा, एक हमको भी दे दो।', 'Beta, ek humko bhi de do.')],
  spit: [L('aunty', 'छी! पूरा फर्श लाल कर दिया!', 'Chhi! Poora farsh laal kar diya!'), L('uncle', 'निशाना अच्छा है, पर डस्टबिन उधर है।', 'Nishaana achchha hai, par dustbin udhar hai.')],
  swallow: [L('bablu', 'निगल गए का? अब पेट में होली खेलेगा गुटखा!', 'Nigal gaye ka? Ab pet mein holi khelega gutka!')],
  drink: [L('lala', 'सीधा चलना अब, गार्ड देख रहा है।', 'Seedha chalna ab, guard dekh raha hai.')],
  laugh: [L('ladka', 'अरे चड्डी देखो भाई की! दिल बने हैं!', 'Arre chaddi dekho bhai ki! Dil bane hain!'), L('aunty', 'हाय राम! पैंट तो सँभालो अपनी!', 'Haay Ram! Pant to sambhaalo apni!'), L('uncle', 'हमारे जमाने में नाड़ा मजबूत होता था।', 'Hamare zamane mein naada mazboot hota tha.')],
  dare: [L('golu', 'एक शर्त लगाते हैं। दम है तो करके दिखाओ!', 'Ek shart lagate hain. Dum hai to karke dikhao!'), L('bablu', 'डर गए का? चलो, चैलेंज है तुमको!', 'Dar gaye ka? Chalo, challenge hai tumko!')],
  dare_win: [L('pintu', 'मान गए उस्ताद! ये लो पचास रुपइया।', 'Maan gaye ustaad! Ye lo pachaas rupaiya.')],
  dare_fail: [L('lala', 'हार गए! अब समोसा खिलाओ सबको।', 'Haar gaye! Ab samosa khilao sabko.')],
  spat_on: [L('ladka', 'छी यार! नई शर्ट थी, धुली हुई!', 'Chhi yaar! Nai shirt thi, dhuli hui!'), L('uncle', 'हमारे ऊपर थूके हो? रुको तुम!', 'Hamare upar thooke ho? Ruko tum!'), L('golu', 'छी! समोसे पे गिरा क्या?', 'Chhi! Samose pe gira kya?'), L('pintu', 'अबे बाल गीले कर दिए!', 'Abe baal geele kar diye!'), L('guard', 'गार्ड पे थूकते हो? अब नहीं बचोगे!', 'Guard pe thookte ho? Ab nahin bachoge!')],
  wanted: [L('guard', 'सब लोग आओ रे! मारपीट हो रही है, घेर लो इसको!', 'Sab log aao re! Maarpeet ho rahi hai, gher lo isko!'), L('pintu', 'भाग गुरू, पूरी फौज आ रही है!', 'Bhaag guru, poori fauj aa rahi hai!')],
  cart: [L('uncle', 'एकदम ताजा है बाबूजी, सुबह वाला नहीं है!', 'Ekdam taaza hai babuji, subah wala nahin hai!'), L('uncle', 'छुट्टा नहीं है, एक और ले लो!', 'Chhutta nahin hai, ek aur le lo!')],
  cart_in: [L('golu', 'गाड़ी तेरा भाई चलाएगा? हमको उतार दो पहले!', 'Gaadi tera bhai chalayega? Humko utaar do pehle!'), L('pintu', 'बैठो सब, आज पूरा पार्क अपना है!', 'Baitho sab, aaj poora park apna hai!'), L('lala', 'बैटरी का पैसा कौन देगा, ये बताओ!', 'Battery ka paisa kaun dega, ye batao!')],
  cart_crash: [L('golu', 'अरे ब्रेक दबाओ, ब्रेक! पेट का समोसा हिल गया!', 'Arre brake dabao, brake! Pet ka samosa hil gaya!'), L('bablu', 'दीवार ने बीच में आके गलती कर दी!', 'Deewar ne beech mein aake galti kar di!')],
  cart_fast: [L('pintu', 'और तेज गुरू! हवा से बाल सेट हो रहे हैं!', 'Aur tez guru! Hawa se baal set ho rahe hain!'), L('golu', 'धीरे चलाओ! हमारी शादी भी नहीं हुई अभी!', 'Dheere chalao! Hamari shaadi bhi nahin hui abhi!')],
  cart_out: [L('uncle', 'अंधे हो का? फुटपाथ है ये!', 'Andhe ho ka? Footpath hai ye!'), L('aunty', 'हाय राम! बचाओ, गाड़ी आ रही है!', 'Haay Ram! Bachao, gaadi aa rahi hai!'), L('ladka', 'अबे देख के! अभी जान बाकी है!', 'Abe dekh ke! Abhi jaan baaki hai!')],
  hurt: [L('ladka', 'अरे गाल है, ढोलक नहीं!', 'Arre gaal hai, dholak nahin!'), L('uncle', 'बत्तीसी नई लगवाई है, जरा संभाल के!', 'Batteesi nai lagwayi hai, zara sambhaal ke!'), L('golu', 'मारो मत, समोसा गिर जाएगा!', 'Maaro mat, samosa gir jaayega!'), L('bablu', 'दोस्त हो कि दुश्मन, पहले ये बताओ!', 'Dost ho ki dushman, pehle ye batao!'), L('pintu', 'बाल खराब मत करना, बाकी सब चलेगा!', 'Baal kharaab mat karna, baaki sab chalega!'), L('lala', 'इलाज का बिल तुम्हारे नाम जाएगा!', 'Ilaaj ka bill tumhare naam jaayega!'), L('guard', 'गार्ड पे हाथ उठाए हो? अब देखो!', 'Guard pe haath uthaye ho? Ab dekho!')],
  fight: [L('ladka', 'रुको, पहले फोन पकड़ो, रील बनाओ, फिर बताते हैं!', 'Ruko, pehle phone pakdo, reel banao, phir batate hain!'), L('uncle', 'हम तीन साल अखाड़े गए हैं, देखने!', 'Hum teen saal akhaade gaye hain, dekhne!')],
  ko: [L('pintu', 'एक ही झटके में नेटवर्क चला गया भाई का!', 'Ek hi jhatke mein network chala gaya bhai ka!'), L('bablu', 'सो गया! कोई लोरी मत सुनाना अब।', 'So gaya! Koi lori mat sunana ab.'), L('golu', 'इसको एयरप्लेन मोड में डाल दिया!', 'Isko airplane mode mein daal diya!')],
  lost_fight: [L('lala', 'इज्जत का रिचार्ज खत्म हो गया तुम्हारा!', 'Izzat ka recharge khatam ho gaya tumhara!'), L('pintu', 'उठो उस्ताद, लोग जूम कर रहे हैं!', 'Utho ustaad, log zoom kar rahe hain!')],
  miss: [L('bablu', 'हवा को मार रहे हो? हवा ने का बिगाड़ा है?', 'Hawa ko maar rahe ho? Hawa ne ka bigaada hai?')],
  toilet: [L('golu', 'अंदर हो तो आवाज दो! नहीं, रहने दो, मत दो!', 'Andar ho to awaaz do! Nahin, rehne do, mat do!')],
  selfie: [L('pintu', 'पेट अंदर, इज्जत बाहर, चीज!', 'Pet andar, izzat baahar, cheese!'), L('lala', 'फिल्टर लगा देना, बिजली का बिल माफ हो जाए ऐसा चमकाना!', 'Filter laga dena, bijli ka bill maaf ho jaaye aisa chamkaana!')],
  shop: [L('golu', 'डाइट सोमवार से। कौन से सोमवार, ये मत पूछो।', 'Diet somvaar se. Kaun se somvaar, ye mat poochho.'), L('lala', 'इतने में तो हम पूरी दुकान की फोटो खरीद लें!', 'Itne mein to hum poori dukaan ki photo khareed lein!')],
  bear: [L('pintu', 'भालू हमसे अच्छा नाच रहा है बे!', 'Bhaalu humse achha naach raha hai be!'), L('bablu', 'हिला दे भालू! पूरा पार्क हिला दे!', 'Hila de bhaalu! Poora park hila de!')],
};
// Each line's recording is assets/voice/<id>.mp3, made by tools/voices.py.
for (const [k, list] of Object.entries(LINES)) list.forEach((l, i) => { l.id = `${k}_${i}`; });
