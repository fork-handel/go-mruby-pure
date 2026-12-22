import { useRef, useState } from 'react';
import { decodeText, Wopi } from '../wopi/session';
import { Button, Frame } from '../wopi/Frame';

/** StoreText: a plain-text editor over the WOPI client. */
export default function Text() {
  const area = useRef<HTMLTextAreaElement>(null);
  const wopi = useRef<Wopi>(null);
  const [text, setText] = useState('');
  const [writable, setWritable] = useState(false);
  const textRef = useRef('');
  textRef.current = text;

  return (
    <Frame
      onStore={(store) => {
        setText(decodeText(store.content));
        setWritable(store.writable);
      }}
      hooks={({ readOnly }) => ({
        getContent: () => Wopi.text(textRef.current),
        focus: () => area.current?.focus(),
        insertText: (t) => {
          const a = area.current;
          if (!a) return;
          a.setRangeText(t, a.selectionStart, a.selectionEnd, 'end');
          setText(a.value);
          wopi.current?.edited();
        },
        selectedText: () => {
          const a = area.current;
          return a ? a.value.slice(a.selectionStart, a.selectionEnd) : '';
        },
        readOnly: () => {
          setWritable(false);
          readOnly();
        },
      })}
      buttons={(w) => {
        wopi.current = w;
        const { info } = w.store;
        return w.writable ? (
          <>
            {!info.hideSaveOption && <Button primary onClick={() => w.uiSave('toolbar')}>Save</Button>}
          </>
        ) : null;
      }}>
      <textarea
        ref={area}
        value={text}
        readOnly={!writable}
        onChange={(e) => {
          setText(e.target.value);
          wopi.current?.edited();
        }}
        onCopy={(e) => wopi.current?.store.info.disableCopy && e.preventDefault()}
        onCut={(e) => wopi.current?.store.info.disableCopy && e.preventDefault()}
        style={{ flex: 1, border: 0, padding: 12, background: 'var(--canvas)', color: 'var(--fg)', font: '13px ui-monospace, monospace', resize: 'none', outline: 0 }}
      />
    </Frame>
  );
}
