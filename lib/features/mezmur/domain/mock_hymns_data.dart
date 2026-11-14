import 'package:flutter/material.dart';

class CategoryItem {
  final String id;
  final String amharicName;
  final String oromoName;
  final String amharicDescription;
  final String oromoDescription;
  final IconData icon;
  final Color accentColor;
  final String? imagePath;

  const CategoryItem({
    required this.id,
    required this.amharicName,
    required this.oromoName,
    required this.amharicDescription,
    required this.oromoDescription,
    required this.icon,
    required this.accentColor,
    this.imagePath,
  });
}

class HymnItem {
  final String id;
  final String categoryId;
  final int hymnNumber;
  final String amharicTitle;
  final String oromoTitle;
  final String amharicLyrics;
  final String oromoLyrics;
  final String authorOrTradition;

  const HymnItem({
    required this.id,
    required this.categoryId,
    required this.hymnNumber,
    required this.amharicTitle,
    required this.oromoTitle,
    required this.amharicLyrics,
    required this.oromoLyrics,
    this.authorOrTradition = 'Orthodox Tewahedo Hymn',
  });
}

class MockHymnsData {
  MockHymnsData._();

  static const List<CategoryItem> categories = [
    CategoryItem(
      id: 'st-mary',
      amharicName: 'ቅድስት ማርያም',
      oromoName: 'Qulqulleettii Maariyaam',
      amharicDescription: 'የእመቤታችን የድንግል ማርያም ምስጋና መዝሙራት',
      oromoDescription: 'Faarfannaa galata haadha keenya Qulqulleettii Maariyaam',
      icon: Icons.shield_moon_rounded,
      accentColor: Color(0xFF8A6EA6),
      imagePath: 'assets/images/categories/st_mary.jpg',
    ),
    CategoryItem(
      id: 'st-michael',
      amharicName: 'ቅዱስ ሚካኤል',
      oromoName: "Qulqulluu Mikaa'el",
      amharicDescription: 'የሊቀ መላእክት የቅዱስ ሚካኤል መዝሙራት',
      oromoDescription: "Faarfannaa hangafa ergamootaa Qulqulluu Mikaa'el",
      icon: Icons.wb_sunny_rounded,
      accentColor: Color(0xFFD4AF37),
      imagePath: 'assets/images/categories/st_michael.jpg',
    ),
    CategoryItem(
      id: 'st-gabriel',
      amharicName: 'ቅዱስ ገብርኤል',
      oromoName: "Qulqulluu Gabri'eel",
      amharicDescription: 'የብስራታዊው የቅዱስ ገብርኤል መዝሙራት',
      oromoDescription: "Faarfannaa ergamaa nagaa Qulqulluu Gabri'eel",
      icon: Icons.notifications_active_rounded,
      accentColor: Color(0xFF6A9988),
      imagePath: 'assets/images/categories/st_gabriel.jpg',
    ),
    CategoryItem(
      id: 'the-lord',
      amharicName: 'ጌታችን መድኃኔዓለም',
      oromoName: 'Gooftaa Fayyisaa Addunyaa',
      amharicDescription: 'የጌታችንና የመድኃኒታችን የኢየሱስ ክርስቶስ ምስጋናዎች',
      oromoDescription: 'Faarfannaa galata Gooftaa keenya Iyyesuus Kiristoos',
      icon: Icons.church_rounded,
      accentColor: Color(0xFF7E669E),
      imagePath: 'assets/images/categories/the_lord.jpg',
    ),
    CategoryItem(
      id: 'all-saints',
      amharicName: 'ሁሉም ቅዱሳንና ጻድቃን',
      oromoName: 'Qulqulloota Hundaa',
      amharicDescription: 'የቅዱሳን፣ ጻድቃንና ሰማዕታት መዝሙራት',
      oromoDescription: 'Faarfannaa qulqulloota, toloota fi wareegamtoota hunda',
      icon: Icons.groups_rounded,
      accentColor: Color(0xFF5C7B9E),
      imagePath: 'assets/images/categories/all_saints.jpg',
    ),
  ];

