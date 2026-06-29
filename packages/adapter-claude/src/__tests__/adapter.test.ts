import { describe, it, expect } from "vitest";
import { join } from "path";
import { claudeAdapter } from "../adapter.js";

const FIXTURES_DIR = join(import.meta.dirname, "fixtures");
const TRANSCRIPT_001 = join(
  FIXTURES_DIR,
  "projects/my-project/session-001.jsonl",
);
const CWD = "/Users/me/code/my-project";

describe("parseTranscriptToSession (capture live / hook)", () => {
  it("dérive le projet depuis le cwd", () => {
    const session = claudeAdapter.parseTranscriptToSession(TRANSCRIPT_001, CWD)!;
    expect(session.identity.project).toBe("my-project");
  });

  it("compte les prompts user réels depuis le transcript", () => {
    const session = claudeAdapter.parseTranscriptToSession(TRANSCRIPT_001, CWD)!;
    expect(session.efficiency.userPrompts).toBe(1);
  });

  it("extrait le texte du premier prompt", () => {
    const session = claudeAdapter.parseTranscriptToSession(TRANSCRIPT_001, CWD)!;
    expect(session.identity.firstPrompt).toBe(
      "Add user authentication with JWT tokens",
    );
  });

  it("calcule la durée du premier au dernier timestamp en minutes", () => {
    const session = claudeAdapter.parseTranscriptToSession(TRANSCRIPT_001, CWD)!;
    expect(session.efficiency.durationMinutes).toBe(2.5);
  });

  it("calcule toolCallsPerPrompt depuis toolCalls et userPrompts", () => {
    const session = claudeAdapter.parseTranscriptToSession(TRANSCRIPT_001, CWD)!;
    expect(session.friction.toolCallsPerPrompt).toBe(3);
  });

  it("laisse outcome vide car indisponible sans /insights", () => {
    const session = claudeAdapter.parseTranscriptToSession(TRANSCRIPT_001, CWD)!;
    expect(session.friction.outcome).toBe("");
  });

  it("laisse sessionType vide car indisponible sans /insights", () => {
    const session = claudeAdapter.parseTranscriptToSession(TRANSCRIPT_001, CWD)!;
    expect(session.identity.sessionType).toBe("");
  });

  it("laisse frictionCounts vide car indisponible sans /insights", () => {
    const session = claudeAdapter.parseTranscriptToSession(TRANSCRIPT_001, CWD)!;
    expect(session.friction.frictionCounts).toEqual({});
  });

  it("calcule le lead-time du premier prompt à la création de PR", () => {
    const session = claudeAdapter.parseTranscriptToSession(TRANSCRIPT_001, CWD)!;
    expect(session.leadTime.promptToPrMinutes).toBe(1.5);
  });

  it("identifie le modèle principal", () => {
    const session = claudeAdapter.parseTranscriptToSession(TRANSCRIPT_001, CWD)!;
    expect(session.identity.primaryModel).toBe("claude-sonnet-4-20250514");
  });

  it("renvoie null si le transcript n'existe pas", () => {
    const session = claudeAdapter.parseTranscriptToSession(
      join(FIXTURES_DIR, "projects/my-project/inexistant.jsonl"),
      CWD,
    );
    expect(session).toBeNull();
  });
});
