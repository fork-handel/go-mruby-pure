import { createRuleTester } from "./_test_setup.mjs";
import rule from "./hook-subscriptions-narrow.mjs";

const ruleTester = createRuleTester();

const filename = "src/hooks/thing.ts";

ruleTester.run("hook-subscriptions-narrow", rule, {
  valid: [
    // The mattermost shape: select a slice, narrow, then subscribe.
    {
      filename,
      code: `
        useDidMount(() => {
          const sub = subject.pipe(switchMap((s) => of$(s.loading)), distinctUntilChanged()).subscribe(setLoading);
          return () => sub.unsubscribe();
        });
      `,
    },
    // A comparator on the narrowing is still distinctUntilChanged, with a selector.
    {
      filename,
      code: `
        useDidMount(() => {
          const sub = observeThing().pipe(map((s) => s.thing), distinctUntilChanged(sameThing)).subscribe(setThing);
          return () => sub.unsubscribe();
        });
      `,
    },
    // Whole-state subscription to an allowlisted singleton store.
    {
      filename,
      options: [{ allowWholeState: ["prefs_store"] }],
      code: `
        import {subject} from "@plaatfm/core/store/prefs_store";
        useDidMount(() => {
          const sub = subject.pipe(distinctUntilChanged(shallowEqual)).subscribe(setPrefs);
          return () => sub.unsubscribe();
        });
      `,
    },
    // Per-key subject via an allowlisted factory call: the factory is the selector.
    {
      filename,
      options: [{ allowWholeState: ["abilities_store"] }],
      code: `
        import {getAbilitiesSubject} from "@plaatfm/core/store/abilities_store";
        const subject = getAbilitiesSubject(serverUrl);
        useDidMount(() => {
          const sub = subject.pipe(distinctUntilChanged(sameAbilities)).subscribe(setState);
          return () => sub.unsubscribe();
        });
      `,
    },
    // Not a React setter: a callback is not a state write.
    {
      filename,
      code: `subject.subscribe(handler);`,
    },
    // Outside src/hooks the rule does not apply.
    {
      filename: "packages/core/store/thing.ts",
      code: `subject.subscribe(setState);`,
    },
  ],

  invalid: [
    // The whole store handed to setState.
    {
      filename,
      code: `subject.subscribe(setState);`,
      errors: [{ messageId: "narrow", data: { name: "setState" } }],
    },
    // A selector without the narrowing still re-renders on equal values.
    {
      filename,
      code: `
        useDidMount(() => {
          const sub = subject.pipe(map((s) => s.loading)).subscribe(setLoading);
          return () => sub.unsubscribe();
        });
      `,
      errors: [{ messageId: "narrow" }],
    },
    // distinctUntilChanged alone is not narrowing: every write to anything
    // in the store still reaches setState.
    {
      filename,
      code: `
        useDidMount(() => {
          const sub = subject.pipe(distinctUntilChanged(shallowEqual)).subscribe(setState);
          return () => sub.unsubscribe();
        });
      `,
      errors: [{ messageId: "narrow", data: { name: "setState" } }],
    },
    // An allowlist entry for a different store does not exempt this hook.
    {
      filename,
      options: [{ allowWholeState: ["prefs_store"] }],
      code: `
        import {subject} from "@plaatfm/core/store/selection_store";
        useDidMount(() => {
          const sub = subject.pipe(distinctUntilChanged(shallowEqual)).subscribe(setSelectionState);
          return () => sub.unsubscribe();
        });
      `,
      errors: [{ messageId: "narrow" }],
    },
  ],
});
