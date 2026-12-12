# Clique Tasks — Project Plan

## Product goal

Deliver the ATF-required full-stack to-do list web app with user accounts. Prioritise working functionality, security and a reliable public deployment over optional features.

## Acceptance checklist

### Authentication
- [ ] Sign up with email or username and password.
- [ ] Log in and log out.
- [ ] Session survives refresh until logout or expiry.
- [ ] Signed-out visitors are redirected to login and cannot access list data.
- [ ] Show clear validation and authentication errors.

### Lists
- [ ] Create a named list.
- [ ] Rename a list.
- [ ] Delete a list with confirmation.
- [ ] Show only the signed-in user's lists.

### Items
- [ ] Add an item to a list.
- [ ] Edit item text.
- [ ] Mark an item done and reopen it.
- [ ] Visually distinguish completed items.
- [ ] Delete an item.
- [ ] Show the number of open items per list.

### Data and security
- [ ] Store lists and items on the server.
- [ ] Return the same data after signing in from another browser/device.
- [ ] Enforce ownership checks on every list/item API operation.
- [ ] Never store plaintext passwords.
- [ ] Keep credentials and secrets out of Git.
- [ ] Use HTTPS in production.

### Release and judging
- [ ] Responsive on mobile and desktop.
- [ ] Public HTTPS deployment remains available during judging.
- [ ] README explains stack, hosting, local setup and known issues.
- [ ] Provide a test account with one list containing both open and completed tasks.

## Optional stretch goals

Only after every required item above works: due dates, drag-and-drop ordering, filters, clear completed, password reset or social sign-in, list sharing, CI and accessibility enhancements, dark mode.
