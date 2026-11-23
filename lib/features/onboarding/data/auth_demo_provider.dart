import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../../data/remote/anonymous_user_api.dart';

class UserAuthState {
  final bool isInitialized;
  final bool isRegistered;
  final bool isSignedIn;
  final bool hasSeenWelcome;

  final String? fullName;
  final String? phoneNumber;
  final String? email;
  final String? accessToken;
  final String? refreshToken;
  final String? registrationError;

  const UserAuthState({
    this.isInitialized = false,
    this.isRegistered = false,
    this.isSignedIn = false,
    this.hasSeenWelcome = false,
    this.fullName,
    this.phoneNumber,
    this.email,
    this.accessToken,
    this.refreshToken,
    this.registrationError,
  });

  UserAuthState copyWith({
    bool? isInitialized,
    bool? isRegistered,
    bool? isSignedIn,
    bool? hasSeenWelcome,
    String? fullName,
    String? phoneNumber,

    String? email,
    bool clearEmail = false,
    String? accessToken,
    String? refreshToken,
    String? registrationError,
    bool clearRegistrationError = false,
  }) {
    return UserAuthState(
      isInitialized: isInitialized ?? this.isInitialized,
      isRegistered: isRegistered ?? this.isRegistered,
      isSignedIn: isSignedIn ?? this.isSignedIn,
      hasSeenWelcome: hasSeenWelcome ?? this.hasSeenWelcome,
      fullName: fullName ?? this.fullName,
      phoneNumber: phoneNumber ?? this.phoneNumber,
      email: clearEmail ? null : email ?? this.email,
      accessToken: accessToken ?? this.accessToken,
      refreshToken: refreshToken ?? this.refreshToken,
      registrationError: clearRegistrationError
          ? null
          : registrationError ?? this.registrationError,
    );
  }
}

final authDemoProvider = NotifierProvider<AuthDemoNotifier, UserAuthState>(
  AuthDemoNotifier.new,
);

class AuthDemoNotifier extends Notifier<UserAuthState> {
  static const String _welcomeKey = 'auth_has_seen_welcome';
  static const String _registeredKey = 'auth_is_registered';

  static const String _fullNameKey = 'auth_user_fullname';
  static const String _phoneKey = 'auth_user_phone';
  static const String _emailKey = 'auth_user_email';

  static const String _accessTokenKey = 'auth_access_token';
  static const String _refreshTokenKey = 'auth_refresh_token';

  final AnonymousUserApi _api = AnonymousUserApi();

  @override
  UserAuthState build() {
    _loadState();
    return const UserAuthState();
  }

  Future<void> _loadState() async {
    try {
      final prefs = await SharedPreferences.getInstance();

      if (!ref.mounted) return;

      final accessToken = prefs.getString(_accessTokenKey);
      final refreshToken = prefs.getString(_refreshTokenKey);

      final isSignedIn =
          accessToken != null &&
          accessToken.isNotEmpty &&
          refreshToken != null &&
          refreshToken.isNotEmpty;

      state = UserAuthState(
        isInitialized: true,
        isRegistered: prefs.getBool(_registeredKey) ?? false,
        isSignedIn: isSignedIn,
        hasSeenWelcome: prefs.getBool(_welcomeKey) ?? false,
        fullName: prefs.getString(_fullNameKey),
        phoneNumber: prefs.getString(_phoneKey),
        email: prefs.getString(_emailKey),
        accessToken: accessToken,
        refreshToken: refreshToken,
      );
    } catch (error) {
      if (!ref.mounted) return;

      state = UserAuthState(
        isInitialized: true,
        registrationError: error.toString(),
      );
    }
  }

  Future<void> registerMobileUser({
    required String fullName,
    required String phone,
    required String password,
    String? email,
  }) async {
    await _authenticate(
      request: () => _api.register(
        fullName: fullName,
        phone: phone,
        password: password,
        email: email,
      ),
      fullName: fullName,
      phone: phone,
      email: email,
    );
  }

