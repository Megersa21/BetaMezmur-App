
import 'package:dio/dio.dart';

class MobileAuthApi {
  MobileAuthApi({Dio? dio})
    : _dio =
          dio ??
          Dio(
            BaseOptions(
              baseUrl: 'https://betamezmur-app.onrender.com/api',
              connectTimeout: const Duration(seconds: 15),
              receiveTimeout: const Duration(seconds: 15),
              headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
              },
            ),
          );

  final Dio _dio;

  Future<Map<String, dynamic>> register({
    required String fullName,
    required String phone,
    required String password,
    String? email,
  }) async {
    try {
      final response = await _dio.post(
        '/auth/mobile/register',
        data: {
          'fullName': fullName.trim(),
          'phone': phone.trim(),
          'password': password,
          if (email != null && email.trim().isNotEmpty) 'email': email.trim(),
        },
      );

      return Map<String, dynamic>.from(response.data as Map);
    } on DioException catch (error) {
      throw _getErrorMessage(error);
    }
  }

  Future<Map<String, dynamic>> login({
    required String phone,
    required String password,
  }) async {
    try {
      final response = await _dio.post(
        '/auth/mobile/login',
        data: {'phone': phone.trim(), 'password': password},
      );

      return Map<String, dynamic>.from(response.data as Map);
    } on DioException catch (error) {
      throw _getErrorMessage(error);
    }
  }

  Future<Map<String, dynamic>> resetPassword({
    required String fullName,
    required String phone,
    required String newPassword,
  }) async {
    try {
      final response = await _dio.post(
        '/auth/mobile/reset-password',
        data: {
          'fullName': fullName.trim(),
          'phone': phone.trim(),
          'newPassword': newPassword,
        },
      );

      return Map<String, dynamic>.from(response.data as Map);
    } on DioException catch (error) {
      throw _getErrorMessage(error);
    }
  }

  Future<Map<String, dynamic>> refresh(String refreshToken) async {
    try {
      final response = await _dio.post(
        '/auth/refresh',
        data: {'refreshToken': refreshToken},
      );

      return Map<String, dynamic>.from(response.data as Map);
    } on DioException catch (error) {
      throw _getErrorMessage(error);
    }
  }

  Future<Map<String, dynamic>> updateProfile({
    required String accessToken,
    required String fullName,
    required String phone,
    String? email,
  }) async {
    try {
      final response = await _dio.put(
        '/auth/mobile/profile',
        options: Options(headers: {'Authorization': 'Bearer $accessToken'}),
        data: {
          'fullName': fullName.trim(),
          'phone': phone.trim(),
          'email': email?.trim() ?? '',
        },
      );

      return Map<String, dynamic>.from(response.data as Map);
    } on DioException catch (error) {
      throw _getErrorMessage(error);
    }
  }

  Future<void> logout(String refreshToken) async {
    try {
      await _dio.post('/auth/logout', data: {'refreshToken': refreshToken});
    } on DioException catch (error) {
      throw _getErrorMessage(error);
    }
  }

  String _getErrorMessage(DioException error) {
    final responseData = error.response?.data;

    if (responseData is Map) {
      final message = responseData['message'];

      if (message is String && message.isNotEmpty) {
        return message;
      }

      final errors = responseData['errors'];

      if (errors is List && errors.isNotEmpty) {
        final firstError = errors.first;

        if (firstError is Map && firstError['message'] is String) {
          return firstError['message'] as String;
        }
      }
    }

    if (error.type == DioExceptionType.connectionTimeout ||
        error.type == DioExceptionType.receiveTimeout) {
      return 'The connection timed out. Please try again.';
    }

    if (error.type == DioExceptionType.connectionError) {
      return 'Cannot connect to the server. Please check your connection.';
    }

    return 'Something went wrong. Please try again.';
  }
}

