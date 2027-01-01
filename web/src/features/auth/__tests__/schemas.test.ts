import { describe, expect, it } from "vitest";

import {
  EMAIL_MAX_LENGTH,
  GOOGLE_ID_TOKEN_MAX_LENGTH,
  NAME_MAX_LENGTH,
  OTP_LENGTH,
  PASSWORD_MAX_LENGTH,
  REFRESH_TOKEN_MAX_LENGTH,
  emailRequestSchema,
  googleRequestSchema,
  loginRequestSchema,
  passwordChangeRequestSchema,
  passwordResetConfirmRequestSchema,
  profileSchema,
  profileUpdateRequestSchema,
  refreshRequestSchema,
  registrationRequestSchema,
  registrationResponseDataSchema,
  tokenPairSchema,
  verifyEmailRequestSchema,
} from "../schemas";

describe("auth contract schemas", () => {
  describe("registrationRequestSchema", () => {
    const valid = {
      email: "student@example.com",
      password: "Correct Horse 9!",
      password_confirmation: "Correct Horse 9!",
      first_name: "Ada",
      last_name: "Lovelace",
    };

    it("normalizes email and trims optional names while preserving password whitespace", () => {
      const parsed = registrationRequestSchema.parse({
        email: "  STUDENT@Example.COM  ",
        password: "  spaced password 1  ",
        password_confirmation: "  spaced password 1  ",
        first_name: "  Ada  ",
        last_name: "   ",
      });

      expect(parsed).toEqual({
        email: "student@example.com",
        password: "  spaced password 1  ",
        password_confirmation: "  spaced password 1  ",
        first_name: "Ada",
        last_name: "",
      });
    });

    it("allows omitting first_name and last_name", () => {
      const parsed = registrationRequestSchema.parse({
        email: "student@example.com",
        password: "Correct Horse 9!",
        password_confirmation: "Correct Horse 9!",
      });

      expect(parsed).toEqual({
        email: "student@example.com",
        password: "Correct Horse 9!",
        password_confirmation: "Correct Horse 9!",
      });
    });

    it("rejects mismatched password confirmation on password_confirmation field", () => {
      const result = registrationRequestSchema.safeParse({
        ...valid,
        password_confirmation: "Different 9!",
      });

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              path: ["password_confirmation"],
              message: "Passwords do not match.",
            }),
          ]),
        );
      }
    });

    it("rejects password trimming mismatch", () => {
      const result = registrationRequestSchema.safeParse({
        ...valid,
        password: " Correct Horse 9!",
        password_confirmation: "Correct Horse 9!",
      });

      expect(result.success).toBe(false);
    });

    it("rejects invalid emails and enforces backend max lengths", () => {
      expect(
        registrationRequestSchema.safeParse({ ...valid, email: "bad-email" }).success,
      ).toBe(false);
      expect(
        registrationRequestSchema.safeParse({
          ...valid,
          email: `${"a".repeat(EMAIL_MAX_LENGTH)}@example.com`,
        }).success,
      ).toBe(false);
      expect(
        registrationRequestSchema.safeParse({
          ...valid,
          password: "a".repeat(PASSWORD_MAX_LENGTH + 1),
          password_confirmation: "a".repeat(PASSWORD_MAX_LENGTH + 1),
        }).success,
      ).toBe(false);
      expect(
        registrationRequestSchema.safeParse({
          ...valid,
          first_name: "a".repeat(NAME_MAX_LENGTH + 1),
        }).success,
      ).toBe(false);
    });

    it("strictly rejects role, institution, and privilege fields", () => {
      const result = registrationRequestSchema.safeParse({
        ...valid,
        role: "administrator",
        institution: "UNILAG",
        is_staff: true,
        is_superuser: true,
        is_email_verified: true,
        is_active: false,
        google_subject: "sub-123",
      });

      expect(result.success).toBe(false);
    });

    it("validates the 201 registration data envelope shape strictly", () => {
      expect(
        registrationResponseDataSchema.parse({ verification_required: true }),
      ).toEqual({ verification_required: true });
      expect(
        registrationResponseDataSchema.safeParse({
          verification_required: true,
          access: "should-not-exist",
        }).success,
      ).toBe(false);
    });
  });

  describe("verifyEmailRequestSchema", () => {
    it("preserves leading zeros in a 6-character numeric string OTP", () => {
      const parsed = verifyEmailRequestSchema.parse({
        email: " STUDENT@Example.COM ",
        otp: "035042",
      });

      expect(parsed).toEqual({
        email: "student@example.com",
        otp: "035042",
      });
      expect(typeof parsed.otp).toBe("string");
      expect(parsed.otp.length).toBe(OTP_LENGTH);
    });

    it("rejects numeric OTP values, short codes, letters, whitespace, and unknown fields", () => {
      expect(
        verifyEmailRequestSchema.safeParse({ email: "a@b.com", otp: 35042 }).success,
      ).toBe(false);
      expect(
        verifyEmailRequestSchema.safeParse({ email: "a@b.com", otp: "12345" }).success,
      ).toBe(false);
      expect(
        verifyEmailRequestSchema.safeParse({ email: "a@b.com", otp: "1234567" }).success,
      ).toBe(false);
      expect(
        verifyEmailRequestSchema.safeParse({ email: "a@b.com", otp: "12a456" }).success,
      ).toBe(false);
      expect(
        verifyEmailRequestSchema.safeParse({ email: "a@b.com", otp: " 12345" }).success,
      ).toBe(false);
      expect(
        verifyEmailRequestSchema.safeParse({
          email: "a@b.com",
          otp: "000000",
          extra: true,
        }).success,
      ).toBe(false);
    });
  });

  describe("emailRequestSchema", () => {
    it("normalizes email and rejects unknown fields", () => {
      expect(emailRequestSchema.parse({ email: "  USER@Example.ORG " })).toEqual({
        email: "user@example.org",
      });
      expect(
        emailRequestSchema.safeParse({ email: "user@example.org", role: "student" }).success,
      ).toBe(false);
    });
  });

  describe("loginRequestSchema", () => {
    it("normalizes email, preserves password whitespace, and allows legacy short passwords", () => {
      expect(
        loginRequestSchema.parse({
          email: "  USER@Example.COM ",
          password: "  pw  ",
        }),
      ).toEqual({
        email: "user@example.com",
        password: "  pw  ",
      });
    });

    it("rejects empty passwords, oversized passwords, and unknown fields", () => {
      expect(
        loginRequestSchema.safeParse({ email: "user@example.com", password: "" }).success,
      ).toBe(false);
      expect(
        loginRequestSchema.safeParse({
          email: "user@example.com",
          password: "a".repeat(PASSWORD_MAX_LENGTH + 1),
        }).success,
      ).toBe(false);
      expect(
        loginRequestSchema.safeParse({
          email: "user@example.com",
          password: "secret",
          remember_me: true,
        }).success,
      ).toBe(false);
    });
  });

  describe("googleRequestSchema, refreshRequestSchema, and tokenPairSchema", () => {
    it("validates id_token and refresh token bounds strictly", () => {
      expect(googleRequestSchema.parse({ id_token: "abc" })).toEqual({
        id_token: "abc",
      });
      expect(googleRequestSchema.safeParse({ id_token: "" }).success).toBe(false);
      expect(
        googleRequestSchema.safeParse({
          id_token: "x".repeat(GOOGLE_ID_TOKEN_MAX_LENGTH + 1),
        }).success,
      ).toBe(false);
      expect(
        googleRequestSchema.safeParse({ id_token: "abc", email: "spoof@evil.com" }).success,
      ).toBe(false);

      expect(refreshRequestSchema.parse({ refresh: "ref" })).toEqual({
        refresh: "ref",
      });
      expect(refreshRequestSchema.safeParse({ refresh: "" }).success).toBe(false);
      expect(
        refreshRequestSchema.safeParse({
          refresh: "r".repeat(REFRESH_TOKEN_MAX_LENGTH + 1),
        }).success,
      ).toBe(false);
    });

    it("requires both access and refresh tokens with no extra fields", () => {
      expect(
        tokenPairSchema.parse({ access: "a1", refresh: "r1" }),
      ).toEqual({ access: "a1", refresh: "r1" });
      expect(tokenPairSchema.safeParse({ access: "a1" }).success).toBe(false);
      expect(tokenPairSchema.safeParse({ refresh: "r1" }).success).toBe(false);
      expect(
        tokenPairSchema.safeParse({ access: "", refresh: "r1" }).success,
      ).toBe(false);
      expect(
        tokenPairSchema.safeParse({ access: "a1", refresh: "r1", role: "admin" }).success,
      ).toBe(false);
    });
  });

  describe("passwordResetConfirmRequestSchema", () => {
    const valid = {
      email: "student@example.com",
      otp: "004219",
      new_password: "New Correct Horse 9!",
      password_confirmation: "New Correct Horse 9!",
    };

    it("normalizes email, preserves OTP leading zeros, and preserves password whitespace", () => {
      const parsed = passwordResetConfirmRequestSchema.parse({
        email: "  STUDENT@Example.COM ",
        otp: "004219",
        new_password: "  spaced secret 1  ",
        password_confirmation: "  spaced secret 1  ",
      });

      expect(parsed).toEqual({
        email: "student@example.com",
        otp: "004219",
        new_password: "  spaced secret 1  ",
        password_confirmation: "  spaced secret 1  ",
      });
    });

    it("rejects mismatched confirmation on password_confirmation, numeric OTP, short password, and unknown fields", () => {
      const mismatch = passwordResetConfirmRequestSchema.safeParse({
        ...valid,
        password_confirmation: "Different 9!",
      });
      expect(mismatch.success).toBe(false);
      if (!mismatch.success) {
        expect(mismatch.error.issues).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              path: ["password_confirmation"],
              message: "Passwords do not match.",
            }),
          ]),
        );
      }

      expect(
        passwordResetConfirmRequestSchema.safeParse({ ...valid, otp: 4219 }).success,
      ).toBe(false);
      expect(
        passwordResetConfirmRequestSchema.safeParse({ ...valid, otp: "12345" }).success,
      ).toBe(false);
      expect(
        passwordResetConfirmRequestSchema.safeParse({
          ...valid,
          new_password: "short",
          password_confirmation: "short",
        }).success,
      ).toBe(false);
      expect(
        passwordResetConfirmRequestSchema.safeParse({ ...valid, role: "administrator" })
          .success,
      ).toBe(false);
    });
  });

  describe("passwordChangeRequestSchema", () => {
    const valid = {
      current_password: "pw",
      new_password: "New Correct Horse 9!",
      password_confirmation: "New Correct Horse 9!",
    };

    it("allows short legacy current passwords and preserves whitespace on all password fields", () => {
      expect(
        passwordChangeRequestSchema.parse({
          current_password: "  pw  ",
          new_password: "  New Secret 9!  ",
          password_confirmation: "  New Secret 9!  ",
        }),
      ).toEqual({
        current_password: "  pw  ",
        new_password: "  New Secret 9!  ",
        password_confirmation: "  New Secret 9!  ",
      });
    });

    it("rejects empty current password, mismatched confirmation, short new password, and unknown fields", () => {
      expect(
        passwordChangeRequestSchema.safeParse({ ...valid, current_password: "" }).success,
      ).toBe(false);

      const mismatch = passwordChangeRequestSchema.safeParse({
        ...valid,
        password_confirmation: "Different 9!",
      });
      expect(mismatch.success).toBe(false);
      if (!mismatch.success) {
        expect(mismatch.error.issues).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              path: ["password_confirmation"],
              message: "Passwords do not match.",
            }),
          ]),
        );
      }

      expect(
        passwordChangeRequestSchema.safeParse({
          ...valid,
          new_password: "short",
          password_confirmation: "short",
        }).success,
      ).toBe(false);
      expect(
        passwordChangeRequestSchema.safeParse({ ...valid, user_id: "other-id" }).success,
      ).toBe(false);
    });
  });

  describe("profileSchema and profileUpdateRequestSchema", () => {
    const sampleId = "550e8400-e29b-41d4-a716-446655440000";

    it("validates profile responses strictly and rejects sensitive or unexpected fields", () => {
      const validProfile = {
        id: sampleId,
        email: "student@example.com",
        first_name: "Ada",
        last_name: "Okoye",
        role: "student" as const,
        is_email_verified: true,
      };
      expect(profileSchema.parse(validProfile)).toEqual(validProfile);

      expect(
        profileSchema.safeParse({ ...validProfile, id: "not-a-uuid" }).success,
      ).toBe(false);
      expect(
        profileSchema.safeParse({ ...validProfile, is_staff: true }).success,
      ).toBe(false);
      expect(
        profileSchema.safeParse({ ...validProfile, google_subject: "sub" }).success,
      ).toBe(false);
      expect(
        profileSchema.safeParse({ ...validProfile, role: "owner" }).success,
      ).toBe(false);
    });

    it("allows partial trimmed first_name and last_name updates and rejects protected fields", () => {
      expect(profileUpdateRequestSchema.parse({ first_name: "  Amara  " })).toEqual({
        first_name: "Amara",
      });
      expect(profileUpdateRequestSchema.parse({ last_name: "   " })).toEqual({
        last_name: "",
      });
      expect(
        profileUpdateRequestSchema.safeParse({
          first_name: "a".repeat(NAME_MAX_LENGTH + 1),
        }).success,
      ).toBe(false);

      for (const protectedPayload of [
        { email: "new@example.com" },
        { role: "administrator" },
        { is_email_verified: false },
        { is_staff: true },
        { is_superuser: true },
        { is_active: false },
        { id: sampleId },
      ]) {
        expect(
          profileUpdateRequestSchema.safeParse({
            first_name: "Amara",
            ...protectedPayload,
          }).success,
        ).toBe(false);
      }
    });
  });
});
