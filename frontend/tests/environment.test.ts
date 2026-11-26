import { parseApiBaseUrl } from "@/utils/parse-api-base-url";

it.each(["http://localhost:8000/api/", "https://api.example.com/api/"])(
  "accepts an HTTP(S) API URL: %s",
  (value) => {
    expect(parseApiBaseUrl(value)).toBe(value);
  },
);

it("trims surrounding whitespace", () => {
  expect(parseApiBaseUrl("  https://api.example.com/api/  ")).toBe(
    "https://api.example.com/api/",
  );
});

it.each([undefined, "", "   ", "/api/", "not-a-url", "ftp://api.example.com"])(
  "leaves API communication unconfigured for %s without throwing",
  (value) => {
    expect(parseApiBaseUrl(value)).toBeUndefined();
  },
);
