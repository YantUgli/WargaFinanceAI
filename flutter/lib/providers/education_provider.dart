import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../models/education_module.dart';

// Belajar: the bundled modules plus which quizzes the logged-in user has
// passed. Content is read from an asset (the app is offline-first); progress
// is a list of module ids in shared_preferences, keyed by the user's email
// like the web app's per-account storage.
class EducationProvider extends ChangeNotifier {
  EducationProvider(this._prefs, {AssetBundle? bundle})
    : _bundle = bundle ?? rootBundle;

  static const assetPath = 'assets/content/education.json';
  static const _kPrefix = 'edu_quizzes::';

  final SharedPreferences _prefs;
  final AssetBundle _bundle;

  List<EducationModule> _modules = const [];
  List<EducationModule> get modules => _modules;

  bool _isLoading = true;
  bool get isLoading => _isLoading;

  String? _error;
  String? get error => _error;

  String? _email;
  Set<String> _done = <String>{};

  Future<void> loadModules() async {
    _isLoading = true;
    _error = null;
    notifyListeners();
    try {
      _modules = EducationModule.parseList(
        await _bundle.loadString(assetPath),
      );
    } catch (e) {
      _error = 'Materi belajar belum bisa dibuka.';
      if (kDebugMode) debugPrint('EducationProvider.loadModules: $e');
    }
    _isLoading = false;
    notifyListeners();
  }

  // Called when the logged-in user changes. Synchronous and silent (no
  // notify): it runs while the widget tree builds, before the tab reads it.
  void bindUser(String? email) {
    final key = email?.trim().toLowerCase();
    if (key == _email) return;
    _email = key;
    _done = key == null
        ? <String>{}
        : (_prefs.getStringList('$_kPrefix$key') ?? const <String>[]).toSet();
  }

  bool isDone(String moduleId) => _done.contains(moduleId);

  int get doneCount => _modules.where((m) => _done.contains(m.id)).length;

  Future<void> markDone(String moduleId) async {
    final key = _email;
    if (key == null || _done.contains(moduleId)) return;
    _done = {..._done, moduleId};
    notifyListeners();
    await _prefs.setStringList('$_kPrefix$key', _done.toList());
  }
}