  Future<void> loginMobileUser({
    required String phone,
    required String password,
  }) async {
    await _authenticate(
      request: () => _api.login(phone: phone, password: password),
      phone: phone,
    );
  }

  Future<void> resetMobileUserPassword({
    required String fullName,
    required String phone,
    required String newPassword,
  }) async {
    state = state.copyWith(clearRegistrationError: true);

    try {
      final response = await _api.resetPassword(
        fullName: fullName,
        phone: phone,
        newPassword: newPassword,
      );

      if (response['success'] != true) {
        throw Exception(
          response['message'] ?? 'Unable to reset your password.',
        );
      }

      // If a session exists locally, clear it because the backend
      // has revoked the user's existing refresh-token sessions.
      if (state.isSignedIn) {
        await _clearSession();
      }

      if (!ref.mounted) return;

      state = state.copyWith(clearRegistrationError: true);
    } catch (error) {
      if (ref.mounted) {
        state = state.copyWith(
          registrationError: error.toString().replaceFirst('Exception: ', ''),
        );
      }

      rethrow;
    }
  }

  Future<void> _authenticate({
    required Future<Map<String, dynamic>> Function() request,
    String? fullName,
    required String phone,
    String? email,
  }) async {
    state = state.copyWith(isInitialized: true, clearRegistrationError: true);

    try {
      final response = await request();

      if (response['success'] != true || response['data'] is! Map) {
        throw Exception(response['message'] ?? 'Authentication failed.');
      }

      final data = Map<String, dynamic>.from(response['data'] as Map);

      final accessToken = data['accessToken'];
      final refreshToken = data['refreshToken'];
      final userData = data['user'];

      if (accessToken is! String ||
          accessToken.isEmpty ||
          refreshToken is! String ||
          refreshToken.isEmpty) {
        throw Exception(
          'The server returned an invalid authentication session.',
        );
      }

      final user = userData is Map
          ? Map<String, dynamic>.from(userData)
          : <String, dynamic>{};

      final savedFullName = user['fullName'] as String? ?? fullName;
      final savedPhone = user['phoneNumber'] as String? ?? phone;
      final savedEmail = user['email'] as String? ?? email;

      final prefs = await SharedPreferences.getInstance();

      await prefs.setBool(_registeredKey, true);
      await prefs.setString(_accessTokenKey, accessToken);
      await prefs.setString(_refreshTokenKey, refreshToken);

      if (savedFullName != null) {
        await prefs.setString(_fullNameKey, savedFullName);
      }

      await prefs.setString(_phoneKey, savedPhone);

      if (savedEmail != null && savedEmail.isNotEmpty) {
        await prefs.setString(_emailKey, savedEmail);
      } else {
        await prefs.remove(_emailKey);
      }

      if (!ref.mounted) return;

      state = UserAuthState(
        isInitialized: true,
        isRegistered: true,
        isSignedIn: true,
        hasSeenWelcome: state.hasSeenWelcome,
        fullName: savedFullName,
        phoneNumber: savedPhone,
        email: savedEmail,
        accessToken: accessToken,
        refreshToken: refreshToken,
      );
    } catch (error) {
      if (ref.mounted) {
        state = state.copyWith(
          isInitialized: true,
          registrationError: error.toString().replaceFirst('Exception: ', ''),
        );
      }

      rethrow;
    }
  }

