import {useEffect} from 'react';

/**
 * Give the DOM component's page a height.
 *
 * Expo serves every DOM component the same HTML
 * (@expo/cli DomComponentsMiddleware.getDomComponentHtml), and its stylesheet
 * says "these styles make the body full-height" while setting no height at
 * all: `html, body` get only `-webkit-overflow-scrolling`, and `#root` gets
 * `flex: 1` with no flex parent to resolve it against. The file's own note
 * explains why -- "not optimized for react-native-web since DOM Components
 * are meant for general React DOM web development" -- so content is expected
 * to flow down the page rather than fill it.
 *
 * Ours fills it. `.text-editor` and Excalidraw's host are both `height: 100%`,
 * which against an auto-height body resolves to nothing, so the body grows to
 * the content instead: measured at 8200px inside an 860px viewport, scrolled
 * 1478px down, with the editor somewhere off screen.
 *
 * This is react-native-web's recommended root reset, the same one
 * public/index.html carries for the app itself.
 */
const CSS = `
  html, body { height: 100%; margin: 0; }
  body { overflow: hidden; }
  #root { display: flex; flex-direction: column; flex: 1; height: 100%; min-height: 0; }
`;

export function useDomRootHeight() {
    useEffect(() => {
        const style = document.createElement('style');
        style.dataset.domRootHeight = '';
        style.textContent = CSS;
        // First, so a component's own stylesheet still wins.
        document.head.insertBefore(style, document.head.firstChild);
        return () => style.remove();
    }, []);
}
