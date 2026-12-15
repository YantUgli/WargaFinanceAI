export interface SubMateri {
  title: string;
  shortIntro: string;
  body: string;
}

export interface PracticeScenario {
  title: string;
  instructions: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Module {
  id: string;
  title: string;
  badgeName: string;
  duration: string;
  description: string;
  shortDescription: string;
  difficulty: "Pemula" | "Menengah" | "Lanjutan";
  subMateris: SubMateri[];
  targetCapaian: string[];
  learningPath: string[];
  youtubeId?: string;
  youtubeTitle?: string;
  practiceScenario: PracticeScenario;
}
