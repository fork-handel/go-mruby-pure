import { forwardRef } from "react";
import type { TextInput } from "react-native";
import AdwEntryRow, { type AdwEntryRowProps } from "@plaatfm/ui/AdwEntryRow";

export type DialogEntryProps =
  & Pick<
    AdwEntryRowProps,
    | "title"
    | "value"
    | "onChangeText"
    | "onSubmitEditing"
    | "placeholder"
    | "error"
    | "autoFocus"
    | "autoCapitalize"
    | "keyboardType"
    | "testID"
    | "className"
  >
  & {
    /** A password: masked, with the row's show/hide button. */
    secure?: boolean;
  };

/** The one text field of every dialog; place them in DialogFields. */
const DialogEntry = forwardRef<TextInput, DialogEntryProps>(
  function DialogEntry({ secure = false, ...props }, ref) {
    return (
      <AdwEntryRow
        ref={ref}
        secureTextEntry={secure}
        autoCapitalize={secure ? "none" : undefined}
        {...props}
      />
    );
  },
);
export default DialogEntry;
