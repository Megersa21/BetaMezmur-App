
import 'package:dio/dio.dart';

class ContentApiClient {
  ContentApiClient({Dio? dio})
    : _dio =
          dio ??
          Dio(
            BaseOptions(
              baseUrl: 'https://betamezmur-app.onrender.com/api',
              connectTimeout: const Duration(seconds: 15),
              receiveTimeout: const Duration(seconds: 30),
              headers: {'Accept': 'application/json'},
            ),
          );

  final Dio _dio;

  Future<Map<String, dynamic>> getSnapshot() async {
    final response = await _dio.get('/sync');
    return Map<String, dynamic>.from(response.data as Map);
  }

  Future<Map<String, dynamic>> getChanges(int cursor) async {
    final response = await _dio.get(
      '/sync',
      queryParameters: {'cursor': cursor},
    );

    return Map<String, dynamic>.from(response.data as Map);
  }
}

