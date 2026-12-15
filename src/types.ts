import type { ImposterCategoryId } from './data/imposterWords.ts';

export type GameType = 'mafia' | 'imposter';

export type RoleType = 'mafia' | 'doctor' | 'detective' | 'citizen';

export type ImposterRoleType = 'insider' | 'imposter';

export type MafiaClueMode = 'standard' | 'double' | 'none';

export type GamePhase =
  | 'lobby'
  | 'reveal'
  | 'night'
  | 'hints'
  | 'day'
  | 'voting'
  | 'imposter_guess'
  | 'gameover';

export interface PublicUser {
  username: string;
  displayName: string;
  avatar: string;
  friends: string[];
  lastUsernameChange: number;
  online?: boolean;
}

export interface SearchUserItem {
  username: string;
  displayName: string;
  avatar: string;
  isFriend: boolean;
  online: boolean;
}

export interface PlayerBehaviorSummary {
  spokeThisRound: boolean;
  chatCount: number;
  lastVoteAction: 'none' | 'skipped' | 'voted_innocent' | 'voted_mafia' | 'voted_imposter' | 'voted_insider';
  lastVoteTargetName: string | null;
}

export interface RoomPlayer {
  username: string;
  displayName: string;
  avatar: string;
  seatNumber: number;
  isHost: boolean;
  online: boolean;
  alive: boolean;
  micActive: boolean;
  hasActed: boolean;
  hasVoted: boolean;
  hasSubmittedHint: boolean;
  behavior: PlayerBehaviorSummary;
  role?: RoleType; // Populated at gameover in Mafia
  imposterRole?: ImposterRoleType; // Populated at gameover in Imposter
}

export interface ChatMessage {
  id: string;
  senderUsername: string;
  senderName: string;
  senderAvatar: string;
  text: string;
  timestamp: number;
  channel: 'room' | 'mafia' | 'spectator' | 'system';
}

export interface DirectMessage {
  id: string;
  from: string;
  to: string;
  text: string;
  timestamp: number;
}

export interface DetectiveClue {
  targetUsername: string;
  targetName: string;
  isMafia: boolean;
  round: number;
}

export interface DawnClue {
  id: string;
  round: number;
  title: string;
  text: string;
  edited?: boolean;
  isCustom?: boolean;
}

export interface VoteDetailRecord {
  voterUsername: string;
  voterName: string;
  targetUsername: string; // username or 'skip'
  targetName: string;
}

export interface VotingRoundHistory {
  round: number;
  outcomeText: string;
  votes: VoteDetailRecord[];
}

export interface PlayerAccusation {
  id: string;
  accuserUsername: string;
  accuserName: string;
  targetUsername: string;
  targetName: string;
  reason: string;
  timestamp: number;
}

export interface ImposterHintEntry {
  username: string;
  displayName: string;
  text: string;
  viaVoice: boolean;
  round: number;
}

export interface RoomStatePayload {
  code: string;
  gameType: GameType;
  hostUsername: string;
  phase: GamePhase;
  round: number;
  timerSeconds: number;
  phaseEndsAt: number | null;
  lastEventText: string;
  winner: 'mafia' | 'town' | 'insiders' | 'imposter' | null;
  players: RoomPlayer[];
  votesSummary: Record<string, number>;
  skipVotes: number;
  roomMessages: ChatMessage[];
  // Mafia deduction, clues & history
  mafiaClueMode: MafiaClueMode;
  dawnClues: DawnClue[];
  voteHistory: VotingRoundHistory[];
  accusations: PlayerAccusation[];
  // Imposter config & public state
  imposterCategory: ImposterCategoryId;
  activeCategoryLabel: string;
  imposterCountSetting: 1 | 2;
  imposterHints: ImposterHintEntry[];
  imposterPrompt: string;
  imposterGuessOptions: string[];
  imposterGuessedWord: string | null;
  secretWordRevealed: string | null;
  caughtImposterName: string | null;
}

