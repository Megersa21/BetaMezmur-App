import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/constants/app_languages.dart';
import '../../../core/constants/language_provider.dart';
import '../../../core/theme/app_colors.dart';

class HelpFeedbackScreen extends ConsumerWidget {
  const HelpFeedbackScreen({super.key});

  Future<void> _openContact(BuildContext context, Uri uri) async {
    try {
      final launched = await launchUrl(
        uri,
        mode: LaunchMode.externalApplication,
      );

      if (!launched && context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Could not open this contact option.')),
        );
      }
    } catch (_) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Could not open this contact option.')),
        );
      }
    }
  }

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
            tr('ያግኙን እና አስተያየት ይስጡ', 'Nu Qunnamuu fi Yaada Kennuuf'),
            style: TextStyle(
              fontSize: 17,
              fontWeight: FontWeight.bold,
              color: textColor,
            ),
          ),
          const SizedBox(height: 10),
          _contactTile(
            context: context,
            icon: Icons.email_outlined,
            title: tr('ኢሜይል', 'Imeelii'),
            subtitle: 'juniorbek21@gmail.com',
            onTap: () => _openContact(
              context,
              Uri(
                scheme: 'mailto',
                path: 'juniorbek21@gmail.com',
                queryParameters: {'subject': 'BetaMezmur Support'},
              ),
            ),
          ),
          _contactTile(
            context: context,
            icon: Icons.phone_outlined,
            title: tr('ስልክ', 'Bilbila'),
            subtitle: '0955362180',
            onTap: () =>
                _openContact(context, Uri(scheme: 'tel', path: '0955362180')),
          ),
          _contactTile(
            context: context,
            icon: Icons.camera_alt_outlined,
            isInstagram: true,
            title: 'Instagram',
            subtitle: '@meg_bek0',
            onTap: () => _openContact(
              context,
              Uri.parse('https://www.instagram.com/meg_bek0/'),
            ),
          ),
          _contactTile(
            context: context,
            icon: Icons.send_outlined,
            title: 'Telegram',
            subtitle: '@Megvey',
            onTap: () =>
                _openContact(context, Uri.parse('https://t.me/Megvey')),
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

  Widget _contactTile({
    required BuildContext context,
    required IconData icon,
    required String title,
    required String subtitle,
    required VoidCallback onTap,
    bool isInstagram = false,
  }) {
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      child: ListTile(
        onTap: onTap,
        leading: isInstagram
            ? const _InstagramIcon()
            : Icon(icon, color: AppColors.primary),
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w600)),
        subtitle: Text(subtitle),
        trailing: const Icon(Icons.open_in_new_rounded, size: 18),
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

class _InstagramIcon extends StatelessWidget {
  const _InstagramIcon();

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      size: const Size(24, 24),
      painter: _InstagramIconPainter(),
    );
  }
}

class _InstagramIconPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = AppColors.primary
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2.2
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round;

    final outerRect = RRect.fromRectAndRadius(
      Rect.fromLTWH(3, 3, 18, 18),
      const Radius.circular(5),
    );

    canvas.drawRRect(outerRect, paint);
    canvas.drawCircle(const Offset(12, 12), 4.2, paint);

    paint.style = PaintingStyle.fill;
    canvas.drawCircle(const Offset(17.5, 6.8), 1.2, paint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
