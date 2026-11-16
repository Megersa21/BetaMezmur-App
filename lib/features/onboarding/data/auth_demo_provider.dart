import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

class UserAuthState {
  final bool isInitialized;
  final bool isRegistered;
  final bool isSignedIn;
  final bool hasSeenWelcome;
  final String? fullName;
  final String? email;
  final String? phone;

  const UserAuthState({
    this.isInitialized = false,
    this.isRegistered = false,
    this.isSignedIn = false,
    this.hasSeenWelcome = false,
    this.fullName,
    this.email,
    this.phone,
  });

  UserAuthState copyWith({
    bool? isInitialized,
    bool? isRegistered,
    bool? isSignedIn,
    bool? hasSeenWelcome,
    String? fullName,
    String? email,
    String? phone,
    bool clearEmail = false,
    bool clearPhone = false,
  }) {
    return UserAuthState(
      isInitialized: isInitialized ?? this.isInitialized,
      isRegistered: isRegistered ?? this.isRegistered,
      isSignedIn: isSignedIn ?? this.isSignedIn,
      hasSeenWelcome: hasSeenWelcome ?? this.hasSeenWelcome,
      fullName: fullName ?? this.fullName,
      email: clearEmail ? null : email ?? this.email,
      phone: clearPhone ? null : phone ?? this.phone,
    );
  }
}

final authDemoProvider = NotifierProvider<AuthDemoNotifier, UserAuthState>(
  AuthDemoNotifier.new,
);

class AuthDemoNotifier extends Notifier<UserAuthState> {
  static const String _registeredKey = 'auth_is_registered';
  static const String _signedInKey = 'auth_is_signed_in';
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
        isSignedIn: prefs.getBool(_signedInKey) ?? false,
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

    final cleanName = fullName.trim();
    final cleanEmail = email?.trim();
    final cleanPhone = phone?.trim();

    await prefs.setBool(_registeredKey, true);
    await prefs.setBool(_signedInKey, true);
    await prefs.setString(_fullNameKey, cleanName);

    if (cleanEmail != null && cleanEmail.isNotEmpty) {
      await prefs.setString(_emailKey, cleanEmail);
    } else {
      await prefs.remove(_emailKey);
    }

    if (cleanPhone != null && cleanPhone.isNotEmpty) {
      await prefs.setString(_phoneKey, cleanPhone);
    } else {
      await prefs.remove(_phoneKey);
    }

    state = state.copyWith(
      isInitialized: true,
      isRegistered: true,
      isSignedIn: true,
      fullName: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      clearEmail: cleanEmail == null || cleanEmail.isEmpty,
      clearPhone: cleanPhone == null || cleanPhone.isEmpty,
    );
  }

  Future<void> updateUser({
    required String fullName,
    String? email,
    String? phone,
  }) async {
    final prefs = await SharedPreferences.getInstance();

    final cleanName = fullName.trim();
    final cleanEmail = email?.trim();
    final cleanPhone = phone?.trim();

    if (cleanName.isEmpty) {
      throw ArgumentError('Full name cannot be empty.');
    }

    await prefs.setString(_fullNameKey, cleanName);

    if (cleanEmail != null && cleanEmail.isNotEmpty) {
      await prefs.setString(_emailKey, cleanEmail);
    } else {
      await prefs.remove(_emailKey);
    }

    if (cleanPhone != null && cleanPhone.isNotEmpty) {
      await prefs.setString(_phoneKey, cleanPhone);
    } else {
      await prefs.remove(_phoneKey);
    }

    state = state.copyWith(
      fullName: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      clearEmail: cleanEmail == null || cleanEmail.isEmpty,
      clearPhone: cleanPhone == null || cleanPhone.isEmpty,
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
    await prefs.setBool(_signedInKey, true);
    await prefs.setBool(_welcomeKey, true);

    state = state.copyWith(
      isInitialized: true,
      isRegistered: true,
      isSignedIn: true,
      hasSeenWelcome: true,
      fullName: state.fullName ?? 'Tajaajilaa / አገልጋይ',
    );
  }

  // Sign out without deleting registration or profile information.
  Future<void> signOut() async {
    final prefs = await SharedPreferences.getInstance();

    await prefs.setBool(_signedInKey, false);

    state = state.copyWith(isSignedIn: false);
  }

  // Reset registration data for testing purposes.
  Future<void> resetToFirstTimeUser() async {
    final prefs = await SharedPreferences.getInstance();

    await prefs.remove(_registeredKey);
    await prefs.remove(_signedInKey);
    await prefs.remove(_welcomeKey);
    await prefs.remove(_fullNameKey);
    await prefs.remove(_emailKey);
    await prefs.remove(_phoneKey);

    state = const UserAuthState(isInitialized: true);
  }
}
