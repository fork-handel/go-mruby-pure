import { createRuleTester } from "./_test_setup.mjs";
import rule from "./component-tests-canonical-shape.mjs";

const ruleTester = createRuleTester();

const tsxTest = "src/hooks/useThing.test.tsx";

ruleTester.run("component-tests-canonical-shape", rule, {
  valid: [
    // Shared-helper rendering; renderHook/act imports carry no wrapper.
    {
      filename: tsxTest,
      code: `
        import {act, fireEvent, renderHook} from '@testing-library/react-native';
        import {renderWithEverything} from '@test/render_helper';
        const screen = renderWithEverything(<Thing />);
        expect(screen.getByTestId('thing')).toHaveProp('label', 'x');
        fireEvent.press(screen.getByTestId('thing.button'));
      `,
    },
    // .ts test files are out of scope (no JSX surface).
    {
      filename: "packages/core/store/ephemeral_store.test.ts",
      code: `import {render} from '@testing-library/react-native';`,
    },
  ],

  invalid: [
    {
      filename: tsxTest,
      code: `
        import {render} from '@testing-library/react-native';
        const screen = render(<Thing />);
      `,
      errors: [{ messageId: "directRender" }],
    },
    {
      // The re-export through @test/render_helper is still a bare render.
      filename: tsxTest,
      code: `
        import {render} from '@test/render_helper';
        const screen = render(<Thing />);
      `,
      errors: [{ messageId: "directRender" }],
    },
    {
      filename: "src/screens/thing.test.tsx",
      code: `
        expect(ChildComponent.mock.calls[0][0].label).toBe('x');
      `,
      errors: [{ messageId: "mockCalls" }],
    },
  ],
});
