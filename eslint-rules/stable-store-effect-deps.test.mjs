import { createRuleTester } from "./_test_setup.mjs";
import rule from "./stable-store-effect-deps.mjs";

const ruleTester = createRuleTester();

ruleTester.run("stable-store-effect-deps", rule, {
  valid: [
    // No store write: ordinary effects may depend on anything.
    {
      code: `useEffect(() => { console.log(tools); }, [tools]);`,
    },
    // A writer with a constant dependency list.
    {
      code: `useEffect(() => { registerExtension({id: 'x'}); }, []);`,
    },
    // Memoized content is stable.
    {
      code: `
        const tools = useMemo(() => <View />, [zoom]);
        useEffect(() => { registerExtension({id: 'x'}); }, [tools, zoom]);
      `,
    },
    // Stable hook results and refs are fine.
    {
      code: `
        const [state, setState] = useState(0);
        const ref = useRef(null);
        const onPress = useCallback(() => {}, []);
        useEffect(() => { setRoute(path); }, [state, ref, onPress]);
      `,
    },
    // Field access reads a value rather than an identity.
    {
      code: `useEffect(() => { registerExtension({id: 'x'}); }, [drive.id, activeFile?.resource.id]);`,
    },
    // A prop is stable when its annotation is a primitive.
    {
      code: `
        function Screen({path, show}: {path: string; show: boolean}) {
          useEffect(() => { setRoute(path); }, [path, show]);
        }
      `,
    },
    // A named type the rule cannot resolve is left to review rather than
    // guessed at (Resource is an object, but the rule cannot know that).
    {
      code: `
        function Screen({resource}: {resource: Resource | null}) {
          useEffect(() => { registerExtension({id: 'x'}); }, [resource]);
        }
      `,
    },
    // A component reference is a stable value, even though it is not a
    // primitive: callers pass module-level components.
    {
      code: `
        function Screen({navigation, filter}: {navigation: ComponentType; filter?: ComponentType}) {
          useEffect(() => { registerExtension({id: 'x'}); }, [navigation, filter]);
        }
      `,
    },
    // Boolean()/String()/Number() return primitives.
    {
      code: `
        function DetailsPane({sidebar}: {sidebar: ReactNode}) {
          const hasSidebar = Boolean(sidebar);
          useEffect(() => { registerExtension({id: 'x'}); }, [hasSidebar]);
        }
      `,
    },
    // The writer inside a nested callback is not a registration on render.
    {
      code: `useEffect(() => { const handler = () => registerExtension({id: 'x'}); return handler; }, [tools]);`,
    },
    // A writer reached through a local wrapper, with stable dependencies.
    {
      code: `
        const apply = (next) => { setSelection(next); };
        useEffect(() => { apply(1); }, []);
      `,
      options: [{ writers: ["setSelection"] }],
    },
  ],

  invalid: [
    // No dependency array at all.
    {
      code: `useEffect(() => { registerExtension({id: 'x'}); });`,
      errors: [{ messageId: "missingDeps" }],
    },
    // JSX element.
    {
      code: `
        const tools = <View />;
        useEffect(() => { registerExtension({id: 'x'}); }, [tools]);
      `,
      errors: [{ messageId: "unstableDep" }],
    },
    // Array and object literals.
    {
      code: `useEffect(() => { registerExtension({id: 'x'}); }, [[], {}]);`,
      errors: [{ messageId: "unstableDep" }, { messageId: "unstableDep" }],
    },
    // A function declared during render.
    {
      code: `
        const onPress = () => {};
        useEffect(() => { registerExtension({id: 'x'}); }, [onPress]);
      `,
      errors: [{ messageId: "unstableDep" }],
    },
    // A hook that does not memoize its result.
    {
      code: `
        const extension = useExtensionPoint(POINT);
        useEffect(() => { registerExtension({id: 'x'}); }, [extension]);
      `,
      errors: [{ messageId: "unstableDep" }],
    },
    // A non-primitive prop.
    {
      code: `
        function Screen({actions}: {actions: Action[]}) {
          useEffect(() => { registerExtension({id: 'x'}); }, [actions]);
        }
      `,
      errors: [{ messageId: "unstableDep" }],
    },
    // ReactNode is a value built during render, so it is never stable.
    {
      code: `
        function Screen({tools}: {tools: ReactNode}) {
          useEffect(() => { registerExtension({id: 'x'}); }, [tools]);
        }
      `,
      errors: [{ messageId: "unstableDep" }],
    },
    // An untyped prop cannot be proven stable.
    {
      code: `
        function Screen(props) {
          useEffect(() => { setViewing(props.close); }, [props]);
        }
      `,
      errors: [{ messageId: "unstableDep" }],
    },
    // A writer reached through a condition is still a registration.
    {
      code: `
        const tools = <View />;
        useEffect(() => { if (ready) registerExtension({id: 'x'}); }, [tools]);
      `,
      errors: [{ messageId: "unstableDep" }],
    },
    // A writer reached through a local wrapper is still a registration.
    {
      code: `
        const tools = <View />;
        const apply = (next) => { setSelection(next); };
        useEffect(() => { apply(tools); }, [tools]);
      `,
      options: [{ writers: ["setSelection"] }],
      errors: [{ messageId: "unstableDep" }],
    },
  ],
});
