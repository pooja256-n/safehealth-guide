import type { LanguageCode } from "../languages";

export interface HealthTopicContent {
  id: string;
  title: string;
  summary: string;
  points: string[];
  whenToSeeDoctor: string;
  sourceNote: string;
}

export interface AppStrings {
  langCode: LanguageCode;
  appName: string;
  appTagline: string;
  disclaimerShort: string;
  disclaimerFull: string;
  uncertainMessage: string;
  privacyNoticeTitle: string;
  privacyNoticeBody: string;
  nav: {
    back: string;
    home: string;
    changeLanguage: string;
  };
  voiceBar: {
    play: string;
    repeat: string;
    stop: string;
    speedLabel: string;
    speakingNow: string;
    speechUnavailable: string;
    languageVoiceMissing: string;
    tapToHear: string;
  };
  consent: {
    title: string;
    body: string;
    bulletNoBackground: string;
    bulletNoStorage: string;
    bulletManualControl: string;
    allowButton: string;
    useTextInstead: string;
  };
  welcome: {
    greeting: string;
    subtitle: string;
    instruction: string;
    spokenWelcome: string;
    startButton: string;
  };
  languageSelect: {
    title: string;
    instruction: string;
    spokenIntro: string;
    listenButton: string;
    stopListeningButton: string;
    listeningStatus: string;
    micReadyStatus: string;
    micUnavailableStatus: string;
    micDeniedStatus: string;
    notUnderstood: string;
    heardPrefix: string;
    readAllButton: string;
  };
  languageConfirm: {
    question: string;
    yesLabel: string;
    noLabel: string;
    yesHint: string;
    noHint: string;
    spokenPrompt: string;
    speakAnswerButton: string;
  };
  home: {
    title: string;
    subtitle: string;
    spokenMenu: string;
    talkOptionTitle: string;
    talkOptionDesc: string;
    infoOptionTitle: string;
    infoOptionDesc: string;
    emergencyOptionTitle: string;
    emergencyOptionDesc: string;
  };
  consultation: {
    title: string;
    initialQuestion: string;
    speakButton: string;
    stopSpeakingInput: string;
    cancelInput: string;
    listeningNow: string;
    transcribingAudio: string;
    checkingSafely: string;
    heardTitle: string;
    confirmQuestion: string;
    confirmSpokenSuffix: string;
    yesCorrect: string;
    noRepeat: string;
    repeatPrompt: string;
    typeFallbackToggle: string;
    typePlaceholder: string;
    submitTypedButton: string;
    stepLabel: string;
    guidanceTitle: string;
    possibleCausesHeading: string;
    safeSelfCareHeading: string;
    whenToSeeDoctorHeading: string;
    warningSignsHeading: string;
    sourcesNoteHeading: string;
    fallbackBanner: string;
    startNewButton: string;
    micPermissionHelp: string;
    speechUnsupportedHelp: string;
    noSpeechHeard: string;
    privacyInline: string;
  };
  emergency: {
    badge: string;
    title: string;
    subtitle: string;
    spokenWarning: string;
    call112: string;
    call108: string;
    immediateStepsTitle: string;
    immediateSteps: string[];
    warningSignsTitle: string;
    warningSigns: string[];
    detectedPrefix: string;
  };
  healthInfo: {
    title: string;
    subtitle: string;
    readAloudTopic: string;
    whenToVisitLabel: string;
    sourceLabel: string;
    topics: HealthTopicContent[];
  };
}