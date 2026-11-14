import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

class UserAuthState {
  final bool isInitialized;
  final bool isRegistered;
  final bool hasSeenWelcome;
  final String? fullName;
  final String? email;
  final String? phone;

  const UserAuthState({
    this.isInitialized = false,
    this.isRegistered = false,
    this.hasSeenWelcome = false,
    this.fullName,
    this.email,
    this.phone,
  });

  UserAuthState copyWith({
    bool? isInitialized,
    bool? isRegistered,
    bool? hasSeenWelcome,
    String? fullName,
    String? email,
    String? phone,
  }) {
    return UserAuthState(
      isInitialized: isInitialized ?? this.isInitialized,
      isRegistered: isRegistered ?? this.isRegistered,
      hasSeenWelcome: hasSeenWelcome ?? this.hasSeenWelcome,
      fullName: fullName ?? this.fullName,
      email: email ?? this.email,
      phone: phone ?? this.phone,
    );
  }
}

final authDemoProvider = NotifierProvider<AuthDemoNotifier, UserAuthState>(
  AuthDemoNotifier.new,
);

class AuthDemoNotifier extends Notifier<UserAuthState> {
  static const String _registeredKey = 'auth_is_registered';
  static const String _welcomeKey = 'auth_has_seen_welcome';
  static const String _fullNameKey = 'auth_user_fullname';
  static const String _emailKey = 'auth_user_email';
  static const String _phoneKey = 'auth_user_phone';

  @override
  UserAuthState build() {
    _loadState();
    return const UserAuthState();
  }

  Future<void> _loadState() async {
    try {
      final prefs = await SharedPreferences.getInstance();

      if (!ref.mounted) return;

      state = UserAuthState(
        isInitialized: true,
        isRegistered: prefs.getBool(_registeredKey) ?? false,
        hasSeenWelcome: prefs.getBool(_welcomeKey) ?? false,
        fullName: prefs.getString(_fullNameKey),
        email: prefs.getString(_emailKey),
        phone: prefs.getString(_phoneKey),
      );
    } catch (e) {
      if (!ref.mounted) return;

      state = const UserAuthState(isInitialized: true);
    }
  }

  Future<void> registerUser({
    required String fullName,
    String? email,
    String? phone,
  }) async {
    final prefs = await SharedPreferences.getInstance();

    await prefs.setBool(_registeredKey, true);
    await prefs.setString(_fullNameKey, fullName.trim());

    if (email != null && email.isNotEmpty) {
      await prefs.setString(_emailKey, email.trim());
    }

    if (phone != null && phone.isNotEmpty) {
      await prefs.setString(_phoneKey, phone.trim());
    }

    state = state.copyWith(
      isInitialized: true,
      isRegistered: true,
      fullName: fullName.trim(),
      email: email?.trim(),
      phone: phone?.trim(),
    );
  }

  Future<void> markWelcomeSeen() async {
    final prefs = await SharedPreferences.getInstance();

    await prefs.setBool(_welcomeKey, true);

    state = state.copyWith(hasSeenWelcome: true);
  }

  Future<void> continueAsReturningUser() async {
    final prefs = await SharedPreferences.getInstance();

    await prefs.setBool(_registeredKey, true);
    await prefs.setBool(_welcomeKey, true);

    state = state.copyWith(
      isInitialized: true,
      isRegistered: true,
      hasSeenWelcome: true,
      fullName: state.fullName ?? 'Tajaajilaa / አገልጋይ',
    );
  }

  Future<void> resetToFirstTimeUser() async {
    final prefs = await SharedPreferences.getInstance();

    await prefs.remove(_registeredKey);
    await prefs.remove(_welcomeKey);
    await prefs.remove(_fullNameKey);
    await prefs.remove(_emailKey);
    await prefs.remove(_phoneKey);

    state = const UserAuthState(isInitialized: true);
  }
}