  Future<void> updateMobileUserProfile({
    required String fullName,
    required String phone,
    String? email,
  }) async {
    final accessToken = state.accessToken;

    if (!state.isSignedIn || accessToken == null || accessToken.isEmpty) {
      throw Exception('Please log in again to update your profile.');
    }

    state = state.copyWith(clearRegistrationError: true);

    try {
      final response = await _api.updateProfile(
        accessToken: accessToken,
        fullName: fullName,
        phone: phone,
        email: email,
      );

      if (response['success'] != true || response['data'] is! Map) {
        throw Exception(
          response['message'] ?? 'Unable to update your profile.',
        );
      }

      final data = Map<String, dynamic>.from(response['data'] as Map);
      final userData = data['user'];

      if (userData is! Map) {
        throw Exception('The server returned invalid profile information.');
      }

      final user = Map<String, dynamic>.from(userData);

      final savedFullName = user['fullName'] as String? ?? fullName.trim();

      final savedPhone = user['phoneNumber'] as String? ?? phone.trim();

      final returnedEmail = user['email'] as String?;
      final savedEmail = returnedEmail?.trim().isNotEmpty == true
          ? returnedEmail!.trim()
          : null;

      final prefs = await SharedPreferences.getInstance();

      await prefs.setString(_fullNameKey, savedFullName);
      await prefs.setString(_phoneKey, savedPhone);

      if (savedEmail != null) {
        await prefs.setString(_emailKey, savedEmail);
      } else {
        await prefs.remove(_emailKey);
      }

      if (!ref.mounted) return;

      state = state.copyWith(
        fullName: savedFullName,
        phoneNumber: savedPhone,
        email: savedEmail,
        clearEmail: savedEmail == null,
        clearRegistrationError: true,
      );
    } catch (error) {
      if (ref.mounted) {
        state = state.copyWith(
          registrationError: error.toString().replaceFirst('Exception: ', ''),
        );
      }

      rethrow;
    }
  }

  Future<void> refreshSession() async {
    final token = state.refreshToken;

    if (token == null || token.isEmpty) {
      throw Exception('Please log in again.');
    }

    try {
      final response = await _api.refresh(token);

      if (response['success'] != true || response['data'] is! Map) {
        throw Exception('Unable to refresh your session.');
      }

      final data = Map<String, dynamic>.from(response['data'] as Map);

      final accessToken = data['accessToken'];
      final refreshToken = data['refreshToken'];

      if (accessToken is! String ||
          accessToken.isEmpty ||
          refreshToken is! String ||
          refreshToken.isEmpty) {
        throw Exception('The server returned an invalid session.');
      }

      final prefs = await SharedPreferences.getInstance();

      await prefs.setString(_accessTokenKey, accessToken);
      await prefs.setString(_refreshTokenKey, refreshToken);

      if (!ref.mounted) return;

      state = state.copyWith(
        isSignedIn: true,
        accessToken: accessToken,
        refreshToken: refreshToken,
      );
    } catch (error) {
      await _clearSession();
      rethrow;
    }
  }

  Future<void> logout() async {
    final token = state.refreshToken;

    try {
      if (token != null && token.isNotEmpty) {
        await _api.logout(token);
      }
    } finally {
      // Preserve registration information.
      // Only the authentication session is cleared.
      await _clearSession();
    }
  }

  Future<void> _clearSession({bool clearRegistration = false}) async {
    final prefs = await SharedPreferences.getInstance();

    await prefs.remove(_accessTokenKey);
    await prefs.remove(_refreshTokenKey);

    if (clearRegistration) {
      await prefs.remove(_registeredKey);
      await prefs.remove(_fullNameKey);
      await prefs.remove(_phoneKey);
      await prefs.remove(_emailKey);
    }

    if (!ref.mounted) return;

    state = UserAuthState(
      isInitialized: true,
      isRegistered: clearRegistration ? false : state.isRegistered,
      isSignedIn: false,
      hasSeenWelcome: state.hasSeenWelcome,
      fullName: clearRegistration ? null : state.fullName,
      phoneNumber: clearRegistration ? null : state.phoneNumber,
      email: clearRegistration ? null : state.email,
    );
  }

  Future<void> markWelcomeSeen() async {
    final prefs = await SharedPreferences.getInstance();

    await prefs.setBool(_welcomeKey, true);

    if (!ref.mounted) return;

    state = state.copyWith(hasSeenWelcome: true);
  }

  Future<void> continueAsReturningUser() async {
    await markWelcomeSeen();
  }

  Future<void> resetToFirstTimeUser() async {
    final prefs = await SharedPreferences.getInstance();

    await prefs.remove(_welcomeKey);

    await _clearSession(clearRegistration: true);

    if (!ref.mounted) return;

    state = const UserAuthState(isInitialized: true);
  }
}
