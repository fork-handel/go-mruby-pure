import { REPO_ROOT } from "./_root.mjs";
// Component/screen tests follow mattermost-mobile's docs/testing_guide.md
// "Screens and UI" shape:
//
//  - render through the shared helpers (@test/render_helper's
//    renderWithEverything / renderWithTheme), never a bare `render` import
//    from @testing-library/react-native, so the provider composition
//    (database, theme, safe area, server context) cannot drift per file.
//    renderHook/act/fireEvent imports stay legal — they carry no wrapper.
//  - assert on the rendered tree (getByTestId + toHaveProp), not on a
//    mocked child's props via `.mock.calls` — props are read off the
//    element the screen actually rendered.

const filenameOf = (context) => {
  const raw = String(context.filename ?? context.getFilename()).replaceAll("\\", "/");
  const cwd = String(REPO_ROOT).replaceAll("\\", "/").replace(/\/+$/, "");
  return raw.startsWith(`${cwd}/`) ? raw.slice(cwd.length + 1) : raw;
};

export default {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "component tests (.test.tsx): render via @test/render_helper (renderWithEverything/renderWithTheme), assert on the tree — never bare render() or .mock.calls",
    },
    schema: [],
    messages: {
      directRender:
        "Import renderWithEverything/renderWithTheme from @test/render_helper instead of a bare `render` from @testing-library/react-native — the helper owns the provider composition (Mattermost's intl-test-helper pattern).",
      mockCalls:
        "Do not assert on a mocked component via .mock.calls. Query the rendered tree (getByTestId) and assert with toHaveProp (Mattermost testing guide, Screens and UI).",
    },
  },

  create(context) {
    const relative = filenameOf(context);
    if (!relative.startsWith("src/") || !/\.(test|spec)\.tsx$/.test(relative)) return {};

    return {
      ImportDeclaration(node) {
        // A bare `render` import from anywhere — RNTL directly, or the
        // re-export through @test/render_helper — bypasses the wrapper
        // composition. renderWithEverything/renderWithTheme are the imports.
        for (const specifier of node.specifiers) {
          if (specifier.imported?.name === "render") {
            context.report({ node: specifier, messageId: "directRender" });
          }
        }
      },

      MemberExpression(node) {
        if (
          node.property?.name === "calls" &&
          node.object?.type === "MemberExpression" &&
          node.object.property?.name === "mock"
        ) {
          context.report({ node, messageId: "mockCalls" });
        }
      },
    };
  },
};