  static const List<HymnItem> hymns = [
    // --- ST. MARY ---
    HymnItem(
      id: 'mary-1',
      categoryId: 'st-mary',
      hymnNumber: 1,
      amharicTitle: 'ሰላም ለኪ እያለ መልአኩ ገብርኤል',
      oromoTitle: "Nagaa Siif Kenne Gabri'eel Ergamaan",
      amharicLyrics: '''[አዝማች]
ሰላም ለኪ እያለ መልአኩ ገብርኤል
የምሥራች ነገራት ለድንግል
ድንግል ሆይ ደስ ይበልሽ አለ
የፍጥረት ጌታ ባንቺ አደረ።

[ክፍል ፩]
የሔዋን እንባ የታበሰበት
የአዳም ዕዳ የተከፈለበት
በአንቺ ተወልዶ መድኃኒታችን
ዳነ ዓለም ተፈታ እስራታችን።

[ክፍል ፪]
የብርሃን እናት የጽድቅ መገኛ
አማልጅን ድንግል ከፈጣሪያችን
ምልጃሽ ፈዋሽ ነው ተስፋችን አንቺ ነሽ
ከልጅሽ ምሕረት ለሁላችን ለምኝልን።

[ክፍል ፫]
በቤተ መቅደስ በቅድስና ያደግሽ
የሰማይ መናን ማደሪያ የሆንሽ
ኪሩቤል ሱራፌል የሚያመሰግኑሽን
እኛም እናመስግን ድንግል እናታችንን።''',
      oromoLyrics: '''[Faaruu]
Nagaa siif kennee Gabri'eel ergamaan
Misiraachoo kenne durbbee Maariyaamiif
Durbbee gammadi siin jedhe ergamaan
Gooftaan uumamaa si keessa buleera.

[Kutaa 1]
Imimmaan Hewaan kan irraa haqame
Idaan Addaamis kan ittiin kafalame
Sirraa dhalatee Fayyisaan keenya
Bilisoomneera furame garaan keenya.

[Kutaa 2]
Haadha ifaa madda qajeelummaa
Nuuf kadhadhu durbbee uumaa keenya biraa
Araarri kee dawaadha abdii keenya si'i
Araara ilma keetii nuuf kadhadhu mee.

[Kutaa 3]
Mana qulqullummaa keessa kan guddatte
Manna samii sana kan baatte
Kiruubeel fi Suraafeel kan si galateeffatan
Nuyis si faarsina haadha keenya durbbee.''',
    ),
    HymnItem(
      id: 'mary-2',
      categoryId: 'st-mary',
      hymnNumber: 2,
      amharicTitle: 'የሰላም ደጅ ነሽ ማርያም ድንግል',
      oromoTitle: 'Balbala Nagaati Durbbee Maariyaam',
      amharicLyrics: '''[አዝማች]
የሰላም ደጅ ነሽ ማርያም ድንግል
የሕይወት ምግብ የተገኘብሽ
የተጠሙትን የምታረኪ
የታመሙትን የምታድኚ።

[ክፍል ፩]
አክሊለ ጽድቅ ነሽ የንጉሡ እናት
ያላንቺ ማን አለን በጨለማው ወቅት
ቀንና ሌሊት ስምሽን እንጥራ
ማረፊያችን ነሽ በምድረ በዳ።

[ክፍል ፪]
በጸሎትሽ ኃይል ጠላትን አሳፍሪ
ፍቅርና ሰላምን በልባችን ዝሪ
ለአምላክሽ ክብር ይሁን ለዘላለም
እናታችን ማርያም በምድር በሰማይ።''',
      oromoLyrics: '''[Faaruu]
Balbala nagaati durbbee Maariyaam
Nyiati jireenyaa sirraa argame
Kanneen dheebotan kan qubsiiftu
Kanneen dhibaman kan fayyiftu.

[Kutaa 1]
Gonfoo qajeelummaati haadha Mootichaa
Si malee eenyu qabna yeroodhaa dukkanaa
Guyyaa fi halkan maqaa kee waamna
Boqonnaa keenyadha lafa onaa keessatti.

[Kutaa 2]
Humna kadhannaa keetiin diina yeelalchi
Jaalala fi nagaa laphee keenya keessa facaasi
Uumaa keetiif ulfinni haa ta'u bara baraan
Haadha keenya Maariyaam lafaaf samii irratti.''',
    ),
    HymnItem(
      id: 'mary-3',
      categoryId: 'st-mary',
      hymnNumber: 3,
      amharicTitle: 'ድንግል ሆይ ለምኝልን',
      oromoTitle: 'Durbbee Nuuf Kadhaddhu',
      amharicLyrics: '''[አዝማች]
ድንግል ሆይ ለምኝልን ምልጃሽን አድለን
ከኃጢአት ባርነት ነፃ እንድንሆን
ልጅሽ ይቅር ይለን ዘንድ ጸልዪልን።

[ክፍል ፩]
የቀደሙት አባቶች ያዩሽ በምሳሌ
ጽላትና ታቦት የወርቅ ጽናጽል
አማላጅ ያደረገሽ በሕዝቡ መካከል
የእግዚአብሔር ቸርነት ለዘላለም ይውደድ።''',
      oromoLyrics: '''[Faaruu]
Durbbee nuuf kadhadhu araara nuuf kenni
Garbummaa cubbuu jalaa akka baanuuf
Ilmi kee dhiifama nuuf godhuuf nuuf kadhadhu.

[Kutaa 1]
Abbootiin durii fakkeenyaan kan si argan
Gabatee seeraa fi taboota warqee
Gidduu ummataatti araarsituu kan si godhe
Tola Waaqayyoo bara baraan haa ta'u.''',
    ),

    // --- ST. MICHAEL ---
    HymnItem(
      id: 'michael-1',
      categoryId: 'st-michael',
      hymnNumber: 1,
      amharicTitle: 'ሚካኤል ሊቀ መላእክት ሀያል',
      oromoTitle: "Mikaa'el Hangafa Ergamootaa Jabaa",
      amharicLyrics: '''[አዝማች]
ሚካኤል ሊቀ መላእክት ሀያል
የእግዚአብሔር መልአክ ጠባቂያችን
በክንፎችህ ጥላ ሰውረን
ከክፉው ሁሉ አድነን።

[ክፍል ፩]
በሰማይ ጦርነት በተደረገ ጊዜ
ሳጥናኤልን ድል ያደረግኸው
የአምላክን ኃይል የመሰከርኸው
ቅዱስ ሚካኤል የሰላም መልአክ።

[ክፍል ፪]
በእሳት ባሕር ውስጥ ስንሻገር
እጅህን ዘርግተህ አድነን
ለፈጣሪያችን ለልዑል እግዚአብሔር
ምስጋና ይሁን ለዘላለም።''',
      oromoLyrics: '''[Faaruu]
Mikaa'el hangafa ergamootaa jabaa
Ergamaa Waaqayyoo eegduu keenya
Gaaddisa qoochoo kee jala nu dhoksi
Hamaa hunda irraa nu baraari.

[Kutaa 1]
Samii irratti loli yeroo ta'e
Seexana lafatti kan darbatte
Humna Uumaa kan dhugoomsite
Qulqulluu Mikaa'el ergamaa nagaa.

[Kutaa 2]
Galaana ibiddaa keessa yeroo dabarru
Harka kee bal'isii nu oolchi
Uumaa keenya Waaqayyoof
Galanni haa ta'u bara baraan.''',
    ),
    HymnItem(
      id: 'michael-2',
      categoryId: 'st-michael',
      hymnNumber: 2,
      amharicTitle: 'በአማላጅነቱ ለሚታመኑበት',
      oromoTitle: "Araarsummaa Isaatti Kanneen Amanan",
      amharicLyrics: '''[አዝማች]
በአማላጅነቱ ለሚታመኑበት
ሚካኤል ፈጥኖ ይደርስላቸዋል
ጭንቀታቸውን ያቃልላል
በደስታም ልባቸውን ይሞላል።

[ክፍል ፩]
የእግዚአብሔርን ሕዝብ የመራ በበረሃ
በቀን ደመና በሌሊት ብርሃን
ዛሬም ከእኛ ጋር ይሁን መልአኩ
መንገዳችንን በሰላም ይመራ።''',
      oromoLyrics: '''[Faaruu]
Kanneen araarsummaa isaatti amanan
Mikaa'el dafee isaaniif birmata
Rakkina isaanii salphisa
Gammachuunis laphee isaanii guuta.

[Kutaa 1]
Ummata Waaqayyoo lafa onaa keessatti kan geggeesse
Guyyaa duumessaan halkan immoo ifaan
Har'as nu waliin haa ta'u ergamichi
Karaa keenya nagaan haa hogganu.''',
    ),

    // --- ST. GABRIEL ---
    HymnItem(
      id: 'gabriel-1',
      categoryId: 'st-gabriel',
      hymnNumber: 1,
      amharicTitle: 'ገብርኤል አበሰረን የሰላምን ቃል',
      oromoTitle: "Gabri'eel Nuuf Himte Dubbii Nagaa",
      amharicLyrics: '''[አዝማች]
ገብርኤል አበሰረን የሰላምን ቃል
ከእሳቱ ነበልባል ሠለስቱ ደቂቅን ያዳነ
በአምላክ የታመነ የድኅነት አብሳሪ
ገብርኤል ቅዱስ መልአክ ጠባቂያችን።

[ክፍል ፩]
ሦስቱን ሕፃናት በእሳቱ እቶን
ያዳነ መልአክ ገብርኤል ነው
ዛሬም ለእኛ ፈጥኖ ይድረስልን
ከፈተናው ማዕበል ይታደገን።

[ክፍል ፪]
የማኅፀን ፍሬ የተባረከው
በድንግል ማርያም ይወለዳል ብሎ
ደስታን የነገረን ገብርኤል ነው
ምስጋና ይሁን ለፈጣሪያችን።''',
      oromoLyrics: '''[Faaruu]
Gabri'eel nuuf himte dubbii nagaa
Arraba ibiddaa jalaa ijoollee sadan kan oolche
Waaqayyootti kan amaname lallabaa fayyinaa
Gabri'eel ergamaa qulqulluu eegduu keenya.

[Kutaa 1]
Daa'imman sadan boolla ibiddaa keessaa
Ergamaan oolche Gabri'eelidha
Har'as nuuf dafee haa birmattu
Qormaata jalaa nu haa oolchu.

[Kutaa 2]
Iji garaa kan eebbifame
Durbbee Maariyaam irraa dhalata jedhee
Gammachuu kan nuuf hime Gabri'eelidha
Galanni haa ta'u Uumaa keenyaaf.''',
    ),

    // --- THE LORD ---
    HymnItem(
      id: 'lord-1',
      categoryId: 'the-lord',
      hymnNumber: 1,
      amharicTitle: 'እግዚአብሔር ምስጋና ይድረሰው',
      oromoTitle: 'Waaqayyoof Galanni Haa Ta\'u',
      amharicLyrics: '''[አዝማች]
እግዚአብሔር ምስጋና ይድረሰው
ስለ ቸርነቱ ስለ ፍቅሩ
ከልብ የሆነ አምልኮት
ለስሙ ክብር ይሁን ዘወትር።

[ክፍል ፩]
ከሰማያት ወርዶ ያዳነን
በመስቀሉ ዋጋ የከፈለልን
ለኃጢአታችን መድኃኒት የሆነን
ኢየሱስ ጌታ ምስጋና ይድረሰው።

[ክፍል ፪]
ሕይወታችን በእጁ የተጠበቀ ነው
ከቀን ወደ ቀን የሚመግበን
ሁሉ በእርሱ ሆነ አዲስ ሕይወት አገኘን
ሀሌ ሉያ እንዘምር ለአምላካችን።''',
      oromoLyrics: '''[Faaruu]
Waaqayyoof galanni haa ta'u
Waa'ee tola isaa waa'ee jaalala isaatiif
Waaqeffannaa garaa irraa madde
Maqaa isaatiif haa ta'u yeroo hunda.

[Kutaa 1]
Samii irraa bu'ee kan nu fayyise
Fannoo irratti gatii kan nuuf baase
Dawaa cubbuu keenyaa kan ta'e
Gooftaa Iyyesuusiif galanni haa ta'u.

[Kutaa 2]
Jireenyi keenya harka isaatti kan eegamedha
Guyyaa gara guyyaatti kan nu sooru
Wanti hundi isaan ta'e jireenya haaraa arganne
Halleeluyyaa haa faarfannu Uumaa keenyaaf.''',
    ),

    // --- ALL SAINTS ---
    HymnItem(
      id: 'saints-1',
      categoryId: 'all-saints',
      hymnNumber: 1,
      amharicTitle: 'የቅዱሳን አምላክ ይመስገን',
      oromoTitle: 'Waaqayyo Qulqullootaa Haa Galatoomu',
      amharicLyrics: '''[አዝማች]
የቅዱሳን አምላክ ይመስገን
በጻድቃኑ ክብርን ያገኘ
የሰማዕታትን ጽናት የተመለከተ
ለዘላለም ስሙ ይባረክ።

[ክፍል ፩]
በእምነታቸው ዓለምን ያሸነፉ
ለአምላካቸው የታመኑ ቅዱሳን
የእነርሱ በረከት ከእኛ ጋር ይሁን
ጸሎታቸው ሁላችንን ይደግፈን።''',
      oromoLyrics: '''[Faaruu]
Waaqayyo qulqullootaa haa galatoomu
Qajeeltotaan ulfina kan argate
Cimina wareegamtootaa kan arge
Bara baraan maqaan isaa haa eebbifamu.

[Kutaa 1]
Amantii isaaniitiin addunyaa kan mo'an
Uumaa isaaniif qulqulloota amanamoo
Eebbi isaanii nu waliin haa ta'u
Kadhannaan isaanii nu haa deggeru.''',
    ),
  ];

  static List<HymnItem> getHymnsForCategory(String categoryId) {
    return hymns.where((h) => h.categoryId == categoryId).toList();
  }

  static CategoryItem? getCategory(String categoryId) {
    try {
      return categories.firstWhere((c) => c.id == categoryId);
    } catch (_) {
      return categories.isNotEmpty ? categories.first : null;
    }
  }

  static HymnItem? getHymn(String hymnId) {
    try {
      return hymns.firstWhere((h) => h.id == hymnId);
    } catch (_) {
      return hymns.isNotEmpty ? hymns.first : null;
    }
  }
}
