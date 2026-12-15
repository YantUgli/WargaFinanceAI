import 'dart:convert';

// Education content shared with the web app. The JSON is a bundled copy of
// frontend/content/education.json; see scripts/check-content-sync.mjs.

class SubMateri {
  const SubMateri({
    required this.title,
    required this.shortIntro,
    required this.body,
  });

  final String title;
  final String shortIntro;
  final String body;

  factory SubMateri.fromJson(Map<String, dynamic> json) => SubMateri(
    title: json['title'] as String,
    shortIntro: json['shortIntro'] as String,
    body: json['body'] as String,
  );
}

// The worked warung case, answered as a one-question quiz.
class PracticeScenario {
  const PracticeScenario({
    required this.title,
    required this.instructions,
    required this.question,
    required this.options,
    required this.correctIndex,
    required this.explanation,
  });

  final String title;
  final String instructions;
  final String question;
  final List<String> options;
  final int correctIndex;
  final String explanation;

  factory PracticeScenario.fromJson(Map<String, dynamic> json) =>
      PracticeScenario(
        title: json['title'] as String,
        instructions: json['instructions'] as String,
        question: json['question'] as String,
        options: List<String>.from(json['options'] as List),
        correctIndex: json['correctIndex'] as int,
        explanation: json['explanation'] as String,
      );
}

class EducationModule {
  const EducationModule({
    required this.id,
    required this.title,
    required this.badgeName,
    required this.duration,
    required this.description,
    required this.shortDescription,
    required this.difficulty,
    required this.subMateris,
    required this.targetCapaian,
    required this.learningPath,
    required this.practiceScenario,
    this.youtubeId,
    this.youtubeTitle,
  });

  final String id;
  final String title;
  final String badgeName;
  final String duration;
  final String description;
  final String shortDescription;
  final String difficulty; // Pemula | Menengah | Lanjutan
  final List<SubMateri> subMateris;
  final List<String> targetCapaian;
  final List<String> learningPath;
  final PracticeScenario practiceScenario;
  final String? youtubeId;
  final String? youtubeTitle;

  // Some ids in the shared file carry a share query ("abc?si=..."). Only the
  // part before "?" is the video id.
  Uri? get youtubeUri {
    final raw = youtubeId;
    if (raw == null || raw.isEmpty) return null;
    final id = raw.split('?').first;
    if (id.isEmpty) return null;
    return Uri.https('www.youtube.com', '/watch', {'v': id});
  }

  factory EducationModule.fromJson(Map<String, dynamic> json) =>
      EducationModule(
        id: json['id'] as String,
        title: json['title'] as String,
        badgeName: json['badgeName'] as String,
        duration: json['duration'] as String,
        description: json['description'] as String,
        shortDescription: json['shortDescription'] as String,
        difficulty: json['difficulty'] as String,
        subMateris: [
          for (final s in json['subMateris'] as List)
            SubMateri.fromJson(s as Map<String, dynamic>),
        ],
        targetCapaian: List<String>.from(json['targetCapaian'] as List),
        learningPath: List<String>.from(json['learningPath'] as List),
        practiceScenario: PracticeScenario.fromJson(
          json['practiceScenario'] as Map<String, dynamic>,
        ),
        youtubeId: json['youtubeId'] as String?,
        youtubeTitle: json['youtubeTitle'] as String?,
      );

  // Parses the whole file (a JSON array of modules).
  static List<EducationModule> parseList(String source) {
    final data = jsonDecode(source) as List;
    return [
      for (final m in data) EducationModule.fromJson(m as Map<String, dynamic>),
    ];
  }
}
