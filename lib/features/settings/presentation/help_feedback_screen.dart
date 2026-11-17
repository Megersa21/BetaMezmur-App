import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../../core/theme/app_colors.dart';

class HelpFeedbackScreen extends ConsumerWidget {
  const HelpFeedbackScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final language = ref.watch(languageProvider);
    final isOromo = language == AppLanguage.oromo;

    final textColor = Theme.of(context).colorScheme.onSurface;
    final secondaryTextColor =
        Theme.of(context).textTheme.bodyMedium?.color ?? textColor;

    String tr(String amharic, String oromo) {
      return isOromo ? oromo : amharic;
    }

    return Scaffold(
      appBar: AppBar(
        automaticallyImplyLeading: true,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded),
          onPressed: () => Navigator.of(context).pop(),
        ),
        title: Text(tr('እገዛ እና አስተያየት', 'Gargaarsa fi Yaada')),
        centerTitle: true,
      ),
      body: ListView(
        padding: const EdgeInsets.all(18),
        children: [
          Container(
            padding: const EdgeInsets.all(22),
            decoration: BoxDecoration(
              color: Theme.of(context).colorScheme.primaryContainer,
              borderRadius: BorderRadius.circular(20),
            ),
            child: Column(
              children: [
                const Icon(
                  Icons.support_agent_rounded,
                  size: 52,
                  color: AppColors.primary,
                ),
                const SizedBox(height: 12),
                Text(
                  tr(
                    'እንዴት ልንረዳዎት እንችላለን?',
                    'Akkamitti isin gargaaruu dandeenya?',
                  ),
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.bold,
                    color: textColor,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  tr(
                    'ስለ BetaMezmur በተደጋጋሚ የሚጠየቁ ጥያቄዎችን እዚህ ያገኛሉ።',
                    'Gaaffiiwwan BetaMezmur irratti yeroo baay’ee gaafataman as irraa argattu.',
                  ),
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 13,
                    color: secondaryTextColor,
                    height: 1.5,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 26),
          Text(
            tr('በተደጋጋሚ የሚጠየቁ ጥያቄዎች', 'Gaaffiiwwan Yeroo Baay’ee Gaafataman'),
            style: TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.bold,
              color: textColor,
            ),
          ),
          const SizedBox(height: 12),
          _faq(
            context,
            tr(
              'መዝሙርን እንዴት ማግኘት እችላለሁ?',
              'Faarfannaa akkamitti argachuu danda’a?',
            ),
            tr(
              'ቋንቋውን ይምረጡ፣ ከዚያ ምድብ በመክፈት የመዝሙሮችን ዝርዝር ይመልከቱ ወይም ይፈልጉ።',
              'Afaan filadhaa, sana booda ramaddii banachuun tarree faarfannaawwan ilaalaa yookaan barbaadaa.',
            ),
          ),
          _faq(
            context,
            tr(
              'መዝሙርን ወደ ተወዳጆች እንዴት እጨምራለሁ?',
              'Faarfannaa jaallatamaa akkamitti nan godha?',
            ),
            tr(
              'መዝሙሩን ይክፈቱና ወደ ተወዳጆች ለመጨመር የተወዳጅ ምልክቱን ይጫኑ።',
              'Faarfannaa banuun mallattoo jaallatamaa tuquudhaan gara tarree jaallatamootti dabalaa.',
            ),
          ),
          _faq(
            context,
            tr(
              'መዝሙሮችን ያለ ኢንተርኔት ማንበብ እችላለሁ?',
              'Faarfannaawwan interneetii malee dubbisuu nan danda’aa?',
            ),
            tr(
              'በመተግበሪያው ውስጥ በአካባቢው የተቀመጡ መዝሙሮችን ያለ ኢንተርኔት ማንበብ ይችላሉ።',
              'Faarfannaawwan app keessatti kuufaman interneetii malee dubbisuu dandeessu.',
            ),
          ),
          _faq(
            context,
            tr('ኢንተርኔት መቼ ያስፈልጋል?', 'Interneetiin yoom barbaachisa?'),
            tr(
              'ለመጀመሪያ ጊዜ ምዝገባ፣ አዳዲስ መዝሙሮችን ወይም ዝማኔዎችን ከኢንተርኔት ለማግኘት ኢንተርኔት ያስፈልጋል። በስልክዎ ውስጥ የተቀመጡ መዝሙሮችን፣ ተወዳጆችን እና ማስታወሻዎችን ግን ያለ ኢንተርኔት መጠቀም ይችላሉ።',
              'Galmee jalqabaa, faarfannaawwan haaraa buufachuu fi haaromsa argachuuf interneetiin barbaachisa. Faarfannaawwan, jaallatamoo fi yaadannoowwan bilbila keessan keessatti kuufaman garuu interneetii malee fayyadamuu dandeessu.',
            ),
          ),
          _faq(
            context,
            tr(
              'የመተግበሪያውን ቋንቋ እንዴት እቀይራለሁ?',
              'Afaan app akkamitti jijjiiruu danda’a?',
            ),
            tr(
              'ወደ ቅንብሮች በመሄድ የሚፈልጉትን ቋንቋ ይምረጡ።',
              'Qindaa’ina app keessa seenuudhaan afaan barbaaddan filadhaa.',
            ),
          ),
          const SizedBox(height: 28),
          Text(
            tr('ያግኙን እና አስተያየት ይስጡ', 'Nu Qunnamaa fi Yaada Kennaa'),
            style: TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.bold,
              color: textColor,
            ),
          ),
          const SizedBox(height: 10),
          Card(
            child: ListTile(
              leading: const Icon(
                Icons.feedback_outlined,
                color: AppColors.primary,
              ),
              title: Text(tr('አስተያየትዎን ያጋሩን', 'Yaada keessan nuuf qoodaa')),
              subtitle: Text(
                tr(
                  'ስለ ችግሮች ወይም ማሻሻያ ሀሳቦችዎን ያሳውቁን።',
                  'Waa’ee rakkoolee yookaan fooyya’iinsa barbaaddan nutti himaa.',
                ),
              ),
            ),
          ),
          const SizedBox(height: 12),
          Text(
            tr(
              'BetaMezmur ስለሚጠቀሙ እናመሰግናለን።',
              'BetaMezmur waan fayyadamtaniif galatoomaa.',
            ),
            textAlign: TextAlign.center,
            style: TextStyle(color: secondaryTextColor, fontSize: 13),
          ),
        ],
      ),
    );
  }

  Widget _faq(BuildContext context, String question, String answer) {
    final secondaryTextColor =
        Theme.of(context).textTheme.bodyMedium?.color ??
        Theme.of(context).colorScheme.onSurface;

    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      child: ExpansionTile(
        leading: const Icon(
          Icons.help_outline_rounded,
          color: AppColors.primary,
        ),
        title: Text(
          question,
          style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14),
        ),
        childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        children: [
          Align(
            alignment: Alignment.centerLeft,
            child: Text(
              answer,
              style: TextStyle(
                color: secondaryTextColor,
                height: 1.5,
                fontSize: 13,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
