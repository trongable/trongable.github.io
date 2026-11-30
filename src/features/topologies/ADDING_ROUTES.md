# Adding a New 3D Menu Link & Route

1. *(Optional)* Add an image asset to `public/images/<name>.png` (or flipbook frames to `public/images/<name>/frame-01.png`…).
2. Register the item (`label`, `path`, optional `imageUrl`) in [`src/features/topologies/config/menuItems.ts`](file:///c:/developer/trongable.github.io/src/features/topologies/config/menuItems.ts) (`MENU_ITEMS`) and add any topology-specific metadata (`AstrolabeMenu.tsx`, `LorenzMenu.tsx`, `OrigamiMenu.tsx`, `SlingshotMenu.tsx`, `TesseractMenu.tsx` in [`src/features/topologies/menus/`](file:///c:/developer/trongable.github.io/src/features/topologies/menus/)).
3. Add the path to `RoutePath` in [`src/routes/Router.tsx`](file:///c:/developer/trongable.github.io/src/routes/Router.tsx).
4. Create `src/pages/<Name>Page.tsx` (using `useRouter()` and `← home` back button) and wire the `case` in [`src/App.tsx`](file:///c:/developer/trongable.github.io/src/App.tsx).
5. Add an accessible `<button>` to `<nav className="sr-only">` in [`src/pages/home/HomeScreenReaderNav.tsx`](file:///c:/developer/trongable.github.io/src/pages/home/HomeScreenReaderNav.tsx).
6. Add `src/pages/__tests__/<Name>Page.test.tsx` and update [`src/routes/__tests__/Routing.test.tsx`](file:///c:/developer/trongable.github.io/src/routes/__tests__/Routing.test.tsx).
