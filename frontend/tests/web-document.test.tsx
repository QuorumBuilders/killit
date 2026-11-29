import { render } from "@testing-library/react-native";
import { useServerDocumentContext } from "expo-router/html";

import RootHtml from "@/app/+html";

jest.mock("expo-router/html", () => ({
  ...jest.requireActual("expo-router/html"),
  useServerDocumentContext: jest.fn(),
}));

it("keeps Expo's stylesheet and hydration scripts in the themed web document", async () => {
  jest.mocked(useServerDocumentContext).mockReturnValue({
    htmlAttributes: { dir: "ltr" }, bodyAttributes: { id: "app-body" },
    headNodes: <link rel="stylesheet" href="/bundle.css" />, bodyNodes: <script src="/bundle.js" />,
  });
  const { toJSON } = await render(<RootHtml><main id="student-access" /></RootHtml>);
  expect(toJSON()).toMatchObject({
    type: "html", props: { dir: "ltr" }, children: [
      { type: "head", children: expect.arrayContaining([expect.objectContaining({ type: "link", props: { rel: "stylesheet", href: "/bundle.css" } })]) },
      { type: "body", props: { id: "app-body" }, children: [
        expect.objectContaining({ type: "main" }), expect.objectContaining({ type: "script", props: { src: "/bundle.js" } }),
      ] },
    ],
  });
});
