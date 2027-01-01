import { describe, expect, it } from "vitest";

import {
  formatUserRole,
  getProfileDisplayName,
  getProfileInitials,
} from "../profile-helpers";

describe("profile helpers", () => {
  it("formats display names from first and last name with email fallback", () => {
    expect(
      getProfileDisplayName({
        first_name: "Ada",
        last_name: "Okoye",
        email: "ada@example.com",
      }),
    ).toBe("Ada Okoye");

    expect(
      getProfileDisplayName({
        first_name: "  Ada  ",
        last_name: "",
        email: "ada@example.com",
      }),
    ).toBe("Ada");

    expect(
      getProfileDisplayName({
        first_name: "   ",
        last_name: "",
        email: "ada@example.com",
      }),
    ).toBe("ada@example.com");
  });

  it("returns uppercase initials or null when names are empty so UI renders a neutral icon", () => {
    expect(getProfileInitials({ first_name: "ada", last_name: "okoye" })).toBe(
      "AO",
    );
    expect(getProfileInitials({ first_name: "Amara", last_name: "" })).toBe("A");
    expect(getProfileInitials({ first_name: "", last_name: "Bello" })).toBe("B");
    expect(getProfileInitials({ first_name: "  ", last_name: " " })).toBeNull();
  });

  it("formats role labels in sentence case", () => {
    expect(formatUserRole("student")).toBe("Student");
    expect(formatUserRole("administrator")).toBe("Administrator");
  });
});

