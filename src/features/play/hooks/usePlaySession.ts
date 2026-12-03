import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AppState } from "react-native";

import useGoToMap from "@/features/play/hooks/useGoToMap";
import { sfx } from "@/services/audio";
import type { BadgeDef } from "@/data/badges";
import type { LevelDef } from "@/data/levels";
import type { LevelDraft } from "@/types/domain";
import type { ChildProfile } from "@/types/models";
import { announce, answerAnnouncement, levelDoneAnnouncement } from "@/services/a11y";
import { reports } from "@/services/reports";
import { actions, draftKey, getAppState, useScreenTimeRemaining, type LevelCompletion } from "@/state/store";

const HIGH_FIVE_HERO = "high-five-hero";
const HERO_POP_MS = 3200;

function subscribeAppState(onChange: () => void) {
  const sub = AppState.addEventListener("change", onChange);
  return () => sub.remove();
}
const isBackgrounded = () => AppState.currentState !== "active" && AppState.currentState != null;

export function usePlaySession(profile: ChildProfile, level: LevelDef) {
  const backgrounded = useSyncExternalStore(subscribeAppState, isBackgrounded);
  const secondsLeft = useScreenTimeRemaining();
  const goToMap = useGoToMap();

  const isQuest = level.kind === "quest";
  const profileId = profile.id;
  const levelNumber = level.number;

  const key = draftKey(level.grade, level.number);
  const [saved] = useState(() => profile.drafts?.[key]);

  const [palActive, setPalActive] = useState(saved?.pal ?? false);
  const engagePal = useCallback(() => setPalActive(true), []);

  const openedAt = useRef(0);
  useEffect(() => {
    openedAt.current = Date.now();
  }, []);
  const palRef = useRef(palActive);
  const helpedRef = useRef(palActive);
  useEffect(() => {
    palRef.current = palActive;
    if (palActive) helpedRef.current = true;
  }, [palActive]);
  const grade = level.grade;
  /** When the last wrong answer was given, so the play area can show a "Not quite" message for it. */
  const [missedAt, setMissedAt] = useState<number | null>(null);
  const handleAttempt = useCallback(
    ({ target, answer, correct, revealed }: { target: number; answer: number; correct: boolean; revealed?: boolean }) => {
      actions.logAttempt(profileId, { grade, level: levelNumber, target, answer, correct, ms: Date.now() - openedAt.current, pal: palRef.current, at: Date.now() });
      if (revealed) return;
      announce(answerAnnouncement(correct, answer));
      if (!correct) setMissedAt(Date.now());
    },
    [profileId, grade, levelNumber],
  );

  useEffect(() => {
    if (palActive) sfx.palShimmer();
  }, [palActive]);

  const questChimeRef = useRef(false);
  useEffect(() => {
    if (!isQuest || questChimeRef.current) return;
    questChimeRef.current = true;
    sfx.pause();
  }, [isQuest]);

  const boardRef = useRef<LevelDraft | null>(null);
  const handleDraft = useCallback((board: LevelDraft) => {
    boardRef.current = board;
  }, []);

  const completedRef = useRef(false);
  const [completion, setCompletion] = useState<LevelCompletion | null>(null);
  const handleComplete = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    const result = actions.completeLevel(profileId, levelNumber, (Date.now() - openedAt.current) / 1000, boardRef.current ? { misses: boardRef.current.misses, helped: helpedRef.current } : undefined);
    setCompletion(result);
    announce(levelDoneAnnouncement(result.starsEarned));
    const { account, profiles } = getAppState();
    const child = profiles.find((p) => p.id === profileId);
    if (account?.reports && child) void reports.afterLevel(child, levelNumber, result.firstTime);
  }, [profileId, levelNumber]);

  const [heroPop, setHeroPop] = useState<BadgeDef | null>(null);
  const handleHighFive = useCallback(() => {
    const hero = actions.recordHighFive(profileId).find((b) => b.id === HIGH_FIVE_HERO);
    if (hero) setHeroPop(hero);
  }, [profileId]);

  useEffect(() => {
    if (!heroPop) return;
    const id = setTimeout(() => setHeroPop(null), HERO_POP_MS);
    return () => clearTimeout(id);
  }, [heroPop]);

  const leavingRef = useRef(false);
  const goHome = useCallback(() => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    goToMap();
  }, [goToMap]);

  const persistDraft = useCallback(() => {
    const board = boardRef.current;
    if (completedRef.current || !board) return;
    const empty = !board.misses && !board.placed?.length && !board.regrouping && !(board.rows && board.rows * (board.cols ?? 1) > 1);
    actions.saveDraft(profileId, key, empty ? null : { pal: palRef.current, board });
  }, [profileId, key]);
  useEffect(() => {
    if (backgrounded) persistDraft();
  }, [backgrounded, persistDraft]);
  useEffect(() => persistDraft, [persistDraft]);

  const celebrating = completion !== null;
  const timeUp = secondsLeft <= 0 && !celebrating;
  const ticking = !isQuest && !celebrating && !backgrounded && secondsLeft > 0;

  useEffect(() => {
    if (!ticking) return;
    const id = setInterval(() => actions.tickScreenTime(1), 1000);
    return () => clearInterval(id);
  }, [ticking]);

  return {
    secondsLeft,
    isQuest,
    levelNumber,
    palActive,
    engagePal,
    handleAttempt,
    missedAt,
    draft: saved?.board,
    handleDraft,
    completion,
    celebrating,
    timeUp,
    handleComplete,
    heroPop,
    handleHighFive,
    goHome,
  };
}