export interface PrivateGameStatePayload {
  // Mafia private state
  role: RoleType | null;
  mafiaTeammates: string[];
  mafiaVotes: Record<string, string>;
  nightChoice: string | null;
  detectiveClues: DetectiveClue[];
  mafiaMessages: ChatMessage[];
  // Imposter private state
  imposterRole: ImposterRoleType | null;
  secretWord: string | null;
  imposterTeammates: string[];
  myHintSubmitted: boolean;
  myHintText: string | null;
  // Shared
  dayVoteChoice: string | null;
  spectatorMessages: ChatMessage[];
  deathReason: string | null;
}

export const ACCUSE_REASONS_MAFIA: string[] = [
  'صامت وما يشارك بالنقاش',
  'يتكلم كثير ويحاول يشتّت',
  'ينطبق عليه الدليل الجنائي',
  'صوّت ضد لاعب بريء',
  'تخطّى التصويت بشكل مريب',
  'دفاعه متناقض أو متوتر',
];

export const ACCUSE_REASONS_IMPOSTER: string[] = [
  'تلميحه عام وبعيد عن الكلمة',
  'متردد أو يقلّد تلميحات غيره',
  'صامت وما يشارك بالنقاش',
  'يحاول يغيّر الموضوع',
  'صوّت بشكل غريب ومريب',
  'إجابته عن السؤال ما تقنع',
];

export const ROLE_META: Record<
  RoleType,
  {
    title: string;
    english: string;
    description: string;
    image: string;
    accentColor: string;
    badgeBg: string;
  }
> = {
  mafia: {
    title: 'المافيا',
    english: 'MAFIA',
    description: 'اعمل سراً مع فريقك لتصفية أهل المدينة ليلاً دون أن يكشفك أحد نهاراً.',
    image: '/src/assets/images/role_mafia_1797334150750.jpg',
    accentColor: '#E84855',
    badgeBg: 'bg-[#E84855]/20 border-[#E84855] text-[#FFD4D8]',
  },
  doctor: {
    title: 'الطبيب',
    english: 'DOCTOR',
    description: 'اختر شخصاً كل ليلة لحمايته من هجوم المافيا، ويمكنك حماية نفسك أيضاً.',
    image: '/src/assets/images/role_doctor_1797334151670.jpg',
    accentColor: '#C4B5FD',
    badgeBg: 'bg-[#7C5DFA]/25 border-[#B79CED] text-[#EDE5FF]',
  },
  detective: {
    title: 'المحقق',
    english: 'DETECTIVE',
    description: 'افحص هوية لاعب واحد كل ليلة لتعرف إن كان من المافيا أم بريئاً.',
    image: '/src/assets/images/role_detective_1797334152127.jpg',
    accentColor: '#F4A922',
    badgeBg: 'bg-[#F4A922]/20 border-[#F4A922] text-[#FFE4AD]',
  },
  citizen: {
    title: 'المواطن',
    english: 'CITIZEN',
    description: 'استمع للنقاش، حلل الأدلة الجنائية وسلوك اللاعبين، وصوّت لكشف المافيا.',
    image: '/src/assets/images/role_citizen_1797334151202.jpg',
    accentColor: '#FAF3E3',
    badgeBg: 'bg-[#4B3573]/60 border-[#8C70BD] text-[#FAF3E3]',
  },
};

export const IMPOSTER_ROLE_META: Record<
  ImposterRoleType,
  {
    title: string;
    english: string;
    description: string;
    image: string;
    badgeBg: string;
  }
> = {
  insider: {
    title: 'داخل السالفة',
    english: 'INSIDER',
    description: 'أنت تعرف الكلمة السرية! أعطِ تلميحاً ذكياً لا يكشفها لبرا السالفة، واكتشف من يتصنّع المعرفة.',
    image: '/src/assets/images/role_insider_1797339583364.jpg',
    badgeBg: 'bg-[#F4A922]/20 border-[#F4A922] text-[#FFE4AD]',
  },
  imposter: {
    title: 'برا السالفة',
    english: 'IMPOSTER',
    description: 'أنت ما تعرف الكلمة السرية! استنتجها من تلميحاتهم وموّه عليهم، ولو كشفوك حاول تخمين الكلمة.',
    image: '/src/assets/images/role_imposter_1797339583569.jpg',
    badgeBg: 'bg-[#E84855]/20 border-[#E84855] text-[#FFD4D8]',
  },
};

export const APP_LOGO_SRC = '/src/assets/images/suspect_purple_gold_logo_1797346389993.jpg';
