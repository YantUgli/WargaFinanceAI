import 'dart:convert';

import 'package:dio/dio.dart';

import '../models/chat_parse_result.dart';

// Service untuk memanggil backend Chat AI (Next.js) lewat dio.
// Endpoint: POST {baseUrl}/api/chat  body: { message, history }.
// Respons JSON: { deskripsi, nominal, tipe, kategori, tanggal, reply }.
// Jika gagal (timeout/jaringan/error), method ini melempar exception
// sehingga pemanggil dapat beralih ke parser lokal (offline).
class AiService {
  final Dio _dio;

  AiService()
      : _dio = Dio(
          BaseOptions(
            connectTimeout: const Duration(seconds: 8),
            receiveTimeout: const Duration(seconds: 12),
            headers: {'Content-Type': 'application/json'},
          ),
        );

  Future<ChatParseResult> parse({
    required String baseUrl,
    required String message,
  }) async {
    final url = '${_trimSlash(baseUrl)}/api/chat';

    final res = await _dio.post(
      url,
      data: {
        'message': message,
        // Backend tidak memakai history, tapi tetap dikirim agar bentuk cocok.
        'history': <dynamic>[],
      },
    );

    final data = res.data;

    // dio biasanya sudah men-decode JSON menjadi Map.
    if (data is Map<String, dynamic>) {
      if (data['error'] != null) {
        throw Exception(data['error'].toString());
      }
      return ChatParseResult.fromJson(data);
    }

    // Cadangan bila respons berupa String JSON.
    if (data is String && data.trim().isNotEmpty) {
      final decoded = jsonDecode(data) as Map<String, dynamic>;
      return ChatParseResult.fromJson(decoded);
    }

    throw Exception('Respons server tidak dikenali');
  }

  String _trimSlash(String url) =>
      url.endsWith('/') ? url.substring(0, url.length - 1) : url;
}
