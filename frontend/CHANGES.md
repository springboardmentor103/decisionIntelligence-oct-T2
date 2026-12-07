git status --short frontend# Frontend changes

## After copying these files into your project, run
    npm install
    npm run dev
    npm test

If npm complains about a version, install that package at its latest version, e.g. `npm install -D vitest@latest jsdom@latest`.

## New
- src/context/auth.js, src/context/AuthProvider.jsx  - Context API: `const { user, roles, isAdmin } = useAuth()`
- src/test/setup.js, src/api/api.test.js, src/components/ProtectedRoute.test.jsx, src/pages/CreateDecision.test.jsx - tests

## Changed
- package.json            - removed stray "i" package; added exceljs, jspdf, jspdf-autotable; added vitest + testing-library
- vite.config.js          - test settings for `npm test`
- src/main.jsx            - wraps the app in AuthProvider
- src/api/client.js       - announces login/logout so AuthProvider updates
- src/components/ProtectedRoute.jsx, WorkspaceLayout.jsx - use the auth context; phone menu is now a bottom bar with "More"
- src/api/export.js, src/pages/Reports.jsx - real PDF, Excel (.xlsx) and CSV downloads
- src/pages/CreateDecision.jsx - Private / Community / Public, with a community picker
- src/pages/DecisionDetail.jsx - "Share" button: change who can see an existing board
- src/pages/DecisionBoards.jsx, Communities.jsx, CommunityDetail.jsx - card and button polish, empty states
