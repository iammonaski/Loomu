import { describe, expect, it } from "vitest";
import { canAddMember, MAX_WORKSPACE_MEMBERS } from "./membership";

describe("workspace membership cap", () => {
  it("caps a workspace at 20 members", () => {
    expect(MAX_WORKSPACE_MEMBERS).toBe(20);
  });

  it("allows adding while below the cap", () => {
    expect(canAddMember(0)).toBe(true);
    expect(canAddMember(19)).toBe(true);
  });

  it("rejects adding once the cap is reached", () => {
    expect(canAddMember(20)).toBe(false);
    expect(canAddMember(21)).toBe(false);
  });
});
