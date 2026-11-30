# Milestone 3 - frontend changes

New pages
- `src/pages/Analytics.jsx` (route `/analytics`): My activity, Decision insights, Community insights, Platform (admin only)
- `src/pages/Moderation.jsx` (route `/moderation`): reported comments, audit log (admin), users and roles (admin)

Updated pages
- `src/pages/Notifications.jsx`: real notifications from the backend (filters, mark read, delete, unread badge)
- `src/pages/Profile.jsx`: edit name, about me, interests, preferred categories; role badges; stats; activity chart; recent and saved decisions
- `src/pages/DecisionDetail.jsx`: new Discussion section (comments, replies, likes, edit, delete, report)
- `src/pages/CommunityDetail.jsx`: admins can change member roles, admins and moderators can remove members

New or changed shared files
- `src/components/Comments.jsx`, `src/components/StatBlocks.jsx` (new)
- `src/components/WorkspaceLayout.jsx`: Analytics menu item, Moderation item for moderators/admins, unread badge
- `src/api/index.js`: `notificationApi`, `commentApi`, `moderationApi`, `adminApi`, `analyticsApi`, community member calls
- `src/api/format.js` (new): date helpers
- `src/App.jsx`: routes for `/analytics` and `/moderation`

Run: `cd frontend && npm install && npm run dev` (backend must be running on port 8080).
After an admin changes your role, log out and log in again so the new role is in your token.
